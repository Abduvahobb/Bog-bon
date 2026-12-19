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
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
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
    private String geoOrigin;
    private ValueCallback<Uri[]> fileCb;
    private Uri camUri;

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
            /* AI yordamchiga rasm: kamera yoki galereya */
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams fp) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb; camUri = null;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("image/*");
                Intent chooser = Intent.createChooser(pick, "Rasm");
                try {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Images.Media.DISPLAY_NAME, "bogbon_" + System.currentTimeMillis() + ".jpg");
                    cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                    if (Build.VERSION.SDK_INT >= 29) {
                        camUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                    }
                    if (camUri != null) {
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        cam.putExtra(MediaStore.EXTRA_OUTPUT, camUri);
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        if (cam.resolveActivity(getPackageManager()) != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                        else camUri = null;
                    }
                } catch (Exception e) { camUri = null; }
                try { startActivityForResult(chooser, 8); }
                catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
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
                else if (camUri != null) r = new Uri[]{camUri};
            } else if (camUri != null) {
                try { getContentResolver().delete(camUri, null, null); } catch (Exception e) { }
            }
            fileCb.onReceiveValue(r);
            fileCb = null;
        } else super.onActivityResult(code, res, data);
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
    protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
    @Override
    protected void onPause() { web.onPause(); super.onPause(); }
    @Override
    protected void onResume() { super.onResume(); web.onResume(); schedule(this); }
    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
