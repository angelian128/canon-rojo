// Cañón Rojo · etapas 1 y 2: mapa, personaje, controles, recolección, hambre, fabricación y misiones. Dibujo 2D con sprites renderizados (vista de 40°).
'use strict';
{
const PPM=96, SQ=Math.sin(40*Math.PI/180), TAU=Math.PI*2, DIA=90, NOCHE=60, CICLO=DIA+NOCHE;
const $=i=>document.getElementById(i), cv=$('c'), g=cv.getContext('2d',{alpha:false});
const lerp=(a,b,t)=>a+(b-a)*t, lim=(v,a,b)=>v<a?a:v>b?b:v, liso=(a,b,v)=>{v=lim((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const calma=matchMedia('(prefers-reduced-motion: reduce)').matches;
const lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c};
const img={}; let W=1,H=1,E=1,dpr=1,M,mapaSombra;                       // E = pixeles de pantalla por pixel de sprite
let estado='carga', reloj=0, tDia=14, dia=1, sacude=0;
const cam={x:0,y:0};
const h={x:-.6,y:2.1,dir:6,an:'quieto',t:0,vx:0,vy:0,enf:0,sombra:0,paso:0,golpeo:false,ex:0,ey:1,estela:[],ene:100};
let J,fuegos=[],guia=null,corto=false,U=1;   // J = progreso del jugador; guia = objeto que señala la misión
const pref={son:1,tam:1,visto:0};try{Object.assign(pref,JSON.parse(localStorage.getItem('canonrojo.pref')||'{}'))}catch(_){}
const guardarPref=()=>{try{localStorage.setItem('canonrojo.pref',JSON.stringify(pref))}catch(_){}};
const nuevoJ=()=>({inv:{chatarra:0,piedra:0,tuna:0,cristal:0},tot:{chatarra:0,piedra:0,tuna:0,cristal:0},rotos:{},hechos:{},vida:100,hambre:68,arma:0,anda:0,esq:0,comidas:0,dia:1,tut:0,mi:0,base:0,cam:{},obra:[]});

/* ---------- pantalla ---------- */
function medir(){dpr=Math.min(devicePixelRatio||1,2);const w=cv.clientWidth||innerWidth,a=cv.clientHeight||innerHeight;W=Math.round(w*dpr);H=Math.round(a*dpr);if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
  corto=a<520;U=(corto?.82:1)*[.86,1,1.2][pref.tam];document.documentElement.style.setProperty('--u',U);document.body.classList.toggle('corto',corto);
  const e=Math.max(Math.min(w/8.4,a/10.4),29)*dpr/PPM; if(Math.abs(e-E)>1e-4){E=e;trozos.clear()} luz.width=Math.ceil(W/6);luz.height=Math.ceil(H/6)}

/* ---------- suelo: trozos con textura y sombras fijas ya pintadas ---------- */
const TR=512, trozos=new Map, luz=lienzo(1,1), gl=luz.getContext('2d'), tmp=lienzo(TR,TR), gt=tmp.getContext('2d'); let patA,patB,patM;
function trozo(i,j){
  const k=i+','+j; let c=trozos.get(k); if(c){trozos.delete(k);trozos.set(k,c);return c}
  c=lienzo(TR,TR); const q=c.getContext('2d',{alpha:false}), ox=i*TR, oy=j*TR, base=z=>z.setTransform(E,0,0,E,-ox,-oy), x0=ox/E,y0=oy/E,L=TR/E;
  base(q);q.fillStyle=patB;q.fillRect(x0,y0,L,L);
  gt.setTransform(1,0,0,1,0,0);gt.globalCompositeOperation='copy';gt.fillStyle='#000';gt.fillRect(0,0,TR,TR);base(gt);gt.globalCompositeOperation='source-over';gt.fillStyle=patA;gt.fillRect(x0,y0,L,L);
  gt.globalCompositeOperation='destination-in';gt.scale(11,11*SQ);gt.fillStyle=patM;gt.fillRect(x0/11,y0/11/SQ,L/11,L/11/SQ);
  q.setTransform(1,0,0,1,0,0);q.drawImage(tmp,0,0);
  // huellas de llantas
  base(q);q.lineCap='round';
  for(const u of M.huellas){for(const s of[-.6,.6]){const P=(x,y)=>[(x+s)*PPM,(y+s)*PPM*SQ];q.beginPath();q.moveTo(...P(u[0],u[1]));q.bezierCurveTo(...P(u[2],u[3]),...P(u[4],u[5]),...P(u[6],u[7]));
    q.setLineDash([]);q.strokeStyle='#5a26142e';q.lineWidth=17;q.stroke();q.strokeStyle='#ffcf9a26';q.lineWidth=2;q.save();q.translate(9,3);q.stroke();q.restore();q.strokeStyle='#3d180e26';q.lineWidth=12;q.lineCap='butt';q.setLineDash([3,6]);q.stroke()}}
  q.setLineDash([]);
  // sombras: primero juntas, luego una sola pasada (para que no se oscurezcan dos veces)
  gt.setTransform(1,0,0,1,0,0);gt.globalCompositeOperation='source-over';gt.clearRect(0,0,TR,TR);base(gt);
  for(const o of M.o){const s=HOJAS.est[o.t=='bandera'?'bandera_0':o.t],e=2*o.e,x=o.x*PPM-s[10]*e,y=o.y*PPM*SQ-s[11]*e;if(x>x0+L||y>y0+L||x+s[8]*e<x0||y+s[9]*e<y0)continue;gt.drawImage(img.est_s,s[6],s[7],s[8],s[9],x,y,s[8]*e,s[9]*e)}
  gt.setTransform(1,0,0,1,0,0);gt.globalCompositeOperation='source-in';gt.fillStyle='#35101c';gt.fillRect(0,0,TR,TR);
  q.setTransform(1,0,0,1,0,0);q.globalAlpha=.68;q.drawImage(tmp,0,0);
  trozos.set(k,c); if(trozos.size>44)trozos.delete(trozos.keys().next().value); return c;
}
// mapa pequeño de sombras: dice si el héroe está a la sombra
function hacerMapaSombra(){const N=8,R=62,c=lienzo(R*2*N,R*2*N*SQ),q=c.getContext('2d',{willReadFrequently:true}),f=N/PPM;q.translate(R*N,R*N*SQ);
  for(const o of M.o){const s=HOJAS.est[o.t=='bandera'?'bandera_0':o.t],e=2*o.e*f;q.drawImage(img.est_s,s[6],s[7],s[8],s[9],o.x*N-s[10]*e,o.y*N*SQ-s[11]*e,s[8]*e,s[9]*e)}
  const d=q.getImageData(0,0,c.width,c.height).data,w=c.width;mapaSombra=(x,y)=>{const i=((y+R)*N*SQ|0)*w+((x+R)*N|0);return(d[i*4+3]||0)/255}}

/* ---------- partículas ---------- */
const P=[]; const puff=(o)=>{if(P.length<260)P.push(Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,t:0,v:.6,r:.1,cr:0,c:'214,150,96',a:.5,k:0},o))};
const az=(a,b)=>a+Math.random()*(b-a);
const COL={roca:['178,92,48','120,52,28'],metal:['255,190,90','150,60,24'],planta:['96,128,58','150,160,84'],madera:['120,80,52','70,42,26'],goma:['40,34,32','70,58,52'],hueso:['226,200,158','190,160,118'],cristal:['90,235,225','190,255,250']};
function esquirlas(x,y,z,t){const c=COL[t];for(let i=0;i<13;i++){const a=az(0,TAU),v=az(.6,3);puff({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:az(1,4),g:11,v:az(.35,.75),r:az(.02,.055),c:c[i&1],a:1,k:1})}for(let i=0;i<4;i++)puff({x,y,z:z*.6,vx:az(-.7,.7),vy:az(-.4,.4),vz:az(.2,.6),v:.6,r:.12,cr:.5,a:.3})}

/* ---------- sonido (todo sintetizado) ---------- */
let ac,mast,ruido,gFuego,sonido=true;
function audio(){if(ac)return;try{ac=new(window.AudioContext||webkitAudioContext);mast=ac.createGain();mast.gain.value=sonido?.8:0;mast.connect(ac.destination);
  ruido=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const lazo=(f,q,v)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=ruido;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.value=v;s.connect(b);b.connect(a);a.connect(mast);s.start();return[b,a]};
  const[b,a]=lazo(320,.7,.10),l=ac.createOscillator(),lg=ac.createGain(),lh=ac.createGain();l.frequency.value=.09;lg.gain.value=150;lh.gain.value=.05;l.connect(lg);lg.connect(b.frequency);l.connect(lh);lh.connect(a.gain);l.start();
  gFuego=lazo(1300,.5,0)[1]}catch(e){ac=null}}
