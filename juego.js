// Cañón Rojo · mundo abierto, controles, recolección, historia, monstruos, niveles, cofres, mejoras, jefes, faros y auto. Dibujo 2D con sprites renderizados (vista de 40°).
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
const nuevoJ=()=>({inv:{chatarra:0,piedra:0,tuna:0,cristal:0},tot:{chatarra:0,piedra:0,tuna:0,cristal:0},rotos:{},hechos:{},vida:100,hambre:68,arma:0,anda:0,esq:0,comidas:0,dia:1,tut:0,mi:0,base:null,cam:{},obra:[],hab:{},niv:1,xp:0,pend:0,raro:0,mon:0,mat:0,cofres:0,cambios:0,revive:0,causa:'',auto:{},tiene:{},jefes:{},armas:{},usa:'machete',zorro:0,cap:0,vio:{},faros:{},ult:'f_canon',radio:0,habla:{},notas:{},gens:{},llave:0,torre:0,fin:0,mats:{},maneja:0,carro:null,herida:{},caidas:0,dec:{},oido:{},cintas:{},hv:2});

// figuras con movimiento: cuántos cuadros y qué tan rápido
HOJAS.est.cinta=HOJAS.est.grabadora;
const ANI={bandera:[8,9],chayo:[4,2.6],chema:[4,2.2],luna:[4,3]},hojaDe=t=>HOJAS.est[ANI[t]?t+'_0':t];
const zonaH=()=>zonaDe(h.x,h.y).z;
// fuerza de los monstruos según el lugar. Donde ya estás muy fuerte, también crecen un poco
const fz=()=>{const k=zonaH(),z=ZONAS[k];return k=='canon'?1+lim((J.niv-1)/5,0,2.4)+Math.max(0,J.niv-13)/8:z.f+Math.max(0,J.niv-z.niv-3)/5};

/* ---------- pantalla ---------- */
// si el celular va lento baja la nitidez; si con eso no mejora (por ejemplo, en modo de ahorro), la regresa
// zm: qué tan cerca está la cámara. W y H son lo que se alcanza a ver; WR y HR, los pixeles reales
const ZMIN=.78;let zm=1,WR=1,HR=1,cabe=56;
let nitido=2,lentoT=0,lentoM=1/60,lentoA=0,prueba=0;
function cuidarFluidez(dt){if(dt>.2||nitido<=1.25&&!prueba||lentoA<0)return;lentoM=lerp(lentoM,dt,.04);lentoT+=dt;
  if(prueba){if(lentoT>5){if(lentoM>prueba*.88){nitido=lentoA;lentoA=-1}prueba=0;lentoT=0;if(lentoA<0)medir()}return}
  if(lentoM<.0245){lentoT=0;return}if(lentoT>4){prueba=lentoM;lentoT=0;lentoA=nitido;nitido=nitido>1.5?1.5:1.25;medir()}}
function medir(){dpr=Math.min(devicePixelRatio||1,nitido);const w=cv.clientWidth||pantalla.w,a=cv.clientHeight||pantalla.h;WR=W=Math.round(w*dpr);HR=H=Math.round(a*dpr);if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
  corto=a<520;U=(corto?.82:1)*[.86,1,1.2][pref.tam];document.documentElement.style.setProperty('--u',U);document.body.classList.toggle('corto',corto);
  const e=Math.max(Math.min(w/8.4,a/10.4),29)*dpr/PPM; if(Math.abs(e-E)>1e-4){E=e;trozos.clear();medios.clear()} luz.width=Math.ceil(W/6/ZMIN);luz.height=Math.ceil(H/6/ZMIN)}

/* ---------- suelo: trozos con textura y sombras fijas ya pintadas ---------- */
const TR=512, trozos=new Map, luz=lienzo(1,1), gl=luz.getContext('2d'), tmp=lienzo(TR,TR), gt=tmp.getContext('2d'); let patA,patB,patM;
// cada zona tiñe el suelo con su color
const tz=lienzo(18,18),gz=tz.getContext('2d');
function tenir(q,i,j){const D={},hex=c=>[1,3,5].map(n=>parseInt(c.substr(n,2),16));for(let b=0;b<18;b++)for(let a=0;a<18;a++){const u=zonaDe((i+(a-.5)/16)*TR/E/PPM,(j+(b-.5)/16)*TR/E/PPM/SQ);if(u.z=='canon')continue;(D[u.z]||(D[u.z]=new Float32Array(324)))[b*18+a]=liso(0,1,u.w)}
  const capa=(z,col,al,modo)=>{const d=gz.createImageData(18,18),c=hex(col);for(let k=0;k<324;k++){d.data.set(c,k*4);d.data[k*4+3]=D[z][k]*al*255}gz.putImageData(d,0,0);q.globalCompositeOperation=modo;q.imageSmoothingEnabled=true;q.drawImage(tz,-TR/16,-TR/16,TR*18/16,TR*18/16)};
  for(const z in D){if(z=='sur'){capa(z,'#b09a84',.8,'color');capa(z,'#8f8578',.85,'screen')}else{capa(z,ZONAS[z].k,z=='este'?.72:z=='norte'?.44:.5,'color');capa(z,z=='norte'?'#d8b8e8':z=='este'?'#c4c0c4':'#c2c4a0',.6,'multiply')}}q.globalCompositeOperation='source-over'}
// los trozos que aún no se ven se pintan por partes, una por cuadro, para que no haya tirones; si hacen falta ya, se terminan de golpe
const medios=new Map;
function trozo(i,j){const k=i+','+j;let c=trozos.get(k);if(c){trozos.delete(k);trozos.set(k,c);return c}const G=medios.get(k)||pintarTrozo(i,j,k);medios.delete(k);let r;while(!(r=G.next()).done);return r.value}
function adelantar(i,j){const k=i+','+j;let G=medios.get(k);if(!G){if(medios.size>3)medios.delete(medios.keys().next().value);medios.set(k,G=pintarTrozo(i,j,k))}if(G.next().done)medios.delete(k)}
function*pintarTrozo(i,j,k){
  const c=lienzo(TR,TR); const q=c.getContext('2d',{alpha:false}), ox=i*TR, oy=j*TR, base=z=>z.setTransform(E,0,0,E,-ox,-oy), x0=ox/E,y0=oy/E,L=TR/E;
  base(q);q.fillStyle=patB;q.fillRect(x0,y0,L,L);yield;
  gt.setTransform(1,0,0,1,0,0);gt.globalCompositeOperation='copy';gt.fillStyle='#000';gt.fillRect(0,0,TR,TR);base(gt);gt.globalCompositeOperation='source-over';gt.fillStyle=patA;gt.fillRect(x0,y0,L,L);
  gt.globalCompositeOperation='destination-in';gt.scale(11,11*SQ);gt.fillStyle=patM;gt.fillRect(x0/11,y0/11/SQ,L/11,L/11/SQ);
  q.setTransform(1,0,0,1,0,0);q.drawImage(tmp,0,0);yield;tenir(q,i,j);yield;
  // huellas de llantas
  base(q);q.lineCap='round';
  for(const u of M.huellas){for(const s of[-.6,.6]){const P=(x,y)=>[(x+s)*PPM,(y+s)*PPM*SQ];q.beginPath();q.moveTo(...P(u[0],u[1]));q.bezierCurveTo(...P(u[2],u[3]),...P(u[4],u[5]),...P(u[6],u[7]));
    q.setLineDash([]);q.strokeStyle='#5a26142e';q.lineWidth=17;q.stroke();q.strokeStyle='#ffcf9a26';q.lineWidth=2;q.save();q.translate(9,3);q.stroke();q.restore();q.strokeStyle='#3d180e26';q.lineWidth=12;q.lineCap='butt';q.setLineDash([3,6]);q.stroke()}}
  q.setLineDash([]);
  // sombras: primero juntas, luego una sola pasada (para que no se oscurezcan dos veces)
  gt.setTransform(1,0,0,1,0,0);gt.globalCompositeOperation='source-over';gt.clearRect(0,0,TR,TR);base(gt);
  for(let n=M.desde(y0/PPM/SQ-14),fin=M.desde((y0+L)/PPM/SQ+17);n<fin;n++){const o=M.o[n],s=hojaDe(o.t),e=2*o.e,x=o.x*PPM-s[10]*e,y=o.y*PPM*SQ-s[11]*e;if(x>x0+L||y>y0+L||x+s[8]*e<x0||y+s[9]*e<y0)continue;gt.drawImage(img.est_s,s[6],s[7],s[8],s[9],x,y,s[8]*e,s[9]*e)}
  gt.setTransform(1,0,0,1,0,0);gt.globalCompositeOperation='source-in';gt.fillStyle='#35101c';gt.fillRect(0,0,TR,TR);
  q.setTransform(1,0,0,1,0,0);q.globalAlpha=.68;q.drawImage(tmp,0,0);
  trozos.set(k,c); if(trozos.size>cabe)trozos.delete(trozos.keys().next().value); return c;
}
// mapa pequeño de sombras: dice si el héroe está a la sombra
function hacerMapaSombra(){const N=5,R=132,c=lienzo(R*2*N,R*2*N*SQ),q=c.getContext('2d',{willReadFrequently:true}),f=N/PPM;q.translate(R*N,R*N*SQ);
  for(const o of M.o){const s=hojaDe(o.t),e=2*o.e*f;q.drawImage(img.est_s,s[6],s[7],s[8],s[9],o.x*N-s[10]*e,o.y*N*SQ-s[11]*e,s[8]*e,s[9]*e)}
  const d=q.getImageData(0,0,c.width,c.height).data,w=c.width;mapaSombra=(x,y)=>{const i=((y+R)*N*SQ|0)*w+((x+R)*N|0);return(d[i*4+3]||0)/255}}

/* ---------- partículas ---------- */
const P=[]; const puff=(o)=>{if(P.length<260)P.push(Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,t:0,v:.6,r:.1,cr:0,c:'214,150,96',a:.5,k:0},o))};
const az=(a,b)=>a+Math.random()*(b-a);
const COL={roca:['178,92,48','120,52,28'],metal:['255,190,90','150,60,24'],planta:['96,128,58','150,160,84'],madera:['120,80,52','70,42,26'],goma:['40,34,32','70,58,52'],hueso:['226,200,158','190,160,118'],cristal:['90,235,225','190,255,250'],sal:['250,236,214','214,190,166']};
function esquirlas(x,y,z,t){const c=COL[t];for(let i=0;i<13;i++){const a=az(0,TAU),v=az(.6,3);puff({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:az(1,4),g:11,v:az(.35,.75),r:az(.02,.055),c:c[i&1],a:1,k:1})}for(let i=0;i<4;i++)puff({x,y,z:z*.6,vx:az(-.7,.7),vy:az(-.4,.4),vz:az(.2,.6),v:.6,r:.12,cr:.5,a:.3})}

/* ---------- sonido (todo sintetizado) ---------- */
let sonido=true,conMus=true;
// ruido de cada monstruo al prepararse, atacar y caer
const VOZM={slime:['baba_salta','baba_salta','baba_muere'],lobo:['lobo_grune','lobo_ataca','lobo_muere'],esqueleto:['hueso_tensa','arco','hueso_muere'],golem:['golem_alza','golem_golpe','golem_muere'],gusano:['gusano_cava','gusano_sale','gusano_muere'],escorpion:['reina_tensa','jefe_golpe','jefe_muere'],coloso:['coloso_tensa','jefe_golpe','jefe_muere']};
const sonMat=(t,rompe)=>(rompe&&/roca|metal|madera|planta|cristal/.test(t)?'rompe_':'')+(t=='sal'?(rompe?'rompe_cristal':'cristal'):t);

/* ---------- controles ---------- */
const joy={id:null,x:0,y:0,cx:0,cy:0}, tecla={}, el=$('joy'), pal=el.firstElementChild; let pideAtq=0,pideEsq=0,mantAtq=false;
function moverJoy(e){let dx=pantalla.x(e)-joy.cx,dy=pantalla.y(e)-joy.cy;const d=Math.hypot(dx,dy),m=54*U,c=62*U;if(d>m){joy.cx+=dx*(1-m/d);joy.cy+=dy*(1-m/d);dx*=m/d;dy*=m/d;el.style.left=joy.cx-c+'px';el.style.top=joy.cy-c+'px'}joy.x=dx/m;joy.y=dy/m;pal.style.transform=`translate(${dx}px,${dy}px)`}
cv.addEventListener('pointerdown',e=>{if(estado!='juego'||joy.id!=null||pantalla.x(e)>pantalla.w*.6)return;joy.id=e.pointerId;joy.cx=pantalla.x(e);joy.cy=pantalla.y(e);el.classList.add('on');el.style.cssText=`left:${joy.cx-62*U}px;top:${joy.cy-62*U}px;bottom:auto`;try{cv.setPointerCapture(e.pointerId)}catch(_){}moverJoy(e)});
cv.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)moverJoy(e)});
const soltar=()=>{joy.id=null;joy.x=joy.y=0;el.classList.remove('on');el.style.cssText='';pal.style.transform=''};
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{if(e.pointerId===joy.id)soltar()});
const boton=(b,on,off)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');on()});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');off&&off()})};
boton($('batq'),()=>{pideAtq=.25;mantAtq=true},()=>mantAtq=false); boton($('besq'),()=>pideEsq=.2); boton($('bcom'),()=>comer()); boton($('barma'),()=>otraArma()); $('bfab').onclick=()=>abrir('fab');
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(estado=='juego'){if(!e.repeat){if(k=='j'||k==' ')pideAtq=.25,mantAtq=true;if(k=='k'||k=='shift')pideEsq=.2;if(k=='escape'||k=='p')pausar();if(k=='e')comer();if(k=='q')otraArma();if(k=='f')abrir('fab');if(k=='m')abrir('mapa')}tecla[k]=1;if(k==' '||k.startsWith('arrow'))e.preventDefault()}else if(k=='escape'&&(estado=='pausa'||estado=='panel'))cerrar()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();tecla[k]=0;if(k=='j'||k==' ')mantAtq=false});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('.panel,#menu'))e.preventDefault()},{passive:false});

/* ---------- héroe ---------- */
const FPS={quieto:3.2,correr:13,atacar:17,esquivar:13}, CUADROS={quieto:4,correr:8,atacar:6,esquivar:5};
const dirDe=(x,y)=>(Math.round(Math.atan2(-y,x)/(TAU/8))+8)%8;
const pon=(a)=>{if(h.an!=a){h.an=a;h.t=0}};
const fpsH=()=>h.an=='atacar'?h.fa||17:FPS[h.an];
const armaH=()=>h.an=='atacar'&&h.mano?'machete':J.usa;      // con lanza o arco, las cosas se rompen con el machete
const tengoArmas=()=>['machete',...['lanza','martillo','arco'].filter(k=>J.armas[k])];
function otraArma(){if(estado!='juego'||h.an=='atacar'&&!h.golpeo)return;const l=tengoArmas();if(l.length<2)return;J.usa=l[(l.indexOf(J.usa)+1)%l.length];if(h.an=='atacar')pon('quieto');verArma();son('equipa')}
function verArma(){const l=tengoArmas(),b=$('batq'),m=J.usa=='machete',s=l[(l.indexOf(J.usa)+1)%l.length];b.firstElementChild.hidden=m;b.lastElementChild.style.display=m?'':'none';if(!m)b.firstElementChild.src=ICO['it_'+J.usa];$('barma').hidden=l.length<2;if(l.length>1){$('barma').firstElementChild.src=ICO['it_'+s];$('barma').setAttribute('aria-label','Cambiar a '+s)}}
function golpear(){const enMon=golpearMon();if(armaH()=='lanza'||armaH()=='arco')return;const cx=h.x+h.ex*.95,cy=h.y+h.ey*.95;let hecho=false;const vis=new Set;
  for(const q of[...M.cercaDe(cx,cy),...M.cercaDe(h.x,h.y)]){const t=TIPOS[q.o.t].g;if(!t||vis.has(q.o)||(enMon&&(TIPOS[q.o.t].obra||!TIPOS[q.o.t].hp)))continue;const d=Math.hypot((cx-q.x)/(q.a+.75),(cy-q.y)/(q.b+.75));if(d<1){vis.add(q.o);q.o.m=1;danar(q.o);const l=Math.hypot(q.x-h.x,q.y-h.y)||1,u=Math.max(.35,l-q.a);esquirlas(h.x+(q.x-h.x)/l*u,h.y+(q.y-h.y)/l*u+.05,.75,t);if(!hecho){hecho=true;sacude=.16;son(sonMat(t),q)}}}}
// lee el joystick y las teclas. La pantalla está achatada: se corrige para que la diagonal se sienta igual que el pulgar
function mover(dt){if(auto){manejar(dt);return}
  let ix=joy.x+((tecla.d||tecla.arrowright)?1:0)-((tecla.a||tecla.arrowleft)?1:0), iy=joy.y+((tecla.s||tecla.arrowdown)?1:0)-((tecla.w||tecla.arrowup)?1:0), m=Math.hypot(ix,iy); if(m>1){ix/=m;iy/=m;m=1} if(m<.16)ix=iy=m=0;
  // la pantalla está achatada: se corrige para que la diagonal se sienta igual que el pulgar
  let wx=ix, wy=iy/SQ; const n=Math.hypot(wx,wy); if(n){wx*=m/n;wy*=m/n}
  h.inv=Math.max(0,(h.inv||0)-dt);h.roja=Math.max(0,(h.roja||0)-dt);h.gira=Math.max(0,(h.gira||0)-dt);const cuesta=34*(1-.2*hab('agil')),VEL=4.3*(1+.08*hab('vel'))*(1+.04*fij('piernas'));pideAtq-=dt;pideEsq-=dt;h.ene=Math.min(100,h.ene+dt*24);h.t+=dt;
  const libre=h.an!='atacar'&&h.an!='esquivar'; let c=h.t*fpsH();
  if(pideEsq>0&&h.ene>=cuesta&&h.an!='esquivar'){pideEsq=0;h.ene-=cuesta;if(hab('puas')){if(TRA.length>3)TRA.shift();TRA.push({x:h.x,y:h.y,t:7,cd:0,da:poder()*.45*hab('puas')})}J.esq++;if(m){h.ex=wx/m;h.ey=wy/m}h.dir=dirDe(h.ex,h.ey);pon('esquivar');son('esquiva');for(let i=0;i<9;i++)puff({x:h.x+az(-.2,.2),y:h.y+az(-.15,.15),z:.1,vx:-h.ex*az(.4,2),vy:-h.ey*az(.4,2),vz:az(.2,.9),v:az(.4,.8),r:.13,cr:.6,a:.42})}
  else if(libre&&(pideAtq>0||mantAtq)){pideAtq=0;if(m){h.ex=wx/m;h.ey=wy/m;h.dir=dirDe(ix,iy)}apuntar(m);h.an='atacar';h.t=0;h.golpeo=false;h.fa=ARMAS[h.mano?'machete':J.usa].fps}
  c=h.t*fpsH(); let vx=0,vy=0;
  if(h.an=='esquivar'){const v=11*(1-c/CUADROS.esquivar*.72);vx=h.ex*v;vy=h.ey*v;if((h.eT=(h.eT||0)-dt)<=0){h.eT=.045;h.estela.push({x:h.x,y:h.y,s:'esquivar_'+Math.min(4,c|0)+'_'+h.dir,t:.24,h:ARMAS[J.usa].hoja})}if(c>=CUADROS.esquivar)pon('quieto')}
  else if(h.an=='atacar'){const w=armaH(),v=w=='arco'?0:c>1.4&&c<3?(w=='lanza'?3.4:2.6):.25,u=w=='arco'?2.1:1.1;vx=h.ex*v+wx*u;vy=h.ey*v+wy*u;if(!h.golpeo&&c>ARMAS[w].golpe){h.golpeo=true;son(w=='arco'?'arco':w=='martillo'?'mazo':'tajo',null,1,w=='lanza'?1.12:1);golpear()}if(c>=CUADROS.atacar)pon('quieto')}
  if(h.an=='quieto'||h.an=='correr'){if(m){vx=wx*VEL;vy=wy*VEL;h.ex=wx/m;h.ey=wy/m;h.dir=dirDe(ix,iy);pon('correr')}else pon('quieto')}
  if(h.an=='correr'){h.t+=dt*(m-1)*.6;const f=(h.t*FPS.correr/4+.35)|0;if(f!=h.paso){h.paso=f;son(zonaVista=='sur'?'paso_sal':'paso');for(let i=0;i<3;i++)puff({x:h.x-h.ex*.15+az(-.1,.1),y:h.y-h.ey*.15+az(-.05,.05),z:.04,vx:-h.ex*az(.1,.7),vy:-h.ey*az(.1,.7),vz:az(.15,.5),v:az(.35,.65),r:.07,cr:.35,a:.34})}}
  const x0=h.x,y0=h.y,vi=arenaI*(cubierto?0:1);h.x+=(vx+(h.kx||0)+VX*vi)*dt;h.y+=(vy+(h.ky||0)+VY*vi)*dt;{const f=Math.exp(-dt*10);h.kx=(h.kx||0)*f;h.ky=(h.ky||0)*f}if(h.an!='esquivar')for(const m of MON)if(toca(m)){const ax=h.x-m.x,ay=h.y-m.y,r=MT[m.t].r*.8+.2,d=Math.hypot(ax,ay);if(d<r&&d>1e-3){h.x+=ax/d*(r-d)*.6;h.y+=ay/d*(r-d)*.6}}M.empujar(h,.27);J.anda+=Math.hypot(h.x-x0,h.y-y0);
  h.sombra=lerp(h.sombra,mapaSombra(h.x,h.y),1-Math.exp(-dt*12));
  for(const e of h.estela)e.t-=dt;h.estela=h.estela.filter(e=>e.t>0);
}

