#!/usr/bin/env bash
# Build a signed Android APK (WebView wrapper) from a static web game folder,
# WITHOUT the Android SDK (works when dl.google.com / maven.google.com are blocked).
# Usage: APP_ID=uz.my.game APP_NAME="My Game" [APP_VCODE=1 APP_VNAME=1.0] build_apk.sh <game_dir> <out.apk> [keystore.p12] [storepass]
# game_dir must contain index.html; all files must be local (no CDN) for offline play.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; TPL="$HERE"
GAME="$(cd "$1" && pwd)"; OUT="$2"; KS="${3:-}"; PASS="${4:-android123}"
: "${APP_ID:?set APP_ID}"; : "${APP_NAME:?set APP_NAME}"
W="$(mktemp -d)"; T="${APK_TOOLS:-$HOME/.cache/bogbon-apk}"; mkdir -p "$T"
# yuklangan asboblar oʻzgarmaganini sha256 bilan tekshiramiz: ular imzo kaliti yonida ishlaydi
dl(){ [ -s "$T/$1" ] || curl -sSLf --retry 6 --retry-all-errors --retry-delay 15 -o "$T/$1" "$2"
  echo "$3  $T/$1" | sha256sum -c --quiet - || { rm -f "$T/$1"; echo "$1: sha256 mos emas" >&2; exit 1; }; }
dl dx.jar      https://repo1.maven.org/maven2/com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar 1e4b645628e3bdb097b5331d669e177ef235a551582a8c646dbe36865e541907
dl apksig.jar  https://repo1.maven.org/maven2/com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar 9637078c0016244e4be0941836295365a7e2e5b164c59cb7885783c40460bfee
dl android.jar https://raw.githubusercontent.com/Sable/android-platforms/master/android-30/android.jar ffb9f6f7bb313642d8c4abf28566af829405e370ad9151e2258811a514b8bbb6
python3 -c "import PIL" 2>/dev/null || pip install -q pillow
PKGDIR="$W/src/$(echo "$APP_ID" | tr . /)"; mkdir -p "$PKGDIR" "$W/cls" "$W/signer"
sed "s/__PKG__/$APP_ID/" "$TPL/MainActivity.java" > "$PKGDIR/MainActivity.java"
javac --release 8 -nowarn -cp "$T/android.jar" -d "$W/cls" "$PKGDIR/MainActivity.java"
java -cp "$T/dx.jar" com.android.dx.command.Main --dex --min-sdk-version=21 --output="$W/classes.dex" "$W/cls"
python3 "$HERE/mkapk.py" "$W/unsigned.apk" "$W/classes.dex" "$GAME" "$W/out"
if [ -z "$KS" ]; then KS="$W/key.p12"; fi
[ -s "$KS" ] || keytool -genkeypair -keystore "$KS" -storetype PKCS12 -storepass "$PASS" -keypass "$PASS" \
  -alias dokon -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=$APP_NAME" >/dev/null 2>&1
javac -nowarn -cp "$T/apksig.jar" -d "$W/signer" "$HERE/Sign.java"
rm -f "$OUT"
java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED \
     --add-exports java.base/sun.security.util=ALL-UNNAMED -cp "$T/apksig.jar:$W/signer" Sign "$KS" "$PASS" "$W/unsigned.apk" "$OUT"
cp "$W/out/ic512.png" "$(dirname "$OUT")/icon-512.png" 2>/dev/null || true
echo "APK: $OUT  (keystore: $KS — keep it to publish updates)"