function golpeSon(f,dur,v,f2=f,tipo='bandpass'){if(!ac||!sonido)return;const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=ruido;b.type=tipo;b.Q.value=1.1;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+dur);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(b);b.connect(a);a.connect(mast);s.start(t,Math.random());s.stop(t+dur)}
function tono(f,dur,v,tp='triangle'){if(!ac||!sonido)return;const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.type=tp;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+dur);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(a);a.connect(mast);o.start(t);o.stop(t+dur)}

/* ---------- controles ---------- */
const joy={id:null,x:0,y:0,cx:0,cy:0}, tecla={}, el=$('joy'), pal=el.firstElementChild; let pideAtq=0,pideEsq=0,mantAtq=false;
function moverJoy(e){let dx=e.clientX-joy.cx,dy=e.clientY-joy.cy;const d=Math.hypot(dx,dy),m=54*U,c=62*U;if(d>m){joy.cx+=dx*(1-m/d);joy.cy+=dy*(1-m/d);dx*=m/d;dy*=m/d;el.style.left=joy.cx-c+'px';el.style.top=joy.cy-c+'px'}joy.x=dx/m;joy.y=dy/m;pal.style.transform=`translate(${dx}px,${dy}px)`}
cv.addEventListener('pointerdown',e=>{if(estado!='juego'||joy.id!=null||e.clientX>innerWidth*.6)return;joy.id=e.pointerId;joy.cx=e.clientX;joy.cy=e.clientY;el.classList.add('on');el.style.cssText=`left:${joy.cx-62*U}px;top:${joy.cy-62*U}px;bottom:auto`;try{cv.setPointerCapture(e.pointerId)}catch(_){}moverJoy(e)});
cv.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)moverJoy(e)});
const soltar=()=>{joy.id=null;joy.x=joy.y=0;el.classList.remove('on');el.style.cssText='';pal.style.transform=''};
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(e.pointerId===joy.id)soltar()});
const boton=(b,on,off)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');on()});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');off&&off()})};
boton($('batq'),()=>{pideAtq=.25;mantAtq=true},()=>mantAtq=false); boton($('besq'),()=>pideEsq=.2); boton($('bcom'),()=>comer()); $('bfab').onclick=()=>abrir('fab');
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(estado=='juego'){if(!e.repeat){if(k=='j'||k==' ')pideAtq=.25,mantAtq=true;if(k=='k'||k=='shift')pideEsq=.2;if(k=='escape'||k=='p')pausar();if(k=='e')comer();if(k=='f')abrir('fab');if(k=='m')abrir('mapa')}tecla[k]=1;if(k==' '||k.startsWith('arrow'))e.preventDefault()}else if(k=='escape'&&(estado=='pausa'||estado=='panel'))cerrar()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();tecla[k]=0;if(k=='j'||k==' ')mantAtq=false});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('.panel,#menu'))e.preventDefault()},{passive:false});

/* ---------- héroe ---------- */
const VEL=4.3, FPS={quieto:3.2,correr:13,atacar:17,esquivar:13}, CUADROS={quieto:4,correr:8,atacar:6,esquivar:5};
const dirDe=(x,y)=>(Math.round(Math.atan2(-y,x)/(TAU/8))+8)%8;
const pon=(a)=>{if(h.an!=a){h.an=a;h.t=0}};
function golpear(){const cx=h.x+h.ex*.95,cy=h.y+h.ey*.95;let hecho=false;const vis=new Set;
  for(const q of[...M.cercaDe(cx,cy),...M.cercaDe(h.x,h.y)]){const t=TIPOS[q.o.t].g;if(!t||vis.has(q.o))continue;const d=Math.hypot((cx-q.x)/(q.a+.75),(cy-q.y)/(q.b+.75));if(d<1){vis.add(q.o);q.o.m=1;danar(q.o);const l=Math.hypot(q.x-h.x,q.y-h.y)||1,u=Math.max(.35,l-q.a);esquirlas(h.x+(q.x-h.x)/l*u,h.y+(q.y-h.y)/l*u+.05,.75,t);if(!hecho){hecho=true;sacude=.16;if(t=='metal'||t=='cristal')tono(t=='metal'?az(420,520):az(1200,1500),.22,.16,'square');golpeSon(t=='roca'?700:1400,.12,.5,200)}}}}
