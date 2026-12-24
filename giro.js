// El juego siempre se ve horizontal. Con el celular parado (o con el giro bloqueado) se gira toda la página 90° a la derecha:
// la parte de arriba del celular queda a la izquierda. Dentro del juego todo se mide como si la pantalla ya fuera horizontal.
const pantalla={giro:false,w:innerWidth,h:innerHeight,x:e=>pantalla.giro?e.clientY:e.clientX,y:e=>pantalla.giro?innerWidth-e.clientX:e.clientY};
(()=>{const tactil=matchMedia('(pointer:coarse)'),orig=new Map;
  // las reglas de tamaño del estilo también cambian ancho por alto
  const reglas=g=>{for(const h of document.styleSheets){let l;try{l=h.cssRules}catch(_){continue}for(const r of l){if(!r.media||!/(width|height)/.test(orig.get(r)||r.media.mediaText))continue;if(!orig.has(r))orig.set(r,r.media.mediaText);const t=orig.get(r),q=g?t.replace(/width|height/g,m=>m=='width'?'height':'width'):t;if(r.media.mediaText!=q)r.media.mediaText=q}}};
  const poner=()=>{const g=tactil.matches&&innerHeight>innerWidth,s=document.body.style;pantalla.giro=g;pantalla.w=g?innerHeight:innerWidth;pantalla.h=g?innerWidth:innerHeight;reglas(g);document.body.classList.toggle('giro',g);s.width=g?pantalla.w+'px':'';s.height=g?pantalla.h+'px':''};
  poner();addEventListener('resize',poner);addEventListener('orientationchange',()=>setTimeout(poner,300));addEventListener('load',poner)})();
