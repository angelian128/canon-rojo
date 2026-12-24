// Genera el mundo abierto a partir de una semilla. Unidades en metros: x a la derecha, y hacia la cámara (el sur).
'use strict';
const RADIO = 122, RC = 46;                                                // radio de todo el mundo y del cañón del centro
// zonas: n nombre · de con preposición · f fuerza de sus monstruos · niv nivel aconsejado · mon monstruos de día
const ZONAS={
  canon:{n:'Cañón Rojo',f:1,niv:1,mon:['slime','slime','lobo']},
  oeste:{n:'Bosque de espinas',f:2.4,niv:4,mon:['lobo','lobo','slime','slime','gusano'],k:'#5d6a3a',a:.40},
  este:{n:'Cementerio de autos',f:3.4,niv:8,mon:['esqueleto','esqueleto','lobo','slime','golem'],k:'#4a4a52',a:.42},
  norte:{n:'Valle de cristal',f:4.4,niv:12,mon:['slime','slime','golem','esqueleto','lobo'],k:'#6b3f86',a:.42},
  sur:{n:'Mar de sal',f:5.4,niv:16,mon:['gusano','gusano','esqueleto','lobo','golem'],k:'#fff3e2',a:.66}
};
// lugares fijos: [objeto, x, y, espacio libre alrededor, nombre]
const LUGARES={
  f_canon:['faro0',-3.7,-.4,0,'Campamento'],radio:['radio',2.6,-.7,0],
  f_oeste:['faro0',-61,5,4,'Entrada del bosque'],f_oeste2:['faro0',-97,-27,4,'Fondo del bosque'],choza:['choza',-76,-13,6],chayo:['chayo',-74.2,-9.6,3],nido:['nido',-104,9,11],
  f_este:['faro0',61,-5,4,'Entrada del cementerio'],f_este2:['faro0',98,29,4,'Fondo del cementerio'],garaje:['garaje',77,10,7],chema:['chema',76.2,13.4,3],
  f_norte:['faro0',5,-61,4,'Entrada del valle'],f_norte2:['faro0',27,-99,4,'Fondo del valle'],nota1:['grabadora',-24,-76,4],nota2:['grabadora',29,-78,4],nota3:['grabadora',-18,-107,4],altar:['altar',2,-91,6],
  f_sur:['faro0',-5,61,4,'Entrada del mar'],f_sur2:['faro0',-33,96,4,'Fondo del mar'],gen1:['gen0',-26,77,5],gen2:['gen0',29,80,5],gen3:['gen0',30,104,5],torre:['torre',0,106,12]
};
const FAROS=Object.keys(LUGARES).filter(k=>k[0]=='f'&&k[1]=='_');
// en qué zona cae un punto; w cuánto domina (0 en la frontera, 1 adentro)
function zonaDe(x,y){const d=Math.hypot(x,y),a=Math.atan2(y,x),on=Math.sin(a*7+1)*1.6+Math.sin(a*13)*1;if(d<RC+3+on)return{z:'canon',w:Math.min(1,(RC+3+on-d)/5)};
  const s=Math.sin(d*.13)*.10+Math.sin(d*.31+2)*.05,b=((a+s)/(Math.PI/2)+4.5)%4,i=b|0,f=b-i;return{z:['este','sur','oeste','norte'][i],w:Math.min(1,(d-RC-3-on)/5,Math.min(f,1-f)*(Math.PI/2)*d/7)}}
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
// cofres: se abren a golpes. pisa: se puede caminar encima
Object.assign(TIPOS,{cofre:{c:[[0,0,.5,.36]],g:'madera',hp:2,queda:'cofre_a',cofre:1},cofre_oro:{c:[[0,0,.5,.36]],g:'metal',hp:3,queda:'cofre_a',cofre:2},cofre_a:{c:[[0,0,.5,.36]]},equis:{c:[[0,0,.55,.45]],g:'roca',hp:3,cofre:3,pisa:1}});
TIPOS.jaula={c:[[0,0,.55,.45]],g:'metal',hp:4,cofre:4};
Object.assign(TIPOS,{
  faro0:{c:[[0,0,.62,.52]],uso:'faro'},faro1:{c:[[0,0,.62,.52]],uso:'viaje'},radio:{c:[[0,0,.58,.38]],uso:'radio'},torre:{c:[[-1.1,0,1.05,1.5],[0,0,1.05,1.5],[1.1,0,1.05,1.5]],uso:'torre'},
  choza:{c:[[0,0,1.85,1.62]]},garaje:{c:[[-1.6,-1.0,.75,.35],[-.5,-1.0,.75,.35],[.6,-1.0,.75,.35],[1.7,-.7,.7,.6],[-1.6,-.5,.75,.45],[.35,-.5,.7,.6],[-2.2,1.05,.14,.14],[0,1.05,.14,.14],[2.25,1.05,.14,.14],[2.55,1.15,.35,.3],[-2.75,.85,.32,.3]]},
  gen0:{c:[[-.42,0,.62,.5],[.45,0,.5,.45]],uso:'gen'},gen1:{c:[[-.42,0,.62,.5],[.45,0,.5,.45]]},grabadora:{c:[[0,0,.42,.32]],uso:'nota'},altar:{c:[[0,0,1.55,1.25]],uso:'altar'},nido:{c:[[0,0,1.5,1.05]],pisa:1,uso:'nido'},
  sal1:{c:[[0,0,.95,.75]],g:'sal'},sal2:{c:[[0,0,.75,.42]],g:'sal'},espino:{c:[[0,0,.5,.42]],g:'madera'},
  chayo:{c:[[0,0,.32,.26]],uso:'chayo'},chema:{c:[[0,0,.32,.26]],uso:'chema'},luna:{c:[[0,0,.32,.26]],uso:'luna'},
  tumba:{c:[[0,.1,.78,.5]],uso:'tumba'},cinta:{c:[[0,0,.42,.32]],uso:'cinta'},corazon0:{c:[[0,0,2,1.5]],uso:'corazon'},corazon1:{c:[[0,0,2,1.5]],uso:'corazon'},corazon2:{c:[[0,0,2,1.5]],uso:'corazon'}});