function mover(dt){
  let ix=joy.x+((tecla.d||tecla.arrowright)?1:0)-((tecla.a||tecla.arrowleft)?1:0), iy=joy.y+((tecla.s||tecla.arrowdown)?1:0)-((tecla.w||tecla.arrowup)?1:0), m=Math.hypot(ix,iy); if(m>1){ix/=m;iy/=m;m=1} if(m<.16)ix=iy=m=0;
  // la pantalla está achatada: se corrige para que la diagonal se sienta igual que el pulgar
  let wx=ix, wy=iy/SQ; const n=Math.hypot(wx,wy); if(n){wx*=m/n;wy*=m/n}
  pideAtq-=dt;pideEsq-=dt;h.ene=Math.min(100,h.ene+dt*24);h.t+=dt;
  const libre=h.an!='atacar'&&h.an!='esquivar'; let c=h.t*FPS[h.an];
  if(pideEsq>0&&h.ene>=34&&h.an!='esquivar'){pideEsq=0;h.ene-=34;J.esq++;if(m){h.ex=wx/m;h.ey=wy/m}h.dir=dirDe(h.ex,h.ey);pon('esquivar');golpeSon(500,.28,.35,1500);for(let i=0;i<9;i++)puff({x:h.x+az(-.2,.2),y:h.y+az(-.15,.15),z:.1,vx:-h.ex*az(.4,2),vy:-h.ey*az(.4,2),vz:az(.2,.9),v:az(.4,.8),r:.13,cr:.6,a:.42})}
  else if(libre&&(pideAtq>0||mantAtq)){pideAtq=0;if(m){h.ex=wx/m;h.ey=wy/m;h.dir=dirDe(ix,iy)}apuntar(m);h.an='atacar';h.t=0;h.golpeo=false}
  c=h.t*FPS[h.an]; let vx=0,vy=0;
  if(h.an=='esquivar'){const v=11*(1-c/CUADROS.esquivar*.72);vx=h.ex*v;vy=h.ey*v;if((h.eT=(h.eT||0)-dt)<=0){h.eT=.045;h.estela.push({x:h.x,y:h.y,s:'esquivar_'+Math.min(4,c|0)+'_'+h.dir,t:.24})}if(c>=CUADROS.esquivar)pon('quieto')}
  else if(h.an=='atacar'){const v=c>1.4&&c<3?2.6:.25;vx=h.ex*v+wx*1.1;vy=h.ey*v+wy*1.1;if(!h.golpeo&&c>2){h.golpeo=true;golpeSon(900,.16,.42,2600);golpear()}if(c>=CUADROS.atacar)pon('quieto')}
  if(h.an=='quieto'||h.an=='correr'){if(m){vx=wx*VEL;vy=wy*VEL;h.ex=wx/m;h.ey=wy/m;h.dir=dirDe(ix,iy);pon('correr')}else pon('quieto')}
  if(h.an=='correr'){h.t+=dt*(m-1)*.6;const f=(h.t*FPS.correr/4+.35)|0;if(f!=h.paso){h.paso=f;golpeSon(az(240,330),.09,.20,120,'lowpass');for(let i=0;i<3;i++)puff({x:h.x-h.ex*.15+az(-.1,.1),y:h.y-h.ey*.15+az(-.05,.05),z:.04,vx:-h.ex*az(.1,.7),vy:-h.ey*az(.1,.7),vz:az(.15,.5),v:az(.35,.65),r:.07,cr:.35,a:.34})}}
  const x0=h.x,y0=h.y;h.x+=vx*dt;h.y+=vy*dt;M.empujar(h,.27);J.anda+=Math.hypot(h.x-x0,h.y-y0);
  h.sombra=lerp(h.sombra,mapaSombra(h.x,h.y),1-Math.exp(-dt*12));
  for(const e of h.estela)e.t-=dt;h.estela=h.estela.filter(e=>e.t>0);
}

/* ---------- cuadro ---------- */
const chispa=lienzo(64,64);{const q=chispa.getContext('2d'),d=q.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'#fff6c8');d.addColorStop(.25,'#ffb13d');d.addColorStop(.6,'#f0480e66');d.addColorStop(1,'#f0480e00');q.fillStyle=d;q.fillRect(0,0,64,64)}
let sombrio, X=0, Y=0, fuegoT=0;
const sx=x=>x*PPM*E-X, sy=(y,z=0)=>(y*SQ-z*.766)*PPM*E-Y;
function sprite(hoja,im,k,x,y,e,al=1){const s=HOJAS[hoja][k],f=e*E;if(al<1)g.globalAlpha=al;g.drawImage(im,s[0],s[1],s[2],s[3],Math.round(x-s[4]*f),Math.round(y-s[5]*f),s[2]*f,s[3]*f);if(al<1)g.globalAlpha=1}
// color de la luz según la hora
const CIELO=[[0,255,214,176],[9,255,246,234],[62,255,240,222],[80,255,190,138],[90,214,120,112],[100,92,74,132],[112,42,56,124],[138,42,56,124],[150,255,214,176]];
function ambiente(t){let i=0;while(i<CIELO.length-2&&t>CIELO[i+1][0])i++;const a=CIELO[i],b=CIELO[i+1],u=lim((t-a[0])/(b[0]-a[0]),0,1);return[1,2,3].map(n=>lerp(a[n],b[n],u))}
function dibujar(dt){
  X=Math.round(cam.x*PPM*E-W/2);Y=Math.round(cam.y*PPM*SQ*E-H*.5);
  if(sacude>0&&!calma){X+=az(-1,1)*sacude*34*dpr|0;Y+=az(-1,1)*sacude*34*dpr|0}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  for(let j=Math.floor(Y/TR);j<=(Y+H)/TR;j++)for(let i=Math.floor(X/TR);i<=(X+W)/TR;i++)g.drawImage(trozo(i,j),i*TR-X,j*TR-Y);
  BOT.sort((a,b)=>a.y-b.y);const am=ambiente(tDia), sol=1-liso(84,98,tDia)+liso(142,150,tDia);
  // sombra del héroe
  const kh=h.an+'_'+(h.t*FPS[h.an]|0)%CUADROS[h.an]+'_'+h.dir, s=HOJAS.her[kh], hx=sx(h.x), hy=sy(h.y);
  g.globalAlpha=.62*sol*(1-h.sombra);if(g.globalAlpha>.01)g.drawImage(img.her_s,s[6],s[7],s[8],s[9],hx-s[10]*2*E,hy-s[11]*2*E,s[8]*2*E,s[9]*2*E);
  g.globalAlpha=.35;g.fillStyle='#35101c';g.beginPath();g.ellipse(hx,hy,.27*PPM*E,.17*PPM*E,0,0,TAU);g.fill();g.globalAlpha=1;
  // objetos y héroe, de atrás hacia adelante
  let puesto=false, ib=0; const bot=y=>{while(ib<BOT.length&&BOT[ib].y<y)botin(BOT[ib++])}; const heroe=()=>{puesto=true;for(const e of h.estela)sprite('her',img.her,e.s,sx(e.x),sy(e.y),1,e.t*1.5);sprite('her',img.her,kh,hx,hy,1);const q=h.sombra*.5*sol;if(q>.02)sprite('her',sombrio,kh,hx,hy,1,q);if(h.an=='atacar')tajo(hx,hy)};
  for(const o of M.o){
    if(!puesto&&o.y>h.y){bot(h.y);heroe()}
    if(ib<BOT.length)bot(o.y);
    const k=o.t=='bandera'?'bandera_'+((reloj*9|0)%8):o.t, s=HOJAS.est[k], f=o.e*E, x=sx(o.x), y=sy(o.y), l=x-s[4]*f, t=y-s[5]*f;
    if(l>W||t>H||l+s[2]*f<0||t+s[3]*f<0)continue;
    // si tapa al héroe, se vuelve transparente
    const alto=s[5]*f, tapa=o.y>h.y&&alto>2.15*PPM*E&&hx>l+.1*s[2]*f-10&&hx<l+.9*s[2]*f+10&&hy>t+.02*alto&&hy-1.5*PPM*E<y;
    o.f=lerp(o.f,tapa?.42:1,1-Math.exp(-dt*9));
    let dx=0;if(o.m>0){o.m-=dt*4;dx=Math.sin(o.m*26)*o.m*3.5*dpr}
    sprite('est',img.est,k,x+dx,y,o.e,o.f>.985?1:o.f);
    if(o.t=='fogata')fuego(o,dt);
  }
  bot(1e9);if(!puesto)heroe();
  particulas(dt); nubes(am,sol); luces(am); letreros(dt);
}
function tajo(x,y){const c=h.t*FPS.atacar;if(c<1.6||c>4.2)return;const u=(c-1.6)/2.6,a=-h.dir*TAU/8,r=1.28*PPM*E,z=.95*.766*PPM*E;g.save();g.translate(x,y-z);g.scale(1,SQ);g.globalCompositeOperation='lighter';const f=a-1.5+u*3,i=Math.max(a-1.5,f-1.5);
  for(let n=0;n<5;n++){g.strokeStyle=`rgba(255,226,180,${.17*(1-u)})`;g.lineWidth=(3+n*5)*dpr;g.beginPath();g.arc(0,0,r-n*2.4*dpr,i+n*.16,f);g.stroke()}g.restore()}
