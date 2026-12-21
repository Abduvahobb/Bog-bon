#!/usr/bin/env python3
"""Assemble an unsigned APK without aapt: binary AndroidManifest.xml, a minimal
resources.arsc holding one mipmap icon, classes.dex and the game as assets."""
import struct, sys, os, zipfile
from PIL import Image, ImageDraw

PKG = os.environ.get('APP_ID', 'uz.example.game')
LABEL = os.environ.get('APP_NAME', 'My Game')
VCODE, VNAME = int(os.environ.get('APP_VCODE', '1')), os.environ.get('APP_VNAME', '1.0')
MIN_SDK, TARGET_SDK = 24, 34
ICON_ID = 0x7f010000

# ---------------- string pool (UTF-16) ----------------
def string_pool(strings):
    offs, data = [], b''
    for s in strings:
        offs.append(len(data))
        u = s.encode('utf-16-le')
        data += struct.pack('<H', len(s)) + u + b'\0\0'
    while len(data) % 4: data += b'\0'
    hdr = 28
    start = hdr + 4 * len(strings)
    size = start + len(data)
    return struct.pack('<HHIIIIII', 0x0001, hdr, size, len(strings), 0, 0, start, 0) + \
        b''.join(struct.pack('<I', o) for o in offs) + data

# ---------------- binary XML ----------------
NS = 'http://schemas.android.com/apk/res/android'
A = dict(theme=0x01010000, label=0x01010001, icon=0x01010002, name=0x01010003,
         exported=0x01010010, launchMode=0x0101001d, screenOrientation=0x0101001e,
         configChanges=0x0101001f, minSdkVersion=0x0101020c, versionCode=0x0101021b,
         versionName=0x0101021c, targetSdkVersion=0x01010270, hardwareAccelerated=0x010102d3)
T_REF, T_STR, T_DEC, T_HEX, T_BOOL = 0x01, 0x03, 0x10, 0x11, 0x12

def axml(tree):
    # collect attribute names with ids first (resource map), then the rest
    attr_names = []
    def walk(n):
        for (ns, k, t, v) in n[1]:
            if ns and k not in attr_names: attr_names.append(k)
        for c in n[2]: walk(c)
    walk(tree)
    attr_names.sort(key=lambda k: A[k])
    pool = list(attr_names)
    def idx(s):
        if s not in pool: pool.append(s)
        return pool.index(s)
    idx('android'); idx(NS)
    def walk2(n):
        idx(n[0])
        for (ns, k, t, v) in n[1]:
            idx(k)
            if t == T_STR: idx(v)
        for c in n[2]: walk2(c)
    walk2(tree)

    body = b''
    def node(n):
        nonlocal body
        name, attrs, kids = n
        def key(a):
            return (A.get(a[1], 0), a[1])
        attrs = sorted(attrs, key=key)
        ab = b''
        for (ns, k, t, v) in attrs:
            nsi = idx(NS) if ns else 0xffffffff
            if t == T_STR:
                raw = data = idx(v)
            else:
                raw = 0xffffffff
                data = (0xffffffff if v else 0) if t == T_BOOL else v
            ab += struct.pack('<IIIHBBI', nsi, idx(k), raw, 8, 0, t, data)
        ext = struct.pack('<IIHHHHHH', 0xffffffff, idx(name), 20, 20, len(attrs), 0, 0, 0) + ab
        body += struct.pack('<HHIII', 0x0102, 16, 16 + len(ext), 1, 0xffffffff) + ext
        for c in kids: node(c)
        body += struct.pack('<HHIIIII', 0x0103, 16, 24, 1, 0xffffffff, 0xffffffff, idx(name))
    body_ns = struct.pack('<HHIIIII', 0x0100, 16, 24, 1, 0xffffffff, idx('android'), idx(NS))
    node(tree)
    body_ne = struct.pack('<HHIIIII', 0x0101, 16, 24, 1, 0xffffffff, idx('android'), idx(NS))
    sp = string_pool(pool)
    rmap = struct.pack('<HHI', 0x0180, 8, 8 + 4 * len(attr_names)) + b''.join(struct.pack('<I', A[k]) for k in attr_names)
    content = sp + rmap + body_ns + body + body_ne
    return struct.pack('<HHI', 0x0003, 8, 8 + len(content)) + content

def E(name, attrs, kids=()):
    return (name, attrs, list(kids))
def a(k, t, v, ns=True): return (ns, k, t, v)