// el auto ya reparado, estacionado en 8 direcciones
for(let d=0;d<8;d++){const c=Math.cos(d*Math.PI/4),s=-Math.sin(d*Math.PI/4);TIPOS['carro'+d]={c:[-.95,-.3,.35,1].map(q=>[q*c,q*s,.72,.68]),auto:1}}
for(const k of[0,1,2,3])TIPOS['buggy'+k]={c:[[-.95,-.24,.72,.72],[0,0,.7,.6],[.95,.24,.7,.66]],auto:1};
function azar(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function crearMundo(semilla){
  const r=azar(semilla),R=(a,b)=>a+(b-a)*r(),de=a=>a[r()*a.length|0],o=[],TAU=Math.PI*2;
  const pon=(t,x,y,e=1)=>{const k={t,t0:t,x,y,e,f:1,m:0,n:0,v:0,id:o.length};o.push(k);return k};
  const libre=(x,y,d)=>o.every(k=>Math.hypot(k.x-x,(k.y-y)*1.1)>d+(TIPOS[k.t].c?TIPOS[k.t].c[0][2]*k.e:.1));
  // borde: anillo irregular de paredones
  // reservado: claros alrededor de los lugares de la historia y los cuatro pasos para salir del cañón
  const PASO=7.5,L0=Object.values(LUGARES);
  const reservado=(x,y,m=0)=>{const d=Math.hypot(x,y);if(d>30&&d<62&&Math.min(Math.abs(x),Math.abs(y))<PASO+m)return true;return L0.some(l=>l[3]&&Math.hypot(l[1]-x,l[2]-y)<l[3]+m)};
  for(const[t,x,y]of L0)pon(t,x,y);
  const f1=R(0,9),f2=R(0,9),borde=a=>RC+3.2*Math.sin(a*3+f1)+2.2*Math.sin(a*5+f2);
  for(let fila=0;fila<2;fila++)for(let a=fila*.03;a<TAU;){const b=borde(a)+fila*5.2+R(-.5,.5),sur=Math.sin(a)>.35;
    const t=sur&&fila<1?de(['mesa3','mesa3','mesa3','mesa1']):de(['mesa1','mesa1','mesa2','mesa3']);if(!reservado(Math.cos(a)*b,Math.sin(a)*b,3.6))pon(t,Math.cos(a)*b,Math.sin(a)*b,R(.95,1.2));a+=(t=='mesa2'?3.7:5)/b}
  for(let fila=0;fila<3;fila++)for(let a=fila*.02;a<TAU;){const b=RADIO+4*Math.sin(a*4+f2)+2.5*Math.sin(a*9+f1)+fila*5.4+R(-.6,.6),t=Math.sin(a)>.35&&fila<1?'mesa3':de(['mesa1','mesa1','mesa2','mesa3']);pon(t,Math.cos(a)*b,Math.sin(a)*b,R(1,1.25));a+=(t=='mesa2'?4:5.3)/b}
  // campamento en el centro
  pon('refugio',0,-3.2);pon('fogata',.2,.3);pon('bandera',2.6,-2.9);pon('llantas',3.6,-1.6);pon('craneo',-1.7,3.4);pon('roca3',2.5,1.7,.9);
  pon('chatarra',-4.3,2.6);pon('chatarra',5.4,.9,.95);pon('nopal',-1.9,5.2);pon('roca1',4.4,3.9,.9);   // lo que usa el tutorial
  // lugares de interés, bien separados
  const sitios=[];const sitio=(d,min=9)=>{for(let i=0;i<400;i++){const a=R(0,TAU),q=Math.sqrt(R(.06,1))*(RC-7),x=Math.cos(a)*q,y=Math.sin(a)*q;if(Math.hypot(x,y)<min||reservado(x,y,d*.7))continue;if(sitios.every(s=>Math.hypot(s[0]-x,s[1]-y)>s[2]+d)){sitios.push([x,y,d]);return[x,y]}}return null};
  const cerca=(p,t,n,a,b,e0=.9,e1=1.12)=>{for(let i=0,j=0;i<n&&j<60;j++){const g=R(0,TAU),d=R(a,b),x=p[0]+Math.cos(g)*d,y=p[1]+Math.sin(g)*d;if(Math.hypot(x,y)>5&&!reservado(x,y,.4)&&libre(x,y,.55)){pon(typeof t=='string'?t:de(t),x,y,R(e0,e1));i++}}};
  let p;
  for(let i=0;i<7;i++)if(p=sitio(5)){pon(de(['mesa1','mesa2','mesa3']),p[0],p[1],R(.75,1));cerca(p,['aguja','roca2','roca4'],3,4.4,5.6);cerca(p,['roca1','roca3'],4,4.6,7);if(i%2)cerca(p,'cristal',2,4,6)}
  for(let i=0;i<6;i++)if(p=sitio(4)){pon('auto',p[0],p[1]);cerca(p,'chatarra',3,2.4,4.4);cerca(p,['barril','llantas'],3,2.4,4.6)}
  for(let i=0;i<4;i++)if(p=sitio(3.5)){pon('huesos',p[0],p[1],R(.95,1.2));cerca(p,'craneo',2,2,4);cerca(p,'arbol',1,2.6,4)}
  for(let i=0;i<6;i++)if(p=sitio(4.2)){cerca(p,['cactus1','cactus2','cactus1'],5,.2,4.4);cerca(p,'nopal',3,.8,4.5)}
  for(let i=0;i<4;i++)if(p=sitio(3)){pon(de(['aguja','roca4']),p[0],p[1]);cerca(p,'cristal',2,1.6,2.8);cerca(p,'roca1',2,1.8,3.4)}
  const suelto=(t,n,d,e0=.8,e1=1.2)=>{for(let i=0,j=0;i<n&&j<n*12;j++){const a=R(0,TAU),q=Math.sqrt(r())*(RC-2),x=Math.cos(a)*q,y=Math.sin(a)*q,chico=t=='mata'||t=='piedritas';if(Math.hypot(x,y)>5.5&&(chico||!reservado(x,y,.4))&&libre(x,y,d)){pon(typeof t=='string'?t:de(t),x,y,R(e0,e1));i++}}};
  suelto(['roca1','roca2','roca3','roca4'],46,1.3);suelto(['cactus1','cactus2','arbol'],34,1.2);suelto('nopal',14,1);suelto(['chatarra','barril','llantas'],16,1);suelto('craneo',8,.8);suelto('mata',190,.35,.7,1.35);suelto('piedritas',150,.3,.7,1.4);
  // ---- las cuatro zonas de afuera ----
  const mas=[];                                                             // rejilla gruesa para no comparar contra todo el mundo
  const casa=(x,y)=>(Math.floor(x/8)+30)*100+Math.floor(y/8)+30,RJ=new Map;const mete=k=>{const z=casa(k.x,k.y);RJ.has(z)?RJ.get(z).push(k):RJ.set(z,[k])};o.forEach(mete);
  const libre2=(x,y,d)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const k of RJ.get(casa(x+i*8,y+j*8))||[])if(Math.hypot(k.x-x,(k.y-y)*1.1)<=d+(TIPOS[k.t].c?TIPOS[k.t].c[0][2]*k.e:.1))return false;return true};
  const enZona=(z,x,y)=>{const d=Math.hypot(x,y);return d>RC+10&&d<RADIO-5&&zonaDe(x,y).z==z};
  const punto=z=>{const a={este:0,sur:1,oeste:2,norte:3}[z]*TAU/4+R(-.95,.95),q=Math.sqrt(R(((RC+10)/RADIO)**2,1))*RADIO;return[Math.cos(a)*q,Math.sin(a)*q]};
  const riega=(z,t,n,d,e0=.85,e1=1.2)=>{const chico=t=='mata'||t=='piedritas';for(let i=0,j=0;i<n&&j<n*14;j++){const[x,y]=punto(z);if(!enZona(z,x,y)||!chico&&reservado(x,y,.6)||!libre2(x,y,d))continue;mete(pon(typeof t=='string'?t:de(t),x,y,R(e0,e1)));i++}};
  const grupo=(z,cen,dc,al,n,a,b,veces)=>{for(let v=0,j=0;v<veces&&j<veces*30;j++){const[x,y]=punto(z);if(!enZona(z,x,y)||reservado(x,y,dc)||!libre2(x,y,dc))continue;v++;if(cen)mete(pon(de(cen),x,y,R(.85,1.1)));for(let i=0,q=0;i<n&&q<40;q++){const g=R(0,TAU),l=R(a,b),X=x+Math.cos(g)*l,Y=y+Math.sin(g)*l;if(!enZona(z,X,Y)||reservado(X,Y,.6)||!libre2(X,Y,.6))continue;mete(pon(de(al),X,Y,R(.85,1.15)));i++}}};
  grupo('oeste',null,3.4,['espino','espino','espino','arbol'],6,.4,4,12);grupo('oeste',null,3,['nopal','nopal','cactus2'],5,.5,3.4,8);grupo('oeste',['mesa1','mesa3','aguja'],4.5,['roca1','roca3','espino'],4,4.4,6.4,6);
  riega('oeste',['espino','arbol','cactus1','cactus2'],90,1.3);riega('oeste',['roca1','roca3','roca2'],24,1.3);riega('oeste','nopal',14,1.1);riega('oeste',['chatarra','barril'],9,1);riega('oeste','craneo',8,.8);riega('oeste','mata',230,.35,.8,1.5);riega('oeste','piedritas',60,.3);
  grupo('este',['auto'],4,['chatarra','barril','llantas','auto'],5,2.8,5.2,13);grupo('este',['mesa3','mesa1'],4.8,['roca1','chatarra','roca3'],4,4.6,6.8,5);
  riega('este',['auto','chatarra','barril','llantas'],46,1.9);riega('este',['roca1','roca3','roca4'],26,1.3);riega('este','huesos',7,1.8);riega('este','nopal',9,1.1);riega('este',['cactus1','arbol'],14,1.2);riega('este','cristal',8,1.2);riega('este','mata',90,.35);riega('este','piedritas',130,.3);
  grupo('norte',['aguja','roca4','mesa2'],3.6,['cristal','cristal','roca4','roca1'],5,2.4,4.6,13);grupo('norte',['mesa1','mesa2'],4.6,['aguja','roca2','cristal'],4,4.4,6.2,6);
  riega('norte','cristal',30,1.4,.8,1.35);riega('norte',['roca1','roca2','roca3','roca4','aguja'],52,1.4);riega('norte','nopal',10,1.1);riega('norte',['chatarra','barril'],10,1);riega('norte',['cactus2','arbol'],16,1.2);riega('norte','mata',80,.35);riega('norte','piedritas',150,.3,.7,1.5);
  grupo('sur',['sal1'],2.6,['sal1','sal2','sal2'],4,1.8,4,12);grupo('sur',['huesos'],3,['craneo','sal2','huesos'],3,2.6,4.4,7);
  riega('sur',['sal1','sal2','sal2'],64,1.4,.8,1.35);riega('sur',['roca4','roca1','aguja'],18,1.5);riega('sur','cristal',12,1.4);riega('sur','nopal',10,1.1);riega('sur',['auto','chatarra','barril'],15,1.7);riega('sur','craneo',14,.8);riega('sur','piedritas',90,.3);
  o.sort((a,b)=>a.y-b.y);
  // huellas de llantas que cruzan el mapa
  const huellas=[];for(let i=0;i<4;i++){const a=i*TAU/4+R(0,1),b=a+R(1,1.9),q=RC*.86,m=(a+b)/2,u=R(9,20);huellas.push([Math.cos(a)*q,Math.sin(a)*q,Math.cos(m-.5)*u,Math.sin(m-.5)*u,Math.cos(m+.5)*u,Math.sin(m+.5)*u,Math.cos(b)*q,Math.sin(b)*q])}
  for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])huellas.push([a*9,b*9+2,a*36+b*3,b*36+a*3,a*52-b*3,b*52-a*3,a*74+b*6,b*74+a*6]);
  // rejilla de colisiones
  const G=new Map,K=4,clave=(i,j)=>i*1000+j,CN=268;let sucia=true;const bloq=new Uint8Array(CN*CN),dist=new Int16Array(CN*CN),cola=new Int32Array(CN*CN);dist.fill(-1);const parche=[];let tocadas=0;
  // al cambiar un objeto solo se recalculan las casillas de su alrededor
  const ensucia=k=>{if(sucia)return;let m=0;for(const c of TIPOS[k.t].c||[])m=Math.max(m,Math.hypot(c[0],c[1])*k.e+Math.max(c[2],c[3])*k.e);if(m)parche.push([k.x,k.y,m+1.6])};
  const chocar=k=>{ensucia(k);for(const c of TIPOS[k.t].c||[]){const q={x:k.x+c[0]*k.e,y:k.y+c[1]*k.e,a:c[2]*k.e,b:c[3]*k.e,o:k};
    for(let i=Math.floor((q.x-q.a-1)/K);i<=(q.x+q.a+1)/K;i++)for(let j=Math.floor((q.y-q.b-1)/K);j<=(q.y+q.b+1)/K;j++){const z=clave(i,j);G.has(z)?G.get(z).push(q):G.set(z,[q])}}};
  o.forEach(chocar);
  const sinChoque=k=>{ensucia(k);for(let i=Math.floor((k.x-7)/K);i<=(k.x+7)/K;i++)for(let j=Math.floor((k.y-7)/K);j<=(k.y+7)/K;j++){const z=clave(i,j),l=G.get(z);if(l&&l.some(q=>q.o===k))G.set(z,l.filter(q=>q.o!==k))}};
  const quitar=k=>{sinChoque(k);const i=o.indexOf(k);if(i>=0)o.splice(i,1)};
  const cambiar=(k,t)=>{sinChoque(k);k.t=t;k.n=0;chocar(k)};
  const desde=y=>{let a=0,b=o.length;while(a<b){const m=a+b>>1;o[m].y<y?a=m+1:b=m}return a};        // primer objeto con esa y o más
  const mete2=k=>{o.splice(desde(k.y),0,k);chocar(k);return k};
  const poner=(t,x,y)=>mete2({t,t0:t,x,y,e:1,f:1,m:0,n:0,v:0,id:-1});
  // vuelve a crecer algo que se había roto
  const renacer=k=>{k.v=k.n=k.m=0;k.f=1;if(o.includes(k))cambiar(k,k.t0);else{k.t=k.t0;mete2(k)}};
  const cercaDe=(x,y)=>G.get(clave(Math.floor(x/K),Math.floor(y/K)))||[];
  // saca un círculo de radio rr de todos los obstáculos
  const empujar=(p,rr)=>{for(let n=0;n<3;n++)for(const q of cercaDe(p.x,p.y)){if(TIPOS[q.o.t].pisa)continue;const A=q.a+rr,B=q.b+rr,dx=(p.x-q.x)/A,dy=(p.y-q.y)/B,d=Math.hypot(dx,dy);if(d<1){if(d<1e-4){p.x+=A;continue}p.x=q.x+dx/d*A;p.y=q.y+dy/d*B}}
    const l=Math.hypot(p.x,p.y),mx=RADIO+7;if(l>mx){p.x*=mx/l;p.y*=mx/l}};
  // caminos: casillas de 1 m. bloq = no se puede pasar; dist = pasos hasta el destino
  const celda=(x,y)=>{const i=Math.floor(x+CN/2),j=Math.floor(y+CN/2);return i<0||j<0||i>=CN||j>=CN?-1:j*CN+i};
  const tapa=(i,j)=>{const x=i+.5-CN/2,y=j+.5-CN/2;if(x*x+y*y>(RADIO+5)**2)return 1;for(const q of cercaDe(x,y))if(!TIPOS[q.o.t].pisa&&Math.hypot((x-q.x)/(q.a+.42),(y-q.y)/(q.b+.42))<1)return 1;return 0};
  const rejilla=()=>{if(sucia){sucia=false;parche.length=0;for(let j=0;j<CN;j++)for(let i=0;i<CN;i++)bloq[j*CN+i]=tapa(i,j)}
    while(parche.length){const[x,y,m]=parche.pop();for(let j=Math.max(0,Math.floor(y-m+CN/2));j<=Math.min(CN-1,y+m+CN/2);j++)for(let i=Math.max(0,Math.floor(x-m+CN/2));i<=Math.min(CN-1,x+m+CN/2);i++)bloq[j*CN+i]=tapa(i,j)}return bloq};
  const campo=(x,y,max=200)=>{const b=rejilla();for(let i=0;i<tocadas;i++)dist[cola[i]]=-1;tocadas=0;let a=0,z=0;const c0=celda(x,y);if(c0<0)return dist;dist[c0]=0;cola[z++]=c0;
    while(a<z){const c=cola[a++],d=dist[c];if(d>=max)break;const i=c%CN;for(const n of[i>0?c-1:-1,i<CN-1?c+1:-1,c-CN,c+CN])if(n>=0&&n<CN*CN&&dist[n]<0&&(!b[n]||(b[c]&&d<2))){dist[n]=d+1;cola[z++]=n}}tocadas=z;return dist};
  // dirección del siguiente paso hacia el destino del último campo(); null si no hay camino
  const paso=(x,y)=>{const c=celda(x,y);if(c<0)return null;const i=c%CN,j=c/CN|0;let m=dist[c]<0?1e9:dist[c],r=null;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const I=i+a,J=j+b;if(I<0||J<0||I>=CN||J>=CN)continue;const d=dist[J*CN+I];if(d<0||a&&b&&(bloq[j*CN+I]||bloq[J*CN+i]))continue;if(d+(a&&b?-.1:0)<m){m=d+(a&&b?-.1:0);r=[I+.5-CN/2-x,J+.5-CN/2-y]}}return r};
  // ruta larga hasta un lugar: se calcula una vez por destino y luego solo se sigue
  const dR=new Int16Array(CN*CN),cR=new Int32Array(CN*CN);
  const ruta=(x,y)=>{const b=rejilla();dR.fill(-1);let a=0,z=0;const c0=celda(x,y);if(c0<0)return;dR[c0]=0;cR[z++]=c0;while(a<z){const c=cR[a++],d=dR[c],i=c%CN;for(const n of[i>0?c-1:-1,i<CN-1?c+1:-1,c-CN,c+CN])if(n>=0&&n<CN*CN&&dR[n]<0&&(!b[n]||(b[c]&&d<5))){dR[n]=d+1;cR[z++]=n}}};
  // punto que queda a n pasos sobre esa ruta; null si no hay camino
  const sigue=(x,y,n)=>{let c=celda(x,y);if(c<0)return null;if(dR[c]<0){let m=1e9,q=-1;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const k=c+j*CN+i;if(k>=0&&k<CN*CN&&dR[k]>=0&&dR[k]+Math.abs(i)+Math.abs(j)<m){m=dR[k]+Math.abs(i)+Math.abs(j);q=k}}if(q<0)return null;c=q}
    while(n-->0&&dR[c]>0){let m=dR[c],q=c;for(const k of[c-1,c+1,c-CN,c+CN,c-CN-1,c-CN+1,c+CN-1,c+CN+1]){if(k<0||k>=CN*CN||dR[k]<0||dR[k]>=m)continue;const di=k%CN-c%CN,dj=(k/CN|0)-(c/CN|0);if(Math.abs(di)>1)continue;if(di&&dj&&(bloq[c+di]||bloq[c+dj*CN]))continue;m=dR[k];q=k}if(q==c)break;c=q}
    return[c%CN+.5-CN/2,(c/CN|0)+.5-CN/2,dR[c]]};
  const pasos=(x,y)=>{const c=celda(x,y);return c<0?-1:dist[c]};
  const recta=(x,y,X,Y)=>{const b=rejilla(),n=Math.ceil(Math.hypot(X-x,Y-y)/.5);for(let k=1;k<n;k++){const c=celda(x+(X-x)*k/n,y+(Y-y)*k/n);if(c<0||b[c])return false}return true};
  // cofres y tesoros enterrados: van al final y con su propio azar, para que no cambien los números de los demás objetos
  {const r2=azar(semilla^0x5EED),ya=[];campo(0,1.6,30000);const da=(t,n,min,max,sep)=>{for(let i=0,k=0;i<n&&k<900;k++){const a=r2()*TAU,q=Math.sqrt(r2()*(max*max-min*min)+min*min),x=Math.cos(a)*q,y=Math.sin(a)*q;if([-1,0,1].some(i=>[-1,0,1].some(j=>pasos(x+i,y+j)<0||bloq[celda(x+i,y+j)]))||L0.some(l=>l[3]&&Math.hypot(l[1]-x,l[2]-y)<l[3])||cercaDe(x,y).some(z=>Math.hypot((x-z.x)/(z.a+1),(y-z.y)/(z.b+1))<1)||ya.some(z=>Math.hypot(z.x-x,z.y-y)<sep))continue;ya.push(pon(t,x,y));i++}};
    da('cofre_oro',2,26,RC-4,24);da('cofre',8,11,RC-3,9);da('equis',5,14,RC-3,8);da('cofre_oro',9,62,RADIO-8,26);da('cofre',34,RC+12,RADIO-6,11);da('equis',24,RC+12,RADIO-6,10);ya.forEach(chocar)}
  // el auto que se repara: cerca del campamento, en un claro
  {const r3=azar(semilla^0xA070);for(let k=0;k<1500;k++){const a=r3()*TAU,q=6+r3()*(5+k/150),x=Math.cos(a)*q,y=Math.sin(a)*q;let ok=true;for(let i=-3;i<=3&&ok;i++)for(let j=-2;j<=2&&ok;j++){const c=celda(x+i,y+j);if(bloq[c]||dist[c]<0)ok=false}if(!ok||o.some(z=>TIPOS[z.t].cofre&&Math.hypot(z.x-x,z.y-y)<4))continue;chocar(pon('buggy0',x,y));break}
    // la jaula del zorro
    const r4=azar(semilla^0x2077);campo(0,1.6,30000);for(let k=0;k<2000;k++){const a=r4()*TAU,q=15+r4()*(9+k/200),x=Math.cos(a)*q,y=Math.sin(a)*q;let ok=q<RC-7&&!reservado(x,y,1);for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1&&ok;j++)if(bloq[celda(x+i,y+j)]||pasos(x+i,y+j)<0)ok=false;if(!ok||o.some(z=>(TIPOS[z.t].cofre||TIPOS[z.t].auto)&&Math.hypot(z.x-x,z.y-y)<4))continue;chocar(pon('jaula',x,y));break}
    o.sort((a,b)=>a.y-b.y)}
  const porId=o.slice().sort((a,b)=>a.id-b.id),lug={};Object.keys(LUGARES).forEach((k,i)=>lug[k]=porId[i]);
  rejilla();
  return{ruta,sigue,lug,desde,renacer,campo,paso,pasos,recta,rejilla,celda,o,huellas,empujar,cercaDe,semilla,quitar,cambiar,poner,porId};
}