function fuego(o,dt){const x=sx(o.x),y=sy(o.y);g.globalCompositeOperation='lighter';
  for(let i=0;i<16;i++){const p=(reloj*1.25+i*.618)%1,b=Math.sin(i*7.3)*.24*(1-p)+Math.sin(reloj*5+i)*.05,r=(.34*(1-p)+.05)*PPM*E*(.8+.2*Math.sin(i*3));g.globalAlpha=.55*(1-p)*Math.min(1,p*6);g.drawImage(chispa,x+b*PPM*E-r,y-(.12+p*.95)*PPM*E-r*1.25,r*2,r*2.5)}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  if((fuegoT-=dt)<0){fuegoT=.13;puff({x:o.x+az(-.1,.1),y:o.y+.01,z:.9,vx:az(.1,.35),vy:0,vz:az(.7,1.1),v:2,r:.12,cr:.32,c:'92,62,56',a:.17});if(Math.random()<.5)puff({x:o.x+az(-.2,.2),y:o.y+.02,z:.4,vx:az(-.3,.6),vy:0,vz:az(1,2.2),v:az(.6,1.4),r:.018,c:'255,190,90',a:1,k:1})}}
function particulas(dt){for(let i=P.length;i--;){const p=P[i];p.t+=dt;if(p.t>p.v){P.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=p.g*dt;if(p.z<0){p.z=0;p.vz*=-.35;p.vx*=.6;p.vy*=.6}const u=p.t/p.v,r=(p.r+p.cr*u)*PPM*E,x=sx(p.x),y=sy(p.y,p.z);if(x<-r||y<-r||x>W+r||y>H+r)continue;
  g.fillStyle=`rgba(${p.c},${p.a*(p.k?1-u*u:1-u)})`;g.beginPath();if(p.k)g.rect(x-r,y-r,r*2,r*1.6);else g.arc(x,y,r,0,TAU);g.fill()}}
// polvo en el aire
const mota=Array.from({length:34},()=>({x:Math.random(),y:Math.random(),v:az(.5,1.4),r:az(.5,1.7)}));
function nubes(am,sol){g.globalCompositeOperation='lighter';for(const m of mota){const w=W+80,a=H+80,x=((m.x*w+reloj*46*m.v*dpr-X*(.6+.4*m.v))%w+w)%w-40,y=((m.y*a+Math.sin(reloj*m.v+m.x*9)*14*dpr-Y*(.6+.4*m.v))%a+a)%a-40;g.fillStyle=`rgba(255,214,150,${.32*sol+.05})`;g.beginPath();g.ellipse(x,y,m.r*dpr*2.1,m.r*dpr,0,0,TAU);g.fill()}g.globalCompositeOperation='source-over'}
function foco(x,y,z,r,c,a){const px=sx(x)/6,py=sy(y,z)/6,R=r*PPM*E/6;if(px<-R||py<-R||px>luz.width+R||py>luz.height+R)return;const d=gl.createRadialGradient(px,py,0,px,py,R);d.addColorStop(0,`rgba(${c},${a})`);d.addColorStop(.35,`rgba(${c},${a*.5})`);d.addColorStop(1,`rgba(${c},0)`);gl.fillStyle=d;gl.beginPath();gl.arc(px,py,R,0,TAU);gl.fill()}
function luces(am){const osc=lim(1-(am[0]+am[1])/2/235,0,1);gl.globalCompositeOperation='source-over';gl.fillStyle=`rgb(${am.map(v=>v|0)})`;gl.fillRect(0,0,luz.width,luz.height);
  if(osc>.05){gl.globalCompositeOperation='lighter';const t=.93+.07*Math.sin(reloj*11)*Math.sin(reloj*7.3);for(const f of fuegos)foco(f.x,f.y,.4,6.6*t,'255,150,62',osc*1.15);foco(.25,-2.9,.3,2.4,'255,150,62',osc*.6);foco(h.x+h.ex*.5,h.y+h.ey*.5,.6,3.5,'255,196,132',osc*.72);for(const o of M.o)if(o.t=='cristal')foco(o.x,o.y,.4,2.1,'60,220,210',osc*.85)}
  g.globalCompositeOperation='multiply';g.imageSmoothingEnabled=true;g.drawImage(luz,0,0,W,H);g.globalCompositeOperation='source-over';
  if(osc>.05){g.globalCompositeOperation='lighter';for(const f of fuegos){const r=2.6*PPM*E,x=sx(f.x),y=sy(f.y,.4);if(!(x>-r&&x<W+r&&y>-r&&y<H+r))continue;g.globalAlpha=osc*.22;g.drawImage(chispa,x-r,y-r,r*2,r*2);g.globalAlpha=1}g.globalCompositeOperation='source-over'}
  $('bruma').style.opacity=1-osc}

/* ---------- supervivencia: botín, vida, hambre, fabricar ---------- */
const BOT=[], LET=[], ICO={};                                              // cosas en el suelo, letreros flotantes, íconos
const cerca=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const letrero=(txt,x,y,c='#ffe3bd')=>LET.push({txt,x,y,t:0,c});
function botin(b){const s=HOJAS.est['it_'+b.t],x=sx(b.x),y=sy(b.y,b.z),f=E*.82;g.globalAlpha=.4;g.fillStyle='#35101c';g.beginPath();g.ellipse(x,sy(b.y),.2*PPM*E,.1*PPM*E,0,0,TAU);g.fill();g.globalAlpha=1;
  g.drawImage(img.est,s[0],s[1],s[2],s[3],x-s[2]*f/2,y-s[3]*f*.85+Math.sin(reloj*5+b.f)*2*dpr,s[2]*f,s[3]*f)}
function soltarBotin(t,n,x,y){for(let i=0;i<n;i++){const a=az(0,TAU),v=az(1,2.2);BOT.push({t,x,y,z:.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:az(2.6,4),e:0,f:az(0,6)})}}
function moverBotin(dt){for(let i=BOT.length;i--;){const b=BOT[i];b.e+=dt;const d=cerca(b,h);
  if(b.e>.55&&d<2.3){const v=Math.min(14,4+b.e*7);b.x+=(h.x-b.x)/d*v*dt;b.y+=(h.y-b.y)/d*v*dt;b.z=lerp(b.z,.55,dt*8);if(d<.4){BOT.splice(i,1);sumar(b.t,1);letrero('+1 '+NOMBRE[b.t],h.x,h.y);tono(az(620,700),.12,.12)}}
  else{b.vz-=12*dt;b.z+=b.vz*dt;if(b.z<0){b.z=0;b.vz*=-.4;b.vx*=.4;b.vy*=.4}b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.z===0||b.e>.4)M.empujar(b,.15)}}}
