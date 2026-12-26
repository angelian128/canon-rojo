# Ambiente de selva hecho por código: aves e insectos de día, ranas y grillos de noche, agua y rugidos
import numpy as np, subprocess, sys
R=44100; rng=np.random.default_rng(8); D=sys.argv[1]
def noise(n,lo,hi):
    f=np.fft.rfft(rng.standard_normal(n)); q=np.fft.rfftfreq(n,1/R); f*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4); x=np.fft.irfft(f,n); return x/np.abs(x).max()
def out(n,x,q='5'):
    x=np.asarray(x); x=x/np.abs(x).max()*.8; (x*32767).astype('<i2').tofile('/tmp/claude-0/s/832132114620/scratchpad/x.raw')
    subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(R),'-ac',str(1 if x.ndim==1 else 2),'-i','/tmp/claude-0/s/832132114620/scratchpad/x.raw','-q:a',q,f'{D}/{n}.mp3'],check=True)
def put(s,x,t,pan,v):
    i=int(t*R)%len(s); k=(np.arange(len(x))+i)%len(s); s[k,0]+=x*v*np.sqrt(1-pan); s[k,1]+=x*v*np.sqrt(pan)
def chirp(f0,f1,d,w=0,wr=30,h=.25):
    t=np.arange(int(d*R))/R; f=np.linspace(f0,f1,len(t))+w*np.sin(2*np.pi*wr*t); p=2*np.pi*np.cumsum(f)/R; return (np.sin(p)+h*np.sin(2*p))*np.sin(np.pi*t/d)**.8
L=40; N=L*R
day=np.c_[noise(N,150,900),noise(N,150,900)]*.10+np.c_[noise(N,4500,8000),noise(N,4500,8000)]*(.045*(1+.5*np.sin(2*np.pi*np.arange(N)/N*6)))[:,None]
for _ in range(26):
    t=rng.uniform(0,L); f=rng.uniform(1800,4600); pan=rng.random(); v=rng.uniform(.03,.13); k=rng.integers(2,7); up=rng.uniform(.75,1.35); d=rng.uniform(.06,.22); g=rng.uniform(.1,.28); w=rng.choice([0,0,180,400])
    for i in range(k): put(day,chirp(f,f*up,d,w,rng.uniform(18,45)),t+i*g,pan,v*(1-.08*i))
for t in (7,23,33): # ave grande
    for i in range(3): put(day,chirp(720,1150,.38,30,12,.6),t+i*.55,rng.random(),.07)
night=np.c_[noise(N,120,600),noise(N,120,600)]*.09; tt=np.arange(N)/R
for f,r,pan,v in [(4300,17,.2,.05),(5100,23,.8,.04),(3700,12,.5,.045)]:
    x=np.sin(2*np.pi*f*tt)*np.clip(np.sin(2*np.pi*r*tt),0,1)*np.clip(np.sin(2*np.pi*np.round(.4*L)/L*tt+f),0,1)**.5; night[:,0]+=x*v*(1-pan); night[:,1]+=x*v*pan
for _ in range(34):
    t=rng.uniform(0,L); pan=rng.random(); f=rng.uniform(380,900)
    for i in range(rng.integers(1,4)): put(night,chirp(f,f*1.25,.13,60,45,.7),t+i*.24,pan,rng.uniform(.03,.10))
out('selva_dia',day); out('selva_noche',night)
n=12*R; w=np.c_[noise(n,250,2600),noise(n,250,2600)]; w*=(1+.25*np.sin(2*np.pi*np.arange(n)/n*5))[:,None]; out('agua',w)
def growl(d,f0,f1,rough):
    t=np.arange(int(d*R))/R; f=np.interp(t,[0,d*.3,d],[f0*.8,f0*1.15,f1]); p=2*np.pi*np.cumsum(f*(1+.05*np.interp(t,np.arange(0,d+.02,.02),rng.standard_normal(len(np.arange(0,d+.02,.02))))))/R
    x=sum(np.sin(k*p+k)/k**.75 for k in range(1,14)); n=noise(len(t),200,2200); a=np.interp(t,[0,.12*d,.6*d,d],[0,1,.8,0]); x=x/np.abs(x).max(); return np.tanh(2.2*(x*(1-rough)+n*rough*(1+x)))*a
out('grunido',growl(.9,95,70,.45)); out('grunido1',growl(1.2,80,55,.5)); out('rugido',growl(2.6,75,38,.42)); out('caiman',growl(1.3,48,34,.6))
def hum(d,f):
    t=np.arange(int(d*R))/R; return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*1.5*t)+.4*np.sin(2*np.pi*f*2.01*t))*np.interp(t,[0,.25,d],[0,1,0])
out('instinto',hum(1.6,110)+.3*np.pad(hum(1.0,880),(int(.1*R),int(.5*R)))[:int(1.6*R)])
