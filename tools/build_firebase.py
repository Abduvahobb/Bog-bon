# tomorqam.web.app uchun yengil nusxa: docs/ -> fb/. Ogʻir fayllar (3D, ovoz, shrift) GitHub Pages'dan olinadi,
# shunda Firebase tekin limiti (oyiga 10 GB) tejaladi. Avval build_docs.py ishlagan boʻlsin.
import os, re, json, shutil, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D=ROOT+'/docs'; W=ROOT+'/fb'
CDN=sys.argv[1] if len(sys.argv)>1 else 'https://abduvahobb.github.io/Bog-bon/'
OG=lambda f: f in ('js/models.js','js/scene.js','og.png','taqdimot.pdf','.nojekyll','CREDITS.txt') or f.startswith(('ovoz/','fonts/'))
shutil.rmtree(W, ignore_errors=True)
for d,_,fs in os.walk(D):
    for f in fs:
        r=os.path.relpath(os.path.join(d,f),D)
        if not OG(r): os.makedirs(os.path.dirname(W+'/'+r) or W, exist_ok=True); shutil.copy(D+'/'+r, W+'/'+r)
ver=re.search("'([^']+)'", open(D+'/js/ver.js').read()).group(1)
h=open(W+'/index.html').read(); a='<script src="js/scene.js"></script>'; assert a in h
h=h.replace(a, f'<script src="{CDN}js/scene.js?v={ver}" crossorigin="anonymous"></script>').replace('<head>', f"<head>\n<script>window.BOGBON_CDN='{CDN}'</script>", 1)
from csp import qoy
open(W+'/index.html','w').write(qoy(h,CDN))
st=open(W+'/statistika.html').read(); open(W+'/statistika.html','w').write(qoy(st,CDN))
c=open(W+'/fonts.css').read(); open(W+'/fonts.css','w').write(c.replace('url(fonts/', f'url({CDN}fonts/'))
s=open(W+'/sw.js').read(); m=re.search(r'FILES = (\[.*?\]), CDN = \'\'', s, re.S); L=json.loads(m.group(1))
s=s.replace(m.group(0), 'FILES = '+json.dumps([CDN+f if OG(f) else f for f in L if f!='og.png'])+f", CDN = '{CDN}'"); open(W+'/sw.js','w').write(s)
print('fb/ tayyor', round(sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk(W) for f in fs)/1e6,2),'MB')