function sumar(t,n){J.inv[t]+=n;J.tot[t]+=n;pintarCosas();const e=$('n_'+t).parentElement;e.classList.remove('salta');void e.offsetWidth;e.classList.add('salta')}
function pintarCosas(){for(const t in J.inv)$('n_'+t).textContent=J.inv[t];$('ntuna').textContent=J.inv.tuna;$('bcom').classList.toggle('vacio',!J.inv.tuna);$('bfab').classList.toggle('listo',RECETAS.some(r=>!(r.una&&J.arma)&&alcanza(r)&&r.id!='remedio'))}
// repinta el suelo donde cambió la sombra de un objeto
function repintar(o){mapaViejo=true;const s=HOJAS.est[o.t],e=2*o.e,x=(o.x*PPM-s[10]*e)*E,y=(o.y*PPM*SQ-s[11]*e)*E;for(const k of[...trozos.keys()]){const[i,j]=k.split(',').map(Number);if(x<(i+1)*TR&&y<(j+1)*TR&&x+s[8]*e*E>i*TR&&y+s[9]*e*E>j*TR)trozos.delete(k)}}
const util=o=>{const t=TIPOS[o.t];return t.hp&&!(t.veces&&o.v>=t.veces)};
// gira hacia lo rompible más cercano, para no tener que apuntar
function apuntar(m){let mej=null,md=1.55;for(const q of M.cercaDe(h.x,h.y)){if(!util(q.o)||TIPOS[q.o.t].obra)continue;const dx=q.x-h.x,dy=q.y-h.y,l=Math.hypot(dx,dy)||1,d=l-Math.min(q.a,q.b);if(m&&(dx*h.ex+dy*h.ey)/l<.35)continue;if(d<md){md=d;mej=[dx/l,dy/l]}}if(mej){h.ex=mej[0];h.ey=mej[1];h.dir=dirDe(h.ex,h.ey)}}
let avisoT=0;
function danar(o){const t=TIPOS[o.t];if(!util(o))return;if(t.arma&&!J.arma){if(reloj>avisoT){avisoT=reloj+2.5;aviso('Muy duro. Necesitas el machete reforzado.')}return}
  o.n+=J.arma?2:1;if(o.n<t.hp)return;o.n=0;J.rotos[o.t]=(J.rotos[o.t]||0)+1;const l=cerca(o,h)||1;soltarBotin(t.da[0],t.da[1],o.x+(h.x-o.x)/l*.5,o.y+(h.y-o.y)/l*.5);esquirlas(o.x,o.y+.1,.5,t.g);golpeSon(300,.3,.5,90,'lowpass');sacude=.2;
  if(t.veces){o.v++;J.cam[o.id]=['',o.v,dia];return}
  repintar(o);if(t.queda){M.cambiar(o,t.queda);J.cam[o.id]=[t.queda,0,dia];repintar(o)}else{M.quitar(o);if(o.id>=0)J.cam[o.id]=[0,0,dia];else J.obra=J.obra.filter(k=>k[1]!=o.x||k[2]!=o.y)}}
function comer(){if(estado!='juego')return;if(!J.inv.tuna){aviso('No tienes tunas. Golpea un nopal con frutas rojas.');return}J.inv.tuna--;J.comidas++;J.hambre=Math.min(100,J.hambre+26);J.vida=Math.min(100,J.vida+4);pintarCosas();letrero('Hambre +26',h.x,h.y,'#ffb347');golpeSon(1500,.08,.3,600);setTimeout(()=>golpeSon(1300,.08,.25,500),110)}
const alcanza=r=>Object.entries(r.c).every(([k,v])=>J.inv[k]>=v);
function fabricar(r){if(!alcanza(r)||(r.una&&J.arma))return;
  if(r.id=='fogata'||r.id=='muro'){const lado=Math.abs(h.ex)>Math.abs(h.ey)*1.2,t=r.id=='muro'&&lado?'muro_v':r.id;let sitio=null;
    for(const d of[1.35,1.7,2.1]){const x=h.x+h.ex*d,y=h.y+h.ey*d;if(TIPOS[t].c.every(c=>{const X=x+c[0],Y=y+c[1];return!M.cercaDe(X,Y).some(q=>Math.hypot((X-q.x)/(q.a+c[2]*.8),(Y-q.y)/(q.b+c[3]*.8))<1)&&Math.hypot((X-h.x)/(c[2]+.3),(Y-h.y)/(c[3]+.3))>1})){sitio=[x,y];break}}
    if(!sitio){aviso('No hay espacio frente a ti. Muévete un poco y prueba otra vez.');cerrar();return}
    const o=M.poner(t,...sitio);J.obra.push([t,...sitio]);repintar(o);if(t=='fogata')verFuegos();for(let i=0;i<8;i++)puff({x:o.x+az(-.8,.8),y:o.y+.2,z:.1,vx:az(-.6,.6),vz:az(.3,1),v:.7,r:.15,cr:.6,a:.45})}
  for(const k in r.c)J.inv[k]-=r.c[k]; if(r.id=='machete')J.arma=1; if(r.id=='remedio')J.vida=Math.min(100,J.vida+45);
  J.hechos[r.id]=(J.hechos[r.id]||0)+1;pintarCosas();cerrar();aviso({machete:'Machete reforzado listo',fogata:'Fogata encendida',muro:'Muro colocado',remedio:'Vida +45'}[r.id]);tono(330,.18,.2);setTimeout(()=>tono(500,.25,.2),120)}
const verFuegos=()=>fuegos=M.o.filter(o=>o.t=='fogata');
function vivir(dt){const junto=fuegos.some(f=>cerca(f,h)<4.2),noche=tDia>=DIA, seguro=J.tut<TUTORIAL.length;
  if(!seguro)J.hambre=Math.max(0,J.hambre-dt*(100/250)*(noche&&!junto?1.8:1));
  if(J.hambre<=0)J.vida-=dt*1.4;else if(junto&&J.hambre>35)J.vida=Math.min(100,J.vida+dt*2);
  if(J.vida<=0)morir()}
function amanecer(){dia++;J.dia=dia;for(const id in J.cam){const c=J.cam[id];if(c[0]=='nopal0'&&c[2]<dia-1){const o=M.porId[id];M.cambiar(o,'nopal');repintar(o);delete J.cam[id]}}aviso('Amanece. Día '+dia);guardar()}
function letreros(dt){g.textAlign='center';g.font=`600 ${15*dpr}px Barlow,sans-serif`;g.lineJoin='round';for(let i=LET.length;i--;){const l=LET[i];l.t+=dt;if(l.t>1.1){LET.splice(i,1);continue}g.globalAlpha=1-l.t/1.1;const x=sx(l.x),y=sy(l.y,2.1)-l.t*34*dpr-(LET.length-1-i)*3*dpr;g.lineWidth=4*dpr;g.strokeStyle='#2b0c14';g.strokeText(l.txt,x,y);g.fillStyle=l.c;g.fillText(l.txt,x,y)}g.globalAlpha=1;
  if(guia&&estado=='juego'){const s=HOJAS.est[guia.t],x=sx(guia.x),y=Math.max(sy(guia.y)-Math.min(s[5]*guia.e,2.6*PPM)*E,40*dpr)-(16+5*Math.sin(reloj*5))*dpr,q=11*dpr;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y-q);g.lineTo(x,y+q*.55);g.closePath();g.lineWidth=5*dpr;g.strokeStyle='#2b0c14';g.stroke();g.fillStyle='#ffd23f';g.fill()}}

