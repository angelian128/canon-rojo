// Toques como los del iPhone: cada dedo trae un número nuevo que nunca se repite. Abre la mochila, fabrica, cierra, y otra vez.
const {chromium}=require('playwright');const {spawn}=require('child_process');(async()=>{
const url=process.argv[2]||'http://127.0.0.1:8123/jugar/',n=process.argv[3]||'ios';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await c.newPage();
p.on('console',m=>{if(/SCRIPT|ERROR/.test(m.text()))console.log(m.text().slice(0,200))});
await p.goto(url);await p.waitForFunction(()=>document.querySelector('#carga').style.display==='none',null,{timeout:60000});
await p.evaluate(()=>{window.idt=1804289383;window.toque=async(x,y,ms=140)=>{const c=document.querySelector('canvas'),t=new Touch({identifier:(window.idt+=7),target:c,clientX:x,clientY:y,pageX:x,pageY:y});const f=(n,l)=>c.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:l,targetTouches:l,changedTouches:[t]}));f('touchstart',[t]);await new Promise(r=>setTimeout(r,ms));f('touchend',[])}});
const W=t=>p.waitForTimeout(t),T=(x,y,ms)=>p.evaluate(([x,y,m])=>toque(x,y,m),[x,y,ms||140]);let k=0;const F=()=>p.screenshot({path:`${process.env.S}/${n}_${++k}.png`});
await W(800);await T(170,235);for(let i=0;i<14;i++){await W(800);await T(420,120)}await W(6000);
for(let v=0;v<3;v++){await T(669,30);await W(1300);await F();await T(520,130);await W(700);await T(115,374);await W(1300);await F()}
console.log('fin');await b.close()})()
