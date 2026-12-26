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

# --- fauna chica, combate y radio ---
def T(d): return np.arange(int(d*R))/R
def junta(l,d):
    s=np.zeros(int(d*R))
    for t,x,v in l: i=int(t*R); k=min(len(x),len(s)-i); s[i:i+k]+=x[:k]*v
    return s
def graz(d,f0,f1,asp,seed=0):
    t=T(d); f=np.interp(t,[0,d*.25,d],[f0*.8,f0,f1])*(1+.06*np.sin(2*np.pi*63*t)); p=2*np.pi*np.cumsum(f)/R; x=sum(np.sin(k*p)*w for k,w in((1,.5),(2,1),(3,.8),(4,.5),(5,.35),(7,.2))); n=noise(len(t),900,5200)
    return np.tanh(1.8*(x*.5*(1+asp*np.sin(2*np.pi*112*t))+n*asp*.7))*np.interp(t,[0,.02,d*.7,d],[0,1,.8,0])
out('guacamaya',junta([(0,graz(.34,820,610,.55),1),(.42,graz(.42,900,560,.6),.9)],.95)); out('guacamaya1',junta([(0,graz(.28,760,690,.5),1),(.31,graz(.25,880,640,.6),.8),(.62,graz(.4,840,520,.6),.9)],1.1))
out('tucan',junta([(i*.42,graz(.19,430,470,.35),1-.08*i) for i in range(5)],2.2))
def aull(d,f):
    t=T(d); g=np.interp(t,[0,d*.2,d*.6,d],[f*.6,f,f*1.15,f*.55])*(1+.03*np.sin(2*np.pi*7*t)); p=2*np.pi*np.cumsum(g)/R; x=sum(np.sin(k*p)*np.exp(-((k*f-760)/520)**2) for k in range(1,14)); return np.tanh(1.5*(x+noise(len(t),350,1300)*.8))*np.interp(t,[0,.12*d,.75*d,d],[0,1,.85,0])
out('mono',junta([(0,aull(.34,250),.6),(.3,aull(1.5,190),1),(1.7,aull(.9,170),.7)],2.7)); out('mono1',junta([(i*.21,aull(.17,420+30*i),1) for i in range(5)],1.2))
out('rana',junta([(i*.17,np.sin(2*np.pi*(620+140*np.sin(2*np.pi*31*T(.11)))*T(.11))*np.hanning(len(T(.11))),1) for i in range(3)],.6))
def aleteo(n,p): return junta([(i*p,noise(int(.11*R),180,1900)*np.hanning(int(.11*R))**.7,1-.05*i) for i in range(n)],n*p+.2)
out('alas',aleteo(9,.085)); t=T(.7); out('chapoteo',noise(len(t),300,4200)*np.exp(-t*7)+.5*np.sin(2*np.pi*(180+260*t)*t)*np.exp(-t*9))
t=T(.32); out('aviso',(np.sin(2*np.pi*1480*t)+.6*np.sin(2*np.pi*2220*t))*np.exp(-t*13)*np.minimum(1,t*200)+noise(len(t),2500,9000)*np.exp(-t*30)*.5)
t=T(.8); out('perfecta',noise(len(t),200,3200)*np.interp(t,[0,.12,.8],[0,1,0])*.7+np.sin(2*np.pi*np.cumsum(np.interp(t,[0,.8],[1250,310]))/R)*np.exp(-t*4)*.6)
t=T(.5); out('tensa',noise(len(t),160,1300)*(.5+.5*np.sign(np.sin(2*np.pi*(26+60*t)*t)))*np.interp(t,[0,.1,.5],[0,1,0]))
t=T(.7); out('radio',noise(len(t),500,3600)*np.interp(t,[0,.03,.45,.7],[0,.8,.5,0])*.5+np.sin(2*np.pi*930*t)*((t<.09)|((t>.16)&(t<.25)))*.5)