/* ---------- misiones ---------- */
let mis=null,misT=0;
function actual(){if(J.tut<TUTORIAL.length)return TUTORIAL[J.tut];return MISIONES[J.mi]||encargo(J.mi-MISIONES.length)}
function ponerMision(){const tut=J.tut<TUTORIAL.length;mis=actual();misT=0;$('mision').className=tut?'tut':'';$('mt').textContent=tut?`Aprende a jugar ${J.tut+1} de ${TUTORIAL.length}`:'Misión '+(J.mi+1);$('mx').textContent=mis.txt;$('saltar').hidden=!tut;enfocar(mis.foco);misiones(1)}
function enfocar(id){for(const e of document.querySelectorAll('.foco'))e.classList.remove('foco');if(id)$(id).classList.add('foco')}
let guiaT=0;
function misiones(dt){if(!mis)return;
  if(misT){if(reloj>misT){ponerMision()}return}
  if((guiaT-=dt)<=0){guiaT=.35;guia=null;let md=1e9;if(mis.obj)for(const o of M.o)if(mis.obj.includes(o.t)&&(mis.visita||util(o))){const d=cerca(o,h);if(d<md){md=d;guia=o}}
    if(mis.foco=='bfab'){const r=RECETAS.find(r=>mis.n==null?0:mis.txt.includes(r.n.split(' ')[0].toLowerCase()))||null;const listo=r&&alcanza(r);if(listo)guia=null;else if(r&&guia){const falta=Object.keys(r.c).find(k=>J.inv[k]<r.c[k]);let m2=1e9;guia=null;for(const o of M.o){const t=TIPOS[o.t];if(util(o)&&!t.obra&&t.da[0]==falta&&(!t.arma||J.arma)){const d=cerca(o,h);if(d<m2){m2=d;guia=o}}}}enfocar(listo?'bfab':null)}}
  const v=mis.visita?(guia&&cerca(guia,h)<3.4?1:0):mis.n(J)-(mis.rel?J.base:0),p=lim(v,0,mis.meta);
  const d=guia?cerca(guia,h):0;$('mn').textContent=(mis.sinCuenta||mis.visita||mis.meta<2?'':`${p|0} de ${mis.meta}`);$('mflecha').hidden=!guia||d<5;if(guia){$('mflecha').firstElementChild.style.transform=`rotate(${Math.atan2(guia.x-h.x,-(guia.y-h.y)*SQ)}rad)`;fijar($('mdist'),'textContent',Math.round(d)+' m')}
  if(p>=mis.meta){const tut=J.tut<TUTORIAL.length,pr=mis.premio;if(tut)J.tut++;else J.mi++;J.base=0;if(pr)for(const k in pr)sumar(k,pr[k]);const sig=J.tut>=TUTORIAL.length&&!MISIONES[J.mi]?actual():null;if(sig)J.base=sig.n(J);
    $('mision').className='hecha';$('mt').textContent=tut&&J.tut==TUTORIAL.length?'Ya sabes jugar':'Listo';$('mx').textContent=pr?'Premio: '+Object.entries(pr).map(([k,n])=>n+' '+NOMBRE[k]+(n>1&&k!='chatarra'?(k=='cristal'?'es':'s'):'')).join(', '):'Muy bien';$('mn').textContent='';$('mflecha').hidden=true;$('saltar').hidden=true;guia=null;enfocar();misT=reloj+(pr?2:1.1);tono(520,.16,.18);setTimeout(()=>tono(780,.3,.18),130);guardar()}}
$('saltar').onclick=()=>{J.tut=TUTORIAL.length;ponerMision();guardar()};

/* ---------- mapa ---------- */
const MR=56, MP=5, CN=56, base=lienzo(MR*2*MP,MR*2*MP), niebla=lienzo(CN,CN), vis=new Uint8Array(CN*CN);   // radio en metros, pixeles por metro, casillas de 2 m
let mapaViejo=true,nieblaVieja=true;
const PUNTO={auto:['#23a39b',1.5],nopal:['#e23b4e',.8],chatarra:['#c9ced0',.85],barril:['#c9ced0',.7],cristal:['#5ff0e4',.95],huesos:['#fff3d6',1.4],cactus1:['#6f8a45',.6],cactus2:['#6f8a45',.55]};
function pintarBase(){mapaViejo=false;const q=base.getContext('2d');q.setTransform(1,0,0,1,0,0);q.fillStyle='#d99a5e';q.fillRect(0,0,base.width,base.height);q.setTransform(MP,0,0,MP,MR*MP,MR*MP);
  const bola=(x,y,a,b,c)=>{q.fillStyle=c;q.beginPath();q.ellipse(x,y,a,b,0,0,TAU);q.fill()};
  for(const o of M.o)if(/^(mesa|aguja|roca)/.test(o.t)){const c=TIPOS[o.t].c[0],e=o.e*1.12;if(o.t[0]=='r')bola(o.x,o.y,c[2]*e,c[3]*e,'#a9572c');else bola(o.x,o.y,c[2]*e,c[3]*e,'#7a2f17')}
  for(const o of M.o)if(/^(mesa|aguja)/.test(o.t)){const c=TIPOS[o.t].c[0];bola(o.x-.3,o.y-.4,c[2]*o.e*.72,c[3]*o.e*.7,'#a2461f')}
  for(const o of M.o){const p=PUNTO[o.t];if(p){bola(o.x,o.y,p[1]+.3,p[1]+.3,'#2b0c14');bola(o.x,o.y,p[1],p[1],p[0])}else if(TIPOS[o.t].obra){q.strokeStyle='#6b1d10';q.lineWidth=.7;q.beginPath();o.t=='muro'?(q.moveTo(o.x-1,o.y),q.lineTo(o.x+1,o.y)):(q.moveTo(o.x,o.y-1),q.lineTo(o.x,o.y+1));q.stroke()}}}
