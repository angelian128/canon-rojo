// Sonido: efectos grabados con posición, ambiente que cambia con el lugar y música según lo que pasa.
const Son=(()=>{
  let ac=null,sal,bE,bM,bV,dat=null,pide=null,oE=1,oM=1; const lim=(v,a,b)=>v<a?a:v>b?b:v;
  // volumen de cada efecto; lo que no está vale .5
  const V={paso:.16,paso_sal:.17,esquiva:.3,tajo:.32,mazo:.42,arco:.4,clava:.35,carne:.48,critico:.62,hueso:.48,roca:.5,rompe_roca:.6,metal:.42,rompe_metal:.55,madera:.5,rompe_madera:.55,planta:.45,rompe_planta:.5,cristal:.36,rompe_cristal:.46,goma:.5,
    item_chatarra:.24,item_piedra:.28,item_tuna:.32,item_cristal:.24,moneda:.24,xp:.09,come:.55,toque:.3,abre:.35,cierra:.32,pagina:.2,no:.32,equipa:.4,fabrica:.55,pieza:.55,cofre:.5,cava:.55,puerta:.5,fuego_prende:.6,altar:.6,generador:.55,estatica:.13,herido:.7,corazon:.4,
    baba_salta:.24,baba_muere:.5,lobo_grune:.4,lobo_ataca:.5,lobo_muere:.5,aullido:.4,hueso_tensa:.38,hueso_muere:.5,golem_alza:.55,golem_golpe:.8,golem_muere:.75,gusano_cava:.6,gusano_sale:.8,gusano_muere:.7,reina_ruge:.85,reina_tensa:.5,coloso_ruge:.9,coloso_tensa:.6,jefe_golpe:.85,jefe_muere:.95,
    trueno:.6,rayo:.8,auto_prende:.6,auto_apaga:.5,auto_choca:.65,atropella:.6,zorro:.3,zorro_muerde:.3,muro:.5,voz_tu:.26,voz_luna:.26,voz_chayo:.26,voz_chema:.28,
    f_mision:.36,f_nivel:.43,f_capitulo:.54,f_faro:.54,f_cofre:.24,f_oro:.43,f_caer:.47,f_noche:.50,f_oleada:.47,f_amanece:.43,f_victoria:.54,f_jefe:.58,f_habil:.36,f_compra:.29,f_hallazgo:.32};
  const VM={tema:.62,dia:.5,lejos:.6,noche:.6,pelea:.5,jefe:.58};
  const buf={},ult={},num={};let vivos=0;
  const G=(v,a)=>{const g=ac.createGain();g.gain.value=v;g.connect(a);return g};
  const abre=ab=>new Promise((ok,no)=>{const p=ac.decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)});
  const espera=ms=>new Promise(r=>setTimeout(r,ms));
  async function lee(n,i){const k=n+i;if(buf[k])return buf[k];const[a,l]=SONIDOS[n][i],b=await abre(dat.slice(a,a+l)),d=b.getChannelData(0);let q=0;if(!LAZOS[n])while(q<d.length&&Math.abs(d[q])<.012)q++;b.ini=q<d.length?Math.max(0,q-40)/b.sampleRate:0;return buf[k]=b}
  // baja el archivo una vez y prepara los efectos poco a poco, para no trabar el juego
  function carga(){if(pide)return pide;pide=(async()=>{for(let t=0;!dat;t++){try{const r=await fetch('son/efectos.mp3');if(!r.ok)throw 0;dat=await r.arrayBuffer()}catch(e){if(t>5)return;await espera(3000*(t+1))}}
      const orden=['paso','tajo','roca','carne','planta','madera','metal'];for(const n of[...orden,...Object.keys(SONIDOS).filter(n=>!orden.includes(n))])for(let i=0;i<SONIDOS[n].length;i++){try{await lee(n,i)}catch(_){}await espera(12)}})();return pide}
  function audio(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)}catch(e){ac=null;return}
    const c=ac.createDynamicsCompressor();c.threshold.value=-11;c.knee.value=9;c.ratio.value=7;c.attack.value=.004;c.release.value=.2;c.connect(ac.destination);sal=G(.95,c);bE=G(oE,sal);bM=G(oM,sal);bV=G(1,bE);carga()}
  const despierta=()=>{if(ac&&ac.state!='running'&&!document.hidden)ac.resume().catch(()=>{})};
  // el celular solo deja sonar después de tocar la pantalla
  for(const e of['pointerup','touchend','click','keydown'])addEventListener(e,()=>{if(!oE&&!oM)return;audio();despierta()},{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend().catch(()=>{}):despierta()});
  let ox=0,oy=0;                                                            // desde dónde se escucha
  /** toca un efecto. p: lugar {x,y} o nada; v: volumen; t: tono; r: retraso en segundos */
  function son(n,p,v=1,t=1,r=0){if(!ac||!oE||!SONIDOS[n]||ac.state!='running')return;const a=ac.currentTime;if(a-(ult[n]||-9)<.045&&!r)return;const cu=SONIDOS[n].length,i=num[n]=((num[n]??-1)+1+(cu>2&&Math.random()<.4?1:0))%cu,b=buf[n+i];if(!b||vivos>26&&v<.9)return;
    let g=(V[n]||.5)*v,pan=0;if(p&&p.x!==undefined){const dx=p.x-ox,dy=p.y-oy,d=Math.hypot(dx,dy);g*=1/(1+Math.max(0,d-3)*.16)*lim((26-d)/8,0,1);pan=lim(dx/13,-.75,.75)}if(g<.004)return;ult[n]=a;
    const s=ac.createBufferSource(),q=ac.createGain();s.buffer=b;s.playbackRate.value=t*(n[0]=='f'&&n[1]=='_'?1:.95+Math.random()*.1);q.gain.value=g;s.connect(q);if(pan&&ac.createStereoPanner){const z=ac.createStereoPanner();z.pan.value=pan;q.connect(z);z.connect(bV)}else q.connect(bV);vivos++;s.onended=()=>{vivos--;q.disconnect()};s.start(a+r,b.ini)}
  // ambiente: lazos que siempre corren y solo cambian de volumen
  const laz={};
  function lazo(n,v,pan=0,t=1){if(!ac)return;let l=laz[n];if(!l){if(v<.004||!buf[n+0])return;const s=ac.createBufferSource(),g=G(0,bE),z=ac.createStereoPanner?ac.createStereoPanner():null;s.buffer=buf[n+0];s.loop=true;s.loopStart=.2;s.loopEnd=.2+LAZOS[n];if(z){s.connect(z);z.connect(g)}else s.connect(g);s.start(0,.2);l=laz[n]={s,g,z,q:0}}
    const a=ac.currentTime;if(v<.004){if((l.q||=a)<a-4){l.s.stop();l.g.disconnect();delete laz[n];return}}else l.q=0;l.g.gain.setTargetAtTime(v,a,.35);if(l.z)l.z.pan.setTargetAtTime(pan,a,.2);l.s.playbackRate.setTargetAtTime(t,a,.12)}
  // música: una pista por situación, se cruzan al cambiar
  const pis={};let toca='',bajo=1,fallo={};
  async function pista(n){if(pis[n]||fallo[n]>performance.now())return;const p=pis[n]={est:'baja',uso:0};try{const r=await fetch('son/'+n+'.mp3');if(!r.ok)throw 0;p.b=await abre(await r.arrayBuffer());p.est='lista'}catch(e){delete pis[n];fallo[n]=performance.now()+15000}}
  function pon(n,v,t){const p=pis[n];if(!p||p.est!='lista')return;const a=ac.currentTime;p.uso=a;if(!p.s){if(v<=0)return;p.s=ac.createBufferSource();p.s.buffer=p.b;p.s.loop=true;p.s.loopStart=.2;p.s.loopEnd=.2+PISTAS[n];p.g=G(0,bM);p.s.connect(p.g);p.s.start(0,.2);p.v=-1}
    if(p.v!=v){p.v=v;p.g.gain.cancelScheduledValues(a);p.g.gain.setTargetAtTime(v,a,t);p.calla=v?0:a+t*6}}
  function musica(n,dt){if(!ac||!oM)return;if(n!=toca){toca=n}if(n)pista(n);const lista=n&&pis[n]&&pis[n].est=='lista';
    for(const k in pis){const p=pis[k];if(k==n)pon(k,VM[k]*bajo,p.s&&p.v>0?.5:k=='jefe'||k=='pelea'?.35:1.1);else if(p.s){if(lista||!n)pon(k,0,k=='pelea'||k=='jefe'?1.1:.7);if(p.calla&&ac.currentTime>p.calla){p.s.stop();p.s.disconnect();p.g.disconnect();p.s=null}}}
    // en la memoria solo quedan las últimas tres
    const q=Object.keys(pis).filter(k=>pis[k].est=='lista'&&!pis[k].s&&k!=n).sort((a,b)=>pis[a].uso-pis[b].uso);while(Object.values(pis).filter(p=>p.b).length>3&&q.length)delete pis[q.shift()]}
  const opciones=(e,m)=>{oE=+!!e;oM=+!!m;if(ac){const a=ac.currentTime;bE.gain.setTargetAtTime(oE,a,.03);bM.gain.setTargetAtTime(oM,a,.05);if(!oM)for(const k in pis)if(pis[k].s){pis[k].s.stop(a+.4);pis[k].s=null}}};
  return{audio,son,lazo,musica,opciones,despierta,oye(x,y){ox=x;oy=y},baja(v){bajo=v},get ac(){return ac},get estado(){return{toca,vivos,lazos:Object.keys(laz),pistas:Object.fromEntries(Object.entries(pis).map(([k,p])=>[k,p.est+(p.s?' v'+p.v.toFixed(2):'')])),listos:Object.keys(buf).length}}}
})();
const son=Son.son;
