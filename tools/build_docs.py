# GitHub Pages uchun docs/ ni yig'adi: python3 tools/build_docs.py (avval: npm install)
import os, re, shutil, subprocess, sys, base64, json
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC=ROOT+'/src'; NM=ROOT+'/node_modules'; T=NM+'/.cache'; os.makedirs(T, exist_ok=True)
W=ROOT+'/docs'
shutil.rmtree(W, ignore_errors=True); os.makedirs(W+'/js/vendor'); os.makedirs(W+'/fonts')
for f in os.listdir(SRC+'/js'):
    if f.endswith('.js') and f not in ('scene.js','vfx.js'): shutil.copy(f'{SRC}/js/{f}', f'{W}/js/{f}')
MD={f[:-4]:base64.b64encode(open(f'{SRC}/models/{f}','rb').read()).decode() for f in sorted(os.listdir(SRC+'/models')) if f.endswith('.glb')}
open(W+'/js/models.js','w').write('window.MODELS='+json.dumps(MD)+';\n')
open(W+'/.nojekyll','w').write('')
for f in ['gsap.min.js','ScrollTrigger.min.js','SplitText.min.js']: shutil.copy(f'{NM}/gsap/dist/{f}', f'{W}/js/vendor/{f}')
shutil.copy(f'{ROOT}/CREDITS.txt', W)
shutil.copytree(SRC+'/assets', W, dirs_exist_ok=True)

# 3D sahna: ES modul + top-level await -> bitta klassik IIFE skript
sc=open(f'{SRC}/js/scene.js').read()
lines=sc.split('\n'); imp=[l.replace("'./","'"+SRC+'/js/') for l in lines if l.startswith('import ')]; rest=[l for l in lines if not l.startswith('import ')]
entry=T+'/scene_entry.js'
open(entry,'w').write('\n'.join(imp)+'\n(async () => {\n'+'\n'.join(rest)+'\n})();\n')
subprocess.run([NM+'/.bin/esbuild', entry, '--bundle', '--format=iife', '--minify', '--target=es2019',
  '--alias:three/addons='+NM+'/three/examples/jsm', '--outfile='+W+'/js/scene.js'], check=True)

# shriftlar: lotin, lotin-kengaytma va kirill (kirill/rus tili uchun) (oʻ, gʻ belgisi U+02BB lotin to'plamida)
css=[]
for fam,folder,ws in [('Unbounded','unbounded',[500,700,800]),('Golos Text','golos-text',[400,500,600,700])]:
    for w in ws:
        for sub,rng in [('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'),
                        ('latin-ext','U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'),
                        ('cyrillic','U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),
                        ('cyrillic-ext','U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F')]:
            fn=f'{folder}-{sub}-{w}-normal.woff2'; p=f'{NM}/@fontsource/{folder}/files/{fn}'
            if os.path.exists(p):
                shutil.copy(p, f'{W}/fonts/{fn}')
                css.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{fn}) format('woff2');unicode-range:{rng}}}")
open(W+'/fonts.css','w').write('\n'.join(css))

from csp import qoy
h=open(f'{SRC}/index.html').read()
h=re.sub(r'<link rel="preconnect"[^>]*>\n','',h)
h=re.sub(r'<link href="https://fonts.googleapis.com[^>]*>','<link rel="stylesheet" href="fonts.css">',h)
h=re.sub(r'<script type="importmap">.*?</script>\n?','',h,flags=re.S)
h=h.replace('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/','js/vendor/')
h=h.replace('<script type="module" src="js/scene.js"></script>','<script src="js/scene.js"></script>')
h=h.replace('<script src="js/audio.js"></script>','<script>window.BOGBON_APP=true</script>\n<script src="js/audio.js"></script>')
assert 'cdn.jsdelivr' not in h and 'googleapis' not in h and 'type="module"' not in h
open(W+'/index.html','w').write(qoy(h))
st=open(f'{SRC}/statistika.html').read()
st=re.sub(r'<link rel="preconnect"[^>]*>\n','',st)
st=re.sub(r'<link href="https://fonts.googleapis.com[^>]*>','<link rel="stylesheet" href="fonts.css">',st)
assert 'googleapis' not in st
open(W+'/statistika.html','w').write(qoy(st))
# internetsiz ishlash (PWA): hamma fayllarni keshlaydigan service worker
import hashlib
fl=sorted(os.path.relpath(os.path.join(d,f),W) for d,_,fs in os.walk(W) for f in fs if not f.startswith('.') and f!='sw.js' and f not in ('CREDITS.txt','taqdimot.pdf'))
hv=hashlib.sha256(b''.join(open(os.path.join(W,f),'rb').read() for f in fl)).hexdigest()[:12]
import time
open(W+'/js/ver.js','w').write("window.BOGBON_VER='"+time.strftime('%d.%m')+'-'+hv[:4]+"';\n")
fl=sorted(set(fl+['js/ver.js']))
sw=open(ROOT+'/tools/sw.js').read().replace('__VER__',hv).replace('__FILES__',json.dumps(['./']+fl))
open(W+'/sw.js','w').write(sw)
tot=sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk(W) for f in fs)
print('www ready', round(tot/1e6,2),'MB')