function revelar(){const i0=h.x/2+CN/2,j0=h.y/2+CN/2;for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(i*i+j*j<26){const a=i0+i|0,b=j0+j|0;if(a>=0&&b>=0&&a<CN&&b<CN&&!vis[b*CN+a]){vis[b*CN+a]=1;nieblaVieja=true}}}
function pintarNiebla(){nieblaVieja=false;const q=niebla.getContext('2d'),d=q.createImageData(CN,CN);for(let k=0;k<vis.length;k++){d.data[k*4]=58;d.data[k*4+1]=22;d.data[k*4+2]=26;d.data[k*4+3]=vis[k]?0:255}q.putImageData(d,0,0)}
const visAtexto=()=>{let s='';for(let k=0;k<vis.length;k+=4)s+=(vis[k]*8+vis[k+1]*4+vis[k+2]*2+vis[k+3]).toString(16);return s};
const textoAvis=s=>{vis.fill(0);if(s)for(let k=0;k<s.length;k++){const v=parseInt(s[k],16);for(let b=0;b<4;b++)vis[k*4+b]=v>>3-b&1}nieblaVieja=true;mapaViejo=true};
// cuánto se ha explorado de la zona donde se puede caminar
function explorado(){let a=0,b=0;for(let j=0;j<CN;j++)for(let i=0;i<CN;i++)if(Math.hypot(i+.5-CN/2,j+.5-CN/2)*2<RADIO-2){b++;a+=vis[j*CN+i]}return Math.round(a/b*100)}
// dibuja el mapa en un lienzo: centro (cx,cy) y radio r en metros
function pintarMapa(c,cx,cy,r,redondo){const t=Math.round(c.clientWidth*dpr);if(!t)return;if(c.width!=t)c.width=c.height=t;const q=c.getContext('2d'),e=t/2/r,X=x=>(x-cx)*e+t/2,Y=y=>(y-cy)*e+t/2,k=(redondo?1:1.25)*dpr;if(mapaViejo)pintarBase();if(nieblaVieja)pintarNiebla();
  q.fillStyle='#3a161a';q.fillRect(0,0,t,t);q.imageSmoothingEnabled=true;const l=MR*2*e;q.drawImage(base,X(-MR),Y(-MR),l,l);q.drawImage(niebla,X(-MR),Y(-MR),l,l);
  const borde=(x,y,m)=>{let a=X(x)-t/2,b=Y(y)-t/2;const z=redondo?Math.hypot(a,b):Math.max(Math.abs(a),Math.abs(b)),mx=t/2-m*k;if(z>mx){a*=mx/z;b*=mx/z}return[a+t/2,b+t/2]};
  for(const f of fuegos){const a=X(f.x),b=Y(f.y);q.fillStyle='#2b0c14';q.beginPath();q.arc(a,b,4.2*k,0,TAU);q.fill();q.fillStyle='#ff9a2e';q.beginPath();q.arc(a,b,3*k,0,TAU);q.fill()}
  {const[a,b]=borde(0,-3,11);q.lineJoin='round';q.beginPath();q.moveTo(a,b-7*k);q.lineTo(a+7.5*k,b+5*k);q.lineTo(a-7.5*k,b+5*k);q.closePath();q.lineWidth=3*k;q.strokeStyle='#2b0c14';q.stroke();q.fillStyle='#ffe3bd';q.fill();q.fillStyle='#2b0c14';q.beginPath();q.moveTo(a,b-1*k);q.lineTo(a+2.6*k,b+5*k);q.lineTo(a-2.6*k,b+5*k);q.fill()}
  if(guia){const[a,b]=borde(guia.x,guia.y,9);q.beginPath();for(let i=0;i<4;i++)q.lineTo(a+Math.cos(i*TAU/4)*6*k,b+Math.sin(i*TAU/4)*6*k);q.closePath();q.lineWidth=3*k;q.strokeStyle='#2b0c14';q.stroke();q.fillStyle='#ffd23f';q.fill()}
  q.save();q.translate(X(h.x),Y(h.y));q.rotate(Math.atan2(h.ex,-h.ey));q.beginPath();q.moveTo(0,-8*k);q.lineTo(6*k,6.5*k);q.lineTo(0,3*k);q.lineTo(-6*k,6.5*k);q.closePath();q.lineWidth=3*k;q.strokeStyle='#fff';q.stroke();q.fillStyle='#0f7d79';q.fill();q.restore()}
const mini=()=>pintarMapa($('cmini'),h.x,h.y,21,true);

/* ---------- interfaz ---------- */
let ultHud=0; const fijar=(e,k,v)=>{if(e[k]!==v)e[k]=v};
function hud(){const n=tDia>=DIA,p=n?(tDia-DIA)/NOCHE:tDia/DIA;$('arco').style.strokeDasharray=`${100-p*100} 200`;$('hud').classList.toggle('noche',n);fijar($('dia'),'textContent',(n?'Noche ':'Día ')+dia);
  $('bvida').style.width=J.vida+'%';$('bhambre').style.width=J.hambre+'%';$('izq').classList.toggle('peligro',J.vida<35);$('izq').classList.toggle('hambre',J.hambre<25);
  const d=Math.hypot(h.x,h.y);fijar($('dist'),'textContent',d<11?'':Math.round(d)+' m');revelar();mini()}
let avisoFin=0; function aviso(t){$('aviso').textContent=t;$('aviso').classList.add('ver');avisoFin=reloj+2.6}
const soltarTodo=()=>{soltar();mantAtq=false;for(const k in tecla)tecla[k]=0};
function menu(modo){estado=modo;soltarTodo();$('hud').hidden=true;$('fab').hidden=$('como').hidden=$('mapa').hidden=true;$('menu').hidden=false;$('menu').className=modo;$('bnuevo').hidden=modo=='fin'||(modo=='menu'&&!hayPartida)}
let hayPartida=false;
function pausar(){if(estado!='juego')return;menu('pausa');$('sub').textContent='Juego en pausa';$('jugar').textContent='Seguir';guardar();if(ac)ac.suspend()}
function morir(){J.vida=0;const d=dia;try{localStorage.removeItem('canonrojo.partida')}catch(_){}hayPartida=false;menu('fin');$('sub').textContent='El hambre te venció el día '+d+'. Junta tunas antes de alejarte del campamento.';$('jugar').textContent='Otra vez';tono(200,.9,.25)}
function seguir(){audio();if(ac)ac.resume();if(estado=='fin')nuevo(Math.random()*1e9|0);if(!pref.visto){abrir('como');return}estado='juego';hayPartida=true;$('menu').hidden=$('fab').hidden=$('como').hidden=$('mapa').hidden=true;$('hud').hidden=false;pintarCosas();hud()}
function abrir(q){if(q=='fab'||q=='mapa'){if(estado!='juego')return;if(q=='fab')pintarRecetas();else $('mexp').textContent='Has explorado '+explorado()+' %'}else $('menu').hidden=true;volver=estado;soltarTodo();estado='panel';$(q).hidden=false;if(q=='mapa')pintarMapa($('cgran'),0,0,MR-3,false)}
let volver='juego';
function cerrar(){if(estado=='panel'&&volver!='juego'&&pref.visto&&!primera){$('como').hidden=true;$('menu').hidden=false;estado=volver;return}primera=false;seguir()}
let primera=!pref.visto;
$('jugar').onclick=seguir;$('bpausa').onclick=pausar;$('bcomo').onclick=()=>abrir('como');$('cfab').onclick=$('cmapa').onclick=cerrar;$('mini').onclick=()=>abrir('mapa');$('entendido').onclick=()=>{pref.visto=1;guardarPref();cerrar()};
const verPref=()=>{$('bson').textContent='Sonido: '+(sonido?'sí':'no');$('btam').textContent='Botones: '+['chicos','medianos','grandes'][pref.tam]};sonido=!!pref.son;verPref();
$('bson').onclick=()=>{sonido=!sonido;pref.son=+sonido;guardarPref();verPref();if(mast)mast.gain.value=sonido?.8:0};
$('btam').onclick=()=>{pref.tam=(pref.tam+1)%3;guardarPref();verPref();medir()};
let seguro=0;$('bnuevo').onclick=()=>{if(performance.now()>seguro){seguro=performance.now()+3000;$('bnuevo').textContent='¿Borrar y empezar?';setTimeout(()=>$('bnuevo').textContent='Partida nueva',3000);return}seguro=0;$('bnuevo').textContent='Partida nueva';nuevo(Math.random()*1e9|0);seguir()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausar()});
function pintarRecetas(){$('recetas').replaceChildren(...RECETAS.map(r=>{const b=document.createElement('button'),ya=r.una&&J.arma,ok=alcanza(r)&&!ya;b.className='rec'+(ok?'':' no');b.disabled=!ok;
  const i=new Image;i.src=ICO[r.ic];i.alt='';const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),c=document.createElement('span');n.textContent=r.n;d.textContent=ya?'Ya lo tienes.':r.d;c.className='costo';
  if(!ya)for(const k in r.c){const e=document.createElement('i'),m=new Image;m.src=ICO['it_'+k];m.alt=NOMBRE[k];e.append(m,`${Math.min(J.inv[k],r.c[k])}/${r.c[k]}`);if(J.inv[k]<r.c[k])e.className='falta';c.append(e)}t.append(n,d,c);b.append(i,t);b.onclick=()=>fabricar(r);return b}))}

