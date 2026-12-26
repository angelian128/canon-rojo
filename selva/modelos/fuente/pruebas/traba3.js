// Perfil del juego en el navegador. Mide por cuadro: ms de procesador, programas de GPU que se arman, bytes subidos y órdenes.
// uso: node traba.js <salida.json> [carpeta] 
const {chromium}=require('playwright'),fs=require('fs');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:640,height:296},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await c.newPage();const e=[];
p.on('console',m=>{const s=m.text();if(/ERROR|SCRIPT|at:|\[p\]/.test(s))e.push(s.slice(0,220))});p.on('pageerror',x=>e.push('ERR '+x.message));
await p.addInitScript(()=>{const M=window.M={f:[],ev:[],fase:'carga'};let link=0,up=0,dr=0,tri=0;const P=WebGL2RenderingContext.prototype;const w=(n,f)=>{const o=P[n];P[n]=function(...a){f(a);return o.apply(this,a)}};
const sr=P.shaderSource,src=new Map();P.shaderSource=function(h,t){src.set(h,t);return sr.call(this,h,t)};const at=P.attachShader,ps=new Map();P.attachShader=function(p,h){(ps.get(p)||ps.set(p,[]).get(p)).push(src.get(h));return at.call(this,p,h)};w('linkProgram',a=>{link++;if(!['menu','carga','cargando'].includes(M.fase)){const t=ps.get(a[0])||[];M.ev.push([M.fase,(t[0]||'').split('\n').filter(x=>/^#define/.test(x)).slice(0,12).join(' ').replace(/#define /g,''),(t[0].match(/uniform MaterialUniforms[^}]*}/)||[''])[0].replace(/\s+/g,' ').slice(0,700)+' ## '+(t[1].match(/uniform[^;]*sampler2D m_\w+/g)||[]).join(' ')])}});for(const n of['bufferData','bufferSubData'])w(n,a=>{const d=a[n==='bufferData'?1:2];const l=a[4]||0;up+=typeof d==='number'?0:(l||(d&&d.byteLength)||0)});
const T={4:(n)=>n/3};for(const n of['drawElements','drawArrays'])w(n,a=>{dr++;tri+=(n==='drawArrays'?a[2]:a[1])/3});for(const n of['drawElementsInstanced','drawArraysInstanced'])w(n,a=>{dr++;tri+=(n==='drawArraysInstanced'?a[2]*a[3]:a[1]*a[4])/3});
const R=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>R(t=>{link=up=dr=tri=0;const a=performance.now();cb(t);const d=performance.now()-a;M.f.push([+a.toFixed(0),+d.toFixed(1),link,up,dr,Math.round(tri),M.fase])})});
await p.goto('http://127.0.0.1:8123/jugar/');await p.waitForFunction(()=>document.querySelector('#carga').style.display==='none',null,{timeout:60000});const s=await c.newCDPSession(p);
const tt=(t,l)=>s.send('Input.dispatchTouchEvent',{type:t,touchPoints:l}),W=t=>p.waitForTimeout(t),fase=n=>p.evaluate(n=>{M.fase=n},n);const K=.7585,xy=(x,y)=>({x:x*K,y:y*K});
const tocar=async(x,y,ms=140)=>{await tt('touchStart',[{...xy(x,y),id:1}]);await W(ms);await tt('touchEnd',[])};
await fase('menu');await W(500);await tocar(170,235);await fase('cargando');
for(let i=0;i<10;i++){await W(900);await tocar(420,120)}await fase('quieto');await W(5000);await p.screenshot({path:process.env.S+'/t_1.png'});
await fase('caminar');await tt('touchStart',[{...xy(100,290),id:1}]);await tt('touchMove',[{...xy(100,235),id:1}]);await W(4000);
await fase('girar');for(let i=0;i<14;i++){await tt(i?'touchMove':'touchStart',[{...xy(100,235),id:1},{...xy(640-i*20,120),id:2}]);await W(250)}await tt('touchEnd',[]);
await fase('flecha');await tt('touchStart',[{...xy(741,288),id:1}]);await W(1800);await tt('touchEnd',[]);await W(1200);
await fase('instinto');await tocar(676,226);await W(1800);await fase('fin');await p.screenshot({path:process.env.S+'/t_2.png'});
const M=await p.evaluate(()=>M);fs.writeFileSync(process.argv[2],JSON.stringify(M));
const q=(l,k)=>l.sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*k))];
for(const f of [...new Set(M.f.map(x=>x[6]))]){const l=M.f.filter(x=>x[6]===f);console.log(f.padEnd(9),'cuadros',l.length,'| CPU ms mediana',q(l.map(x=>x[1]),.5),'p95',q(l.map(x=>x[1]),.95),'max',q(l.map(x=>x[1]),1),'| programas',l.reduce((a,x)=>a+x[2],0),'| MB subidos/cuadro',(l.reduce((a,x)=>a+x[3],0)/l.length/1e6).toFixed(2),'max',(q(l.map(x=>x[3]),1)/1e6).toFixed(2),'| ordenes',q(l.map(x=>x[4]),.5),'tri',q(l.map(x=>x[5]),.5))}
for(const x of M.ev)console.log(x.join(' | ').slice(0,1300));console.log([...new Set(e)].join('\n'));await b.close()})()