/* ---------- cuadro ---------- */
const chispa=lienzo(64,64);{const q=chispa.getContext('2d'),d=q.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'#fff6c8');d.addColorStop(.25,'#ffb13d');d.addColorStop(.6,'#f0480e66');d.addColorStop(1,'#f0480e00');q.fillStyle=d;q.fillRect(0,0,64,64)}
let X=0, Y=0, fuegoT=0;
const sx=x=>x*PPM*E-X, sy=(y,z=0)=>(y*SQ-z*.766)*PPM*E-Y;
function sprite(hoja,im,k,x,y,e,al=1){const s=HOJAS[hoja][k],f=e*E;if(al<1)g.globalAlpha=al;g.drawImage(im,s[0],s[1],s[2],s[3],Math.round(x-s[4]*f),Math.round(y-s[5]*f),s[2]*f,s[3]*f);if(al<1)g.globalAlpha=1}
// silueta oscura del héroe, para cuando entra en la sombra
const silueta=lienzo(460,460),gsi=silueta.getContext('2d');
function oscuro(hoja,k,x,y,al){const s=HOJAS[hoja][k];gsi.globalCompositeOperation='copy';gsi.drawImage(img[hoja],s[0],s[1],s[2],s[3],0,0,s[2],s[3]);gsi.globalCompositeOperation='source-in';gsi.fillStyle='#35101c';gsi.fillRect(0,0,460,460);g.globalAlpha=al;g.drawImage(silueta,0,0,s[2],s[3],Math.round(x-s[4]*E),Math.round(y-s[5]*E),s[2]*E,s[3]*E);g.globalAlpha=1}
// color de la luz según la hora
const CIELO=[[0,255,214,176],[9,255,246,234],[62,255,240,222],[80,255,190,138],[90,214,120,112],[100,92,74,132],[112,42,56,124],[138,42,56,124],[150,255,214,176]];
function ambiente(t){let i=0;while(i<CIELO.length-2&&t>CIELO[i+1][0])i++;const a=CIELO[i],b=CIELO[i+1],u=lim((t-a[0])/(b[0]-a[0]),0,1);return[1,2,3].map(n=>lerp(a[n],b[n],u))}
function dibujar(dt){
  W=WR/zm;H=HR/zm;cabe=Math.max(56,(Math.ceil(W/TR)+3)*(Math.ceil(H/TR)+3)+4);X=Math.round(cam.x*PPM*E-W/2);Y=Math.round(cam.y*PPM*SQ*E-H*.5);
  if(sacude>0&&!calma){X+=az(-1,1)*sacude*34*dpr|0;Y+=az(-1,1)*sacude*34*dpr|0}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  for(let j=Math.floor(Y/TR);j<=(Y+H)/TR;j++)for(let i=Math.floor(X/TR);i<=(X+W)/TR;i++){const a=Math.round((i*TR-X)*zm),b=Math.round((j*TR-Y)*zm);g.drawImage(trozo(i,j),a,b,Math.round(((i+1)*TR-X)*zm)-a,Math.round(((j+1)*TR-Y)*zm)-b)}g.setTransform(zm,0,0,zm,0,0);
  DYN.length=0;DYN.push(...BOT,...MON,...TIR);if(Z&&!auto)DYN.push(Z);DYN.sort((a,b)=>a.y-b.y);enSuelo();const am=ambiente(tDia), sol=1-liso(84,98,tDia)+liso(142,150,tDia);
  // sombra del héroe
  if(auto){const s=HOJAS.est['carroh'+dirAuto()];g.globalAlpha=.6*sol;g.drawImage(img.est_s,s[6],s[7],s[8],s[9],sx(h.x)-s[10]*2*E,sy(h.y)-s[11]*2*E,s[8]*2*E,s[9]*2*E);g.globalAlpha=1}
  const hH=ARMAS[armaH()].hoja, kh=h.an+'_'+(h.t*fpsH()|0)%CUADROS[h.an]+'_'+h.dir, s=HOJAS[hH][kh], hx=sx(h.x), hy=sy(h.y);
  for(const m of MON)sombraMon(m,sol);sombraZorro(sol);
  g.globalAlpha=auto?0:.62*sol*(1-h.sombra);if(g.globalAlpha>.01)g.drawImage(img[hH+'_s'],s[6],s[7],s[8],s[9],hx-s[10]*2*E,hy-s[11]*2*E,s[8]*2*E,s[9]*2*E);
  g.globalAlpha=auto?0:.35;g.fillStyle='#35101c';g.beginPath();g.ellipse(hx,hy,.27*PPM*E,.17*PPM*E,0,0,TAU);g.fill();g.globalAlpha=1;
  // objetos y héroe, de atrás hacia adelante
  let puesto=false, ib=0; const bot=y=>{while(ib<DYN.length&&DYN[ib].y<y){const q=DYN[ib++];q.mt?monstruo(q):q.zo?zorro(q):q.vz===undefined?tiro(q):botin(q)}}; const heroe=()=>{puesto=true;if(auto){const k='carroh'+dirAuto(),b=Math.sin(reloj*(18+auto.v*3))*(.5+Math.min(1.6,auto.v*.16))*dpr;sprite('est',img.est,k,hx,hy+b,1);if(h.roja>0){g.globalCompositeOperation='lighter';sprite('est',img.est,k,hx,hy+b,1,h.roja*3);g.globalCompositeOperation='source-over'}return}for(const e of h.estela)sprite(e.h,img[e.h],e.s,sx(e.x),sy(e.y),1,e.t*1.5);sprite(hH,img[hH],kh,hx,hy,1,h.inv>0&&estado=='juego'&&!(h.roja>0)&&reloj*14%2<1?.55:1);if(h.roja>0){g.globalCompositeOperation='lighter';sprite(hH,img[hH],kh,hx,hy,1,h.roja*3);g.globalCompositeOperation='source-over'}const q=h.sombra*.5*sol;if(q>.02)oscuro(hH,kh,hx,hy,q);if(h.an=='atacar')tajo(hx,hy)};
  const ya=Y/(PPM*SQ*E),yb=(Y+H)/(PPM*SQ*E),i1=M.desde(yb+17);
  for(let n=M.desde(ya-2);n<i1;n++){const o=M.o[n];
    if(!puesto&&o.y>h.y){bot(h.y);heroe()}
    if(ib<DYN.length)bot(o.y);
    const an=ANI[o.t], k=an?o.t+'_'+((reloj*an[1]|0)%an[0]):o.t, s=HOJAS.est[k], f=o.e*E, x=sx(o.x), y=sy(o.y), l=x-s[4]*f, t=y-s[5]*f;
    if(l>W||t>H||l+s[2]*f<0||t+s[3]*f<0)continue;
    // si tapa al héroe, se vuelve transparente
    const alto=s[5]*f, tapa=o.y>h.y&&alto>(auto?1.5:2.15)*PPM*E&&hx>l+.1*s[2]*f-10&&hx<l+.9*s[2]*f+10&&hy>t+.02*alto&&hy-1.5*PPM*E<y;
    o.f=lerp(o.f,tapa?.42:1,1-Math.exp(-dt*9));
    let dx=0;if(o.m>0){o.m-=dt*4;dx=Math.sin(o.m*26)*o.m*3.5*dpr}
    sprite('est',img.est,k,x+dx,y,o.e,o.f>.985?1:o.f);
    if(o.t=='fogata')fuego(o,dt);
  }
  bot(1e9);if(!puesto)heroe();
  lluvia(); particulas(dt); nubes(am,sol); luces(am,ya,yb); pintarClima(); avisos(); pintarZonas(); letreros(dt);
  // prepara de a uno los trozos de suelo que están por aparecer
  if(estado=='juego')listo:for(let j=Math.floor(Y/TR)-1;j<=(Y+H)/TR+1;j++)for(let i=Math.floor(X/TR)-1;i<=(X+W)/TR+1;i++)if(!trozos.has(i+','+j)){adelantar(i,j);break listo}
}
function tajo(x,y){if(h.gira>0){const u=1-h.gira/.3,R=2.35*PPM*E*(.6+.4*u);g.globalCompositeOperation='lighter';for(let n=0;n<4;n++){g.strokeStyle=`rgba(255,170,90,${.3*(1-u)})`;g.lineWidth=(4+n*6)*dpr;g.beginPath();g.ellipse(x,y-.6*PPM*E,R,R*SQ,0,0,TAU);g.stroke()}g.globalCompositeOperation='source-over'}const c=h.t*fpsH(),w=armaH();
  if(w=='arco')return;
  if(w=='lanza'){if(c<1.8||c>4.4)return;const u=(c-1.8)/2.6,X0=h.x+h.ex*.9,Y0=h.y+h.ey*.9,L=2.1+u*.8;g.globalCompositeOperation='lighter';g.lineCap='round';for(let n=0;n<4;n++){g.strokeStyle=`rgba(255,226,180,${.2*(1-u)})`;g.lineWidth=(2+n*5)*dpr;g.beginPath();g.moveTo(sx(X0+h.ex*u),sy(Y0+h.ey*u,1));g.lineTo(sx(h.x+h.ex*L),sy(h.y+h.ey*L,.95));g.stroke()}g.globalCompositeOperation='source-over';return}
  if(w=='martillo'){if(c<3||c>5.6)return;const u=(c-3)/2.6,R=(.5+1.25*u)*PPM*E,cx=sx(h.x+h.ex*1.35),cy=sy(h.y+h.ey*1.35);g.globalCompositeOperation='lighter';for(let n=0;n<4;n++){g.strokeStyle=`rgba(255,190,110,${.24*(1-u)})`;g.lineWidth=(3+n*6)*dpr;g.beginPath();g.ellipse(cx,cy,R,R*SQ,0,0,TAU);g.stroke()}g.globalCompositeOperation='source-over';return}
  if(c<1.6||c>4.2)return;const u=(c-1.6)/2.6,a=-h.dir*TAU/8,r=1.28*PPM*E,z=.95*.766*PPM*E;g.save();g.translate(x,y-z);g.scale(1,SQ);g.globalCompositeOperation='lighter';const f=a-1.5+u*3,i=Math.max(a-1.5,f-1.5);
  for(let n=0;n<5;n++){g.strokeStyle=`rgba(255,226,180,${.17*(1-u)})`;g.lineWidth=(3+n*5)*dpr;g.beginPath();g.arc(0,0,r-n*2.4*dpr,i+n*.16,f);g.stroke()}g.restore()}
function fuego(o,dt){const x=sx(o.x),y=sy(o.y);g.globalCompositeOperation='lighter';
  for(let i=0;i<16;i++){const p=(reloj*1.25+i*.618)%1,b=Math.sin(i*7.3)*.24*(1-p)+Math.sin(reloj*5+i)*.05,r=(.34*(1-p)+.05)*PPM*E*(.8+.2*Math.sin(i*3));g.globalAlpha=.55*(1-p)*Math.min(1,p*6);g.drawImage(chispa,x+b*PPM*E-r,y-(.12+p*.95)*PPM*E-r*1.25,r*2,r*2.5)}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  if((fuegoT-=dt)<0){fuegoT=.13;puff({x:o.x+az(-.1,.1),y:o.y+.01,z:.9,vx:az(.1,.35),vy:0,vz:az(.7,1.1),v:2,r:.12,cr:.32,c:'92,62,56',a:.17});if(Math.random()<.5)puff({x:o.x+az(-.2,.2),y:o.y+.02,z:.4,vx:az(-.3,.6),vy:0,vz:az(1,2.2),v:az(.6,1.4),r:.018,c:'255,190,90',a:1,k:1})}}
function particulas(dt){for(let i=P.length;i--;){const p=P[i];p.t+=dt;if(p.t>p.v){P.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=p.g*dt;if(p.z<0){p.z=0;p.vz*=-.35;p.vx*=.6;p.vy*=.6}const u=p.t/p.v,r=(p.r+p.cr*u)*PPM*E,x=sx(p.x),y=sy(p.y,p.z);if(x<-r||y<-r||x>W+r||y>H+r)continue;
  g.fillStyle=`rgba(${p.c},${p.a*(p.k?1-u*u:1-u)})`;g.beginPath();if(p.k)g.rect(x-r,y-r,r*2,r*1.6);else g.arc(x,y,r,0,TAU);g.fill()}}
// polvo en el aire
const mota=Array.from({length:52},()=>({x:Math.random(),y:Math.random(),v:az(.5,1.4),r:az(.5,1.7)}));
function nubes(am,sol){g.globalCompositeOperation='lighter';for(const m of mota){const w=WR/ZMIN+80,a=HR/ZMIN+80,x=((m.x*w+reloj*46*m.v*dpr-X*(.6+.4*m.v))%w+w)%w-40,y=((m.y*a+Math.sin(reloj*m.v+m.x*9)*14*dpr-Y*(.6+.4*m.v))%a+a)%a-40;g.fillStyle=`rgba(255,214,150,${.32*sol+.05})`;g.beginPath();g.ellipse(x,y,m.r*dpr*2.1,m.r*dpr,0,0,TAU);g.fill()}g.globalCompositeOperation='source-over'}
function foco(x,y,z,r,c,a){const px=sx(x)/6,py=sy(y,z)/6,R=r*PPM*E/6;if(px<-R||py<-R||px>luz.width+R||py>luz.height+R)return;const d=gl.createRadialGradient(px,py,0,px,py,R);d.addColorStop(0,`rgba(${c},${a})`);d.addColorStop(.35,`rgba(${c},${a*.5})`);d.addColorStop(1,`rgba(${c},0)`);gl.fillStyle=d;gl.beginPath();gl.arc(px,py,R,0,TAU);gl.fill()}
// objetos que dan luz: [dx, dy, alto, radio, color, fuerza]
const LUZ={gen1:[.45,0,1.5,4,'70,235,220',1],altar:[0,0,1.4,5.5,'60,220,210',1],radio:[.2,.2,.9,1.6,'255,170,80',.8],choza:[-1,1.6,.9,3.4,'255,150,62',.95],garaje:[-.2,1.3,1.6,4,'255,170,80',.95],torre:[.9,1.5,1.3,4.5,'70,235,220',.8],nido:[0,.3,.3,3,'255,110,50',.8],grabadora:[.2,.2,.5,1.5,'255,90,60',.7],cinta:[.2,.2,.5,1.5,'255,90,60',.7],corazon0:[0,-.2,1.5,6,'255,70,40',1],corazon1:[0,-.2,1.5,6.5,'80,240,215',1],buggy2:[2.6,.6,.3,3,'255,220,150',.9]};
function luces(am,ya,yb){const osc=lim(1-(am[0]+am[1])/2/235,0,1);gl.globalCompositeOperation='source-over';gl.fillStyle=`rgb(${am.map(v=>v|0)})`;gl.fillRect(0,0,luz.width,luz.height);
  if(osc>.05){gl.globalCompositeOperation='lighter';const t=.93+.07*Math.sin(reloj*11)*Math.sin(reloj*7.3);for(const f of fuegos)if(f.t=='faro1'){foco(f.x,f.y,3.5,3.2,'255,190,90',osc);foco(f.x,f.y,.2,8.5*t,'255,166,72',osc*1.1)}else foco(f.x,f.y,.4,6.6*t,'255,150,62',osc*1.15);foco(.25,-2.9,.3,2.4,'255,150,62',osc*.6);if(auto){foco(h.x+h.ex*3.6,h.y+h.ey*3.6,.2,4.6,'255,228,170',osc*1.1);foco(h.x+h.ex*6.5,h.y+h.ey*6.5,.2,4.4,'255,228,170',osc*.8)}foco(h.x+h.ex*.5,h.y+h.ey*.5,.6,3.5,'255,206,150',osc*1.05);for(let n=M.desde(ya-6),fin=M.desde(yb+8);n<fin;n++){const o=M.o[n],u=LUZ[o.t];if(o.t=='cristal')foco(o.x,o.y,.4,2.1,'60,220,210',osc*.85);else if(u)foco(o.x+u[0],o.y+u[1],u[2],u[3],u[4],osc*u[5]);else if(o.t=='cofre_oro')foco(o.x,o.y,.4,2.2,'255,200,90',osc*.7)}for(const m of MON)if(toca(m))foco(m.x,m.y,MT[m.t].al*.6,MT[m.t].r+1,m.t=='golem'||m.t=='esqueleto'?'90,225,190':'255,120,110',osc*.55*monAlfa(m));for(const b of BOT)if(b.t=='xp')foco(b.x,b.y,.2,.8,'90,240,225',osc*.5)}
  g.globalCompositeOperation='multiply';g.imageSmoothingEnabled=true;g.drawImage(luz,0,0,luz.width*6,luz.height*6);g.globalCompositeOperation='source-over';
  if(osc>.05){g.globalCompositeOperation='lighter';for(const f of fuegos){const fa=f.t=='faro1',r=(fa?1.9:2.6)*PPM*E,x=sx(f.x),y=sy(f.y,fa?3.6:.4);if(!(x>-r&&x<W+r&&y>-r&&y<H+r))continue;g.globalAlpha=osc*(fa?.5:.22);g.drawImage(chispa,x-r,y-r,r*2,r*2);g.globalAlpha=1}g.globalCompositeOperation='source-over'}
  $('bruma').style.opacity=1-osc}

/* ---------- supervivencia: botín, vida, hambre, fabricar ---------- */
const BOT=[], LET=[], ICO={};                                              // cosas en el suelo, letreros flotantes, íconos
const cerca=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const letrero=(txt,x,y,c='#ffe3bd')=>LET.push({txt,x,y,t:0,c});
const sumado=(k,n,uno,varios,c='#ffe3bd')=>{const v=LET.find(l=>l.k==k&&l.t<.7);if(v){v.n+=n;v.txt='+'+v.n+' '+varios;v.x=h.x;v.y=h.y;v.t=Math.min(v.t,.15);return}LET.push({k,n,txt:'+'+n+' '+(n==1?uno:varios),x:h.x,y:h.y,t:0,c})};
function botin(b){if(b.t=='xp'||b.t=='moneda'){const x=sx(b.x),y=sy(b.y,b.z+.12),r=(b.t=='xp'?.10+.025*b.n:.15)*PPM*E;g.globalAlpha=.35;g.fillStyle='#35101c';g.beginPath();g.ellipse(x,sy(b.y),r,r*.55,0,0,TAU);g.fill();g.globalAlpha=1;g.lineWidth=2*dpr;g.strokeStyle=b.t=='xp'?'#0b4447':'#6b3a04';g.beginPath();if(b.t=='xp'){g.moveTo(x,y-r*1.35);g.lineTo(x+r,y);g.lineTo(x,y+r*1.35);g.lineTo(x-r,y)}else g.ellipse(x,y,r*Math.max(.25,Math.abs(Math.cos(reloj*4+b.f))),r,0,0,TAU);g.closePath();g.stroke();g.fillStyle=b.t=='xp'?'#5ff0e4':'#ffc52e';g.fill();g.fillStyle='#ffffffb0';g.beginPath();g.arc(x-r*.2,y-r*.35,r*.24,0,TAU);g.fill();return}
  const s=HOJAS.est['it_'+b.t],x=sx(b.x),y=sy(b.y,b.z),f=E*.82;g.globalAlpha=.4;g.fillStyle='#35101c';g.beginPath();g.ellipse(x,sy(b.y),.2*PPM*E,.1*PPM*E,0,0,TAU);g.fill();g.globalAlpha=1;
  g.drawImage(img.est,s[0],s[1],s[2],s[3],x-s[2]*f/2,y-s[3]*f*.85+Math.sin(reloj*5+b.f)*2*dpr,s[2]*f,s[3]*f)}
function soltarBotin(t,n,x,y,val=1){for(let i=0;i<n;i++){const a=az(0,TAU),v=az(1,2.2);BOT.push({t,x,y,z:.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:az(2.6,4),e:0,f:az(0,6),n:val})}if(BOT.length>150)BOT.splice(0,BOT.length-150)}
function moverBotin(dt){for(let i=BOT.length;i--;){const b=BOT[i];b.e+=dt;const d=cerca(b,h);
  if(b.e>.55&&d<(b.t=='xp'?3.4:2.3)){const v=Math.min(14,4+b.e*7);b.x+=(h.x-b.x)/d*v*dt;b.y+=(h.y-b.y)/d*v*dt;b.z=lerp(b.z,.55,dt*8);if(d<.4){BOT.splice(i,1);if(b.t=='xp'){ganarXp(b.n);son('xp')}else if(b.t=='moneda'){sumado('mon',ganarMon(1),'moneda','monedas','#ffd23f');son('moneda')}else{sumar(b.t,1);sumado(b.t,1,NOMBRE[b.t],PLURAL[b.t]);son('item_'+b.t)}}}
  else{b.vz-=12*dt;b.z+=b.vz*dt;if(b.z<0){b.z=0;b.vz*=-.4;b.vx*=.4;b.vy*=.4}b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.z===0||b.e>.4)M.empujar(b,.15)}}}
function sumar(t,n){J.inv[t]+=n;J.tot[t]+=n;pintarCosas();const e=$('n_'+t).parentElement;e.classList.remove('salta');void e.offsetWidth;e.classList.add('salta')}
function pintarCosas(){for(const t in J.inv)$('n_'+t).textContent=J.inv[t];$('n_mon').textContent=fijo.mon|0;$('ntuna').textContent=J.inv.tuna;$('bcom').classList.toggle('vacio',!J.inv.tuna);$('bfab').classList.toggle('listo',RECETAS.some(r=>!yaHecha(r)&&!falta1(r)&&alcanza(r)&&r.id!='remedio'&&r.id!='muro'));verArma()}
// repinta el suelo donde cambió la sombra de un objeto
function repintar(o){mapaViejo=true;medios.clear();const s=hojaDe(o.t),e=2*o.e,x=(o.x*PPM-s[10]*e)*E,y=(o.y*PPM*SQ-s[11]*e)*E;for(const k of[...trozos.keys()]){const[i,j]=k.split(',').map(Number);if(x<(i+1)*TR&&y<(j+1)*TR&&x+s[8]*e*E>i*TR&&y+s[9]*e*E>j*TR)trozos.delete(k)}}
const util=o=>{const t=TIPOS[o.t];return t.hp&&!(t.veces&&o.v>=t.veces)};
// gira hacia lo rompible más cercano, para no tener que apuntar
function apuntar(m){const A=ARMAS[J.usa],arco=J.usa=='arco';h.mano=false;let mej=null,md=A.mira;for(const q of MON){if(!toca(q))continue;const dx=q.x-h.x,dy=q.y-h.y,l=Math.hypot(dx,dy)||1,d=l-MT[q.t].r;if(m&&(dx*h.ex+dy*h.ey)/l<-.2)continue;if(d<md&&(!arco||M.recta(h.x,h.y,q.x,q.y))){md=d;mej=[dx/l,dy/l]}}const lej=mej&&arco&&md>5?mej:null;if(mej&&!lej){h.ex=mej[0];h.ey=mej[1];h.dir=dirDe(h.ex,h.ey*SQ);return}mej=null;md=1.55;for(const q of M.cercaDe(h.x,h.y)){if(!util(q.o)||TIPOS[q.o.t].obra)continue;const dx=q.x-h.x,dy=q.y-h.y,l=Math.hypot(dx,dy)||1,d=l-Math.min(q.a,q.b);if(m&&(dx*h.ex+dy*h.ey)/l<.35)continue;if(d<md){md=d;mej=[dx/l,dy/l]}}h.mano=!!mej&&(arco||J.usa=='lanza');if(!mej)mej=lej;if(mej){h.ex=mej[0];h.ey=mej[1];h.dir=dirDe(h.ex,h.ey*SQ)}}
let avisoT=0;
function danar(o){const t=TIPOS[o.t];if(!util(o))return;if(t.arma&&!J.arma){if(reloj>avisoT){avisoT=reloj+2.5;aviso('Muy duro. Necesitas el machete reforzado.')}return}
  o.n+=armaH()=='martillo'&&t.g!='planta'?5:J.arma?2:1;if(o.n<t.hp)return;o.n=0;if(!t.obra)ganarXp(1);if(t.cofre){abrirCofre(o);repintar(o);if(t.queda){M.cambiar(o,t.queda);if(o.id>=0)J.cam[o.id]=[t.queda,0,dia];else J.obra=J.obra.filter(k=>k[1]!=o.x||k[2]!=o.y)}else{M.quitar(o);if(o.id>=0)J.cam[o.id]=[0,0,dia];else J.obra=J.obra.filter(k=>k[1]!=o.x||k[2]!=o.y)}repintar(o);guardar();return}J.rotos[o.t]=(J.rotos[o.t]||0)+1;const l=cerca(o,h)||1;soltarBotin(t.da[0],t.da[1]*(!t.obra&&Math.random()<.25*hab('doble')?2:1),o.x+(h.x-o.x)/l*.5,o.y+(h.y-o.y)/l*.5);esquirlas(o.x,o.y+.1,.5,t.g);son(sonMat(t.g,1),o);sacude=.2;
  if(t.veces){o.v++;J.cam[o.id]=['',o.v,dia];return}
  repintar(o);if(t.queda){M.cambiar(o,t.queda);J.cam[o.id]=[t.queda,0,dia];repintar(o)}else{M.quitar(o);if(o.id>=0)J.cam[o.id]=[0,0,dia];else J.obra=J.obra.filter(k=>k[1]!=o.x||k[2]!=o.y)}}
function comer(){if(estado!='juego')return;if(!J.inv.tuna){son('no');aviso('No tienes tunas. Golpea un nopal con frutas rojas.');return}J.inv.tuna--;J.comidas++;J.hambre=Math.min(100,J.hambre+26);curar(4);pintarCosas();letrero('Hambre +26',h.x,h.y,'#ffb347');son('come');son('come',null,.8,1,.2)}
const yaHecha=r=>!!(r.una&&(r.arma?J.armas[r.id]:J.arma)), falta1=r=>r.arma&&!J.arma;   // las armas nuevas piden antes el machete reforzado
const alcanza=r=>Object.entries(r.c).every(([k,v])=>J.inv[k]>=v);
function fabricar(r){if(!alcanza(r)||yaHecha(r)||falta1(r))return;if(r.id=='remedio'&&J.vida>=vidaMax()-1){cerrar();aviso('Tu vida está llena. Guarda las tunas para después.');return}
  if(r.id=='fogata'||r.id=='muro'){const lado=Math.abs(h.ex)>Math.abs(h.ey)*1.2,t=r.id=='muro'&&lado?'muro_v':r.id;let sitio=null;
    for(const d of[1.35,1.7,2.1]){const x=h.x+h.ex*d,y=h.y+h.ey*d;if(TIPOS[t].c.every(c=>{const X=x+c[0],Y=y+c[1];return!M.cercaDe(X,Y).some(q=>Math.hypot((X-q.x)/(q.a+c[2]*.8),(Y-q.y)/(q.b+c[3]*.8))<1)&&Math.hypot((X-h.x)/(c[2]+.3),(Y-h.y)/(c[3]+.3))>1})){sitio=[x,y];break}}
    if(!sitio){aviso('No hay espacio frente a ti. Muévete un poco y prueba otra vez.');cerrar();return}
    const o=M.poner(t,...sitio);J.obra.push([t,...sitio]);repintar(o);if(t=='fogata')verFuegos();for(let i=0;i<8;i++)puff({x:o.x+az(-.8,.8),y:o.y+.2,z:.1,vx:az(-.6,.6),vz:az(.3,1),v:.7,r:.15,cr:.6,a:.45})}
  for(const k in r.c)J.inv[k]-=r.c[k]; if(r.id=='machete')J.arma=1;if(r.arma){J.armas[r.id]=1;J.usa=r.id} if(r.id=='remedio')curar(45);
  J.hechos[r.id]=(J.hechos[r.id]||0)+1;pintarCosas();cerrar();aviso({machete:'Machete reforzado listo',fogata:'Fogata encendida',muro:'Muro colocado',remedio:'Vida +45',lanza:'Lanza lista. Cambia de arma con el botón morado.',martillo:'Martillo listo. Cambia de arma con el botón morado.',arco:'Arco listo. Cambia de arma con el botón morado.'}[r.id]);son(r.id=='fogata'?'fuego_prende':r.id=='muro'?'muro':r.id=='remedio'?'come':'fabrica')}
