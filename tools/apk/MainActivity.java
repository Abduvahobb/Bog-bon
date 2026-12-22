package __PKG__;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Calendar;
import org.json.JSONObject;

/* Bogʻbon: sayt fayllari ilova ichida (assets), internetsiz ochiladi.
   Ob-havo internet boʻlsa yangilanadi; tashqi havolalar (Telegram, GitHub) brauzer yoki ilovada ochiladi.
   Har kuni ertalab eslatma (Reminder) va AI yordamchi uchun kamera/galereya shu yerda. */
public class MainActivity extends Activity {
    static final String PREF = "bogbon";
    private WebView web;
    private GeolocationPermissions.Callback geoCb;
    private PermissionRequest micReq;
    private String geoOrigin;
    private ValueCallback<Uri[]> fileCb;
    private Uri photoCam;
    private String saveText;           // «Faylga saqlash»: joy tanlanguncha kutib turgan matn
    private volatile String photo;      // tayyor rasm (data:image/jpeg;base64,...) JS olib ketguncha
    private volatile String photoErr;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 21) getWindow().setStatusBarColor(0xFF2F6B2E);
        web = new WebView(this);
        web.setBackgroundColor(0xFF9FD0F0);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "BogbonNative");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return external(r.getUrl());
            }
            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return external(Uri.parse(url));
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") != 0) {
                    geoCb = cb; geoOrigin = origin;
                    requestPermissions(new String[]{"android.permission.ACCESS_COARSE_LOCATION"}, 7);
                } else cb.invoke(origin, true, false);
            }
            /* ovozli savol: sahifa mikrofon soʻraganda Android ruxsatini olamiz */
            @Override
            public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { public void run() {
                    boolean mic = false; for (String x : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x)) mic = true;
                    if (!mic) { r.deny(); return; }
                    if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission("android.permission.RECORD_AUDIO") != 0) {
                        if (micReq != null) micReq.deny();
                        micReq = r; requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 11);
                    } else r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                }});
            }
            /* AI yordamchiga rasm: kamera yoki galereya */
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams fp) {
                // rasm: har doim ilovaning oʻz yoʻli (Java ochadi), sayt fayl tanlovchisi ishlatilmaydi
                String[] acc = fp != null ? fp.getAcceptTypes() : null;
                if (acc != null && acc.length > 0 && acc[0] != null && acc[0].startsWith("image")) {
                    cb.onReceiveValue(null);
                    openPhoto();
                    return true;
                }
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");      // «Fayldan ochish»: .json turini hamma telefon tanimaydi
                Intent chooser = Intent.createChooser(pick, "Bogʻbon fayli");
                try { startActivityForResult(chooser, 8); }
                catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        if (b != null) { String pc = b.getString("photoCam"); if (pc != null) photoCam = Uri.parse(pc); }
        if (b != null) web.restoreState(b);
        else web.loadUrl("file:///android_asset/index.html");
    }

    private boolean external(Uri u) {
        String sc = u.getScheme();
        if ("file".equals(sc)) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] res) {
        if (code == 7 && geoCb != null) {
            geoCb.invoke(geoOrigin, res.length > 0 && res[0] == 0, false);
            geoCb = null;
        }
        if (code == 11 && micReq != null) {
            if (res.length > 0 && res[0] == 0) micReq.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else micReq.deny();
            micReq = null;
        }
        if (code == 9) {
            boolean ok = res.length > 0 && res[0] == 0;
            prefs(this).edit().putBoolean("on", ok).putBoolean("denied", !ok).apply();
            if (ok) schedule(this);
            web.evaluateJavascript("window.bogbonNotifyState&&bogbonNotifyState()", null);
        }
    }

    @Override
    protected void onActivityResult(int code, int res, Intent data) {
        if (code == 8 && fileCb != null) {
            Uri[] r = null;
            if (res == RESULT_OK) {
                if (data != null && data.getData() != null) r = new Uri[]{data.getData()};
            }
            fileCb.onReceiveValue(r);
            fileCb = null;
        } else if (code == 10) {
            Uri u = null; Bitmap thumb = null;
            if (res == RESULT_OK) {
                if (data != null && data.getData() != null) { u = data.getData(); dropCam(photoCam, u); }
                else if (photoCam != null) u = photoCam;
                else if (data != null && data.getExtras() != null && data.getExtras().get("data") instanceof Bitmap) thumb = (Bitmap) data.getExtras().get("data");
            } else dropCam(photoCam, null);
            photoCam = null;
            if (u == null && thumb == null) return;
            final Uri fu = u; final Bitmap ft = thumb;
            new Thread(new Runnable() { public void run() {
                try { photo = "data:image/jpeg;base64," + encode(ft != null ? ft : decode(fu)); photoErr = null; }
                catch (Throwable e) { photo = null; photoErr = "Rasmni ochib boʻlmadi. Boshqa rasm tanlang yoki qayta suratga oling."; }
                runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript("window.bogbonPhoto&&bogbonPhoto()", null); }});
            }}).start();
        } else if (code == 12) {
            final String t = saveText; saveText = null;
            if (res != RESULT_OK || data == null || data.getData() == null) { saved(-1); return; }
            final Uri u = data.getData();
            new Thread(new Runnable() { public void run() {
                int ok = 0;
                if (t != null) try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(t.getBytes("UTF-8")); o.flush(); ok = 1; } catch (Exception e) { ok = 0; }
                saved(ok);
            }}).start();
        } else super.onActivityResult(code, res, data);
    }

    /* saqlash natijasi: 1 saqlandi, 0 xato, -1 bekor qilindi */
    private void saved(final int ok) {
        runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript("window.bogbonSaved&&bogbonSaved(" + ok + ")", null); }});
    }

    /* foydalanilmagan boʻsh kamera yozuvini galereyadan oʻchirish */
    private void dropCam(Uri cam, Uri used) {
        if (cam == null || cam.equals(used)) return;
        try { getContentResolver().delete(cam, null, null); } catch (Exception e) { }
    }

    /* AI uchun rasm tanlash: kamera + galereya (ilova ichida oʻqiladi, HEIC va katta rasmlar ham) */
    void openPhoto() {
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        pick.setType("image/*");
        Intent chooser = Intent.createChooser(pick, "Rasm: kamera yoki galereya");
        photoCam = null;
        try {
            Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (cam.resolveActivity(getPackageManager()) != null) {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Images.Media.DISPLAY_NAME, "bogbon_" + System.currentTimeMillis() + ".jpg");
                    cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                    photoCam = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                    if (photoCam != null) {
                        cam.putExtra(MediaStore.EXTRA_OUTPUT, photoCam);
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    }
                }
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
            }
        } catch (Exception e) { photoCam = null; }
        try { startActivityForResult(chooser, 10); }
        catch (Exception e) { dropCam(photoCam, null); photoCam = null; photoErr = "Kamera yoki galereya ochilmadi."; web.evaluateJavascript("window.bogbonPhoto&&bogbonPhoto()", null); }
    }

    private Bitmap decode(Uri u) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(u)) { BitmapFactory.decodeStream(in, null, o); }
        if (o.outWidth <= 0 || o.outHeight <= 0) throw new Exception("format");
        int ss = 1, max = Math.max(o.outWidth, o.outHeight);
        while (max / (ss * 2) >= 1280) ss *= 2;
        BitmapFactory.Options d = new BitmapFactory.Options();
        d.inSampleSize = ss;
        Bitmap bm;
        try (InputStream in = getContentResolver().openInputStream(u)) { bm = BitmapFactory.decodeStream(in, null, d); }
        if (bm == null) throw new Exception("decode");
        int rot = 0;
        try (InputStream in = getContentResolver().openInputStream(u)) {
            int or = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            rot = or == ExifInterface.ORIENTATION_ROTATE_90 ? 90 : or == ExifInterface.ORIENTATION_ROTATE_180 ? 180 : or == ExifInterface.ORIENTATION_ROTATE_270 ? 270 : 0;
        } catch (Exception e) { }
        float sc = Math.min(1f, 1024f / Math.max(bm.getWidth(), bm.getHeight()));
        if (rot != 0 || sc < 1f) {
            Matrix m = new Matrix(); m.postScale(sc, sc); if (rot != 0) m.postRotate(rot);
            Bitmap r = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true);
            if (r != bm) bm.recycle();
            bm = r;
        }
        return bm;
    }

    private static String encode(Bitmap bm) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bm.compress(Bitmap.CompressFormat.JPEG, 85, out);
        return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    /* ---------- eslatma ---------- */
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREF, MODE_PRIVATE); }

    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, Reminder.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.cancel(pi);
        if (!prefs(c).getBoolean("on", false)) return;
        int h = prefs(c).getInt("hour", 6);
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, h); t.set(Calendar.MINUTE, 0); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
        if (t.getTimeInMillis() <= System.currentTimeMillis()) t.add(Calendar.DAY_OF_YEAR, 1);
        am.setInexactRepeating(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), AlarmManager.INTERVAL_DAY, pi);
    }

    public static class Reminder extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent in) {
            String act = in.getAction();
            if (Intent.ACTION_BOOT_COMPLETED.equals(act) || "android.intent.action.MY_PACKAGE_REPLACED".equals(act)) { schedule(c); return; }
            SharedPreferences p = prefs(c);
            if (!p.getBoolean("on", false)) return;
            Calendar n = Calendar.getInstance();
            String key = String.format("%04d-%02d-%02d", n.get(Calendar.YEAR), n.get(Calendar.MONTH) + 1, n.get(Calendar.DAY_OF_MONTH));
            String title = null, body = null;
            try {
                JSONObject all = new JSONObject(p.getString("days", "{}"));
                JSONObject d = all.optJSONObject(key);
                if (d != null) { title = d.optString("t"); body = d.optString("b"); }
                else if (all.optJSONObject("_old") != null) { title = all.optJSONObject("_old").optString("t"); body = all.optJSONObject("_old").optString("b"); }
                else if (all.length() > 0) {
                    title = "Bogʻbon: bugungi ishlarni koʻring";
                    body = "Rejaga oid maʼlumot eskirdi. Ilovani oching: ob-havo va ish rejasi yangilanadi.";
                }
            } catch (Exception e) { }
            if (title == null) return;
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification.Builder nb;
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel("kun", "Kunlik ish rejasi", NotificationManager.IMPORTANCE_DEFAULT));
                nb = new Notification.Builder(c, "kun");
            } else nb = new Notification.Builder(c);
            Intent open = new Intent(c, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(c, 2, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            nb.setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle(title).setContentText(body)
              .setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(pi).setAutoCancel(true).setColor(0xFF2F6B2E);
            try { nm.notify(1, nb.build()); } catch (SecurityException e) { }
        }
    }

    /* JavaScript dan chaqiriladi (faqat ilova ichidagi oʻz fayllarimiz yuklanadi) */
    class Bridge {
        @JavascriptInterface
        public void setReminders(String json) {
            if (json != null && json.length() < 200000) prefs(MainActivity.this).edit().putString("days", json).apply();
        }
        @JavascriptInterface
        public String state() {
            SharedPreferences p = prefs(MainActivity.this);
            if (p.getBoolean("on", false)) {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) return "denied";
                return "on";
            }
            return p.getBoolean("denied", false) ? "denied" : "off";
        }
        @JavascriptInterface
        public void enable(int hour) {
            prefs(MainActivity.this).edit().putInt("hour", hour >= 0 && hour < 24 ? hour : 6).apply();
            runOnUiThread(new Runnable() { public void run() {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 9);
                } else {
                    prefs(MainActivity.this).edit().putBoolean("on", true).putBoolean("denied", false).apply();
                    schedule(MainActivity.this);
                }
            }});
        }
        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            runOnUiThread(new Runnable() { public void run() {
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                saveText = text;
                try { startActivityForResult(i, 12); } catch (Exception e) { saveText = null; saved(0); }
            }});
        }
        @JavascriptInterface
        public void pickPhoto() { runOnUiThread(new Runnable() { public void run() { openPhoto(); } }); }
        @JavascriptInterface
        public String takePhoto() { String p = photo; photo = null; return p == null ? "" : p; }
        @JavascriptInterface
        public String photoError() { String e = photoErr; photoErr = null; return e == null ? "" : e; }
        @JavascriptInterface
        public void disable() {
            prefs(MainActivity.this).edit().putBoolean("on", false).apply();
            schedule(MainActivity.this);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); if (photoCam != null) o.putString("photoCam", photoCam.toString()); }
    @Override
    protected void onPause() { web.onPause(); super.onPause(); }
    @Override
    protected void onResume() { super.onResume(); web.onResume(); schedule(this); }
    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
