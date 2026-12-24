"""Video musiqasi: dutorga oʻxshash torli ohang va qush sayrashi, hammasi shu kodda yaratiladi (oʻz ishimiz). python musiqa.py out.wav soniya"""
import numpy as np, wave, sys
R=44100; T=float(sys.argv[2]); N=int(R*T); L=np.zeros(N+R*3); Rr=np.zeros(N+R*3); g=np.random.default_rng(4)
def pluck(f,t,d=2.2,v=.5,pan=0,br=.5):
    n=int(R/f); b=g.uniform(-1,1,n); b=np.convolve(b,[br,1-br],'same'); m=int(R*d); o=np.empty(m); 
    for i in range(0,m,n):
        k=min(n,m-i); o[i:i+k]=b[:k]; b=.4985*(b+np.roll(b,1))
    o*=np.minimum(1,np.arange(m)/60)*np.exp(-np.arange(m)/R*1.3)*v; s=int(t*R)
    if s<N: L[s:s+m]+=o[:len(L)-s]*(1-pan)*.7; Rr[s:s+m]+=o[:len(L)-s]*(1+pan)*.7
D=146.83; sc=[0,2,3,5,7,9,10,12,14,15,17]; hz=lambda k:D*2**(sc[k]/12); bt=.3
mel=[4,None,5,4,3,None,2,None, 3,4,5,None,7,None,5,None, 8,None,7,5,4,None,3,None, 2,3,4,None,0,None,None,None]
bas=[0,0,3,3,4,4,0,0]
for i in range(int(T/bt)):
    t=i*bt+g.uniform(-.006,.006); k=mel[i%32]
    if k is not None and (i>=8): pluck(hz(k)*2,t,1.8,.42,.25)
    if i%4==0: pluck(hz(bas[(i//4)%8])/1,t,2.6,.5,-.2,.35)
    if i%4 in(2,3): pluck(hz(bas[(i//4)%8])*1.4983,t,1.2,.2,-.1)
for t in g.uniform(.4,T-1,9):  # qushlar
    for j in range(g.integers(2,5)):
        m=int(R*.09); x=np.arange(m)/R; f=g.uniform(2700,3900); o=np.sin(2*np.pi*(f*x+1800*x*x*g.choice([-3,4])))*np.hanning(m)*.045; s=int((t+j*.13)*R); p=g.uniform(-.7,.7)
        L[s:s+m]+=o*(1-p); Rr[s:s+m]+=o*(1+p)
for d,a in((.031,.22),(.073,.16),(.127,.1)): k=int(d*R); L[k:]+=Rr[:-k]*a; Rr[k:]+=L[:-k]*a*.8
x=np.stack([L[:N],Rr[:N]],1); x/=abs(x).max()*1.25; f=np.ones(N); e=int(R*1.6); f[-e:]=np.linspace(1,0,e)**1.5; f[:2000]=np.linspace(0,1,2000); x*=f[:,None]
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes())
print('tepa',abs(x).max().round(2),'rms',np.sqrt((x**2).mean()).round(3))