const verFuegos=()=>fuegos=M.o.filter(o=>o.t=='fogata'||o.t=='faro1');
let hambreT=0;
function vivir(dt){const junto=fuegos.some(f=>cerca(f,h)<4.2),noche=tDia>=DIA, seguro=J.tut<TUTORIAL.length;
  if(!seguro)J.hambre=Math.max(0,J.hambre-dt*(100/250)*(noche&&!junto?1.5:1)*(1-.18*hab('panza'))*(1-.08*fij('panza')));
  if(J.hambre<25&&reloj>hambreT){hambreT=reloj+25;aviso(J.hambre<=0?'Te mueres de hambre y pierdes vida. Come una tuna.':J.inv.tuna?'Tienes hambre. Toca el botón de la tuna.':'Tienes hambre. Busca un nopal con frutas rojas.')}
  if(J.hambre<=0){J.vida-=dt*1.4;if(J.vida<=0)J.causa=''}else if(junto&&J.hambre>35)curar(dt*(MON.some(m=>m.vp>0&&m.est!='pasea'&&cerca(m,h)<8)?.6:2));if(hab('regen')&&J.vida>0)curar(dt*.55*hab('regen'));
  if(J.vida<=0){if(fij('otra')&&!J.revive){J.revive=1;J.vida=vidaMax()/2;h.inv=2.5;aviso('Segunda oportunidad');for(const m of MON){const l=cerca(m,h)||1;if(l<7){m.kx+=(m.x-h.x)/l*16;m.ky+=(m.y-h.y)/l*16}}}else morir()}}
function amanecer(){dia++;J.dia=dia;J.revive=0;crecer();if(J.dec.corazon=='reparar')brotar(0);for(const o of M.o.filter(o=>o.t=='cofre_a'&&o.id<0)){repintar(o);M.quitar(o)}const gana=ganarMon(6+Math.min(dia,12)*2);for(let i=0;i<60;i++){const a=az(0,TAU),q=az(2.4,4.6),x=Math.cos(a)*q,y=Math.sin(a)*q,c=M.celda(x,y);if(c<0||M.rejilla()[c]||Math.hypot(x-h.x,y-h.y)<1.3||J.obra.some(k=>k[0].startsWith('cofre')))continue;const o=M.poner('cofre',x,y);J.obra.push(['cofre',x,y]);repintar(o);break}aviso('Noche superada: +'+gana+' monedas. Hay un cofre en tu campamento.');son('f_amanece');guardar(1)}
// lo que se rompió vuelve a crecer con los días, lejos de tu vista; los cofres también, menos los dorados
function crecer(){for(const id in J.cam){const c=J.cam[id],o=M.porId[id],t=o&&TIPOS[o.t0];if(!t||!t.g||t.cofre==2||t.cofre==4||c[2]>dia-(t.cofre?6:2)||cerca(o,h)<22)continue;if(M.o.includes(o))repintar(o);M.renacer(o);repintar(o);delete J.cam[id]}}
function letreros(dt){const dz=dpr/zm;let pila=0;g.textAlign='center';g.lineJoin='round';for(let i=LET.length;i--;){const l=LET[i];l.t+=dt;if(l.t>1.1){LET.splice(i,1);continue}g.globalAlpha=1-l.t/1.1;g.font=`600 ${(l.f||15)*dz}px Barlow,sans-serif`;const x=sx(l.x),y=sy(l.y,l.z||2.1)-l.t*34*dz-(l.q?0:pila++*18*dz);g.lineWidth=4*dz;g.strokeStyle='#2b0c14';g.strokeText(l.txt,x,y);g.fillStyle=l.c;g.fillText(l.txt,x,y)}g.globalAlpha=1;
  if(guia&&!guia.zo&&estado=='juego'&&sx(guia.x)>0&&sx(guia.x)<W&&sy(guia.y)>70*dz&&sy(guia.y)<H+40*dz){const x=sx(guia.x),y=Math.max(guia.mt?sy(guia.y,MT[guia.t].al+.35):sy(guia.y)-Math.min(hojaDe(guia.t)[5]*guia.e,3.4*PPM)*E,84*dz)-(16+5*Math.sin(reloj*5))*dz,q=11*dz;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y-q);g.lineTo(x,y+q*.55);g.closePath();g.lineWidth=5*dz;g.strokeStyle='#2b0c14';g.stroke();g.fillStyle='#ffd23f';g.fill()}
  if(refu&&arenaI>.1&&!cubierto){const x=sx(refu.x),y=sy(refu.y,1.5)-(12+5*Math.sin(reloj*5))*dz,q=11*dz;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y-q);g.lineTo(x,y+q*.55);g.closePath();g.lineWidth=5*dz;g.strokeStyle='#2b0c14';g.stroke();g.fillStyle='#8fe08a';g.fill()}}

/* ---------- historia y misiones ---------- */
let mis=null,misT=0;const enTut=()=>J.tut<TUTORIAL.length,cap=()=>CAPS[J.cap];
const actual=()=>enTut()?TUTORIAL[J.tut]:cap()?cap().m[J.mi]:encargo(J.mi,J);
function ponerMision(){const tut=enTut(),c=cap();mis=actual();misT=0;rutaDe=null;ponerGente();if(mis.rel&&J.base==null)J.base=mis.n(J)||0;
  $('mision').className=tut?'tut':'';$('mt').textContent=tut?`Aprende a jugar ${J.tut+1} de ${TUTORIAL.length}`:c?`Capítulo ${J.cap+1} · ${J.mi+1} de ${c.m.length}`:'Encargo '+(J.mi+1);$('mx').textContent=mis.txt;$('saltar').hidden=!tut;enfocar(mis.foco);misiones(1);if(estado=='juego')contar()}
// lo que se platica al empezar una misión, una sola vez
function contar(){if(!J.vio.ini){J.vio.ini=1;charlar(INICIO);return}if(enTut())return;if(J.fin&&!J.dec.corazon&&!J.vio.cor){J.vio.cor=1;charlar([['luna','Pulga, el Corazón sigue latiendo junto a la torre del sur. Cuando puedas, ve. Hay que decidir qué hacer con él.']]);return}const k=J.cap+'.'+J.mi,kc='c'+J.cap;if(!J.vio[kc]){J.vio[kc]=1;const c=cap()||EPILOGO;cartel(c.n,cap()?'Capítulo '+(J.cap+1):'La historia sigue');son('f_capitulo');if(mis.antes&&!J.vio[k]){J.vio[k]=1;contarT=reloj+2.7;return}}
  if(mis.antes&&!J.vio[k]){J.vio[k]=1;charlar(mis.antes)}}
let contarT=0;
function enfocar(id){for(const e of document.querySelectorAll('.foco'))e.classList.remove('foco');if(id)$(id).classList.add('foco')}
let guiaT=0,rutaDe=null,rutaT=0,rumbo=null;
// qué señala la flecha amarilla
function buscarGuia(){guia=null;let md=1e9;const cand=f=>{for(const o of M.o)if(f(o)){const d=cerca(o,h);if(d<md){md=d;guia=o}}},da=k=>cand(o=>{const t=TIPOS[o.t];return util(o)&&!t.obra&&t.da&&t.da[0]==k&&(!t.arma||J.arma)}),falta=c=>Object.keys(c).find(k=>J.inv[k]<c[k]);
  if(defe){for(const m of MON)if(m.de&&m.vp>0){const d=cerca(m,h);if(d<md){md=d;guia=m}}return}
  if(mis.sigue){const s=M.lug[mis.sigue];guia=Z&&cerca(Z,s)>2.6?Z:s;return}
  if(mis.receta){const l=RECETAS.filter(r=>mis.receta=='arma'?r.arma:r.id==mis.receta),r=l.find(alcanza);enfocar(r?'bfab':null);if(!r)da(falta(l[0].c));return}
  if(mis.auto){if(!buggy)return;const p=PIEZAS.find(p=>p.id==mis.auto&&!J.auto[p.id])||PIEZAS.find(p=>!J.auto[p.id]&&!listaPieza(p));if(p&&!PIEZAS.some(listaPieza)){const f=falta(p.c);if(f)da(f);else if(p.id=='volante')cand(o=>o.t=='cofre_oro');else if(p.id=='motor')guia=M.lug.nido}if(!guia)guia=buggy;return}
  if(mis.pide){const f=falta(mis.pide);if(f){da(f);return}}
  if(mis.pto){const l=Array.isArray(mis.pto)?mis.pto.filter(k=>!J.notas[k]&&!J.gens[k]):[mis.pto];for(const k of l){const o=M.lug[k],d=cerca(o,h);if(d<md){md=d;guia=o}}const jf=jefeVivo();if(jf)guia=jf;return}
  if(mis.caza){for(const m of MON)if(m.vp>0&&(mis.caza===1||m.t==mis.caza)){const d=cerca(m,h);if(d<md){md=d;guia=m}}if(!guia&&mis.z&&zonaH()!=mis.z)guia=M.lug['f_'+mis.z];return}
  if(mis.obj)cand(o=>mis.obj.includes(o.t)&&util(o))}
const textoPremio=pr=>Object.entries(pr).filter(([k])=>k!='raro').map(([k,n])=>n+' '+(k=='monedas'?k:n>1?PLURAL[k]:NOMBRE[k])).concat(pr.raro?['una habilidad']:[]).join(', ');
function darPremio(pr){for(const k in pr)if(k=='monedas'){ganarMon(pr[k]);pintarCosas()}else if(k=='raro'){J.raro+=pr[k];J.raroT=2.2;J.raroDe='Premio'}else sumar(k,pr[k])}
function misiones(dt){if(!mis)return;if(cola&&estado=='juego'){const c=cola;cola=null;charlar(...c);return}
  if(contarT&&reloj>contarT){contarT=0;if(mis.antes)charlar(mis.antes)}
  if(misT){if(reloj>misT&&estado=='juego')ponerMision();return}
  if((guiaT-=dt)<=0){guiaT=.35;buscarGuia();rumbo=null;
    // lejos: la flecha sigue el camino de verdad, no la línea recta
    if(guia&&!guia.mt&&!guia.zo&&cerca(guia,h)>14){if(rutaDe!=guia||reloj>rutaT){rutaDe=guia;rutaT=reloj+8;M.ruta(guia.x,guia.y)}const p=M.sigue(h.x,h.y,9);if(p)rumbo={x:p[0],y:p[1]}}}
  const v=(mis.n(J)||0)-(mis.rel?J.base:0),p=lim(v,0,mis.meta),d=guia?cerca(guia,h):0;
  let cu=mis.sinCuenta||mis.meta<2?'':`${p|0} de ${mis.meta}`;if(mis.pide)cu=Object.entries(mis.pide).map(([k,n])=>Math.min(J.inv[k],n)+' de '+n).join(' · ');if(mis.caza&&!guia&&!enTut())cu+=(cu?' · ':'')+'búscalos por aquí';if(defe)cu=defe.n?`Oleada ${defe.n} de 3 · quedan ${asedio()}`:'¡Ya vienen!';if(mis.sigue)cu='Va adelante y te espera · '+Math.round(cerca(M.lug[mis.sigue],h))+' m';fijar($('mn'),'textContent',cu);
  $('mflecha').hidden=!guia||d<5;if(guia){const r=rumbo||guia;$('mflecha').firstElementChild.style.transform=`rotate(${Math.atan2(r.x-h.x,-(r.y-h.y)*SQ)}rad)`;fijar($('mdist'),'textContent',Math.round(d)+' m')}
  if(p>=mis.meta){const tut=enTut(),pr=mis.premio,sin=(mis.ch||[]).filter(k=>!J.oido[k]),lu=[...sin.flatMap(k=>{J.oido[k]=1;return lineas(k)}),...(mis.luego||[])];if(tut)J.tut++;else{J.mi++;if(cap()&&J.mi>=cap().m.length){J.cap++;J.mi=0}}J.base=null;if(pr)darPremio(pr);if(!tut&&!J.mi&&J.raro)J.raroT=5.4;
    $('mision').className='hecha';$('mt').textContent=tut&&!enTut()?'Ya sabes jugar':'Listo';$('mx').textContent=pr?'Premio: '+textoPremio(pr):'Muy bien';$('mn').textContent='';$('mflecha').hidden=true;$('saltar').hidden=true;guia=null;enfocar();misT=reloj+(pr?2:1.1);son('f_mision');guardar(!tut);if(lu.length)charlar(lu)}}

/* ---------- conversaciones ---------- */
let habla=null;
// con quién se platica, si está cerca: la cámara y el héroe voltean hacia allá
const QUIEN={chayo:'chayo',chema:'chema',luna:'luna',radio:'radio',nota:'grabadora',nico:'cinta'},lineas=k=>typeof CHARLAS[k]=='function'?CHARLAS[k](J):CHARLAS[k];
function conQuien(l){const q=l.find(l=>QUIEN[l[0]]),T=q&&QUIEN[q[0]];let b=null,bd=6;if(T)for(const o of M.o)if(o.t==T){const d=cerca(o,h);if(d<bd){bd=d;b=o}}return b}
// lo que se diría al abrir la partida espera a que empiece el juego
let cola=null;
function charlar(l,fin){if(estado!='juego'){if(estado=='carga'||estado=='menu')cola=[cola?[...cola[0],...l]:l,fin];return}soltarTodo();estado='charla';habla={l:[...l],i:-1,fin,dec:{},con:conQuien(l),tema:l===INICIO||l.some(q=>/luna|radio|nota|carta|nico/.test(q[0])||q[2]&&(q[2].m||q[2].r))};if(habla.con&&!auto){h.ex=habla.con.x-h.x;h.ey=habla.con.y-h.y;const m=Math.hypot(h.ex,h.ey)||1;h.ex/=m;h.ey/=m;h.dir=dirDe(h.ex,h.ey);if(h.an=='correr')pon('quieto')}$('hud').hidden=true;$('charla').hidden=false;$('cartel').style.visibility='hidden';sigueCharla()}
const oir=(k,fin)=>charlar(lineas(k),()=>{J.oido[k]=1;if(fin)fin()});
function sigueCharla(){const c=habla;if(!c||c.op)return;const t=$('chtxt');if(c.lleno===false){c.lleno=true;t.textContent=c.l[c.i][1];opciones();return}if(++c.i>=c.l.length){finCharla();return}
  const[q,x,o={}]=c.l[c.i],G=GENTE[q];$('charla').className=(q||'narra')+(o.r?' recuerdo':'');$('chcara').hidden=$('chnom').hidden=!G;if(G){$('chnom').textContent=G[0];$('chcara').src=ICO[G[1]+'_'+o.g]||ICO[G[1]]}$('chpaso').textContent=(c.i+1)+' de '+c.l.length;$('chop').hidden=true;
  if((o.c||'')!=(c.c||'')){c.c=o.c||'';negro=1;const p=toma(c.c)||{x:h.x,y:h.y};cam.x=p.x;cam.y=p.y;if(p.z&&!calma)zm=p.z}if(o.fx)efecto(o.fx);
  c.sig=0;if(c.i)son('pagina');c.lleno=calma;c.t0=performance.now();t.textContent=calma?x:'';if(calma)opciones();else{const voz={tu:'tu',luna:'luna',radio:'luna',nota:'luna',carta:'luna',chayo:'chayo',chema:'chema',nico:'chema'}[q],lej=/radio|nota|nico/.test(q);if(lej)son('estatica');const id=c.i,ti=setInterval(()=>{if(habla!==c||c.i!=id||c.lleno){clearInterval(ti);return}const n=(performance.now()-c.t0)/22|0;t.textContent=x.slice(0,n);if(voz&&n>=(c.sig||0)&&/[a-záéíóúñ]/i.test(x[n]||'')){c.sig=n+5+Math.random()*2;son('voz_'+voz,null,lej?.75:1,q=='nico'?1.32:1)}if(n>=x.length){c.lleno=true;clearInterval(ti);opciones()}},33)}}
// decisiones: los botones salen cuando ya se leyó la pregunta, y no aceptan el toque con el que se venía pasando el texto
function opciones(){const c=habla,o=c&&c.l[c.i]&&c.l[c.i][2];if(!o||!o.op||c.op)return;c.op=o.op;const t0=performance.now();$('chpaso').textContent='Tú decides';$('chop').replaceChildren(...o.op.q.map((q,i)=>{const b=document.createElement('button');b.textContent=q[1];b.onclick=()=>{if(performance.now()-t0>350)decidir(i)};return b}));$('chop').hidden=false}
function decidir(i){const c=habla;if(!c||!c.op)return;const[v,x,l]=c.op.q[i];c.dec[c.op.k]=v;c.l.splice(c.i+1,0,...(l[0][0]=='tu'?[]:[['tu',x]]),...l);c.op=null;son('f_habil',null,.6);sigueCharla()}
// "Saltar" no se brinca una decisión: llega hasta ella
function saltarCharla(){const c=habla;if(!c||c.op)return;const k=c.l.findIndex((l,i)=>i>=c.i&&l[2]&&l[2].op&&!c.dec[l[2].op.k]);if(k<0){finCharla();return}if(k>c.i){c.i=k-1;c.lleno=true;sigueCharla()}if(c.lleno===false)sigueCharla()}
function finCharla(){const c=habla;habla=null;$('charla').hidden=true;$('cartel').style.visibility='';estado='juego';$('hud').hidden=false;h.inv=Math.max(h.inv||0,.8);if(c){Object.assign(J.dec,c.dec);if(c.c){negro=1;cam.x=h.x;cam.y=h.y}if(c.fin)c.fin()}}
// a dónde se va la cámara mientras alguien cuenta algo; z cuánto se acerca
function toma(k){if(!k)return null;const o=k=='camp'?{x:.4,y:-.5}:M.lug[k];if(!o)return null;const[dy,z]={torre:[-2.4,.86],camp:[-.6,1.2],tumba:[-.5,1.25],choza:[.8,1.05]}[k]||[-1.5,1];return{x:o.x,y:o.y+dy,z}}
let negro=0,destello=0,brasa=['torre',5.2,3.6],goteo=0,lluI=0;
const ponCorazon=n=>{const o=M.lug.corazon;if(o&&o.t!='corazon'+n){repintar(o);M.cambiar(o,'corazon'+n);repintar(o)}};
function efecto(k){if(k=='brilla'){brillo=1.5;son('altar')}else if(k=='destello'){brasa=['torre',5.2,3.6];destello=1;son('f_faro',null,.7,1.25)}else if(k=='tiembla'){sacude=.8;son('jefe_golpe');son('trueno',null,.5,.7)}else if(k=='apaga'){sacude=.5;ponCorazon(2);son('jefe_golpe',null,.6,.7)}else if(k=='repara'){brillo=1.6;ponCorazon(1);son('altar')}else if(k=='llueve'){goteo=40;son('trueno',null,.4,.8)}else if(k=='zorro')son('zorro_muerde');else if(k=='chema')mudar(M.lug.chema,-72.6,-9.8);else if(k=='linterna'){brasa=['tumba',.35,1.7];destello=4}
  else if(k=='casa'){J.fin=1;irA('f_canon');h.x=.15;h.y=-.35;h.ex=1;h.ey=0;h.dir=dirDe(1,0);ponerGente();if(J.zorro){nacerZorro(1,-.5);Z.an='sentado'}const p=toma('camp');cam.x=p.x;cam.y=p.y}}
$('charla').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();sigueCharla()});$('chsalta').onclick=saltarCharla;
// diario: lo que ha pasado y qué sigue
function pintarDiario(){const l=[];const fila=(t,x,c)=>{const e=document.createElement('li'),b=document.createElement('b'),p=document.createElement('p');b.textContent=t;p.textContent=x;e.className=c;e.append(b,p);l.push(e)};
  CAPS.forEach((c,i)=>{if(i<J.cap)fila((i+1)+'. '+c.n,c.res,'hecho');else if(i==J.cap)fila((i+1)+'. '+c.n,'Ahora: '+(enTut()?'aprende a jugar.':actual().txt+'.'),'ahora');else fila((i+1)+'. ???','Sigue la historia para descubrirlo.','falta')});if(!cap())fila(EPILOGO.n,EPILOGO.res+' Ahora: '+actual().txt+'.','ahora');
  const nd=Object.keys(J.dec).length,nc=Object.keys(J.cintas).length;if(nd)fila('Lo que decidiste',Object.keys(DECIDISTE).filter(k=>J.dec[k]).map(k=>DECIDISTE[k][J.dec[k]]).join(' '),'hecho');if(J.cap)fila('Cintas escondidas: '+nc+' de '+CINTAS.length,nc<CINTAS.length?'Hay cintas cerca de los faros, fuera del cañón.':'Las oíste todas.',nc<CINTAS.length?'falta':'hecho');$('capis').replaceChildren(...l);
  const v=[],pon2=q=>{for(const[a,x,o]of q){const e=document.createElement('p');if(a){const b=document.createElement('b');b.textContent=GENTE[a][0]+': ';e.append(b)}e.append(x);v.push(e);const r=o&&o.op&&o.op.q.find(q=>q[0]==J.dec[o.op.k]);if(r)pon2([...(r[2][0][0]=='tu'?[]:[['tu',r[1]]]),...r[2]])}},titulo=t=>{const e=document.createElement('p'),b=document.createElement('b');b.textContent=t;e.className='tcap';e.append(b);v.push(e)};
  pon2(INICIO);CAPS.forEach((c,i)=>{if(i<=J.cap)titulo(c.n);c.m.forEach((m,j)=>{const ya=i<J.cap||i==J.cap&&j<J.mi;if(m.antes&&(ya||i==J.cap&&j==J.mi))pon2(m.antes);if(!ya)return;for(const k of m.ch||[])if(J.oido[k])pon2(lineas(k));if(m.luego)pon2(m.luego)})});if(nc){titulo('Cintas escondidas');CINTAS.slice(0,nc).forEach(pon2)}$('dicho').replaceChildren(...v)}
const DECIDISTE={chema:{si:'Entendiste a don Chema.',no:'No perdonaste a don Chema.'},chayo:{si:'Le contaste toda la verdad a doña Chayo.',no:'Dejaste que don Chema le contara la verdad a su hermana.'},corazon:{apagar:'Apagaron el Corazón: hay menos tormentas y noches más tranquilas.',reparar:'Repararon el Corazón: volvió la lluvia y los nopales se llenan cada día.'}};

