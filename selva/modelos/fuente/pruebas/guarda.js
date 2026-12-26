const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=process.argv[2],T={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm'};
// la misma página en dos direcciones del mismo sitio (/canon-rojo/selva/ y /selva-mutante/) y en otro sitio (otro puerto)
const s=(q,r)=>{let u=decodeURI(q.url.split('?')[0]).replace('/canon-rojo/selva/','/').replace('/selva-mutante/','/');if(u.endsWith('/'))u+='index.html';const f=path.join(R,u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)};
(async()=>{const a=http.createServer(s).listen(8131),d=http.createServer(s).listen(8132);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:844,height:390}});
const abre=async(u,n)=>{const p=await c.newPage();await p.goto(u);await p.waitForFunction(()=>document.querySelector('#carga').style.display==='none',null,{timeout:60000});await p.waitForTimeout(1500);
 const l=await p.evaluate(()=>indexedDB.databases().then(async l=>{const o=[];for(const x of l){const d=await new Promise(r=>{const q=indexedDB.open(x.name);q.onsuccess=()=>r(q.result)});for(const s of d.objectStoreNames)o.push(x.name,await new Promise(r=>{const q=d.transaction(s).objectStore(s).getAllKeys();q.onsuccess=()=>r(q.result)}));d.close()}return o}));
 await p.screenshot({path:process.env.S+'/g_'+n+'.png'});console.log(n,JSON.stringify(l).includes('partida.json')?'tiene partida guardada':'sin partida');return p};
const claves=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('/userfs');q.onsuccess=()=>{const k=q.result.transaction('FILE_DATA').objectStore('FILE_DATA').getAllKeys();k.onsuccess=()=>{q.result.close();r(k.result)}}}));
// 1) el propio juego guarda su configuración: así se ve en qué carpeta escribe. 2) ahí se pone una partida y se abre desde la otra dirección
let p=await abre('http://127.0.0.1:8131/canon-rojo/selva/jugar/','vieja');
await p.mouse.move(165,265);await p.waitForTimeout(300);await p.mouse.click(165,265);await p.waitForTimeout(900);await p.mouse.click(600,150);await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForTimeout(2500);
const k=await claves(p);console.log('el juego escribe en',k.find(x=>x.endsWith('config.json')));await p.screenshot({path:process.env.S+'/g_config.png'});
const c0=k.find(x=>x.endsWith('config.json'));if(!c0){await b.close();process.exit(1)}
await p.evaluate(f=>new Promise(r=>{const q=indexedDB.open('/userfs');q.onsuccess=()=>{const t=q.result.transaction('FILE_DATA','readwrite'),s=t.objectStore('FILE_DATA'),g=s.get(f);g.onsuccess=()=>{s.put({...g.result,contents:new TextEncoder().encode(JSON.stringify({version:4,paso:3,nivel:2}))},f.replace('config.json','partida.json'))};t.oncomplete=()=>{q.result.close();r()}}}),c0);await p.close();
p=await abre('http://127.0.0.1:8131/selva-mutante/jugar/','nueva_mismo_sitio');await p.close();
p=await abre('http://127.0.0.1:8132/selva-mutante/jugar/','otro_sitio');await b.close();process.exit()})()
