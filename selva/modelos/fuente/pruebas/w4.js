// partida corta con toques: leer nota, caminar, mirar, tensar y soltar flecha, abrir mapa. Una foto por paso.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await c.newPage();const e=[];
p.on('console',m=>/ERROR|SCRIPT|WARN/.test(m.text())&&e.push(m.text().slice(0,200)));p.on('pageerror',x=>e.push('ERR '+x.message));
await p.goto('http://127.0.0.1:8123/');await p.click('.jugar');await p.waitForFunction(()=>document.querySelector('#carga').style.display==='none',null,{timeout:60000});const s=await c.newCDPSession(p);
const tt=(t,l)=>s.send('Input.dispatchTouchEvent',{type:t,touchPoints:l}),W=t=>p.waitForTimeout(t),F=n=>p.screenshot({path:process.env.S+'/v_'+n+'.png'});
const tocar=async(x,y,ms=150)=>{await tt('touchStart',[{x,y,id:1}]);await W(ms);await tt('touchEnd',[])};
await W(800);await tocar(170,235);for(let i=0;i<16;i++){await W(1000);await tocar(420,120)}await W(3500);await F('1');
await tt('touchStart',[{x:100,y:290,id:1}]);await tt('touchMove',[{x:100,y:240,id:1}]);await W(4500);await F('2');await tt('touchEnd',[]);
await tt('touchStart',[{x:560,y:120,id:2}]);for(let i=1;i<9;i++){await tt('touchMove',[{x:560-i*18,y:120,id:2}]);await W(150)}await tt('touchEnd',[]);await W(500);await F('3');
await tt('touchStart',[{x:741,y:288,id:1}]);await W(2500);await F('4');await tt('touchEnd',[]);await W(500);await F('5');
await tocar(760,30);await W(1500);await F('6');
console.log([...new Set(e)].join('\n'),'fin');await b.close()})()
