// Genera el mapa a partir de una semilla. Unidades en metros: x a la derecha, y hacia la cámara.
'use strict';
const RADIO = 46;
// colisiones: [dx, dy, radioX, radioY] ; golpe: material que salta al pegarle
const TIPOS = {
  mesa1:{c:[[0,0,3.3,2.7]]}, mesa2:{c:[[0,0,2.3,2.1]]}, mesa3:{c:[[0,0,3.9,2.8]]}, aguja:{c:[[0,0,1.15,1.15]]},
  roca1:{c:[[0,0,.8,.75],[.85,.45,.25,.25]],g:'roca',hp:3,da:['piedra',3]}, roca2:{c:[[0,0,1.2,1.1],[-1.15,.45,.45,.45]],g:'roca',hp:5,da:['piedra',5]}, roca3:{c:[[0,0,.65,.4]],g:'roca',hp:2,da:['piedra',2]}, roca4:{c:[[0,0,.9,.9]],g:'roca',hp:5,da:['piedra',5]},
  cactus1:{c:[[0,0,.33,.33]],g:'planta'}, cactus2:{c:[[0,0,.28,.28]],g:'planta'}, nopal:{c:[[0,0,.55,.35]],g:'planta',hp:1,da:['tuna',2],queda:'nopal0'}, arbol:{c:[[0,0,.3,.3]],g:'madera'},
  auto:{c:[[-1.35,-.7,.85,.85],[-.45,-.25,.9,.9],[.45,.25,.9,.9],[1.35,.7,.85,.85]],g:'metal',hp:4,da:['chatarra',2],veces:3},
  barril:{c:[[-.18,-.1,.3,.3],[.15,.38,.42,.34]],g:'metal',hp:3,da:['chatarra',2]}, llantas:{c:[[-.1,-.1,.4,.4],[.42,.28,.34,.3]],g:'goma',hp:3,da:['chatarra',1]}, chatarra:{c:[[0,0,.62,.5]],g:'metal',hp:3,da:['chatarra',3],queda:'chatarra0'}, chatarra0:{},
  huesos:{c:[[-.9,-.35,.4,.4],[0,0,.45,.4],[.9,.4,.45,.4],[1.6,.75,.3,.3]],g:'hueso'}, craneo:{}, cristal:{c:[[0,0,.4,.35]],g:'cristal',hp:4,da:['cristal',2],arma:1}, mata:{}, piedritas:{}, nopal0:{c:[[0,0,.55,.35]],g:'planta'},
  fogata:{c:[[0,0,.55,.5]]}, refugio:{c:[[-1.55,.8,.12,.12],[1.55,.75,.12,.12],[0,.82,.1,.1],[-.85,-.5,.62,.4],[-1.5,-1,.35,.2],[-.75,-1,.45,.2],[0,-1,.45,.2],[.75,-1,.45,.2],[1.5,-1,.35,.2]]}, bandera:{c:[[0,0,.1,.1]]},
  muro:{c:[[-.75,0,.36,.2],[-.25,0,.36,.2],[.25,0,.36,.2],[.75,0,.36,.2]],g:'metal',hp:5,da:['chatarra',2],obra:1}, muro_v:{c:[[-.17,.75,.2,.36],[-.06,.25,.2,.36],[.06,-.25,.2,.36],[.17,-.75,.2,.36]],g:'metal',hp:5,da:['chatarra',2],obra:1}
};
function azar(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function crearMundo(semilla){
  const r=azar(semilla),R=(a,b)=>a+(b-a)*r(),de=a=>a[r()*a.length|0],o=[],TAU=Math.PI*2;
  const pon=(t,x,y,e=1)=>{const k={t,x,y,e,f:1,m:0,n:0,v:0,id:o.length};o.push(k);return k};
  const libre=(x,y,d)=>o.every(k=>Math.hypot(k.x-x,(k.y-y)*1.1)>d+(TIPOS[k.t].c?TIPOS[k.t].c[0][2]*k.e:.1));
  // borde: anillo irregular de paredones
  const f1=R(0,9),f2=R(0,9),borde=a=>RADIO+3.2*Math.sin(a*3+f1)+2.2*Math.sin(a*5+f2);
  for(let fila=0;fila<3;fila++)for(let a=fila*.03;a<TAU;){const b=borde(a)+fila*5.2+R(-.5,.5),sur=Math.sin(a)>.35;
    const t=sur&&fila<1?de(['mesa3','mesa3','mesa3','mesa1']):de(['mesa1','mesa1','mesa2','mesa3']);pon(t,Math.cos(a)*b,Math.sin(a)*b,R(.95,1.2));a+=(t=='mesa2'?3.7:5)/b}
  // campamento en el centro
  pon('refugio',0,-3.2);pon('fogata',.2,.3);pon('bandera',2.6,-2.9);pon('barril',-2.9,-2.6);pon('llantas',3.6,-1.6);pon('craneo',-2.6,.6);pon('roca3',2.5,1.7,.9);
  pon('chatarra',-4.3,2.6);pon('chatarra',5.4,.9,.95);pon('nopal',-1.9,5.2);pon('roca1',4.4,3.9,.9);   // lo que usa el tutorial
  // lugares de interés, bien separados
  const sitios=[];const sitio=(d,min=9)=>{for(let i=0;i<400;i++){const a=R(0,TAU),q=Math.sqrt(R(.06,1))*(RADIO-7),x=Math.cos(a)*q,y=Math.sin(a)*q;if(Math.hypot(x,y)<min)continue;if(sitios.every(s=>Math.hypot(s[0]-x,s[1]-y)>s[2]+d)){sitios.push([x,y,d]);return[x,y]}}return null};
  const cerca=(p,t,n,a,b,e0=.9,e1=1.12)=>{for(let i=0,j=0;i<n&&j<60;j++){const g=R(0,TAU),d=R(a,b),x=p[0]+Math.cos(g)*d,y=p[1]+Math.sin(g)*d;if(Math.hypot(x,y)>5&&libre(x,y,.55)){pon(typeof t=='string'?t:de(t),x,y,R(e0,e1));i++}}};
  let p;
  for(let i=0;i<7;i++)if(p=sitio(5)){pon(de(['mesa1','mesa2','mesa3']),p[0],p[1],R(.75,1));cerca(p,['aguja','roca2','roca4'],3,4.4,5.6);cerca(p,['roca1','roca3'],4,4.6,7);if(i%2)cerca(p,'cristal',2,4,6)}
  for(let i=0;i<6;i++)if(p=sitio(4)){pon('auto',p[0],p[1]);cerca(p,'chatarra',3,2.4,4.4);cerca(p,['barril','llantas'],3,2.4,4.6)}
  for(let i=0;i<4;i++)if(p=sitio(3.5)){pon('huesos',p[0],p[1],R(.95,1.2));cerca(p,'craneo',2,2,4);cerca(p,'arbol',1,2.6,4)}
  for(let i=0;i<6;i++)if(p=sitio(4.2)){cerca(p,['cactus1','cactus2','cactus1'],5,.2,4.4);cerca(p,'nopal',3,.8,4.5)}
  for(let i=0;i<4;i++)if(p=sitio(3)){pon(de(['aguja','roca4']),p[0],p[1]);cerca(p,'cristal',2,1.6,2.8);cerca(p,'roca1',2,1.8,3.4)}
  const suelto=(t,n,d,e0=.8,e1=1.2)=>{for(let i=0,j=0;i<n&&j<n*12;j++){const a=R(0,TAU),q=Math.sqrt(r())*(RADIO-2),x=Math.cos(a)*q,y=Math.sin(a)*q;if(Math.hypot(x,y)>5.5&&libre(x,y,d)){pon(typeof t=='string'?t:de(t),x,y,R(e0,e1));i++}}};
  suelto(['roca1','roca2','roca3','roca4'],46,1.3);suelto(['cactus1','cactus2','arbol'],34,1.2);suelto('nopal',14,1);suelto(['chatarra','barril','llantas'],16,1);suelto('craneo',8,.8);suelto('mata',190,.35,.7,1.35);suelto('piedritas',150,.3,.7,1.4);
  o.sort((a,b)=>a.y-b.y);
  // huellas de llantas que cruzan el mapa
  const huellas=[];for(let i=0;i<4;i++){const a=i*TAU/4+R(0,1),b=a+R(1,1.9),q=RADIO*.98,m=(a+b)/2,u=R(9,20);huellas.push([Math.cos(a)*q,Math.sin(a)*q,Math.cos(m-.5)*u,Math.sin(m-.5)*u,Math.cos(m+.5)*u,Math.sin(m+.5)*u,Math.cos(b)*q,Math.sin(b)*q])}
  // rejilla de colisiones
  const G=new Map,K=4,clave=(i,j)=>i*1000+j,porId=o.slice().sort((a,b)=>a.id-b.id);
  const chocar=k=>{for(const c of TIPOS[k.t].c||[]){const q={x:k.x+c[0]*k.e,y:k.y+c[1]*k.e,a:c[2]*k.e,b:c[3]*k.e,o:k};
    for(let i=Math.floor((q.x-q.a-1)/K);i<=(q.x+q.a+1)/K;i++)for(let j=Math.floor((q.y-q.b-1)/K);j<=(q.y+q.b+1)/K;j++){const z=clave(i,j);G.has(z)?G.get(z).push(q):G.set(z,[q])}}};
  o.forEach(chocar);
  const sinChoque=k=>{for(const[z,l]of G)if(l.some(q=>q.o===k))G.set(z,l.filter(q=>q.o!==k))};
  const quitar=k=>{sinChoque(k);const i=o.indexOf(k);if(i>=0)o.splice(i,1)};
  const cambiar=(k,t)=>{sinChoque(k);k.t=t;k.n=0;chocar(k)};
  const poner=(t,x,y)=>{const k={t,x,y,e:1,f:1,m:0,n:0,v:0,id:-1};let i=o.findIndex(a=>a.y>y);if(i<0)i=o.length;o.splice(i,0,k);chocar(k);return k};
  const cercaDe=(x,y)=>G.get(clave(Math.floor(x/K),Math.floor(y/K)))||[];
  // saca un círculo de radio rr de todos los obstáculos
  const empujar=(p,rr)=>{for(let n=0;n<3;n++)for(const q of cercaDe(p.x,p.y)){const A=q.a+rr,B=q.b+rr,dx=(p.x-q.x)/A,dy=(p.y-q.y)/B,d=Math.hypot(dx,dy);if(d<1){if(d<1e-4){p.x+=A;continue}p.x=q.x+dx/d*A;p.y=q.y+dy/d*B}}
    const l=Math.hypot(p.x,p.y),mx=RADIO+6;if(l>mx){p.x*=mx/l;p.y*=mx/l}};
  return{o,huellas,empujar,cercaDe,semilla,quitar,cambiar,poner,porId};
}