/* ---------- lugares: faros, gente, máquinas ---------- */
const nomLug=k=>LUGARES[k][4],claveDe=o=>Object.keys(M.lug).find(k=>M.lug[k]===o);
const ALC={torre:4.4,corazon0:4.2,corazon1:4.2,corazon2:4.2,tumba:3.4,altar:3.7,nido:4.5,choza:3.4,garaje:3.4};
function usable(){let b=null,bd=1e9;for(let n=M.desde(h.y-4.6),f=M.desde(h.y+4.6);n<f;n++){const o=M.o[n],t=TIPOS[o.t];if(!t.uso&&!t.auto)continue;const d=cerca(o,h),a=ALC[o.t]||(t.auto?3.3:2.5);if(d<a&&d/a<bd){const c=accion(o);if(c){bd=d/a;b=c}}}return b}
const gastar=c=>{for(const k in c)J.inv[k]-=c[k];pintarCosas()},tengo=c=>Object.keys(c).every(k=>J.inv[k]>=c[k]);
const frase=(q,extra)=>{const l=FRASES[q](J);charlar([[q,extra||l[(J.fr=(J.fr||0)+1)%l.length]]])},toca1=k=>mis&&mis.ch&&mis.ch.includes(k)&&!J.habla[k];
function accion(o){const k=claveDe(o),u=TIPOS[o.t].uso;
  if(TIPOS[o.t].auto)return completo()?{t:'Subir al auto',f:subir}:{t:PIEZAS.some(listaPieza)?'Poner una pieza al auto':'Ver qué le falta al auto',f:()=>abrir('taller')};
  if(u=='faro')return{t:'Encender el faro',f:()=>prender(k)};
  if(u=='viaje')return Object.keys(J.faros).length>1?{t:'Viajar a otro faro',f:()=>abrir('viaje')}:null;
  if(u=='radio')return J.radio?{t:'Oír la radio',f:()=>charlar([[J.fin?'luna':'radio',J.fin?'Te sigo desde aquí. Ahora: '+actual().txt.toLowerCase()+'.':['...los faros...','...no se rindan...'][dia%2]],['tu','Lo que sigue: '+actual().txt+'.']])}:{t:'Arreglar la radio',f:()=>{const c={chatarra:10,cristal:3};if(!tengo(c)){aviso('Para arreglarla necesitas 10 chatarras y 3 cristales.');return}gastar(c);J.radio=1;son('estatica',null,2.5);son('f_faro',null,.8,1,.5);guardar(1)}};
  if(u=='chayo')return J.cap<1?{t:'Hablar',f:()=>frase('chayo','No te conozco. Si buscas a alguien, empieza por arreglar tu radio.')}:!J.habla.chayo1?{t:'Hablar con doña Chayo',f:()=>oir('chayo1',()=>{J.habla.chayo1=1})}:!J.habla.chayo2?(J.inv.tuna>=8?{t:'Darle 8 tunas',f:()=>{gastar({tuna:8});oir('chayo2',()=>{J.habla.chayo2=1})}}:{t:'Hablar',f:()=>frase('chayo','Me faltan tunas. Salen de los nopales, y en este bosque hay muchos.')}):toca1('defensa')?defe?null:{t:'Defender la choza',f:()=>oir('defensa',()=>{defe={n:0,t:0,e:2.5}})}:toca1('chayo3')&&J.jefes.escorpion?{t:'Hablar con doña Chayo',f:()=>oir('chayo3',()=>{J.habla.chayo3=1})}:toca1('chayo4')?{t:'Darle la ocarina',f:()=>oir('chayo4',()=>{J.habla.chayo4=1})}:{t:'Hablar',f:()=>frase('chayo')};
  if(u=='chema')return J.cap<2?{t:'Hablar',f:()=>frase('chema','No tengo tiempo. Y tú no tienes cara de saber de motores. Vuelve cuando alguien te recomiende.')}:!J.habla.chema1?{t:'Hablar con don Chema',f:()=>oir('chema1',()=>{J.habla.chema1=1})}:toca1('chema2')?{t:'Preguntarle por la carta',f:()=>oir('chema2',()=>{J.habla.chema2=1;if(J.dec.chema=='no'){ganarMon(40);pintarCosas()}})}:toca1('chema3')?{t:'Hablar con don Chema',f:()=>oir('chema3',()=>{J.habla.chema3=1;if(J.dec.chema=='no'){ganarMon(80);pintarCosas()}else J.herida.coloso=Math.min(J.herida.coloso||1,.8)})}:{t:'Hablar',f:()=>frase('chema')};
  if(u=='luna')return{t:'Hablar con Luna',f:()=>frase('luna',J.fin?'':'Rápido, Pulga. El Corazón está aquí al lado.')};
  if(u=='tumba')return toca1('tumba')?{t:'Acercarte',f:()=>oir('tumba',()=>{J.habla.tumba=1})}:{t:J.habla.tumba?'Quedarte un rato':'Mirar',f:()=>charlar(J.habla.tumba?[['',J.fin?'Alguien dejó una linterna encendida. El viento suena como una ocarina.':'El viento pasa entre los cristales. Te quedas un momento con Nico.',{m:1}]]:[['','Una tumba con un pañuelo naranja. No dice de quién es.']])};
  if(u=='cinta')return{t:'Escuchar la cinta',f:()=>{const n=Object.keys(J.cintas).length;charlar(CINTAS[n],()=>{J.cintas[o.ci]=n+1;repintar(o);M.quitar(o);ganarMon(15);pintarCosas();if(n+1==CINTAS.length){J.raro++;J.raroT=1.5;J.raroDe='Todas las cintas'}aviso(`Cinta ${n+1} de ${CINTAS.length}: +15 monedas. La puedes volver a leer en Historia.`);guardar(1)})}};
  if(u=='corazon')return J.dec.corazon&&J.fin?{t:'Mirar el Corazón',f:()=>charlar([['',J.dec.corazon=='reparar'?'Late despacio, azul. Huele a tierra mojada.':'Está oscuro y frío. No se mueve nada.']])}:{t:'Decidir con Luna',f:()=>{const ya=J.fin;charlar(ya?lineas('corazon').slice(0,5):lineas('corazon'),()=>{J.oido.corazon=J.fin=1;if(!ya&&Math.hypot(h.x,h.y)>12)efecto('casa');ponerGente();guardar(1)})}};
  if(u=='gen')return J.cap<4?{t:'Revisar',f:()=>aviso('Un generador viejo. Todavía no sé para qué sirve.')}:{t:'Encender el generador',f:()=>{J.gens[k]=1;M.cambiar(o,'gen1');repintar(o);sacude=.4;son('generador',o);mirarA(o,1.6,.9);guardar(1);emboscada(4)}};
  if(u=='nota')return J.cap<3?{t:'Revisar',f:()=>aviso('Una grabadora vieja. La cinta está atorada.')}:{t:J.notas[k]?'Escuchar otra vez':'Escuchar la grabación',f:()=>{const n=J.notas[k]||Object.keys(J.notas).length+1;oir('nota'+n,()=>{J.notas[k]=n;guardar()})}};
  if(u=='altar')return J.llave||J.cap<3||!cap()?null:{t:'Darle 10 cristales',f:()=>{if(!tengo({cristal:10})){aviso('Necesitas 10 cristales. Rompe los que hay por el valle.');return}gastar({cristal:10});J.llave=1;sacude=.3;son('altar',o);mirarA(o,1.8,.9);for(let i=0;i<26;i++){const a=i/26*TAU;puff({x:o.x+Math.cos(a)*1.6,y:o.y+1.3+Math.sin(a)*.6,z:.4,vx:Math.cos(a)*2,vy:Math.sin(a)*2,vz:az(1,3),v:1,r:.06,c:'120,245,235',a:1,k:1})}}};
  if(u=='nido'){if(jefeVivo())return null;const eco=mis&&mis.eco=='escorpion';return eco||J.cap>=1&&J.habla.chayo2&&!J.jefes.escorpion?{t:'Despertar a la Reina',f:()=>traerJefe('escorpion')}:J.jefes.escorpion?null:{t:'Revisar',f:()=>aviso('Huevos enormes. Mejor no hacer ruido.')}}
  if(u=='torre'){if(jefeVivo())return null;if(mis&&mis.eco=='coloso')return{t:'Retar al Coloso',f:()=>traerJefe('coloso')};if(J.fin)return null;if(J.cap<4||!J.llave)return{t:'Revisar la puerta',f:()=>charlar(CHARLAS.torre0)};if(Object.keys(J.gens).length<3)return{t:'Revisar la puerta',f:()=>charlar(CHARLAS.torre1)};
    if(!J.torre&&!J.habla.chema3)return{t:'Revisar la puerta',f:()=>charlar(CHARLAS.torre2)};
    if(!J.torre)return{t:'Usar la llave',f:()=>{J.torre=1;guardar(1);traerJefe('coloso')}};if(!J.jefes.coloso)return{t:'Retar al Coloso',f:()=>traerJefe('coloso')};if(J.habla.luna1)return null;return{t:'Entrar por Luna',f:()=>{ponerLuna(h.x+1.05,h.y+.05);oir('luna1',()=>{J.habla.luna1=1;ponerGente();guardar(1)})}}}
  return null}
// la gente se mueve con la historia: su lugar sale de lo que ya pasó, también al abrir una partida
const mudar=(o,x,y)=>{if(Math.abs(o.x-x)+Math.abs(o.y-y)<.05)return;repintar(o);M.quitar(o);o.x=x;o.y=y;M.renacer(o);repintar(o)};
function ponerLuna(x,y){if(M.lug.luna)mudar(M.lug.luna,x,y);else repintar(M.lug.luna=M.poner('luna',x,y))}
function ponerGente(){const c=sitio.corazon,L=LUGARES.chema;mudar(M.lug.chema,...(J.fin?[-72.6,-9.8]:J.cap==4&&J.mi>1?[-2.4,62.3]:[L[1],L[2]]));
  if(!J.fin&&!J.habla.luna1)return;if(!M.lug.corazon)repintar(M.lug.corazon=M.poner('corazon0',...c));ponCorazon({apagar:2,reparar:1}[J.dec.corazon]||0);if(J.fin)ponerLuna(1.5,-1.15);else ponerLuna(c[0]+2.9,c[1]+.5)}
// lugares que se agregan después de crear el mundo: la tumba, las cintas y el Corazón. Salen de la semilla, así que no cambian al volver
let sitio={};
function sitios(){sitio={};defe=null;M.campo(0,1.6,30000);const libre=(x,y,n)=>{for(let q=0;q<26;q+=.8)for(let i=0;i<14;i++){const a=i/14*TAU+q,X=x+Math.cos(a)*q,Y=y+Math.sin(a)*q,R=M.rejilla();let ok=M.pasos(X,Y)>=0;for(let j=-n;j<=n&&ok;j++)for(let k=-n;k<=n+3&&ok;k++)ok=!R[M.celda(X+j,Y+k)];if(ok&&!M.o.some(o=>TIPOS[o.t].cofre&&Math.hypot(o.x-X,o.y-Y)<n+1.5))return[X,Y]}return[x,y]};
  M.lug.tumba=M.poner('tumba',...libre(-46,-98,3));[[-55,11],[-103,-24],[68,-8],[92,35],[34,-96],[-39,90]].forEach(([x,y],i)=>{M.poner('cinta',...libre(x,y,1)).ci=i});sitio.corazon=libre(-9.5,101,3)}
/* defender la choza: tres grupos; si te alejas o caes, se empieza de nuevo */
let defe=null;const ASEDIO=[['lobo','lobo','slime'],['lobo','slime','lobo','slime'],['lobo','lobo','lobo','esqueleto','slime']],asedio=()=>MON.filter(m=>m.de&&m.vp>0&&!m.huye).length;
function defender(dt){if(!defe)return;const n=asedio(),fin=t=>{for(const m of MON)if(m.de){m.noche=true;m.huye=.01;m.de=0}defe=null;if(t)aviso(t)};
  if(cerca(M.lug.choza,h)>25){fin('Te alejaste de la choza. Habla con doña Chayo para intentarlo otra vez.');return}
  defe.t+=dt;if(defe.e>0){if((defe.e-=dt)>0)return;const l=ASEDIO[defe.n++];defe.t=0;aviso(defe.n<3?'Oleada '+defe.n+' de 3':'¡Última oleada!');son('f_oleada');M.campo(h.x,h.y,48);for(const t of l){const p=lugar(8,14)||lugar(4,16);if(p){const m=crearMon(t,...p,false);m.de=1;m.est='caza';m.cd=1}}return}
  if(!n||defe.t>40&&n<2||defe.t>90){if(defe.n<3)defe.e=2.2;else{fin();J.habla.defensa=1;son('f_victoria')}}}
