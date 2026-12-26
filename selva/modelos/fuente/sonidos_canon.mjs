import fs from 'fs';
// uso: node sonidos_canon.mjs <carpeta de Cañón Rojo> <carpeta sonidos/>: recorta los efectos y copia la música que vienen de ahí
const [S,D]=process.argv.slice(2,4).map(x=>x+'/');
const SONIDOS=new Function(fs.readFileSync(S+'sonidos.js','utf8')+';return SONIDOS')(), b=fs.readFileSync(S+'son/efectos.mp3');
console.log(Object.keys(SONIDOS).join(' '));
for(const n of ['paso','tajo','arco','clava','carne','critico','rompe_cristal','planta','item_piedra','come','toque','abre','cierra','pagina','no','equipa','xp','cristal','salto','cura','dano','gruñido','ruge','fuego','lluvia','grillos','viento','trueno','nivel','mision'])
 (SONIDOS[n]||[]).slice(0,3).forEach(([a,l],i)=>fs.writeFileSync(D+n.replace('ñ','n')+(i||'')+'.mp3',b.subarray(a,a+l)));
for(const n of ['tema','dia','noche','pelea','jefe']) fs.copyFileSync(S+'son/'+n+'.mp3',D+'musica_'+n+'.mp3');
for(const n of ['f_nivel','f_mision','f_habil','f_caer','f_capitulo','f_jefe','f_victoria','f_hallazgo','corazon','herido','aullido','fuego_prende','madera','esquiva','fabrica','raiz','paso_sal'])
 (SONIDOS[n]||[]).slice(0,2).forEach(([a,l],i)=>fs.writeFileSync(D+n+(i||'')+'.mp3',b.subarray(a,a+l)));