manifest = E('manifest', [a('versionCode', T_DEC, VCODE), a('versionName', T_STR, VNAME),
                          a('package', T_STR, PKG, ns=False)], [
    E('uses-sdk', [a('minSdkVersion', T_DEC, MIN_SDK), a('targetSdkVersion', T_DEC, TARGET_SDK)]),
    E('uses-permission', [a('name', T_STR, 'android.permission.INTERNET')]),
    E('uses-permission', [a('name', T_STR, 'android.permission.ACCESS_NETWORK_STATE')]),
    E('uses-permission', [a('name', T_STR, 'android.permission.ACCESS_COARSE_LOCATION')]),
    E('uses-permission', [a('name', T_STR, 'android.permission.POST_NOTIFICATIONS')]),
    E('uses-permission', [a('name', T_STR, 'android.permission.RECEIVE_BOOT_COMPLETED')]),
    E('uses-permission', [a('name', T_STR, 'android.permission.RECORD_AUDIO')]),
    E('uses-permission', [a('name', T_STR, 'android.permission.MODIFY_AUDIO_SETTINGS')]),
    E('application', [a('label', T_STR, LABEL), a('icon', T_REF, ICON_ID),
                      a('hardwareAccelerated', T_BOOL, True)], [
        E('activity', [a('name', T_STR, PKG + '.MainActivity'), a('exported', T_BOOL, True),
                       a('theme', T_REF, 0x01030006),  # Theme.NoTitleBar
                       a('screenOrientation', T_DEC, 1),  # portrait
                       a('launchMode', T_DEC, 2),  # singleTask
                       a('configChanges', T_HEX, 0x0db0),
                       a('hardwareAccelerated', T_BOOL, True)], [
            E('intent-filter', [], [
                E('action', [a('name', T_STR, 'android.intent.action.MAIN')]),
                E('category', [a('name', T_STR, 'android.intent.category.LAUNCHER')]),
            ])
        ]),
        # kunlik eslatma: soat 6 dagi signal, telefon qayta yonganda va ilova yangilanganda qayta rejalash
        E('receiver', [a('name', T_STR, PKG + '.MainActivity$Reminder'), a('exported', T_BOOL, False)], [
            E('intent-filter', [], [
                E('action', [a('name', T_STR, 'android.intent.action.BOOT_COMPLETED')]),
                E('action', [a('name', T_STR, 'android.intent.action.MY_PACKAGE_REPLACED')]),
            ])
        ])
    ])
])

# ---------------- resources.arsc ----------------
def arsc(icon_path):
    gpool = string_pool([icon_path])
    types = string_pool(['mipmap'])
    keys = string_pool(['ic_launcher'])
    spec = struct.pack('<HHIBBHI', 0x0202, 16, 16 + 4, 1, 0, 0, 1) + struct.pack('<I', 0)
    config = struct.pack('<I', 64) + b'\0' * 60
    entry = struct.pack('<HHI', 8, 0, 0) + struct.pack('<HBBI', 8, 0, T_STR, 0)
    thdr = 8 + 4 + 4 + 4 + len(config)
    entries_start = thdr + 4
    ttype = struct.pack('<HHIBBHII', 0x0201, thdr, entries_start + len(entry), 1, 0, 0, 1, entries_start) + config
    ttype += struct.pack('<I', 0) + entry
    phdr = 288
    name = PKG.encode('utf-16-le').ljust(256, b'\0')
    type_off = phdr
    key_off = phdr + len(types)
    pbody = types + keys + spec + ttype
    pkg = struct.pack('<HHII', 0x0200, phdr, phdr + len(pbody), 0x7f) + name + \
        struct.pack('<IIIII', type_off, 1, key_off, 1, 0) + pbody
    assert len(pkg) - len(pbody) == phdr
    content = gpool + pkg
    return struct.pack('<HHII', 0x0002, 12, 12 + len(content), 1) + content

# ---------------- icon ----------------
def icon(size=192):
    if os.environ.get('APP_ICON'):
        return Image.open(os.environ['APP_ICON']).convert('RGBA').resize((size, size), Image.LANCZOS)
    s = size * 4
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=s // 5, fill=(227, 36, 27, 255))
    W = (255, 255, 255, 255)
    u = s / 192
    # awning stripes
    d.rectangle([36 * u, 48 * u, 156 * u, 62 * u], fill=W)
    for i in range(6):
        x0 = 36 * u + i * 20 * u
        d.pieslice([x0, 52 * u, x0 + 20 * u, 76 * u], 0, 180, fill=W if i % 2 == 0 else (255, 210, 200, 255))
    # shop body
    d.rectangle([44 * u, 76 * u, 148 * u, 150 * u], fill=W)
    d.rectangle([58 * u, 92 * u, 92 * u, 150 * u], fill=(227, 36, 27, 255))      # door
    d.rectangle([102 * u, 92 * u, 136 * u, 122 * u], fill=(255, 196, 0, 255))    # window
    d.rectangle([30 * u, 150 * u, 162 * u, 158 * u], fill=W)
    return im.resize((size, size), Image.LANCZOS)

def stored(z, name, data):
    zi = zipfile.ZipInfo(name, (2024, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_STORED
    base = z.fp.tell() + 30 + len(name.encode())
    pad = (-(base + 4)) % 4
    zi.extra = struct.pack('<HH', 0xd935, pad) + b'\0' * pad
    z.writestr(zi, data)

def main(out, dex, game_dir, tmp):
    os.makedirs(tmp, exist_ok=True)
    ic = os.path.join(tmp, 'ic.png'); icon(192).save(ic, optimize=True)
    icon(512).save(os.path.join(tmp, 'ic512.png'))
    icon_path = 'res/mipmap/ic_launcher.png'
    with zipfile.ZipFile(out, 'w') as z:
        z.writestr(zipfile.ZipInfo('AndroidManifest.xml', (2024, 1, 1, 0, 0, 0)), axml(manifest), zipfile.ZIP_DEFLATED)
        stored(z, 'resources.arsc', arsc(icon_path))
        stored(z, icon_path, open(ic, 'rb').read())
        z.write(dex, 'classes.dex', zipfile.ZIP_DEFLATED)
        for root, _, files in os.walk(game_dir):
            for f in sorted(files):
                p = os.path.join(root, f)
                z.write(p, 'assets/' + os.path.relpath(p, game_dir).replace(os.sep, '/'), zipfile.ZIP_DEFLATED)
    print('unsigned apk', out, os.path.getsize(out))

if __name__ == '__main__':
    main(*sys.argv[1:5])