/* ---------- partida ---------- */
const foto=()=>({v:2,s:M.semilla,x:h.x,y:h.y,t:tDia,d:dia,J,vis:visAtexto()});
function guardar(){if(J.vida<=0)return;try{localStorage.setItem('canonrojo.partida',JSON.stringify(foto()))}catch(_){}}
function nuevo(sem,p){M=crearMundo(sem);J=nuevoJ();if(p){J=Object.assign(J,JSON.parse(JSON.stringify(p.J)));for(const id in J.cam){const o=M.porId[id],c=J.cam[id];if(!o)continue;if(c[0]===0)M.quitar(o);else if(c[0])M.cambiar(o,c[0]);else o.v=c[1]}for(const k of J.obra)M.poner(...k)}
  else if(pref.tutHecho)J.tut=TUTORIAL.length;
  trozos.clear();hacerMapaSombra();verFuegos();textoAvis(p&&p.vis);Object.assign(h,{x:p?p.x:-.6,y:p?p.y:2.1,dir:6,an:'quieto',t:0,ex:0,ey:1,ene:100,estela:[]});cam.x=h.x;cam.y=h.y;tDia=p?p.t:8;dia=p?p.d:1;P.length=BOT.length=LET.length=0;hayPartida=!!p;pintarCosas();ponerMision()}

let ant=0, guardaT=0;
function paso(dt){reloj+=dt;if(estado=='juego'){mover(dt);moverBotin(dt);const n0=tDia<DIA;tDia+=dt;if(n0&&tDia>=DIA)aviso('Cae la noche. Lejos del fuego te da hambre más rápido.');if(tDia>=CICLO){tDia-=CICLO;amanecer()}misiones(dt);if(J.tut>=TUTORIAL.length&&!pref.tutHecho){pref.tutHecho=1;guardarPref()}vivir(dt);if((guardaT+=dt)>6){guardaT=0;guardar()}if(avisoFin&&reloj>avisoFin){avisoFin=0;$('aviso').classList.remove('ver')}}
  const ax=estado=='menu'?.4:h.x+h.ex*.55, ay=estado=='menu'?-.2:h.y-.55+h.ey*.45, k=1-Math.exp(-dt*5);cam.x=lerp(cam.x,ax,k);cam.y=lerp(cam.y,ay,k);sacude=Math.max(0,sacude-dt)}
function cuadro(t){requestAnimationFrame(cuadro);const dt=lim((t-ant)/1000,.001,.05);ant=t;if(estado=='carga')return;const quieto=estado!='juego'&&estado!='menu';if(!quieto)paso(dt);dibujar(quieto?1e-4:dt);
  if(t-ultHud>100){ultHud=t;if(estado=='juego')hud();$('cd').style.strokeDasharray=`${h.ene} 200`;$('besq').classList.toggle('vacio',h.ene<34);if(gFuego)gFuego.gain.value=.10*lim(1-Math.min(...fuegos.map(f=>cerca(f,h)))/9,0,1)}}

/* ---------- arranque ---------- */
async function iniciar(previo){
  const tot=Object.values(PESOS).reduce((a,b)=>a+b,0);let van=0;
  await Promise.all(Object.keys(PESOS).map(async f=>{const i=new Image;i.src='img/'+f;await new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(Error(f))});try{await i.decode()}catch(_){}img[f.split('.')[0]]=i;van+=PESOS[f];$('carga').firstElementChild.style.width=van/tot*100+'%'}));
  const mm=lienzo(256,256),q=mm.getContext('2d');q.drawImage(img.mancha,0,0);const d=q.getImageData(0,0,256,256);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=d.data[i];d.data[i]=d.data[i+1]=d.data[i+2]=0}q.putImageData(d,0,0);
  patA=g.createPattern(img.arena,'repeat');patB=g.createPattern(img.barro,'repeat');patM=g.createPattern(mm,'repeat');
  // copia oscura del héroe, para cuando entra en la sombra
  sombrio=lienzo(img.her.width,img.her.height);const z=sombrio.getContext('2d');z.drawImage(img.her,0,0);z.globalCompositeOperation='source-in';z.fillStyle='#35101c';z.fillRect(0,0,sombrio.width,sombrio.height);
  for(const k of['it_chatarra','it_piedra','it_tuna','it_cristal','it_machete','it_remedio','fogata','muro']){const s=HOJAS.est[k],m=Math.max(s[2],s[3]),c=lienzo(m,m);c.getContext('2d').drawImage(img.est,s[0],s[1],s[2],s[3],(m-s[2])/2,(m-s[3])/2,s[2],s[3]);ICO[k]=c.toDataURL()}
  for(const i of document.querySelectorAll('img[data-i]'))i.src=ICO[i.dataset.i];
  medir();addEventListener('resize',medir);addEventListener('orientationchange',()=>setTimeout(medir,350));try{new ResizeObserver(medir).observe(cv)}catch(_){}
  if(!previo)try{previo=JSON.parse(localStorage.getItem('canonrojo.partida'))}catch(_){}
  if(previo?.v===2)try{nuevo(previo.s,previo)}catch(e){console.warn(e);nuevo(20261224)}else nuevo(20261224);
  if(hayPartida){$('jugar').textContent='Continuar';$('sub').textContent='Tu partida quedó en el día '+dia+'.'}
  $('carga').hidden=true;for(const i of['jugar','ops'])$(i).hidden=false;menu('menu');
  try{window.claude?.hot?.snapshot(()=>foto())}catch(_){}
}
// instalado como app: fuera de claude.ai, guarda el juego para usarlo sin internet y explica cómo ponerlo en pantalla completa
if(window===window.top&&/^https?:$/.test(location.protocol)&&!/claude/.test(location.hostname)){
  try{navigator.serviceWorker?.register('sw.js').catch(()=>{})}catch(_){}
  const app=navigator.standalone||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches,ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
  if(!app&&matchMedia('(pointer:coarse)').matches){$('instala').textContent=ios?'Para pantalla completa: toca Compartir, luego "Agregar a inicio", y ábrelo desde su ícono.':'Para pantalla completa: abre el menú del navegador y toca "Agregar a pantalla principal".';$('instala').hidden=false}
}
const arrancar=d=>iniciar(d&&d.v===2?d:null).catch(e=>{$('sub').textContent='No se pudo cargar una imagen. Revisa tu conexión y vuelve a abrir el juego.';console.error(e)});
requestAnimationFrame(cuadro);
window.claude?.hot?.ready?window.claude.hot.ready(arrancar):arrancar(window.claude?.hot?.data);
window.juego={h,cam,joy,ver:()=>({estado,tDia,dia,trozos:trozos.size,objetos:M.o.length,E}),hora:t=>tDia=t,get mundo(){return M},get J(){return J},mision:()=>mis&&mis.txt,guia:()=>guia,avanzar:n=>{while(n-->0&&estado=='juego')paso(1/60)}};
}