function prender(k){const o=M.lug[k];J.faros[k]=1;J.ult=k;M.cambiar(o,'faro1');repintar(o);verFuegos();son('fuego_prende',o);son('f_faro');mirarA({x:o.x,y:o.y-1.6},1.9,.86);for(let i=0;i<24;i++)puff({x:o.x+az(-.4,.4),y:o.y+.5,z:az(2.6,4),vx:az(-1,1),vz:az(.2,1.6),v:az(.6,1.4),r:.04,c:'255,200,90',a:1,k:1});revelar(o.x,o.y,14);aviso('Faro encendido. Si caes, despiertas aquí.');guardar(1)}
function pintarViaje(){$('faros').replaceChildren(...FAROS.filter(k=>J.faros[k]).map(k=>{const b=document.createElement('button'),z=zonaDe(M.lug[k].x,M.lug[k].y).z,aqui=cerca(M.lug[k],h)<4;b.className='rec'+(aqui?' no':'');b.disabled=aqui;const s=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small');n.textContent=nomLug(k);d.textContent=aqui?'Estás aquí':ZONAS[z].n;s.append(n,d);b.append(s);b.onclick=()=>viajar(k);return b}));$('vfalta').textContent='Faros encendidos: '+Object.keys(J.faros).length+' de '+FAROS.length}
function viajar(k){if(MON.some(m=>m.vp>0&&m.est!='pasea'&&cerca(m,h)<14)){cerrar();aviso('No puedes viajar con monstruos cerca.');return}cerrar();fundido('Viajando a: '+nomLug(k),()=>{irA(k);guardar(1)},900)}
// deja al héroe junto a un faro, en un lugar libre
function irA(k){defe=null;const o=M.lug[k];h.x=o.x+.3;h.y=o.y+1.5;M.empujar(h,.4);h.dir=6;h.ex=0;h.ey=1;h.kx=h.ky=0;pon('quieto');cam.x=h.x;cam.y=h.y;camP=null;Z=null;MON.length=TIR.length=ZON.length=OND.length=RAY.length=0;J.ult=k;naceT=5;zonaVista=zonaH();revelar()}
function fundido(t,f,ms){soltarTodo();estado='caido';$('hud').hidden=true;$('telon').className='ya';$('teltxt').textContent=t;setTimeout(()=>{f();estado='juego';$('hud').hidden=false;pintarCosas();hud();$('telon').className=''},calma?200:ms)}
let zonaVista='',zonaT=0,faroT=0;
function lugares(dt){if((zonaT-=dt)<=0){zonaT=.5;const z=zonaDe(h.x,h.y);if(z.z!=zonaVista&&z.w>.5){const an=zonaVista;zonaVista=z.z;if(an){const n=ZONAS[z.z];cartel(n.n,z.z=='canon'?'Tu campamento está al centro':`Nivel aconsejado: ${n.niv} · tú: ${J.niv}`);guardar(1)}}
    // pasar junto a un faro encendido lo vuelve tu punto de control
    for(const k in J.faros)if(k!=J.ult&&cerca(M.lug[k],h)<4){J.ult=k;aviso('Punto de control: '+nomLug(k));guardar(1)}}}
// en la tormenta: el refugio más cercano
let refu=null,refuT=0;
function buscarRefugio(dt){if((refuT-=dt)>0)return;refuT=.5;refu=null;if(arenaI<=.05||cubierto)return;let bd=30;for(let n=M.desde(h.y-26),f=M.desde(h.y+26);n<f;n++){const o=M.o[n];if(!ABRIGO.test(o.t))continue;const d=cerca(o,h);if(d<bd){bd=d;refu=o}}}
const ABRIGO=/^(mesa|aguja|roca[24]|muro|auto|buggy|carro|choza|garaje|torre|sal1|altar|fogata|faro1|refugio)/;

/* ---------- el auto ---------- */
let auto=null;const dirAuto=()=>(Math.round(-auto.a/(TAU/8))%8+8)%8;
function subir(){if(!buggy||h.an=='atacar'&&!h.golpeo)return;const c=buggy;repintar(c);M.quitar(c);if(c.id>=0)J.cam[c.id]=[0,0,1e6];repintarSin(c);const d=c.t.startsWith('carro')?+c.t[5]:0;auto={v:0,a:-d*TAU/8,p:0};h.x=c.x;h.y=c.y;h.ex=Math.cos(auto.a);h.ey=Math.sin(auto.a);h.mano=false;pon('quieto');buggy=null;soltarTodo();$('hud').classList.add('maneja');son('auto_prende');hud()}
const repintarSin=()=>{mapaViejo=true};
function bajar(){const d=dirAuto(),M0=M.rejilla();let s=null;for(const r of[1.9,2.4,3])for(let i=0;i<12&&!s;i++){const a=auto.a+Math.PI/2+(i&1?-1:1)*(i>>1)*TAU/12*1,x=h.x+Math.cos(a)*r,y=h.y+Math.sin(a)*r,c=M.celda(x,y);if(c>=0&&!M0[c]&&M.recta(h.x,h.y,x,y))s=[x,y]}if(!s){aviso('Aquí no hay espacio para bajar.');return}
  dejar(d);h.x=s[0];h.y=s[1];M.empujar(h,.3);guardar()}
function dejar(d){J.carro=[+h.x.toFixed(2),+h.y.toFixed(2),d];buggy=M.poner('carro'+d,h.x,h.y);repintar(buggy);auto=null;son('auto_apaga');$('hud').classList.remove('maneja');Z=null}
function manejar(dt){let ix=joy.x+((tecla.d||tecla.arrowright)?1:0)-((tecla.a||tecla.arrowleft)?1:0),iy=joy.y+((tecla.s||tecla.arrowdown)?1:0)-((tecla.w||tecla.arrowup)?1:0),m=Math.min(1,Math.hypot(ix,iy));if(m<.16)m=0;const a=auto;h.inv=Math.max(0,(h.inv||0)-dt);h.roja=Math.max(0,(h.roja||0)-dt);h.gira=0;h.t+=dt;h.ene=Math.min(100,h.ene+dt*24);pideAtq=pideEsq=0;
  if(m){let q=Math.atan2(iy/SQ,ix)-a.a;q=Math.atan2(Math.sin(q),Math.cos(q));a.a+=lim(q,-1,1)*Math.min(1,dt*(4.2-a.v*.12));const meta=11.5*m*(Math.abs(q)>1.6?.25:Math.abs(q)>.8?.6:1);a.v=lerp(a.v,meta,1-Math.exp(-dt*(meta>a.v?1.5:3)))}else a.v*=Math.exp(-dt*1.9);
  h.ex=Math.cos(a.a);h.ey=Math.sin(a.a);const x0=h.x,y0=h.y,f=Math.exp(-dt*10);h.x+=(h.ex*a.v+(h.kx||0)*.3)*dt;h.y+=(h.ey*a.v+(h.ky||0)*.3)*dt;h.kx=(h.kx||0)*f;h.ky=(h.ky||0)*f;const xe=h.x,ye=h.y;M.empujar(h,.78);const cho=Math.hypot(h.x-xe,h.y-ye),real=Math.hypot(h.x-x0,h.y-y0);J.maneja+=real;J.anda+=real;
  if(cho>.02&&a.v>1){const de=(h.x-xe)*h.ex+(h.y-ye)*h.ey;if(-de>a.v*dt*.5){if(a.v>6){sacude=.25;son('auto_choca')}else if(a.v>3)son('auto_choca',null,.35);a.v*=.45}else a.v*=1-dt*2}
  if(a.v>3.5)for(const q of MON)if(toca(q)&&Math.hypot(q.x-h.x,q.y-h.y)<MT[q.t].r+.95&&!(q.atr>reloj)){q.atr=reloj+.5;const l=cerca(q,h)||1;pegar(q,(16+a.v*3)*(1+J.niv*.09),(q.x-h.x)/l,(q.y-h.y)/l,1.6);a.v*=q.t=='golem'||MT[q.t].jefe?.25:.82;son('atropella',q);sacude=Math.max(sacude,.16)}
  if((a.p-=dt)<0&&a.v>1){a.p=.045;puff({x:h.x-h.ex*1.1+az(-.4,.4),y:h.y-h.ey*1.1+az(-.3,.3),z:.08,vx:-h.ex*a.v*.15+az(-.4,.4),vy:-h.ey*a.v*.15,vz:az(.2,.9),v:az(.5,1),r:.13,cr:.55,a:.34})}h.sombra=0}
$('saltar').onclick=()=>{J.tut=TUTORIAL.length;ponerMision();guardar()};

/* ---------- niveles, habilidades y mejoras permanentes ---------- */
const fijo={mon:0,m:{},rec:0};try{Object.assign(fijo,JSON.parse(localStorage.getItem('canonrojo.fijo')||'{}'))}catch(_){}
const guardarFijo=()=>{try{localStorage.setItem('canonrojo.fijo',JSON.stringify(fijo))}catch(_){}};
const hab=k=>J.hab[k]||0, fij=k=>fijo.m[k]||0, NIVMAX=46;
const vidaMax=()=>100+20*hab('vida')+10*fij('vida'), xpMeta=()=>5+J.niv*3;
const curar=n=>{if(J.vida>0)J.vida=Math.min(vidaMax(),J.vida+n)};
const poder=()=>(J.usa!='machete'&&!(h.an=='atacar'&&h.mano)?ARMAS[J.usa].da:J.arma?17:10)*(1+.25*hab('dano'))*(1+.08*fij('brazo'))*(J.vida<vidaMax()/2?1+[0,.35,.7,1][hab('furia')]:1);
function ganarXp(n){if(J.niv>=NIVMAX)return;J.xp+=n;while(J.xp>=xpMeta()&&J.niv<NIVMAX){J.xp-=xpMeta();J.niv++;J.pend++}}
function ganarMon(n){n=Math.max(1,Math.round(n*(1+.15*fij('suerte'))));fijo.mon+=n;J.mon+=n;guardarFijo();return n}
const svg=(d,eo)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path ${eo?'fill-rule="evenodd" ':''}d="${d}"/></svg>`;   // solo dibujos propios de habilidades.js
const CLARO={g:'#ffab82',c:'#7fe6dc',s:'#c6e389'}, color=(e,r)=>{e.style.setProperty('--r',RAMAS[r].c);e.style.setProperty('--rc',CLARO[r])};
const pips=(hay,va=0,de=3)=>'<span class="pips">'+Array.from({length:de},(_,i)=>`<i class="${i<hay?'si':i<hay+va?'va':''}"></i>`).join('')+'</span>';
let oferta=[], ofN=1, ofT=0;
function repartir(){const l=HABS.filter(k=>hab(k.id)<3).sort(()=>Math.random()-.5),r=[];for(const k of l)if(r.length<3&&(r.length<2||l.length<4||r.some(q=>q.r!=k.r)||!l.some(q=>!r.includes(q)&&r.some(w=>w.r!=q.r))))r.push(k);oferta=r}
function abrirNivel(){const raro=J.raro>0;ofN=raro?2:1;repartir();if(!oferta.length){J.pend=J.raro=0;return}volver='juego';soltarTodo();estado='panel';$('nivel').hidden=false;$('nt').textContent=raro?(J.raroDe||'Cofre dorado'):'Nivel '+(J.niv-J.pend+1);$('ns').textContent=raro?'Elige una habilidad: sube 2 rangos de golpe':'Elige una habilidad';pintarCartas();son('f_nivel')}
function pintarCartas(){ofT=performance.now()+450;const q=fij('cambio')-J.cambios;$('cambiar').hidden=q<1;$('cambiar').textContent='Cambiar cartas ('+q+')';
  $('cartas').replaceChildren(...oferta.map(k=>{const n=hab(k.id),va=Math.min(ofN,3-n),b=document.createElement('button');b.className='carta';color(b,k.r);b.innerHTML=`<span class="ihab">${svg(k.i,k.eo)}</span><span><em>${RAMAS[k.r].n}${n?'':' · nueva'}</em><b>${k.n}</b><small>${k.d[n+va-1]}</small>${pips(n,va)}</span>`;b.onclick=()=>{if(performance.now()>ofT)elegir(k,va)};return b}))}
function elegir(k,va){const v0=vidaMax();J.hab[k.id]=hab(k.id)+va;curar(vidaMax()-v0+8);if(J.raro>0)J.raro--;else J.pend--;J.cambios=0;$('nivel').hidden=true;son('f_habil');h.inv=1;seguir();letrero(k.n,h.x,h.y,'#ffd23f');for(let i=0;i<18;i++){const a=i/18*TAU;puff({x:h.x,y:h.y,z:.3,vx:Math.cos(a)*3,vy:Math.sin(a)*3,vz:1,v:.6,r:.05,c:'255,210,63',a:1,k:1})}guardar()}
$('cambiar').onclick=()=>{if(performance.now()<ofT||J.cambios>=fij('cambio'))return;J.cambios++;repartir();pintarCartas();son('abre')};
let nodoSel='dano';
function pintarArbol(){$('arbol').replaceChildren(...Object.keys(RAMAS).map(r=>{const c=document.createElement('div');color(c,r);const t=document.createElement('h3');t.textContent=RAMAS[r].n;c.append(t,...HABS.filter(k=>k.r==r).map(k=>{const n=hab(k.id),b=document.createElement('button');b.className='nodo'+(n?'':' cero')+(nodoSel==k.id?' sel':'');b.innerHTML=`<span class="ihab">${svg(k.i,k.eo)}</span>${k.n}${pips(n)}`;b.onclick=()=>{nodoSel=k.id;pintarArbol()};return b}));return c}));const k=HAB[nodoSel],n=hab(k.id);$('hdet').textContent=k.d[Math.max(0,n-1)]+(n?'':' Aún no la tienes.')}
function pintarTienda(){$('tengo').innerHTML='<i class="mon"></i>'+(fijo.mon|0);
  $('tienda').replaceChildren(...FIJAS.map(f=>{const n=fij(f.id),lleno=n>=f.p.length,p=f.p[n],ok=!lleno&&fijo.mon>=p,b=document.createElement('button');b.className='mej'+(ok?'':' no')+(lleno?' lleno':'');b.disabled=!ok;b.innerHTML=`<span class="ihab">${svg(f.i,f.eo)}</span><span><b>${f.n}</b><small>${f.d}</small>${pips(n,0,f.p.length)}</span><span class="precio">${lleno?'Completa':'<i class="mon"></i>'+p}</span>`;
    b.onclick=()=>{if(fijo.mon<p)return;const v0=vidaMax();fijo.mon-=p;fijo.m[f.id]=n+1;guardarFijo();if(J.vida>0)curar(vidaMax()-v0);son('f_compra');son('moneda');pintarTienda();verMon()};return b}))}
const verMon=()=>{$('bmej').lastElementChild.textContent='Mejoras · '+(fijo.mon|0)+(fijo.mon==1?' moneda':' monedas')};

/* ---------- monstruos ---------- */
// r radio · vp vida · v velocidad · da daño · xp · alc distancia a la que ataca · prep aviso antes de atacar · dur duración del ataque · pausa · ve distancia a la que te descubre
const MT={
  slime:{r:.40,vp:26,v:1.95,da:10,xp:1,alc:1.75,prep:.45,dur:.34,pausa:.9,ve:6.5,al:1,fps:6,n:4,c:'planta',col:['200,60,190','120,24,120'],mon:.12},
  lobo:{r:.42,vp:34,v:3.7,da:14,xp:2,alc:3.1,prep:.5,dur:.38,pausa:1.1,ve:9,al:1.1,fps:13,n:6,col:['150,60,50','60,36,34'],mon:.18},
  esqueleto:{r:.34,vp:30,v:2.1,da:12,xp:3,alc:7.5,prep:.75,dur:.3,pausa:1.4,ve:10,al:1.75,fps:9,n:6,col:['236,214,170','190,160,118'],mon:.25},
  golem:{r:.85,vp:210,v:1.25,da:26,xp:14,alc:2.3,prep:.95,dur:.5,pausa:1.3,ve:9,al:3,z:1.3,fps:4.5,n:4,col:['178,92,48','90,235,225'],mon:1},
  gusano:{r:.55,vp:78,v:3.5,da:19,xp:6,alc:.9,prep:.95,dur:.3,pausa:2,ve:10,al:2.5,z:1.22,fps:1,n:1,col:['190,90,70','120,50,40'],mon:.5}
};
const MON=[],TIR=[],TRA=[],CAE=[],DYN=[];let ola=0,campoT=0,naceT=2,lluT=3,golpes=0;     // monstruos, proyectiles, púas, flechas que caen
const toca=m=>m.vp>0&&!m.oc;                                              // se le puede pegar: vivo y fuera de la tierra
const esNoche=()=>tDia>=DIA, vivos=()=>MON.reduce((n,m)=>n+(m.vp>0),0);
function crearMon(t,x,y,noche,vp,F){const k=MT[t];const dn=J.jefes[t]?Math.max(0,J.niv-(t=='coloso'?17:8)):0;F=F||(k.jefe?1+(J.jefes[t]||0)+dn/5:fz());const e=k.jefe?1+.25*(J.jefes[t]||0)+.14*dn:1+.32*(F-1)+.03*(F-1)*(F-1);const m={mt:1,F,t,x,y,e:1,vp:vp||k.vp*e,mx:k.vp*e,da:k.da*(k.jefe?1:1+.15*(F-1)),v:k.v*az(.92,1.08)*(k.jefe?1:1+.025*(F-1)),est:noche?'caza':'pasea',ti:az(0,1),cd:az(.3,1),an:0,dir:0,dx:0,dy:1,kx:0,ky:0,her:0,noche,sale:0,va:0,atas:0,lado:Math.random()<.5?1:-1,ox:x,oy:y,oc:t=='gusano'};MON.push(m);return m}
// busca un punto libre y alcanzable entre a y b metros del héroe
function lugar(a,b,lejosCamp){for(let i=0;i<40;i++){const w=az(0,TAU),q=az(a,b),x=h.x+Math.cos(w)*q,y=h.y+Math.sin(w)*q;if(lejosCamp&&Math.hypot(x,y)<lejosCamp)continue;const c=M.celda(x,y);if(c<0||M.rejilla()[c])continue;const p=M.pasos(x,y);if(p<0||p>46)continue;return[x,y]}return null}
const TIPOSDIA=()=>{const z=zonaH();return z!='canon'?ZONAS[z].mon:J.niv<4?['slime']:J.niv<8?['slime','slime','lobo']:['slime','lobo','lobo','esqueleto']};
function grupoNoche(i){const F=fz(),n=Math.round((2.5+Math.min(F,7)*2+i)*(J.dec.corazon=='apagar'?.7:1)),l=[],gu=zonaH();for(let k=0;k<n;k++){const a=Math.random();l.push(F<1.5?(i==2&&k<2?'lobo':'slime'):F<2.4?(a<.55?'slime':a<.85?'lobo':'esqueleto'):(a<.35?'slime':a<.7?'lobo':'esqueleto'))}if(F>=4&&i==2)for(let k=0;k<Math.min(4,1+((F-4)/2|0));k++)l.push('golem');if(gu!='canon'&&F>=2.4&&i)for(let k=0;k<Math.min(3,F/3+.5|0);k++)l.push('gusano');return l}
const OLAS=[DIA+3,DIA+20,DIA+38];
function nacer(dt){if(J.tut<TUTORIAL.length)return;
  if(!esNoche()){ola=0;if((naceT-=dt)<=0){naceT=3;if(vivos()<Math.min(2+fz(),8)&&tDia<DIA-8){M.campo(h.x,h.y,48);const p=lugar(13/zm,20/zm,11);if(p){const l=TIPOSDIA();let t=l[Math.random()*l.length|0];if((t=='golem'||t=='gusano')&&MON.some(m=>m.t==t))t='slime';crearMon(t,...p,false)}}}}
  else if(ola<3&&tDia>=OLAS[ola]&&!jefeVivo()){ola++;aviso('Oleada '+ola+' de 3');son('f_oleada');M.campo(h.x,h.y,48);for(const t of grupoNoche(ola-1)){if(vivos()>=40)break;const p=lugar(12.5/zm,18/zm);if(p)crearMon(t,...p,true)}}}
function herir(n,m){if(h.an=='esquivar'||h.inv>0||estado!='juego')return false;if(auto)n*=.5;n*=1-.12*hab('piel');J.vida-=n;h.inv=.6;h.roja=.3;sacude=.28;letrero('-'+Math.round(n),h.x,h.y,'#ff8a70');const d=$('dano');d.classList.add('ya');setTimeout(()=>d.classList.remove('ya'),70);son('herido');if(m){const l=cerca(m,h)||1;h.kx=(h.x-m.x)/l*5;h.ky=(h.y-m.y)/l*5}J.causa=m?m.t:'';return true}
function pegar(m,n,fx,fy,emp=1){if(m.vp<=0)return;const cr=Math.random()<.15*hab('crit');if(cr)n*=2;n*=az(.92,1.08);m.vp-=n;m.her=.13;if(m.est=='pasea')m.est='caza';const k=MT[m.t].jefe?.03:m.t=='golem'?.25:m.t=='gusano'?0:1;m.kx+=fx*5.5*emp*k;m.ky+=fy*5.5*emp*k;if(m.est=='prepara'&&m.t!='golem'&&m.t!='gusano'&&emp>=1&&Math.random()<.35){m.est='caza';m.cd=.5}
  LET.push({txt:Math.round(n)+(cr?'!':''),x:m.x+az(-.2,.2),y:m.y,z:MT[m.t].al+.2,t:.25,c:cr?'#ffd23f':'#fff4e2',f:cr?21:16,q:1});if(LET.length>26)LET.shift();
  const c=MT[m.t].col;for(let i=0;i<7;i++)puff({x:m.x,y:m.y+.05,z:MT[m.t].al*.5,vx:fx*2+az(-1.6,1.6),vy:fy*2+az(-1.6,1.6),vz:az(.6,3),g:11,v:az(.3,.6),r:az(.02,.055),c:c[i&1],a:1,k:1});son(cr?'critico':m.t=='golem'?'roca':m.t=='esqueleto'?'hueso':m.t=='coloso'?'metal':'carne',m);
  if(m.vp<=0)caer(m)}
function caer(m){const k=MT[m.t];J.mat++;J.mats[m.t]=(J.mats[m.t]||0)+1;if(k.jefe)caerJefe(m);curar(2*hab('robo'));son(VOZM[m.t][2],m);for(let i=0;i<k.xp;){const v=Math.min(k.xp-i,k.jefe?6:k.xp>6?3:1);soltarBotin('xp',1,m.x,m.y,v);i+=v}
  if(Math.random()<k.mon)soltarBotin('moneda',m.t=='golem'?6:1,m.x,m.y);if(m.t=='golem'){soltarBotin('cristal',2,m.x,m.y);soltarBotin('piedra',3,m.x,m.y);sacude=.3}else if(m.t=='lobo'&&Math.random()<.12)soltarBotin('tuna',1,m.x,m.y);
  for(let i=0;i<9;i++)puff({x:m.x+az(-.3,.3),y:m.y+az(-.2,.2),z:az(.1,.6),vx:az(-.9,.9),vy:az(-.6,.6),vz:az(.2,.9),v:az(.4,.8),r:.16,cr:.5,a:.4,c:k.col[1]})}
function moverMon(dt){
  if(MON.length&&(campoT-=dt)<=0){campoT=.3;M.campo(h.x,h.y,48)}
  for(let i=MON.length;i--;){const m=MON[i],k=MT[m.t];
    if(m.vp<=0){if((m.sale+=dt*(k.jefe?.9:4.5))>=1)MON.splice(i,1);continue}
    if(m.noche&&!esNoche()){m.huye=(m.huye||az(-1.5,0))+dt/1.1;if(m.huye>=1){MON.splice(i,1);continue}}
    let dx=h.x-m.x,dy=h.y-m.y;const d=Math.hypot(dx,dy)||1e-3;dx/=d;dy/=d;m.ti+=dt;m.cd-=dt;m.her-=dt;let vx=0,vy=0;
    if(!m.noche&&d>34&&!k.jefe){MON.splice(i,1);continue}
    if(k.jefe)[vx,vy]=moverJefe(m,k,d,dx,dy,dt);
    else if(m.t=='gusano')[vx,vy]=moverGusano(m,k,d,dx,dy,dt);
    else if(m.est=='pasea'){if(d<k.ve&&J.vida>0){m.est='caza';m.cd=.4;LET.push({txt:'!',x:m.x,y:m.y,z:k.al+.3,t:.2,c:'#ff6a4a',f:26,q:1})}else{if(m.ti>m.sig||!m.sig){m.ti=0;m.sig=az(1.2,3.5);const a=Math.hypot(m.x-m.ox,m.y-m.oy)>4?Math.atan2(m.oy-m.y,m.ox-m.x):az(0,TAU);m.par=Math.random()<.4;m.dx=Math.cos(a);m.dy=Math.sin(a)}if(!m.par){vx=m.dx*m.v*.45;vy=m.dy*m.v*.45}}}
    else if(m.est=='caza'){const ver=d<k.alc+.6&&M.recta(m.x,m.y,h.x,h.y);if(!m.noche&&d>19){m.est='pasea';m.ox=m.x;m.oy=m.y}
      if(m.cd<=0&&d<k.alc&&ver&&!m.huye){m.est='prepara';m.ti=0;m.dx=dx;m.dy=dy;son(VOZM[m.t][0],m)}
      else{let x=dx,y=dy;if(d>1.5&&!M.recta(m.x,m.y,h.x,h.y)){const p=M.paso(m.x,m.y);if(p){const l=Math.hypot(...p)||1;x=p[0]/l;y=p[1]/l}m.enc=1}else m.enc=0;
        let u=1;if(m.t=='esqueleto'&&ver){if(d<4){x=-dx;y=-dy}else if(d<6.5){x=-dy*m.lado;y=dx*m.lado;u=.5}}else if(m.t!='esqueleto'&&d<k.r+.75&&m.cd>0){x=-dy*m.lado;y=dx*m.lado;u=.45}
        const g2=1-Math.exp(-dt*9);m.dx=lerp(m.dx,x,g2);m.dy=lerp(m.dy,y,g2);const l=Math.hypot(m.dx,m.dy)||1;vx=m.dx/l*m.v*u;vy=m.dy/l*m.v*u}}
    else if(m.est=='prepara'){if(m.ti<k.prep*.65){m.dx=dx;m.dy=dy}if(m.ti>=k.prep){m.est='ataca';m.ti=0;m.dio=0;
        if(m.t=='esqueleto'){TIR.push({x:m.x+m.dx*.5,y:m.y+m.dy*.5,z:1.1,vx:m.dx*9.5,vy:m.dy*9.5,t:1.5,da:m.da,m});son('arco',m,1,.85)}
        else if(m.t=='golem'){sacude=Math.max(sacude,d<9?.35:0);son('golem_golpe',m);const cx=m.x+m.dx*1.1,cy=m.y+m.dy*1.1;for(let a=0;a<20;a++){const w=a/20*TAU;puff({x:cx,y:cy,z:.1,vx:Math.cos(w)*4,vy:Math.sin(w)*4,vz:az(.3,1.2),v:.55,r:.18,cr:.5,a:.5})}if(Math.hypot(cx-h.x,cy-h.y)<2.05)herir(m.da,m);romperMuro(m,3,cx,cy,1.9)}
        else son(VOZM[m.t][1],m)}}
    else if(m.est=='ataca'){if(m.t=='slime'||m.t=='lobo'){const q=m.t=='lobo'?9.2:5.2;vx=m.dx*q;vy=m.dy*q;if(!m.dio&&d<k.r+.5){m.dio=1;herir(m.da,m)}}if(m.ti>k.dur){m.est='caza';m.ti=0;m.cd=k.pausa*az(.85,1.2)}}
    if(m.huye>0){vx*=.2;vy*=.2}
    // se separan entre ellos
    if(!m.oc)for(const o of MON)if(o!==m&&toca(o)){const ax=m.x-o.x,ay=m.y-o.y,r=k.r+MT[o.t].r,q=ax*ax+ay*ay;if(q<r*r&&q>1e-6){const l=Math.sqrt(q),f=(r-l)*(k.jefe?0:m.t=='golem'?1:5);m.x+=ax/l*f*dt;m.y+=ay/l*f*dt}}
    const x0=m.x,y0=m.y;m.x+=(vx+m.kx)*dt;m.y+=(vy+m.ky)*dt;const f=Math.exp(-dt*9);m.kx*=f;m.ky*=f;if(m.t!='gusano')M.empujar(m,Math.min(k.r,.42));m.va=Math.hypot(m.x-x0,m.y-y0)/dt;
    // si no hay camino hasta el héroe, rompe el muro que le estorba
    if(m.est=='caza'&&(m.enc||k.jefe&&d>3.5)&&m.va<m.v*.45){if((m.atas+=dt)>1.1){m.atas=0;romperMuro(m,m.t=='golem'||k.jefe?3:1,m.x+dx*(k.jefe?1:.7),m.y+dy*(k.jefe?1:.7),k.jefe?1.7:1.25)}}else m.atas=Math.max(0,m.atas-dt);
    const giro=m.est=='caza'&&m.t=='esqueleto'&&d<6.5?[dx,dy]:[m.dx,m.dy];if(giro[0]||giro[1])m.dir=dirDe(giro[0],giro[1]*SQ);m.an+=dt*k.fps*lim(m.va/k.v,.15,1.4)}
  // proyectiles: flechas de los esqueletos y navajas del héroe
  for(let i=TIR.length;i--;){const p=TIR[i];p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;let fin=p.t<0;const c=M.celda(p.x,p.y);if(!fin&&M.cercaDe(p.x,p.y).some(q=>!TIPOS[q.o.t].pisa&&(TIPOS[q.o.t].c[0][2]>.35||TIPOS[q.o.t].obra)&&Math.hypot((p.x-q.x)/q.a,(p.y-q.y)/q.b)<1)){fin=true;esquirlas(p.x,p.y,1,'madera')}
    if(!fin&&p.mio){for(const m of MON)if(toca(m)&&!p.ya.has(m)&&Math.hypot(m.x-p.x,m.y-p.y)<MT[m.t].r+.3){p.ya.add(m);const l=Math.hypot(p.vx,p.vy);pegar(m,p.da,p.vx/l,p.vy/l,.4);if(p.ya.size>1)fin=true;break}}
    else if(!fin&&Math.hypot(p.x-h.x,p.y-h.y)<.42&&h.an!='esquivar'){herir(p.da,p.m);fin=true}
    if(fin||c<0)TIR.splice(i,1)}
  for(let i=TRA.length;i--;){const p=TRA[i];p.t-=dt;p.cd-=dt;if(p.t<0){TRA.splice(i,1);continue}if(p.cd<=0)for(const m of MON)if(toca(m)&&cerca(m,p)<.75+MT[m.t].r){p.cd=.55;pegar(m,p.da,0,0,0)}}
  if(hab('lluvia')&&(lluT-=dt)<=0){let b=null,bd=9;for(const m of MON)if(m.vp>0&&m.est!='pasea'){const d=cerca(m,h);if(d<bd){bd=d;b=m}}if(b){lluT=[9,9,6,4][hab('lluvia')];for(let i=0;i<7;i++)CAE.push({x:b.x+az(-1.2,1.2),y:b.y+az(-1,1),z:7+i*.9+az(0,.5),fin:0});for(const c of CAE.slice(-7,-6)){c.x=b.x;c.y=b.y}son('arco',null,1.1,.8)}else lluT=.5}
  for(let i=CAE.length;i--;){const c=CAE[i];if(c.fin){if((c.fin-=dt)<=0)CAE.splice(i,1);continue}c.z-=17*dt;if(c.z<=0){c.z=0;c.fin=.5;son('clava',c,.8);for(const m of MON)if(toca(m)&&cerca(m,c)<.8+MT[m.t].r)pegar(m,poder()*.55,0,0,0)}}}
function romperMuro(m,n,x,y,r){for(const q of M.cercaDe(x,y))if(TIPOS[q.o.t].obra&&Math.hypot(q.x-x,q.y-y)<r){const o=q.o;o.m=1;esquirlas(q.x,q.y,.7,'metal');son('madera',o);o.n+=n/(1+.4*hab('piel'));if(o.n>=8){repintar(o);M.quitar(o);J.obra=J.obra.filter(k=>k[1]!=o.x||k[2]!=o.y)}return}}
// gusano de arena: viaja bajo el suelo (oc), avisa con un círculo, brota y queda un rato afuera
let gusanoVisto=pref.gus||0;
function moverGusano(m,k,d,dx,dy,dt){m.polvo=(m.polvo||0)-dt;
  if(m.est=='pasea'){if(d<k.ve&&J.vida>0){m.est='caza';m.cd=.6}else return[0,0]}
  if(m.est=='caza'){m.oc=true;m.dx=dx;m.dy=dy;if(m.polvo<=0){m.polvo=.07;puff({x:m.x+az(-.3,.3),y:m.y+az(-.2,.2),z:.1,vx:az(-.7,.7),vy:az(-.4,.4),vz:az(.3,1.1),v:az(.4,.8),r:.13,cr:.4,a:.42})}
    if(!gusanoVisto&&d<8){gusanoVisto=pref.gus=1;guardarPref();aviso('¡Gusano de arena! Sal del círculo y pégale cuando asome.');avisoFin=reloj+4.5}
    if(d<k.alc&&m.cd<=0&&!m.huye){m.est='prepara';m.ti=0;son('gusano_cava',m);return[0,0]}
    const u=d<.3?0:m.cd>0&&d<3?-.35:1;return[dx*m.v*u,dy*m.v*u]}
  if(m.est=='prepara'){if(m.polvo<=0){m.polvo=.05;puff({x:m.x+az(-.8,.8),y:m.y+az(-.5,.5),z:.05,vz:az(.4,1.4),v:.5,r:.11,cr:.4,a:.45})}
    if(m.ti<k.prep){const c=M.celda(h.x,h.y);if(m.ti<.3&&d>.05&&c>=0)return[dx*Math.min(4.4,d*9),dy*Math.min(4.4,d*9)];return[0,0]}
    m.est='ataca';m.ti=0;m.oc=false;m.mord=0;m.dx=dx;m.dy=dy;sacude=Math.max(sacude,.26);son('gusano_sale',m);for(let a=0;a<18;a++){const w=a/18*TAU;puff({x:m.x,y:m.y,z:.1,vx:Math.cos(w)*3.4,vy:Math.sin(w)*3.4,vz:az(.8,3),g:6,v:.7,r:.15,cr:.4,a:.55})}if(d<1.35)herir(m.da,m);return[0,0]}
  if(m.est=='ataca'){if(m.ti>k.dur){m.est='fuera';m.ti=0}return[0,0]}
  if(m.est=='fuera'){if(m.ti<2.6||m.mord&&m.ti-m.mord<.4){if(!(m.mord&&m.ti-m.mord<.4)){m.dx=dx;m.dy=dy}if(!m.mord&&m.ti>1.1&&d<2.5){m.mord=m.ti;son('gusano_sale',m,.5,1.4);if(d<2.3)m.pega=m.ti+.16}if(m.pega&&m.ti>m.pega){m.pega=0;if(d<2.35&&dx*m.dx+dy*m.dy>.5)herir(m.da*.7,m)}}else{m.est='entra';m.ti=0;son('gusano_cava',m,.8)}return[0,0]}
  if(m.est=='entra'&&m.ti>.35){m.est='caza';m.oc=true;m.ti=0;m.mord=0;m.cd=k.pausa*az(.8,1.3)}return[0,0]}
// golpe del héroe contra monstruos
function golpearMon(){golpes++;const w=armaH(),gi=hab('giro')&&golpes%(5-hab('giro'))==0,al=gi?(w=='lanza'?2.9:2.35):1.55;let dio=false;h.gira=gi?.3:0;
  if(w=='arco'){const n=gi?8:1;for(let i=0;i<n;i++){const a=Math.atan2(h.ey,h.ex)+i/n*TAU,c=Math.cos(a),s=Math.sin(a);TIR.push({x:h.x+c*.5,y:h.y+s*.5,z:1.05,vx:c*16,vy:s*16,t:.66,da:poder()*(i?.7:1),mio:1,fl:1,ya:new Set})}}
  else if(!gi&&w=='lanza'){for(const m of MON){if(!toca(m))continue;const dx=m.x-h.x,dy=m.y-h.y,r=MT[m.t].r,l=dx*h.ex+dy*h.ey,q=Math.abs(dx*h.ey-dy*h.ex);if(l<-.2||l>2.75+r||q>.42+r)continue;dio=true;pegar(m,poder(),h.ex,h.ey,1.15)}}
  else if(!gi&&w=='martillo'){const cx=h.x+h.ex*1.35,cy=h.y+h.ey*1.35;for(const m of MON){if(!toca(m))continue;if(Math.hypot(m.x-cx,m.y-cy)>1.6+MT[m.t].r*.8)continue;const dx=m.x-h.x,dy=m.y-h.y,d=Math.hypot(dx,dy)||1;dio=true;pegar(m,poder(),dx/d,dy/d,1.7)}
    sacude=Math.max(sacude,.2);son('golem_golpe',null,.75,1.15);for(let a=0;a<12;a++){const u=a/12*TAU;puff({x:cx,y:cy,z:.08,vx:Math.cos(u)*3.2,vy:Math.sin(u)*3.2,vz:az(.3,1),v:.45,r:.13,cr:.4,a:.45})}}
  else
  for(const m of MON){if(!toca(m))continue;const dx=m.x-h.x,dy=m.y-h.y,d=Math.hypot(dx,dy)||1e-3,r=MT[m.t].r;if(d>al+r)continue;if(!gi&&d>r+.35&&(dx*h.ex+dy*h.ey)/d<.15)continue;dio=true;pegar(m,poder()*(gi?1.25:1),dx/d,dy/d)}
  if(dio)sacude=Math.max(sacude,.12);const n=hab('navaja')*(w=='martillo'||golpes%2||w!='arco');for(let i=0;i<n;i++){const a=Math.atan2(h.ey,h.ex)+(i-(n-1)/2)*.24;TIR.push({x:h.x+Math.cos(a)*.4,y:h.y+Math.sin(a)*.4,z:.9,vx:Math.cos(a)*12,vy:Math.sin(a)*12,t:.62,da:poder()*.5,mio:1,ya:new Set})}return dio}
function monCuadro(m){const k=MT[m.t];if(m.t=='gusano'){if(m.oc&&m.vp>0)return'gusano_monte_0_0';const q=m.vp<=0?m.sale>.6?0:1:m.est=='ataca'?Math.min(2,m.ti/k.dur*3|0):m.est=='entra'?(m.ti<.16?1:0):m.mord&&m.ti-m.mord<.4?4:2+((m.ti*3.2|0)&1);return'gusano_fuera_'+q+'_'+m.dir}if(k.jefe&&(m.est=='jprep'||m.est=='jgolpe')){const g=m.est=='jgolpe',a={onda:'golpe',carga:'pinza'}[m.jq]||m.jq;if(m.jq=='carga'&&g)return`${m.t}_andar_${(reloj*22|0)%4}_${m.dir}`;return`${m.t}_${a}_${a=='golpe'?(g?2:m.ti>m.T*.4?1:0):+g}_${m.dir}`}if(m.est=='prepara')return`${m.t}_atacar_${m.t=='golem'&&m.ti>k.prep*.4?1:0}_${m.dir}`;if(m.est=='ataca')return`${m.t}_atacar_${m.t=='golem'?2:1}_${m.dir}`;return`${m.t}_andar_${(m.an|0)%k.n}_${m.dir}`}
const monAlfa=m=>m.vp<=0?1-m.sale:m.huye>0?1-m.huye:1;
function sombraMon(m,sol){const jf=MT[m.t].jefe,s=HOJAS[jf?'jef':'mon'][monCuadro(m)],x=sx(m.x),y=sy(m.y),a=monAlfa(m),r=MT[m.t].r;if(x<-4*PPM*E||y<-4*PPM*E||x>W+4*PPM*E||y>H+4*PPM*E)return;
  if(sol>.02){g.globalAlpha=.6*sol*a;const z=2*E*(MT[m.t].z||1);g.drawImage(jf?img.jef_s:img.mon_s,s[6],s[7],s[8],s[9],x-s[10]*z,y-s[11]*z,s[8]*z,s[9]*z)}g.globalAlpha=.36*a;g.fillStyle='#35101c';g.beginPath();g.ellipse(x,y,r*1.05*PPM*E,r*.68*PPM*E,0,0,TAU);g.fill();
  g.globalAlpha=1}
// círculo rojo: ahí va a caer el golpe del gólem. Se dibuja sobre la oscuridad para que se vea de noche
function avisos(){for(const m of MON)if((m.t=='golem'||m.t=='gusano')&&m.vp>0&&m.est=='prepara'){const gu=m.t=='gusano',u=Math.min(1,m.ti/MT[m.t].prep),cx=sx(m.x+(gu?0:m.dx*1.1)),cy=sy(m.y+(gu?0:m.dy*1.1)),R=(gu?1.3:2.05)*PPM*E;g.globalAlpha=.26;g.fillStyle='#ff2f1f';g.beginPath();g.ellipse(cx,cy,R*u,R*u*SQ,0,0,TAU);g.fill();g.globalAlpha=.9;g.strokeStyle='#ff5a3d';g.lineWidth=3*dpr;g.beginPath();g.ellipse(cx,cy,R,R*SQ,0,0,TAU);g.stroke()}g.globalAlpha=1}
function monstruo(m){const hj=MT[m.t].jefe?'jef':'mon',k=monCuadro(m),x=sx(m.x),y=sy(m.y),a=monAlfa(m)*(hj=='jef'&&m.y>h.y&&m.y-h.y<4&&Math.abs(m.x-h.x)<2.2?.62:1),e=(m.vp<=0?1-m.sale*.35:1)*(MT[m.t].z||1),al=MT[m.t].al*.766*PPM*E;if(x<-200*dpr||y<-60*dpr||x>W+200*dpr||y>H+400*dpr)return;let t=m.vp<=0&&hj=='jef'?az(-3,3)*dpr:0;if(m.est=='prepara'&&m.t!='golem')t=Math.sin(m.ti*70)*(m.oc?2.2:1.3)*dpr;
  sprite(hj,img[hj],k,x+t,y,e,a);if(m.her>0||(m.est=='prepara'&&m.t!='golem'&&!m.oc&&m.ti%.16<.07)){g.globalCompositeOperation='lighter';sprite(hj,img[hj],k,x+t,y,e,hj=='jef'?.4:m.her>0?.95:.4);g.globalCompositeOperation='source-over'}
  if(toca(m)&&m.vp<m.mx&&hj=='mon'){const w=(m.t=='golem'?64:36)*dpr,q=4.5*dpr,Yb=y-al-(m.t=='golem'?26:15)*dpr;g.globalAlpha=a;g.fillStyle='#2b0c14c8';g.fillRect(x-w/2-dpr,Yb-dpr,w+2*dpr,q+2*dpr);g.fillStyle='#ff4a2e';g.fillRect(x-w/2,Yb,w*m.vp/m.mx,q);g.globalAlpha=1}}
function tiro(p){const x=sx(p.x),y=sy(p.y,p.z),a=Math.atan2(p.vy*SQ,p.vx),l=(p.fl?.5:p.mio?.32:.62)*PPM*E;g.globalAlpha=.3;g.fillStyle='#35101c';g.beginPath();g.ellipse(x,sy(p.y),l*.4,l*.14,0,0,TAU);g.fill();g.globalAlpha=1;g.save();g.translate(x,y);g.rotate(a);g.lineCap='round';
  if(p.fl){g.strokeStyle='#2b0c14';g.lineWidth=5*dpr;g.beginPath();g.moveTo(-l,0);g.lineTo(l*.6,0);g.stroke();g.strokeStyle='#e9d3a6';g.lineWidth=2.4*dpr;g.stroke();g.fillStyle='#ff6a3d';g.fillRect(-l,-l*.13,l*.4,l*.26);g.fillStyle='#eef6f5';g.beginPath();g.moveTo(l,0);g.lineTo(l*.5,-l*.19);g.lineTo(l*.5,l*.19);g.closePath();g.fill()}
  else if(p.mio){g.fillStyle='#e9f3f2';g.strokeStyle='#2b0c14';g.lineWidth=1.5*dpr;g.beginPath();g.moveTo(l,0);g.lineTo(0,-l*.2);g.lineTo(-l*.9,0);g.lineTo(0,l*.2);g.closePath();g.stroke();g.fill()}
  else{g.strokeStyle='#2b0c14';g.lineWidth=5*dpr;g.beginPath();g.moveTo(-l,0);g.lineTo(l*.6,0);g.stroke();g.strokeStyle='#ffd9a0';g.lineWidth=2.4*dpr;g.stroke();g.fillStyle='#ff5a3d';g.beginPath();g.moveTo(l,0);g.lineTo(l*.45,-l*.2);g.lineTo(l*.45,l*.2);g.closePath();g.fill()}g.restore()}
function enSuelo(){for(const p of TRA){const x=sx(p.x),y=sy(p.y),r=PPM*E;g.globalAlpha=Math.min(1,p.t);for(let i=0;i<9;i++){const a=i*2.4+p.x,d=(.15+.6*((i*.37)%1))*r,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d*SQ,q=.11*r;g.strokeStyle='#2b0c14';g.lineWidth=4*dpr;g.lineCap='round';g.beginPath();g.moveTo(u-q,v+q*.5);g.lineTo(u,v-q*1.3);g.lineTo(u+q,v+q*.5);g.stroke();g.strokeStyle='#d5dde0';g.lineWidth=1.8*dpr;g.stroke()}g.globalAlpha=1}
  for(const c of CAE)if(!c.fin){g.globalAlpha=lim(1-c.z/12,.08,.45);g.fillStyle='#35101c';g.beginPath();g.ellipse(sx(c.x),sy(c.y),.22*PPM*E,.13*PPM*E,0,0,TAU);g.fill();g.globalAlpha=1}}
function lluvia(){g.lineCap='round';for(const c of CAE){const x=sx(c.x),y=sy(c.y,c.z),l=.7*PPM*E;g.globalAlpha=c.fin?c.fin*2:1;g.strokeStyle='#2b0c14';g.lineWidth=5*dpr;g.beginPath();g.moveTo(x+l*.12,y-l);g.lineTo(x,y);g.stroke();g.strokeStyle='#8ff0e6';g.lineWidth=2.4*dpr;g.stroke()}g.globalAlpha=1}
// cofres y tesoros
function abrirCofre(o){const k=TIPOS[o.t].cofre,x=o.x,y=o.y+.45;if(k<4)J.cofres++;esquirlas(o.x,o.y+.1,.6,k==3?'roca':k==4?'metal':'madera');son(k==3?'cava':'cofre',o);son(k==2||k==4?'f_oro':'f_cofre',null,1,1,.25);
  if(k==4){J.zorro=1;nacerZorro(o.x,o.y+.3);aviso('¡Rescataste al zorro! Pelea contigo y te trae cosas.');avisoFin=reloj+4.5;corazones()}
  else if(k==1){soltarBotin('moneda',4,x,y);soltarBotin('xp',3,x,y,2);soltarBotin(['chatarra','piedra','tuna'][Math.random()*3|0],4,x,y);if(Math.random()<.35){curar(30);letrero('Vida +30',h.x,h.y,'#a7e07a')}}
  else if(k==3){soltarBotin('moneda',7,x,y);soltarBotin('cristal',1,x,y);if(Math.random()<.4)emboscada(fz()<2?3:4)}
  else{if(!J.tiene.volante){J.tiene.volante=1;letrero('¡Volante del auto!',h.x,h.y,'#ffd23f')}soltarBotin('moneda',15,x,y);soltarBotin('cristal',3,x,y);J.raro++;J.raroT=1;J.raroDe='Cofre dorado';emboscada(fz()<2?4:5)}if(k<4&&fij('mochila'))soltarBotin(['chatarra','piedra','tuna'][Math.random()*3|0],2*fij('mochila'),x,y)}
function emboscada(n){aviso('¡Emboscada!');son('f_oleada',null,.8);M.campo(h.x,h.y,48);for(let i=0;i<n;i++){const p=lugar(5,9);if(p){const l=TIPOSDIA().filter(t=>t!='golem'&&t!='gusano'),m=crearMon(l[Math.random()*l.length|0],...p,false);m.est='caza';m.cd=1;for(let j=0;j<8;j++)puff({x:m.x+az(-.4,.4),y:m.y,z:.1,vx:az(-1,1),vz:az(.5,2),v:.7,r:.2,cr:.5,a:.5})}}}

/* ---------- el zorro ---------- */
let Z=null;
const nacerZorro=(x,y)=>{Z={zo:1,x,y,dx:0,dy:1,dir:6,an:'andar',t:0,cd:1,mt:0,lleva:[],lejos:0,quieto:0,huele:20,m:null}};
function corazones(){if(Z)for(let i=0;i<5;i++)puff({x:Z.x+az(-.3,.3),y:Z.y,z:az(.7,1),vx:az(-.3,.3),vz:az(.6,1.2),v:az(.7,1.1),r:.05,c:'255,110,130',a:1,k:1})}
function moverZorro(dt){if(!J.zorro||auto){Z=null;return}if(!Z)nacerZorro(h.x-h.ex*.9,h.y-h.ey*.9);const z=Z;z.cd-=dt;z.t+=dt;let X=h.x,Y=h.y,v=0,para=1.5;const dh=cerca(z,h);z.quieto=h.an=='quieto'?z.quieto+dt:0;
  if(z.an=='morder'){if(z.t>.3){z.an='andar';z.t=0}return}
  if(z.m&&(!toca(z.m)||cerca(z.m,h)>8.5))z.m=null;
  if(!z.m&&z.cd<=0){let bd=7;for(const m of MON)if(toca(m)&&!m.huye&&(m.est!='pasea'||cerca(m,h)<4)){const d=cerca(m,h);if(d<bd&&M.recta(z.x,z.y,m.x,m.y)){bd=d;z.m=m}}if(!z.m)z.cd=.25}
  const sg=mis&&mis.sigue&&!misT&&M.lug[mis.sigue];let bo=null;if(!sg&&!z.m&&z.lleva.length<4){let bd=8.5;for(const b of BOT)if(b.e>.9&&!z.lleva.includes(b)&&cerca(b,h)>2.2&&cerca(b,h)<9){const d=cerca(b,z);if(d<bd&&M.recta(z.x,z.y,b.x,b.y)){bd=d;bo=b}}}
  if(z.m&&z.cd<=0){X=z.m.x;Y=z.m.y;v=6.8;para=MT[z.m.t].r+.45}else if(sg){if(rutaDe!=sg){rutaDe=sg;M.ruta(sg.x,sg.y)}para=.2;const p=dh<7&&cerca(z,sg)>1.9&&M.sigue(z.x,z.y,3);if(p){X=p[0];Y=p[1];v=dh<3?6:dh<5?5:3.6}else{z.quieto=1;if((z.lla=(z.lla||3)-dt)<0){z.lla=5;son('zorro',z)}}}else if(bo){X=bo.x;Y=bo.y;v=6.2;para=.35}else{if(Math.abs(z.x-h.x)>.3)z.lado=z.x>h.x?1:-1;X=h.x+(z.lado||1)*1.05;Y=h.y+.12;para=.25;const dp=Math.hypot(X-z.x,Y-z.y);v=dh>5?6.6:dh>2.4||z.lleva.length?5:dp>.9||(dp>.3&&z.an=='andar')?3:0}
  let dx=X-z.x,dy=Y-z.y;const d=Math.hypot(dx,dy)||1e-3;dx/=d;dy/=d;
  if(d<para){v=0;if(z.m&&z.cd<=0){z.an='morder';z.t=0;z.cd=1.15;z.dx=dx;z.dy=dy;z.dir=dirDe(dx,dy*SQ);pegar(z.m,poderZorro(),dx,dy,.35);z.m=null;son('zorro_muerde',z);return}if(bo)z.lleva.push(bo)}
  // si se queda atrás o detrás de un muro, da un salto y aparece a tu lado
  z.lejos=dh>12||(dh>3&&!sg&&!z.m&&!bo&&!M.recta(z.x,z.y,h.x,h.y))?z.lejos+dt:0;if(dh>17||z.lejos>1.2){z.x=h.x-h.ex*.9;z.y=h.y-h.ey*.9;z.lejos=0;z.lleva.length=0;M.empujar(z,.2)}
  if(v){const q=1-Math.exp(-dt*10);z.dx=lerp(z.dx,dx,q);z.dy=lerp(z.dy,dy,q);const l=Math.hypot(z.dx,z.dy)||1;z.x+=z.dx/l*v*dt;z.y+=z.dy/l*v*dt;M.empujar(z,.2);z.dir=dirDe(z.dx,z.dy*SQ);if(z.an!='andar'){z.an='andar';z.t=0}}
  else if(z.an=='andar'&&z.quieto>.8){z.an='sentado';z.t=0;z.dir=dirDe(h.x-z.x,(h.y-z.y)*SQ);if(!MON.some(m=>m.vp>0&&cerca(m,h)<12)&&Math.random()<.35)corazones()}
  z.va=v;z.lleva=z.lleva.filter(b=>BOT.includes(b)&&cerca(b,h)>2.1);z.lleva.forEach((b,i)=>{b.x=z.x-z.dx*.15*i;b.y=z.y+.02;b.z=.45+i*.12;b.vx=b.vy=b.vz=0});
  // olfato: descubre en el mapa un cofre cercano
  if((z.huele-=dt)<=0){z.huele=50;let c=null,bd=26;for(const o of M.o)if((TIPOS[o.t].cofre||0)&&o.id>=0&&!visto(o.x,o.y)){const d=cerca(o,h);if(d<bd){bd=d;c=o}}if(c&&!jefeVivo()&&!esNoche()){revelar(c.x,c.y,2);aviso('Tu zorro olió un tesoro. Míralo en el mapa.');son('zorro',z,1.4);son('f_hallazgo',null,.8,1,.4)}else z.huele=8}}
const poderZorro=()=>(J.arma?17:10)*.32*(fij('zorro')?1.5:1)*(1+.06*(J.niv-1))*(1+.08*fij('brazo'));
const cuadroZorro=z=>'zorro_'+z.an+'_'+(z.an=='andar'?(z.va?(z.t*15|0)%6:0):z.an=='sentado'?(z.t*1.6|0)%2:z.t>.08?1:0)+'_'+z.dir;
function sombraZorro(sol){if(!Z||auto)return;const s=HOJAS.mon[cuadroZorro(Z)],x=sx(Z.x),y=sy(Z.y),f=2*E*1.45;if(sol>.02){g.globalAlpha=.58*sol;g.drawImage(img.mon_s,s[6],s[7],s[8],s[9],x-s[10]*f,y-s[11]*f,s[8]*f,s[9]*f)}g.globalAlpha=.32;g.fillStyle='#35101c';g.beginPath();g.ellipse(x,y,.26*PPM*E,.15*PPM*E,0,0,TAU);g.fill();g.globalAlpha=1}
function zorro(z){sprite('mon',img.mon,cuadroZorro(z),sx(z.x),sy(z.y),1.45)}

/* ---------- clima: tormenta de arena de día, tormenta eléctrica de noche ---------- */
let arenaI=0,rayosI=0,cubierto=false,VX=1.5,VY=.35,rayT=0,brillo=0,climaAnt='',arenaD=0;const RAY=[];
const TARENA=27,TRAYOS=30;
// el clima de cada día sale de la semilla y del número de día: así es igual al volver a abrir la partida
let planK='',plan={};
function climaDia(){const co=J.dec.corazon,cal=co=='apagar'?.5:1,k=M.semilla+'_'+dia+co;if(k==planK)return plan;planK=k;const r=azar(M.semilla^dia*7919);r();const a=r(),b=r(),c=r(),e=r(),w=r()*TAU;plan={arena:dia==2?40:dia>2&&a<.6*cal?20+b*34:0,rayos:dia==4||dia>5&&c<.5*cal?DIA+7+e*18:0,lluvia:co=='reparar'&&a>.4?14+e*40:0,vx:Math.cos(w)<0?-1.5:1.5,vy:Math.sin(w)*.5};return plan}
const fuerza=(t0,T)=>t0?Math.min(liso(t0,t0+4,tDia),1-liso(t0+T-4,t0+T,tDia)):0;
function aCubierto(){if(auto||fuegos.some(f=>cerca(f,h)<3.4)||Math.hypot(h.x,h.y+3.2)<3)return true;for(const q of M.cercaDe(h.x,h.y))if(ABRIGO.test(q.o.t)&&Math.hypot((h.x-q.x)/(q.a+1.15),(h.y-q.y)/(q.b+1.15))<1)return true;return false}
function moverClima(dt){if(J.tut<TUTORIAL.length){arenaI=rayosI=0;return}buscarRefugio(dt);const p=climaDia();VX=p.vx;VY=p.vy;const fin=p.arena+TARENA;arenaI=fuerza(p.arena,TARENA);rayosI=fuerza(p.rayos,TRAYOS);brillo=Math.max(0,brillo-dt*3.2);
  const antes=climaAnt,ahora=arenaI>0?'arena':rayosI>0?'rayos':p.arena&&tDia>p.arena-7&&tDia<p.arena?'viene':'';climaAnt=ahora;
  if(ahora!=antes){if(ahora=='viene'){aviso('Viene una tormenta de arena. Refúgiate junto a una roca grande, un auto o el fuego.');avisoFin=reloj+5;son('trueno',null,.35,.7)}
    if(ahora=='arena'&&dia>=3&&zonaH()!='canon'){M.campo(h.x,h.y,48);for(let i=0;i<Math.min(2,dia-2);i++){const q=lugar(10,16);if(q&&!MON.some(m=>m.t=='gusano'&&i))crearMon('gusano',...q,false).est='caza'}}
    if(ahora=='rayos'){aviso('Tormenta eléctrica. Aléjate de los círculos amarillos: también lastiman a los monstruos.');avisoFin=reloj+5;rayT=3}
    if(antes=='arena'&&ahora!='arena'&&tDia>=fin-1)desenterrar();if(antes=='rayos'&&ahora!='rayos'){if(brotar(0))aviso('La lluvia llenó de tunas los nopales.')}}
  cubierto=arenaI>0&&aCubierto();
  if(arenaI>.6&&!cubierto&&J.vida>30){J.vida-=dt*1.6;if((arenaD-=dt)<=0){arenaD=1.6;h.roja=.12}}
  if(rayosI>.6&&!RAY.some(r=>r.t<r.T)&&(rayT-=dt)<=0){rayT=az(.7,1.6);const n=fz()>4?3:2;for(let i=0;i<n;i++){const w=az(0,TAU),q=i?az(1.5,5.5):az(0,1.2);RAY.push({x:h.x+(i?Math.cos(w)*q:h.vx||0),y:h.y+(i?Math.sin(w)*q:0),r:1.45,t:-i*.22,T:1.15})}}
  for(let i=RAY.length;i--;){const r=RAY[i],a=r.t;r.t+=dt;if(a<r.T&&r.t>=r.T){brillo=1;sacude=Math.max(sacude,.24);son('rayo',r);esquirlas(r.x,r.y,.2,'roca');for(let k=0;k<10;k++){const w=k/10*TAU;puff({x:r.x,y:r.y,z:.1,vx:Math.cos(w)*3,vy:Math.sin(w)*3,vz:az(.3,1.4),v:.5,r:.13,cr:.4,a:.5})}
      if(Math.hypot(h.x-r.x,h.y-r.y)<r.r+.1&&herir(14+fz()*2,null))J.causa='rayo';for(const m of MON)if(toca(m)&&cerca(m,r)<r.r+MT[m.t].r)pegar(m,70+fz()*30,0,0,0)}if(r.t>r.T+.35)RAY.splice(i,1)}}
function brotar(min){let n=0;for(const id in J.cam){const c=J.cam[id],o=M.porId[id];if(o&&o.t0=='nopal'&&c[2]<=dia-min){repintar(o);M.renacer(o);repintar(o);delete J.cam[id];n++}}return n}
function desenterrar(){M.campo(h.x,h.y,48);let n=0;for(let i=0;i<60&&n<2;i++){const p=lugar(6,17);if(!p||[-1,0,1].some(a=>[-1,0,1].some(b=>M.rejilla()[M.celda(p[0]+a,p[1]+b)]))||M.o.some(o=>TIPOS[o.t].cofre&&Math.hypot(o.x-p[0],o.y-p[1])<4))continue;const o=M.poner('equis',...p);J.obra.push(['equis',...p]);repintar(o);revelar(p[0],p[1],2);n++}if(n){aviso('La tormenta desenterró tesoros. Míralos en el mapa.');avisoFin=reloj+4.5;son('f_hallazgo')}guardar()}
const velo=lienzo(1,1),gv=velo.getContext('2d'),raya=Array.from({length:calma?14:46},()=>({x:Math.random(),y:Math.random(),v:az(.75,1.35),l:az(.5,1.3)}));
function pintarClima(){if(arenaI>0){if(velo.width!=luz.width||velo.height!=luz.height){velo.width=luz.width;velo.height=luz.height}const w=velo.width,a=velo.height,x=sx(h.x)/6,y=sy(h.y,.8)/6,k=arenaI*(cubierto?.72:1),os=esNoche()?.45:1,c=[214*os,140*os,82*os].map(v=>v|0);gv.globalCompositeOperation='copy';const d=gv.createRadialGradient(x,y,2.1*PPM*E/6,x,y,6.4*PPM*E/6);d.addColorStop(0,`rgba(${c},${.12*k})`);d.addColorStop(.55,`rgba(${c},${.55*k})`);d.addColorStop(1,`rgba(${c},${.86*k})`);gv.fillStyle=d;gv.fillRect(0,0,w,a);g.imageSmoothingEnabled=true;g.drawImage(velo,0,0,w*6,a*6);
    const s=VX<0?-1:1;g.lineCap='round';for(const r of raya){const A=W+300*dpr,x=((r.x*A+s*reloj*980*r.v*dpr-X*.8)%A+A)%A-150*dpr,y=((r.y*H+reloj*210*r.v*dpr+Math.sin(reloj*3+r.x*20)*16*dpr-Y*.8)%H+H)%H;g.strokeStyle=`rgba(255,226,180,${.30*arenaI*r.l})`;g.lineWidth=(1+r.l*1.4)*dpr;g.beginPath();g.moveTo(x,y);g.lineTo(x-s*r.l*95*dpr,y-r.l*17*dpr);g.stroke()}}
  const llu=Math.max(rayosI,lluI),ya=performance.now()/1000;if(llu>0){g.fillStyle=`rgba(40,58,110,${.22*rayosI+.10*lluI})`;g.fillRect(0,0,W,H);g.lineCap='round';g.strokeStyle=`rgba(190,215,255,${.34*llu})`;g.lineWidth=1.3*dpr;g.beginPath();for(const r of raya)for(const u of[0,.5]){const x=((((r.x+u)%1)*W+ya*-160*dpr-X)%W+W)%W,y=((((r.y+u)%1)*H+ya*1250*r.v*dpr-Y)%H+H)%H;g.moveTo(x,y);g.lineTo(x+4*dpr,y-26*r.l*dpr)}g.stroke()}
  for(const r of RAY){if(r.t<0)continue;const x=sx(r.x),y=sy(r.y),R=r.r*PPM*E;if(r.t<r.T){const u=r.t/r.T;g.globalAlpha=.25;g.fillStyle='#ffe14a';g.beginPath();g.ellipse(x,y,R*u,R*u*SQ,0,0,TAU);g.fill();g.globalAlpha=.95;g.strokeStyle='#ffe98a';g.lineWidth=3*dpr;g.beginPath();g.ellipse(x,y,R,R*SQ,0,0,TAU);g.stroke()}
    else{const u=1-(r.t-r.T)/.35;g.globalAlpha=u;g.lineJoin='round';for(const[l,c]of[[13,'#7fa8ff66'],[6,'#cfe0ff'],[2.4,'#fff']]){g.strokeStyle=c;g.lineWidth=l*dpr;g.beginPath();g.moveTo(x,y);const n=9,top=y+20*dpr;for(let i=1;i<=n;i++)g.lineTo(x+Math.sin(i*12.9+r.x*31)*26*dpr*(i<n?1:.4)+i*5*dpr,y-top*i/n);g.stroke()}}g.globalAlpha=1}
  if(brillo>0){g.fillStyle=`rgba(215,228,255,${Math.min(3,brillo)*(calma?.08:.24)})`;g.fillRect(0,0,W,H)}
  // un destello de linterna en lo alto de la torre
  if(destello>0){const o=M.lug[brasa[0]],x=sx(o.x),y=sy(o.y,brasa[1]),R=brasa[2]*PPM*E,k=Math.min(1,destello*1.4),d=g.createRadialGradient(x,y,0,x,y,R);d.addColorStop(0,`rgba(255,250,215,${k})`);d.addColorStop(.16,`rgba(255,226,140,${.75*k})`);d.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=d;g.fillRect(x-R,y-R,2*R,2*R)}
  if(negro>0){g.fillStyle=`rgba(20,8,12,${Math.min(1,negro)})`;g.fillRect(0,0,W,H)}}
const ICL={arena:'M2 7h13a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H2zM2 12h17a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H2zM2 17h9a2.500 2.500 0 1 1-2.500 2.500h2a.5.5 0 1 0 .5-.5H2z',rayo:'M13 1L4 14h7l-2 9 10-14h-7z'};
function hudClima(){const jf=jefeVivo(),n=esNoche()&&ola?vivos():0,c=estado!='juego'||jf?'':arenaI>.15?(cubierto?'bien':'mal'):rayosI>.15?'rayo':n||esNoche()&&ola&&ola<3?'noche':'';const e=$('clima');fijar(e,'hidden',!c);if(!c)return;fijar(e,'className',c);const p=e.querySelector('path'),d=c=='noche'?'M12 2a7 7 0 0 1 7 7v5l-2 2v3h-3v-2h-1v2h-2v-2h-1v2H7v-3l-2-2V9a7 7 0 0 1 7-7zM9 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM15 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4z':ICL[c=='rayo'?'rayo':'arena'];if(p.getAttribute('d')!=d)p.setAttribute('d',d);
  fijar(e.lastElementChild,'textContent',c=='rayo'?'Tormenta eléctrica':c=='bien'?'A cubierto':c=='mal'?(refu?'Refugio a '+Math.max(1,Math.round(cerca(refu,h)))+' m':'Busca refugio'):`Oleada ${ola} de 3 · ${n?'quedan '+n:'vencida'}`)}

/* ---------- jefes ---------- */
Object.assign(MT,{
  escorpion:{jefe:'Reina Escorpión',r:1.15,vp:2300,v:2.5,da:20,xp:40,al:3.2,z:1.65,fps:8,n:4,cerca:2.7,col:['120,30,36','255,150,40'],mon:0},
  coloso:{jefe:'El Coloso',r:1.15,vp:8000,v:1.7,da:28,xp:60,al:4.6,z:1.75,fps:5,n:4,cerca:3,col:['255,190,90','40,150,140'],mon:0}
});
const ZON=[],OND=[];                                                        // zonas de peligro que avisan antes de golpear; ondas que se expanden
const jefeVivo=()=>MON.find(m=>MT[m.t].jefe&&m.vp>0);
function cartel(t,sub){const e=$('cartel');e.textContent=t;e.classList.toggle('chico',!!sub);if(sub){const s=document.createElement('small');s.textContent=sub;e.prepend(s)}e.hidden=true;void e.offsetWidth;e.hidden=false;clearTimeout(cartel.t);cartel.t=setTimeout(()=>e.hidden=true,2600)}
// el jefe que dejas a medias solo se cura una parte
const dejarHerido=m=>{J.herida[m.t]=Math.min(1,m.vp/m.mx+.1)};
const CASA={escorpion:'nido',coloso:'torre'};
function traerJefe(t){if(jefeVivo())return;MON.length=0;M.campo(h.x,h.y,48);const p=lugar(6,10)||lugar(4,16)||[h.x+6,h.y];const m=crearMon(t,...p,false);m.vp=m.mx*(J.herida[t]||1);m.est='caza';m.cd=2.6;m.fase=0;h.inv=Math.max(h.inv||0,2.2);cartel(MT[t].jefe);son('f_jefe');son(t=='coloso'?'coloso_ruge':'reina_ruge',null,1,1,.5);mirarA(m,1.9,.9,-1.6);sacude=.5}
const zona=(m,x,y,r,T,da,o)=>ZON.push(Object.assign({m,x,y,r,t:0,T,da},o));
function moverJefe(m,k,d,dx,dy,dt){let vx=0,vy=0;const mitad=m.vp<m.mx*.5,gira=g2=>{m.dx=lerp(m.dx,dx,g2);m.dy=lerp(m.dy,dy,g2)};
  // si te vas lejos de su guarida, se regresa y se recupera
  if(cerca(M.lug[CASA[m.t]],h)>34){const i=MON.indexOf(m);if(i>=0){MON.splice(i,1);ZON.length=OND.length=0;dejarHerido(m);aviso(k.jefe+' volvió a su guarida. Sigue con heridas.')}return[0,0]}
  if(d>18){const p=lugar(8,12);if(p){[m.x,m.y]=p;for(let i=0;i<14;i++)puff({x:m.x+az(-1,1),y:m.y+az(-.6,.6),z:.1,vx:az(-2,2),vz:az(.5,2.5),v:.9,r:.3,cr:.8,a:.5})}}
  if(m.est=='caza'){const f=m.vp<m.mx*.33?2:m.vp<m.mx*.66?1:0;
    if(f>m.fase){m.fase=f;son(m.t=='coloso'?'coloso_ruge':'reina_ruge',m);for(const t of m.t=='escorpion'?['slime','slime','lobo','slime']:['esqueleto','lobo','esqueleto']){const p=lugar(6,11);if(p&&vivos()<40)crearMon(t,...p,true).noche=esNoche()}}
    if(m.cd<=0){const op=[];if(m.t=='escorpion'){if(d<4)op.push('pinza','pinza');if(d<8)op.push('cola');if(d>3.5&&d<12&&M.recta(m.x,m.y,h.x,h.y))op.push('carga')}else{if(d<4.6)op.push('golpe','golpe');if(d>2.5)op.push('lanzar');if(mitad&&d<9)op.push('onda')}
      const q=op[Math.random()*op.length|0];if(q){m.jq=q;m.est='jprep';m.ti=0;const l=Math.hypot(dx,dy)||1;m.dx=dx/l;m.dy=dy/l;const e=1+.1*(m.F-1);
        if(q=='pinza'){m.T=.72;zona(m,m.x+m.dx*2.1,m.y+m.dy*2.1,1.95,.72,k.da*e)}
        if(q=='cola'){const n=mitad?3:1;m.T=.9+(n-1)*.42;for(let i=0;i<n;i++)zona(m,0,0,1.25,.9+i*.42,k.da*1.25*e,{sigue:.42+i*.42,espera:i*.42})}
        if(q=='carga'){m.T=.95;zona(m,m.x,m.y,1.15,.95,0,{lin:9.5,dx:m.dx,dy:m.dy})}
        if(q=='golpe'){m.T=1;zona(m,m.x+m.dx*2.5,m.y+m.dy*2.5,2.55,1,k.da*1.2*e)}
        if(q=='lanzar'){m.T=.7;const n=mitad?6:4;for(let i=0;i<n;i++){const a=az(0,TAU),r=i?az(1.2,3.6):0;zona(m,h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,1.3,1.25+i*.16,k.da*.8*e,{llanta:1})}}
        if(q=='onda')m.T=.85;son(VOZM[m.t][0],m)}
      else m.cd=.2}
    if(m.est=='caza'){let x=dx,y=dy;if(!M.recta(m.x,m.y,h.x,h.y)){const p=M.paso(m.x,m.y);if(p){const l=Math.hypot(...p)||1;x=p[0]/l;y=p[1]/l}}const g2=1-Math.exp(-dt*5);m.dx=lerp(m.dx,x,g2);m.dy=lerp(m.dy,y,g2);const l=Math.hypot(m.dx,m.dy)||1,u=d<k.cerca?.15:1;vx=m.dx/l*m.v*u;vy=m.dy/l*m.v*u}}
  else if(m.est=='jprep'){if(m.jq=='cola')gira(dt*3);if(m.ti>=m.T){m.est='jgolpe';m.ti=0;m.dio=0;m.D=m.jq=='carga'?.72:.42;if(m.jq=='onda'){OND.push({x:m.x,y:m.y,r:.8,da:k.da*.75,m});sacude=.4;son('jefe_golpe',m,1.1,.85)}}}
  else{if(m.jq=='carga'){vx=m.dx*13;vy=m.dy*13;if(!m.dio&&d<k.r+.5){m.dio=1;herir(k.da*1.1,m)}if(Math.random()<.6)puff({x:m.x,y:m.y,z:.1,vx:az(-1,1),vz:az(.3,1.2),v:.7,r:.25,cr:.6,a:.45})}if(m.ti>m.D){m.est='caza';m.ti=0;m.cd=az(.9,1.5)*(mitad?.65:1)}}
  return[vx,vy]}
function moverZonas(dt){for(let i=ZON.length;i--;){const z=ZON[i];if(z.m.vp<=0){ZON.splice(i,1);continue}z.t+=dt;if(z.sigue&&z.t<z.sigue){z.x=h.x;z.y=h.y}if(z.t<z.T)continue;ZON.splice(i,1);if(z.lin)continue;
    if(Math.hypot(h.x-z.x,h.y-z.y)<z.r+.1)herir(z.da,z.m);sacude=Math.max(sacude,.26);son('jefe_golpe',z,z.llanta?.7:1,z.llanta?1.25:1);if(z.llanta)esquirlas(z.x,z.y,.4,'goma');for(let a=0;a<14;a++){const w=a/14*TAU;puff({x:z.x+Math.cos(w)*z.r*.5,y:z.y+Math.sin(w)*z.r*.5,z:.1,vx:Math.cos(w)*3,vy:Math.sin(w)*3,vz:az(.3,1.3),v:.5,r:.17,cr:.45,a:.5})}
    for(const q of M.cercaDe(z.x,z.y))if(TIPOS[q.o.t].obra&&Math.hypot(q.x-z.x,q.y-z.y)<z.r){romperMuro(z.m,3,q.x,q.y,.5);break}}
  for(let i=OND.length;i--;){const o=OND[i];o.r+=7.5*dt;if(o.r>10){OND.splice(i,1);continue}if(!o.dio&&Math.abs(Math.hypot(h.x-o.x,h.y-o.y)-o.r)<.38&&herir(o.da,o.m))o.dio=1}}
function pintarZonas(){for(const z of ZON){if(z.espera&&z.t<z.espera)continue;const u=lim((z.t-(z.espera||0))/(z.T-(z.espera||0)),0,1);g.fillStyle='#ff2f1f';g.strokeStyle='#ff6a4a';g.lineWidth=3*dpr;
    if(z.lin){const nx=-z.dy*z.r,ny=z.dx*z.r,q=(l,c)=>{g.beginPath();g.moveTo(sx(z.x+nx),sy(z.y+ny));g.lineTo(sx(z.x+nx+z.dx*l),sy(z.y+ny+z.dy*l));g.lineTo(sx(z.x-nx+z.dx*l),sy(z.y-ny+z.dy*l));g.lineTo(sx(z.x-nx),sy(z.y-ny));g.closePath();c?g.stroke():g.fill()};g.globalAlpha=.26;q(z.lin*u);g.globalAlpha=.9;q(z.lin,1)}
    else{const x=sx(z.x),y=sy(z.y),R=z.r*PPM*E;g.globalAlpha=.26;g.beginPath();g.ellipse(x,y,R*u,R*u*SQ,0,0,TAU);g.fill();g.globalAlpha=.9;g.beginPath();g.ellipse(x,y,R,R*SQ,0,0,TAU);g.stroke();if(z.llanta&&z.T-z.t<.7){g.globalAlpha=1;const s=HOJAS.est.llantas,f=E*1.1,a=(z.T-z.t)/.7*9;g.drawImage(img.est,s[0],s[1],s[2],s[3],x-s[2]*f/2,sy(z.y,a)-s[3]*f*.7,s[2]*f,s[3]*f)}}}
  for(const o of OND){const R=o.r*PPM*E;g.globalAlpha=lim(1.3-o.r/10,0,1);g.strokeStyle='#ff5a3d';g.lineWidth=.42*PPM*E;g.beginPath();g.ellipse(sx(o.x),sy(o.y),R,R*SQ,0,0,TAU);g.stroke();g.strokeStyle='#ffd9a0';g.lineWidth=3*dpr;g.stroke()}g.globalAlpha=1}
function caerJefe(m){J.jefes[m.t]=(J.jefes[m.t]||0)+1;J.raro++;J.raroT=1.6;J.raroDe='Botín del jefe';ZON.length=OND.length=0;const n=ganarMon(m.t=='coloso'?60:35);sacude=.6;for(let i=0;i<5;i++)setTimeout(()=>{son('jefe_golpe',m,.6);esquirlas(m.x+az(-1,1),m.y+az(-.5,.5),az(.5,2.5),m.t=='coloso'?'metal':'hueso')},i*160);son('f_victoria',null,1,1,1.6);mirarA(m,1.6,.95,-1.2);
  for(const q of MON)if(q!==m&&q.vp>0&&!MT[q.t].jefe){q.noche=true;q.huye=.01}ola=3;let t='+'+n+' monedas. ';if(m.t=='escorpion'&&!J.tiene.motor){J.tiene.motor=1;t+='¡Conseguiste el motor!'}delete J.herida[m.t];curar(50);aviso(t);avisoFin=reloj+5;guardar(1)}

/* ---------- taller ---------- */
let buggy=null;
const completo=()=>PIEZAS.every(p=>J.auto[p.id]);
function verAuto(pinta){buggy=M.o.find(o=>TIPOS[o.t].auto);if(!buggy)return;if(buggy.t.startsWith('carro'))return;const t=completo()?'buggy2':J.auto.llantas?'buggy1':'buggy0';if(buggy.t!=t){if(pinta)repintar(buggy);M.cambiar(buggy,t);if(pinta)repintar(buggy)}}
const listaPieza=p=>!J.auto[p.id]&&(!p.tiene||J.tiene[p.id])&&alcanza(p);
function pintarTaller(){const n=Object.keys(J.auto).length;$('xs').textContent=completo()?'Listo para manejar.':`${n} de 5 piezas puestas`;$('arranca').hidden=!completo();
  $('piezas').replaceChildren(...PIEZAS.map(p=>{const ya=J.auto[p.id],ok=listaPieza(p),b=document.createElement('button');b.className='pza'+(ya?' puesta':ok?'':' no');b.disabled=!ok;let c='';if(!ya)for(const k in p.c)c+=`<i class="${J.inv[k]<p.c[k]?'falta':''}"><img src="${ICO['it_'+k]}" alt="${NOMBRE[k]}">${Math.min(J.inv[k],p.c[k])}/${p.c[k]}</i>`;
    b.innerHTML=`<span class="ihab">${svg(p.i,1)}</span><span><b>${p.n}</b><small>${ya?'Listo':p.tiene&&J.tiene[p.id]?'¡Lo tienes! Toca para ponerlo.':p.d}</small>${c?`<span class="costo">${c}</span>`:''}</span>`;b.onclick=()=>poner(p);return b}))}
function poner(p){if(!listaPieza(p))return;for(const k in p.c)J.inv[k]-=p.c[k];J.auto[p.id]=1;verAuto(true);pintarCosas();pintarTaller();son('pieza');guardar()}
/* ---------- música: tambores que suben con el peligro ---------- */
let muI=0,muPel=false,muCal=0,muQ='',tronT=6,aulT=20,grT=0,corT=0;
// cuánta pelea hay alrededor: decide cuándo entra la música de combate
function tension(dt){let n=0;for(const m of MON)if(m.vp>0&&m.est!='pasea'&&cerca(m,h)<15)n+=MT[m.t].jefe?20:1;muI=lerp(muI,Math.min(1.25,n/5),1-Math.exp(-dt*(n/5>muI?1.6:.45)));muPel=muPel?muI>.14:muI>.42}
// se llama unas 10 veces por segundo
function ambienteSon(dt){if(!Son.ac)return;const enJ=estado=='juego'||estado=='charla'||estado=='caido'||estado=='panel'&&volver=='juego',jf=enJ&&jefeVivo(),oc=1-liso(84,98,tDia)+liso(142,150,tDia),noc=1-lim(oc,0,1),z=enJ?zonaVista||'canon':'canon';Son.oye(cam.x,cam.y);
  let q;if(estado=='pausa'&&muQ)q=muQ;else if(!enJ)q='tema';else if(jf&&cerca(jf,h)<30)q='jefe';else if(estado=='charla'&&habla&&habla.tema)q='tema';else if(muPel)q='pelea';else if(esNoche())q='noche';else q=/este|norte|sur/.test(z)?'lejos':'dia';
  // la música de paseo descansa de vez en cuando y deja oír el desierto
  if(q!=muQ){muQ=q;muCal=0}if(/dia|lejos|noche/.test(q)){muCal+=dt;if(muCal>150)muCal=0;if(muCal>108)q=''}Son.baja(estado=='charla'?.55:estado=='panel'||estado=='pausa'?.5:estado=='caido'?.35:arenaI>.2||rayosI>.2?.75:1);Son.musica(q,dt);
  const v=enJ?1:.7;Son.lazo('viento',v*(.10+.05*Math.sin(reloj*.13))*(z=='sur'||z=='norte'?1.5:1));Son.lazo('arena',v*arenaI*(cubierto?.32:.6));Son.lazo('lluvia',v*Math.max(rayosI,lluI*.7)*.5);Son.lazo('grillos',v*noc*(1-rayosI)*(muPel?.4:1)*(z=='oeste'?.13:z=='canon'?.09:.045));Son.lazo('brillo',enJ&&z=='este'?.09:0);
  let f=null,d=1e9;for(const o of fuegos){const e=cerca(o,h);if(e<d){d=e;f=o}}Son.lazo('fuego',v*.34*lim(1-(d-1)/9,0,1)**1.5,f?lim((f.x-cam.x)/10,-.7,.7):0);
  Son.lazo('motor',auto&&enJ&&estado!='panel'?.2+Math.min(.16,auto.v*.02):0,0,auto?.72+auto.v*.095:.7);
  if(estado!='juego')return;if(rayosI>.2&&(tronT-=dt)<0){tronT=az(5,11);son('trueno',{x:h.x+az(-14,14),y:h.y-6},az(.5,1),az(.8,1))}if(noc>.6&&!muPel&&!rayosI&&(aulT-=dt)<0){aulT=az(28,55);son('aullido',{x:h.x+az(-12,12),y:h.y-10},.7,az(.8,.95))}
  if((grT-=dt)<0){grT=az(1.6,3.4);const m=MON.filter(m=>m.vp>0&&m.est=='caza'&&m.t!='gusano'&&!MT[m.t].jefe&&cerca(m,h)<9);if(m.length){const k=m[Math.random()*m.length|0];son(VOZM[k.t][0],k,.55)}}
  if(J.vida<vidaMax()*.25&&(corT-=dt)<0){corT=.95;son('corazon')}}

/* ---------- mapa ---------- */
const MR=128, MP=3, CN=128, base=lienzo(MR*2*MP,MR*2*MP), niebla=lienzo(CN,CN), vis=new Uint8Array(CN*CN);   // radio en metros, pixeles por metro, casillas de 2 m
let mapaViejo=true,nieblaVieja=true;
const PUNTO={radio:['#fff3d6',1.6],choza:['#c98b4a',2.4],garaje:['#23a39b',2.6],torre:['#5ff0e4',3],nido:['#ff6a3d',2.4],altar:['#5ff0e4',2.4],gen0:['#8a7a70',1.7],gen1:['#5ff0e4',1.7],grabadora:['#ffb0a0',1.7],cinta:['#ffb0a0',1.3],tumba:['#ffa25e',1.6],corazon0:['#ff4a2a',2.8],corazon1:['#5ff0e4',2.8],corazon2:['#4a4048',2.8],sal1:['#fffaf0',1],espino:['#5b4a30',.7],buggy0:['#ffd9a0',1.7],buggy1:['#ffd9a0',1.7],buggy2:['#ffd9a0',1.7],jaula:['#ffa25e',1.4],cofre:['#ffb52e',1],cofre_oro:['#ffe14a',1.4],equis:['#ff6a3d',.9],auto:['#23a39b',1.5],nopal:['#e23b4e',.8],chatarra:['#c9ced0',.85],barril:['#c9ced0',.7],cristal:['#5ff0e4',.95],huesos:['#fff3d6',1.4],cactus1:['#6f8a45',.6],cactus2:['#6f8a45',.55]};
function pintarBase(){mapaViejo=false;const q=base.getContext('2d');q.setTransform(1,0,0,1,0,0);{const c=lienzo(128,128),w=c.getContext('2d'),d=w.createImageData(128,128),K={canon:[217,154,94],oeste:[150,140,84],este:[168,146,128],norte:[176,120,178],sur:[240,222,196]};for(let j=0;j<128;j++)for(let i=0;i<128;i++){const u=zonaDe((i-63.5)*2,(j-63.5)*2);d.data.set(K[u.z],(j*128+i)*4);d.data[(j*128+i)*4+3]=255}w.putImageData(d,0,0);q.imageSmoothingEnabled=true;q.drawImage(c,0,0,base.width,base.height)}q.setTransform(MP,0,0,MP,MR*MP,MR*MP);
  const bola=(x,y,a,b,c)=>{q.fillStyle=c;q.beginPath();q.ellipse(x,y,a,b,0,0,TAU);q.fill()};
  for(const o of M.o)if(/^(mesa|aguja|roca)/.test(o.t)){const c=TIPOS[o.t].c[0],e=o.e*1.12;if(o.t[0]=='r')bola(o.x,o.y,c[2]*e,c[3]*e,'#a9572c');else bola(o.x,o.y,c[2]*e,c[3]*e,'#7a2f17')}
  for(const o of M.o)if(/^(mesa|aguja)/.test(o.t)){const c=TIPOS[o.t].c[0];bola(o.x-.3,o.y-.4,c[2]*o.e*.72,c[3]*o.e*.7,'#a2461f')}
  for(const o of M.o){const p=PUNTO[o.t]||(TIPOS[o.t].auto?PUNTO.buggy0:0);if(p){bola(o.x,o.y,p[1]+.3,p[1]+.3,'#2b0c14');bola(o.x,o.y,p[1],p[1],p[0])}else if(TIPOS[o.t].obra){q.strokeStyle='#6b1d10';q.lineWidth=.7;q.beginPath();o.t=='muro'?(q.moveTo(o.x-1,o.y),q.lineTo(o.x+1,o.y)):(q.moveTo(o.x,o.y-1),q.lineTo(o.x,o.y+1));q.stroke()}}}
const visto=(x,y)=>vis[(y/2+CN/2|0)*CN+(x/2+CN/2|0)];
function revelar(x=h.x,y=h.y,r=auto?7:6){const i0=x/2+CN/2,j0=y/2+CN/2;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<r*r+1){const a=i0+i|0,b=j0+j|0;if(a>=0&&b>=0&&a<CN&&b<CN&&!vis[b*CN+a]){vis[b*CN+a]=1;nieblaVieja=true}}}
function pintarNiebla(){nieblaVieja=false;const q=niebla.getContext('2d'),d=q.createImageData(CN,CN);for(let k=0;k<vis.length;k++){d.data[k*4]=58;d.data[k*4+1]=22;d.data[k*4+2]=26;d.data[k*4+3]=vis[k]?0:255}q.putImageData(d,0,0)}
const visAtexto=()=>{let s='';for(let k=0;k<vis.length;k+=4)s+=(vis[k]*8+vis[k+1]*4+vis[k+2]*2+vis[k+3]).toString(16);return s};
const textoAvis=s=>{vis.fill(0);if(s)for(let k=0;k<s.length;k++){const v=parseInt(s[k],16);for(let b=0;b<4;b++)vis[k*4+b]=v>>3-b&1}nieblaVieja=true;mapaViejo=true};
// cuánto se ha explorado de la zona donde se puede caminar
function explorado(){let a=0,b=0;for(let j=0;j<CN;j++)for(let i=0;i<CN;i++)if(Math.hypot(i+.5-CN/2,j+.5-CN/2)*2<RADIO-2){b++;a+=vis[j*CN+i]}return Math.round(a/b*100)}
// dibuja el mapa en un lienzo: centro (cx,cy) y radio r en metros
function pintarMapa(c,cx,cy,r,redondo){const t=Math.round(c.clientWidth*dpr);if(!t)return;if(c.width!=t)c.width=c.height=t;const q=c.getContext('2d'),e=t/2/r,X=x=>(x-cx)*e+t/2,Y=y=>(y-cy)*e+t/2,k=(redondo?1:1.25)*dpr;if(mapaViejo)pintarBase();if(nieblaVieja)pintarNiebla();
  q.fillStyle='#3a161a';q.fillRect(0,0,t,t);q.imageSmoothingEnabled=true;const l=MR*2*e;q.drawImage(base,X(-MR),Y(-MR),l,l);q.drawImage(niebla,X(-MR),Y(-MR),l,l);
  const borde=(x,y,m)=>{let a=X(x)-t/2,b=Y(y)-t/2;const z=redondo?Math.hypot(a,b):Math.max(Math.abs(a),Math.abs(b)),mx=t/2-m*k;if(z>mx){a*=mx/z;b*=mx/z}return[a+t/2,b+t/2]};
  for(const m of MON)if(m.vp>0&&vis[((m.y+CN)/2|0)*CN+((m.x+CN)/2|0)]){const a=X(m.x),b=Y(m.y),r=(m.t=='golem'?4:2.6)*k;q.fillStyle='#2b0c14';q.beginPath();q.arc(a,b,r+1.2*k,0,TAU);q.fill();q.fillStyle='#ff2f1f';q.beginPath();q.arc(a,b,r,0,TAU);q.fill()}
  for(const f of fuegos){const a=X(f.x),b=Y(f.y);q.fillStyle='#2b0c14';q.beginPath();q.arc(a,b,4.2*k,0,TAU);q.fill();q.fillStyle='#ff9a2e';q.beginPath();q.arc(a,b,3*k,0,TAU);q.fill()}
  {const[a,b]=borde(0,-3,11);q.lineJoin='round';q.beginPath();q.moveTo(a,b-7*k);q.lineTo(a+7.5*k,b+5*k);q.lineTo(a-7.5*k,b+5*k);q.closePath();q.lineWidth=3*k;q.strokeStyle='#2b0c14';q.stroke();q.fillStyle='#ffe3bd';q.fill();q.fillStyle='#2b0c14';q.beginPath();q.moveTo(a,b-1*k);q.lineTo(a+2.6*k,b+5*k);q.lineTo(a-2.6*k,b+5*k);q.fill()}
  for(const k of FAROS){const o=M.lug[k],on=J.faros[k];if(!on&&!visto(o.x,o.y))continue;if(redondo&&Math.hypot(o.x-cx,o.y-cy)>r)continue;const a=X(o.x),b=Y(o.y);q.beginPath();q.moveTo(a-3*k2(k,on),b+6*k2(k,on));q.lineTo(a-1.6*k2(k,on),b-3*k2(k,on));q.lineTo(a+1.6*k2(k,on),b-3*k2(k,on));q.lineTo(a+3*k2(k,on),b+6*k2(k,on));q.closePath();q.lineWidth=3*dpr;q.strokeStyle='#2b0c14';q.stroke();q.fillStyle=on?'#ffe9b0':'#8a7a70';q.fill();q.beginPath();q.arc(a,b-4.5*k2(k,on),3.4*k2(k,on),0,TAU);q.stroke();q.fillStyle=on?'#ffb52e':'#4a3a38';q.fill()}
  if(!redondo){q.textAlign='center';q.lineJoin='round';for(const[z,x,y]of[['canon',0,-22],['oeste',-80,-50],['este',78,-42],['norte',0,-112],['sur',0,46]]){q.font=`600 ${12*dpr}px Barlow,sans-serif`;q.lineWidth=4*dpr;q.strokeStyle='#2b0c14';q.strokeText(ZONAS[z].n,X(x),Y(y));q.fillStyle='#ffe3bd';q.fillText(ZONAS[z].n,X(x),Y(y))}}
  if(guia){const[a,b]=borde(guia.x,guia.y,9);q.beginPath();for(let i=0;i<4;i++)q.lineTo(a+Math.cos(i*TAU/4)*6*k,b+Math.sin(i*TAU/4)*6*k);q.closePath();q.lineWidth=3*k;q.strokeStyle='#2b0c14';q.stroke();q.fillStyle='#ffd23f';q.fill()}
  q.save();q.translate(X(h.x),Y(h.y));q.rotate(Math.atan2(h.ex,-h.ey));q.beginPath();q.moveTo(0,-8*k);q.lineTo(6*k,6.5*k);q.lineTo(0,3*k);q.lineTo(-6*k,6.5*k);q.closePath();q.lineWidth=3*k;q.strokeStyle='#fff';q.stroke();q.fillStyle='#0f7d79';q.fill();q.restore()}
const k2=()=>dpr;
const mini=()=>pintarMapa($('cmini'),h.x,h.y,24,true);

/* ---------- interfaz ---------- */
const PANEL=['fab','como','mapa','nivel','habs','mejoras','taller','viaje','diario'];let ultHud=0; const fijar=(e,k,v)=>{if(e[k]!==v)e[k]=v};
function hud(){const n=tDia>=DIA,p=n?(tDia-DIA)/NOCHE:tDia/DIA;$('arco').style.strokeDasharray=`${100-p*100} 200`;$('hud').classList.toggle('noche',n);fijar($('dia'),'textContent',(n?'Noche ':'Día ')+dia+' · Nivel '+J.niv);$('bxp').style.width=(J.niv>=NIVMAX?100:J.xp/xpMeta()*100)+'%';
  $('bvida').style.width=lim(J.vida/vidaMax()*100,0,100)+'%';$('bhambre').style.width=J.hambre+'%';$('izq').classList.toggle('peligro',J.vida<vidaMax()*.35);$('izq').classList.toggle('hambre',J.hambre<25);
  const jf=jefeVivo();fijar($('jefe'),'hidden',!jf);if(jf){fijar($('jefe').firstElementChild,'textContent',MT[jf.t].jefe);$('jefe').lastElementChild.firstElementChild.style.width=Math.max(0,jf.vp/jf.mx*100)+'%'}
  mirar();fijar($('bauto'),'hidden',!uso);if(uso)fijar($('bauto'),'textContent',uso.t);fijar($('dist'),'textContent',ZONAS[zonaH()].n);$('hud').classList.toggle('novato',J.cap<1);hudClima();revelar();mini()}
let uso=null,avisoFin=0;const mirar=()=>{uso=enTut()?null:auto?{t:'Bajar del auto',f:bajar}:usable()}; function aviso(t){$('aviso').textContent=t;$('aviso').classList.add('ver');avisoFin=reloj+2.6}
const soltarTodo=()=>{soltar();mantAtq=false;for(const k in tecla)tecla[k]=0};
function menu(modo){estado=modo;soltarTodo();$('hud').hidden=true;for(const p of PANEL)$(p).hidden=true;$('menu').hidden=false;$('menu').className=modo;$('bmej').hidden=!(fijo.mon||Object.keys(fijo.m).length);$('bhis').hidden=$('bhab').hidden=$('bnuevo').hidden=modo=='menu'&&!hayPartida;verMon()}
let hayPartida=false;
function pausar(){if(estado!='juego')return;menu('pausa');$('sub').textContent='En pausa. Tu partida se guarda sola.';$('jugar').textContent='Seguir';guardar()}
const CAUSA={slime:'Te venció una baba',lobo:'Te venció un lobo',esqueleto:'Te venció un esqueleto',golem:'Te aplastó un gólem',gusano:'Te tragó un gusano de arena',rayo:'Te cayó un rayo',escorpion:'Te venció la Reina Escorpión',coloso:'Te aplastó el Coloso'};
// al caer no se pierde nada: despiertas junto a tu último faro
function morir(){J.vida=0;J.caidas++;const jf=jefeVivo();if(jf)dejarHerido(jf);if(auto)dejar(dirAuto());son('f_caer');fundido((CAUSA[J.causa]||'Te venció el hambre')+'. Despiertas junto al faro: '+nomLug(J.ult)+'.',()=>reaparecer(jf),2600)}
function reaparecer(jf){irA(J.ult);J.vida=vidaMax()*.7;J.hambre=Math.max(J.hambre,55);J.causa='';h.inv=3;h.roja=0;aviso(jf?MT[jf.t].jefe+' quedó con heridas. Prepárate y vuelve.':'No perdiste nada. Sigue cuando estés listo.');avisoFin=reloj+4;guardar()}
function seguir(){Son.audio();Son.despierta();estado='juego';hayPartida=true;$('menu').hidden=true;for(const p of PANEL)$(p).hidden=true;$('hud').hidden=false;pintarCosas();hud();if(!J.vio.ini||!misT)contar()}
function abrir(q){if(q=='fab'||q=='mapa'||q=='taller'||q=='viaje'){if(estado!='juego')return;if(q=='viaje')pintarViaje();if(q=='fab')pintarRecetas();else if(q=='taller')pintarTaller();else if(q=='mapa')$('mexp').textContent='Has explorado '+explorado()+' %'}else{$('menu').hidden=true;if(q=='habs')pintarArbol();if(q=='diario')pintarDiario();if(q=='mejoras')pintarTienda()}volver=estado;soltarTodo();estado='panel';son('abre');$(q).hidden=false;if(q=='mapa')pintarMapa($('cgran'),0,0,MR-3,false)}
let volver='juego';
function cerrar(){if(!$('nivel').hidden)return;if(estado=='panel'&&volver!='juego'){for(const p of PANEL)$(p).hidden=true;verMon();$('menu').hidden=false;estado=volver;return}seguir()}
$('jugar').onclick=seguir;$('bpausa').onclick=pausar;$('bcomo').onclick=()=>abrir('como');$('cfab').onclick=$('cmapa').onclick=$('chabs').onclick=$('cmej').onclick=$('ctal').onclick=$('cvia').onclick=$('cdia').onclick=cerrar;$('bauto').onclick=()=>{if(estado=='juego'&&uso){const f=uso.f;uso=null;$('bauto').hidden=true;f()}};$('arranca').onclick=()=>{cerrar();subir()};$('bhis').onclick=()=>abrir('diario');$('bhab').onclick=()=>abrir('habs');$('bmej').onclick=()=>abrir('mejoras');$('mini').onclick=()=>abrir('mapa');$('entendido').onclick=cerrar;
const verPref=()=>{$('bson').textContent='Efectos: '+(sonido?'sí':'no');$('bmus').textContent='Música: '+(conMus?'sí':'no');Son.opciones(sonido,conMus);$('btam').textContent='Botones: '+['chicos','medianos','grandes'][pref.tam]};sonido=!!pref.son;conMus=!!(pref.mus??pref.son);verPref();
$('bson').onclick=()=>{sonido=!sonido;pref.son=+sonido;guardarPref();verPref()};
$('bmus').onclick=()=>{conMus=!conMus;pref.mus=+conMus;guardarPref();verPref()};
// toques en los botones del menú y los paneles
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.closest('#hud')&&!b.disabled&&!/^(chsalta|jugar)$/.test(b.id))son('toque')});
$('btam').onclick=()=>{pref.tam=(pref.tam+1)%3;guardarPref();verPref();medir()};
let seguro=0;$('bnuevo').onclick=()=>{if(performance.now()>seguro){seguro=performance.now()+3000;$('bnuevo').textContent='¿Borrar tu partida?';setTimeout(()=>$('bnuevo').textContent='Empezar de cero',3000);return}seguro=0;$('bnuevo').textContent='Empezar de cero';nuevo(Math.random()*1e9|0);seguir()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(estado=='juego')pausar();else if(estado=='panel'&&volver=='juego')guardar()}});
function pintarRecetas(){$('recetas').replaceChildren(...[...RECETAS].sort((a,b)=>yaHecha(a)-yaHecha(b)).map(r=>{const b=document.createElement('button'),ya=yaHecha(r),f1=falta1(r),ok=alcanza(r)&&!ya&&!f1;b.className='rec'+(ok?'':' no');b.disabled=!ok;
  const i=new Image;i.src=ICO[r.ic];i.alt='';const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),c=document.createElement('span');n.textContent=r.n;d.textContent=ya?'Ya es tuyo.':f1?'Primero haz el machete reforzado.':r.d;c.className='costo';
  if(!ya)for(const k in r.c){const e=document.createElement('i'),m=new Image;m.src=ICO['it_'+k];m.alt=NOMBRE[k];e.append(m,`${Math.min(J.inv[k],r.c[k])}/${r.c[k]}`);if(J.inv[k]<r.c[k])e.className='falta';c.append(e)}t.append(n,d,c);b.append(i,t);b.onclick=()=>fabricar(r);return b}))}

/* ---------- partida ---------- */
const foto=()=>{if(auto)J.carro=[+h.x.toFixed(2),+h.y.toFixed(2),dirAuto()];return{v:3,s:M.semilla,x:h.x,y:h.y,t:tDia,d:dia,J,vis:visAtexto(),ola,mon:MON.filter(m=>m.vp>0&&!m.huye&&!MT[m.t].jefe).map(m=>[m.t,+m.x.toFixed(1),+m.y.toFixed(1),m.noche,Math.ceil(m.vp),+m.F.toFixed(2)])}};
// guarda sola: en faros, misiones, cofres, niveles, cambios de zona y al salir; y cada rato, si no hay pelea. Deja también una copia de respaldo
let copiaT=0;
function guardar(ver){if(J.vida<=0||estado=='caido'&&!ver)return;try{const a=localStorage.getItem('canonrojo.partida');if(a&&Date.now()-copiaT>6e4){copiaT=Date.now();localStorage.setItem('canonrojo.respaldo',a)}localStorage.setItem('canonrojo.partida',JSON.stringify(foto()))}catch(_){if(ver)aviso('Tu celular no dejó guardar la partida. Revisa el espacio libre.');return}if(ver){const e=$('guardado');e.classList.remove('ya');void e.offsetWidth;e.classList.add('ya')}}
const enPelea=()=>MON.some(m=>m.vp>0&&m.est!='pasea'&&cerca(m,h)<12);
// partida de la versión anterior: conserva nivel, habilidades, armas, zorro, auto y mochila, y entra al mundo nuevo
function convertir(p){const a=p.J,J2=nuevoJ();for(const k of['inv','tot','rotos','hechos','vida','hambre','arma','anda','esq','comidas','tut','hab','niv','xp','pend','raro','mon','mat','cofres','auto','tiene','armas','usa','zorro'])if(a[k]!==undefined)J2[k]=a[k];J2.dia=p.d;J2.vida=Math.max(40,J2.vida);return{v:3,s:p.s,d:p.d,t:8,J:J2,x:-.6,y:2.1,vis:'',ola:0,mon:[]}}
// partida guardada con la historia corta: regresa a la última misión de antes de lo nuevo. Lo que ya estaba hecho se marca solo, y se oye lo que faltaba
function alDia(){J.hv=2;const c=J.cap;if(!cap()||c<1||c==1&&J.mi<4||c==2)return;if(c==1)J.mi=4;else{J.cap=2;J.mi=6}J.base=null;for(const k of Object.keys(J.vio)){const q=k[0]=='c'?[+k[1],0]:k.split('.').map(Number);if(q[0]>J.cap||q[0]==J.cap&&k[0]!='c'&&q[1]>=J.mi)delete J.vio[k]}}
function nuevo(sem,p){M=crearMundo(sem);J=nuevoJ();sitios();cola=null;goteo=lluI=destello=negro=0;auto=null;$('hud').classList.remove('maneja');rutaDe=null;guia=null;refu=null;contarT=0;
  if(p){J=Object.assign(J,JSON.parse(JSON.stringify(p.J)));if(!(p.J.hv>=2))alDia();for(const o of M.o.filter(o=>o.t=='cinta'&&J.cintas[o.ci]))M.quitar(o);for(const id in J.cam){const o=M.porId[id],c=J.cam[id];if(!o)continue;if(c[0]===0)M.quitar(o);else if(c[0])M.cambiar(o,c[0]);else o.v=c[1]}for(const k of J.obra)M.poner(...k);
    for(const k in J.faros)M.cambiar(M.lug[k],'faro1');for(const k in J.gens)M.cambiar(M.lug[k],'gen1');if(J.zorro){const o=M.o.find(o=>o.t=='jaula');if(o){M.quitar(o);J.cam[o.id]=[0,0,1e6]}}
    if(J.carro){const o=M.o.find(o=>o.t.startsWith('buggy'));if(o)M.quitar(o);M.poner('carro'+J.carro[2],J.carro[0],J.carro[1])}
    // salta lo que ya estaba hecho del primer capítulo, sin repetir conversaciones
    if(!enTut()&&!J.cap&&!J.mi&&!J.vio.ini)while(CAPS[0].m[J.mi].n(J)>=CAPS[0].m[J.mi].meta){J.vio['0.'+J.mi]=1;J.mi++}}
  else{if(pref.tutHecho)J.tut=TUTORIAL.length;J.vida=vidaMax()}
  Z=null;h.mano=false;arenaI=rayosI=brillo=0;climaAnt='';RAY.length=0;if(!ARMAS[J.usa])J.usa='machete';verAuto();if(!M.o.some(o=>o.t=='cofre_oro'))J.tiene.volante=1;trozos.clear();medios.clear();hacerMapaSombra();verFuegos();textoAvis(p&&p.vis);Object.assign(h,{x:p?p.x:-.6,y:p?p.y:2.1,dir:6,an:'quieto',t:0,ex:0,ey:1,ene:100,estela:[]});cam.x=h.x;cam.y=h.y;camP=null;zm=1;tDia=p?p.t:8;dia=p?p.d:1;P.length=BOT.length=LET.length=MON.length=TIR.length=TRA.length=CAE.length=ZON.length=OND.length=0;h.inv=h.roja=h.gira=h.kx=h.ky=0;naceT=2;campoT=0;ola=p&&p.ola||0;M.empujar(h,.3);zonaVista=zonaH();if(p&&p.mon)for(const a of p.mon)crearMon(...a);hayPartida=!!p;pintarCosas();ponerMision()}

let ant=0, guardaT=0;
function paso(dt){reloj+=dt;if(estado=='juego'){mover(dt);nacer(dt);moverMon(dt);moverZorro(dt);moverClima(dt);moverZonas(dt);defender(dt);tension(dt);moverBotin(dt);const n0=tDia<DIA;tDia+=dt;if(tDia-dt<DIA-14&&tDia>=DIA-14&&!enTut())aviso('Ya casi anochece. Acércate a una fogata o a un faro.');if(n0&&tDia>=DIA){aviso('Cae la noche. ¡Vienen monstruos!');son('f_noche');son('aullido',null,1,1,1.8)}if(tDia>=CICLO){tDia-=CICLO;amanecer()}misiones(dt);lugares(dt);if(J.tut>=TUTORIAL.length&&!pref.tutHecho){pref.tutHecho=1;guardarPref()}if(estado=='juego')vivir(dt);if((J.pend>0||(J.raro>0&&(J.raroT=(J.raroT||0)-dt)<=0))&&estado=='juego'&&h.an!='esquivar')abrirNivel();if((guardaT+=dt)>10&&(!enPelea()||guardaT>50)){guardaT=0;guardar()}if(avisoFin&&reloj>avisoFin){avisoFin=0;$('aviso').classList.remove('ver')}}
  sacude=Math.max(0,sacude-dt)}
// la cámara: se aleja al manejar, contra jefes y contra muchos; se acerca cuando alguien habla o al caer
let camP=null,camX=0,camY=0;
function mirarA(o,t,z,dy=0){if(!calma)camP={o,t,z,dy}}
function camara(dt){goteo=Math.max(0,goteo-dt);lluI=Math.max(fuerza(plan.lluvia,26)*.85,Math.min(1,goteo/4));negro=Math.max(0,negro-dt*1.5);destello=Math.max(0,destello-dt*.7);if(estado=='panel'||estado=='pausa')return;let x,y,z=1,kp=5,kz=1.5;
  if(estado=='menu'){x=.4;y=-.2}
  else if(estado=='charla'||estado=='caido'){const o=habla&&habla.con,tm=habla&&toma(habla.c);sacude=Math.max(0,sacude-dt);brillo=Math.max(0,brillo-dt*1.6);
    z=estado=='caido'?1.22:o?1.38:1.24;x=o?(h.x+o.x)/2:h.x;y=(o?(h.y+o.y)/2:h.y)-.75;if(estado=='charla')y+=HR/zm/(PPM*SQ*E)*.13;kp=3;kz=2.6;if(tm){x=tm.x;y=tm.y+HR/zm/(PPM*SQ*E)*.10;z=tm.z}}
  else{const jf=jefeVivo(),dj=jf?cerca(jf,h):99,la=auto?.8+auto.v*.27:h.an=='correr'?1.15:.55,k=1-Math.exp(-dt*(auto?2.6:2));camX=lerp(camX,h.ex*la,k);camY=lerp(camY,h.ey*la*.82,k);x=h.x+camX;y=h.y-.55+camY;
    if(dj<13){x+=(jf.x-h.x)*.36;y+=(jf.y-1.4-h.y)*.36}
    if(auto)z=1-.2*liso(1.5,8.5,auto.v);if(dj<17)z=Math.min(z,.82);else{let n=0;for(const m of MON)if(m.vp>0&&m.est!='pasea'&&cerca(m,h)<11)n++;if(n>4)z=Math.min(z,.91)}
    if(camP&&(camP.t-=dt)>0){x=camP.o.x;y=camP.o.y-.6+camP.dy;z=camP.z;kp=3.4;kz=2.4}else camP=null}
  const k=1-Math.exp(-dt*kp);cam.x=lerp(cam.x,x,k);cam.y=lerp(cam.y,y,k);if(calma)z=1;zm=Math.abs(zm-z)<.0025?z:lerp(zm,z,1-Math.exp(-dt*kz));zm=Math.max(ZMIN,zm)}
function cuadro(t){requestAnimationFrame(cuadro);const dc=(t-ant)/1000,dt=lim(dc,.001,.05);ant=t;if(estado=='juego')cuidarFluidez(dc);if(estado=='carga')return;const quieto=estado!='juego'&&estado!='menu';if(!quieto)paso(dt);camara(dt);dibujar(quieto?1e-4:dt);
  if(t-ultHud>100){ultHud=t;if(estado=='juego')hud();$('cd').style.strokeDasharray=`${h.ene} 200`;$('besq').classList.toggle('vacio',h.ene<34*(1-.2*hab('agil')));ambienteSon(.1)}}

/* ---------- arranque ---------- */
async function iniciar(previo){
  const tot=Object.values(PESOS).reduce((a,b)=>a+b,0);let van=0;
  await Promise.all(Object.keys(PESOS).map(async f=>{const i=new Image;i.src='img/'+f;await new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(Error(f))});try{await i.decode()}catch(_){}img[f.split('.')[0]]=i;van+=PESOS[f];$('carga').firstElementChild.style.width=van/tot*100+'%'}));
  const mm=lienzo(256,256),q=mm.getContext('2d');q.drawImage(img.mancha,0,0);const d=q.getImageData(0,0,256,256);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=d.data[i];d.data[i]=d.data[i+1]=d.data[i+2]=0}q.putImageData(d,0,0);
  patA=g.createPattern(img.arena,'repeat');patB=g.createPattern(img.barro,'repeat');patM=g.createPattern(mm,'repeat');
  for(const k of['it_chatarra','it_piedra','it_tuna','it_cristal','it_machete','it_remedio','it_lanza','it_martillo','it_arco','fogata','muro',...Object.keys(HOJAS.est).filter(k=>/^cara_/.test(k))]){const s=HOJAS.est[k],m=Math.max(s[2],s[3]),c=lienzo(m,m);c.getContext('2d').drawImage(img.est,s[0],s[1],s[2],s[3],(m-s[2])/2,(m-s[3])/2,s[2],s[3]);ICO[k]=c.toDataURL()}
  for(const i of document.querySelectorAll('img[data-i]'))i.src=ICO[i.dataset.i];
  medir();addEventListener('resize',medir);addEventListener('orientationchange',()=>setTimeout(medir,350));try{new ResizeObserver(medir).observe(cv)}catch(_){}
  const lee=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}};let listo=false;
  for(const p of[previo,lee('canonrojo.partida'),lee('canonrojo.respaldo')]){if(listo||!p||p.v!==2&&p.v!==3)continue;try{const q=p.v===2?convertir(p):p;nuevo(q.s,q);listo=true}catch(e){console.warn(e)}}
  if(!listo)nuevo(20261224);
  if(hayPartida){$('jugar').textContent='Continuar';$('sub').textContent=(cap()?'Capítulo '+(J.cap+1)+': '+cap().n:EPILOGO.n)+'. Día '+dia+', nivel '+J.niv+'.'}
  $('carga').hidden=true;for(const i of['jugar','ops'])$(i).hidden=false;menu('menu');
  try{window.claude?.hot?.snapshot(()=>foto())}catch(_){}
}
// instalado como app: fuera de claude.ai, guarda el juego para usarlo sin internet y explica cómo ponerlo en pantalla completa
if(window===window.top&&/^https?:$/.test(location.protocol)&&!/claude/.test(location.hostname)){
  try{navigator.serviceWorker?.register('sw.js').catch(()=>{})}catch(_){}
  const app=navigator.standalone||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches,ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
  if(!app&&matchMedia('(pointer:coarse)').matches){$('instala').textContent=ios?'Para pantalla completa: toca Compartir, luego "Agregar a inicio", y ábrelo desde su ícono.':'Para pantalla completa: abre el menú del navegador y toca "Agregar a pantalla principal".';$('instala').hidden=false}
}
const arrancar=d=>iniciar(d&&(d.v===2||d.v===3)?d:null).catch(e=>{$('sub').textContent='No se pudo cargar una imagen. Revisa tu conexión y vuelve a abrir el juego.';console.error(e)});
requestAnimationFrame(cuadro);
window.claude?.hot?.ready?window.claude.hot.ready(arrancar):arrancar(window.claude?.hot?.data);
window.juego={get dpr(){return dpr},ponDia:d=>dia=d,otraArma,RAY,climaDia,get clima(){return{arenaI,rayosI,cubierto}},get Z(){return Z},guardar,MON,ZON,abrir,subir,bajar,irA,prender,charlar,sigueCharla,finCharla,saltarCharla,decidir,get habla(){return habla},get defe(){return defe},reaparecer,get auto(){return auto},get uso(){mirar();return uso},hud,fz,zonaH,avanzarTodo:n=>{while(n-->0)paso(1/60)},traerJefe,get buggy(){return buggy},pegar,TIR,BOT,fijo,crearMon,ganarXp,emboscada,get estado(){return estado},h,cam,joy,ver:()=>({estado,tDia,dia,trozos:trozos.size,objetos:M.o.length,E}),hora:t=>tDia=t,get mundo(){return M},get J(){return J},mision:()=>mis&&mis.txt,guia:()=>guia,avanzar:n=>{while(n-->0&&estado=='juego')paso(1/60)}};
}
