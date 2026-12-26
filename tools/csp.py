# Sahifaga Content-Security-Policy qoʻyadi: faqat oʻz skriptlarimiz va hash bilan tasdiqlangan inline skriptlar ishlaydi.
# `file:` Android ilova uchun (sahifa file:///android_asset/ dan ochiladi).
import base64, hashlib, re

ULANISH = ['https://www.meteo.uz', 'https://api.open-meteo.com', 'https://raw.githubusercontent.com', 'https://*.workers.dev', 'https://*.supabase.co']
META = re.compile(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?')

def qoy(h, cdn=''):
    h = META.sub('', h)
    ichki = [m for m in re.findall(r'<script>(.*?)</script>', h, re.S)]
    hs = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'" for s in ichki)
    c = (' ' + '/'.join(cdn.split('/')[:3])) if cdn else ''
    p = '; '.join([
        "default-src 'self' file:" + c,
        "script-src 'self' file:" + c + (' ' + hs if hs else ''),
        "style-src 'self' file: 'unsafe-inline'" + c,
        "img-src 'self' file: data: blob:" + c,
        "media-src 'self' file: data: blob:" + c,
        "font-src 'self' file: data:" + c,
        "connect-src 'self' file: data: blob:" + c + ' ' + ' '.join(ULANISH),
        "worker-src 'self' blob:",
        "object-src 'none'", "base-uri 'none'", "form-action 'self'"])
    a = '<meta charset="utf-8">\n'
    assert a in h
    return h.replace(a, a + f'<meta http-equiv="Content-Security-Policy" content="{p}">\n', 1)
