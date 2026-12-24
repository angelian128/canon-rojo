// Habilidades (15, en 3 ramas, 3 rangos cada una) y mejoras permanentes que se compran con monedas.
'use strict';
const RAMAS={g:{n:'Guerrero',c:'#e8622d'},c:{n:'Cazador',c:'#23a39b'},s:{n:'Superviviente',c:'#7f9e3a'}};
const HABS=[
  {id:'dano',r:'g',n:'Filo mortal',d:['Haces 25 % más daño.','Haces 50 % más daño.','Haces 75 % más daño.'],i:'M20 2c1 6-3 11-10 15l-3-3C10 8 14 4 20 2zM6 15l3 3-2 1-2 3-3-3 3-2z'},
  {id:'giro',r:'g',n:'Golpe giratorio',d:['Cada 4 golpes, uno pega a todo tu alrededor.','Cada 3 golpes, uno pega a todo tu alrededor.','Cada 2 golpes, uno pega a todo tu alrededor.'],i:'M12 3a9 9 0 0 1 8.5 6H17a6 6 0 1 0 .6 5.5h3.2A9 9 0 1 1 12 3zM22 3v8h-8z'},
  {id:'crit',r:'g',n:'Golpe crítico',d:['15 % de probabilidad de hacer el doble de daño.','30 % de probabilidad de hacer el doble de daño.','45 % de probabilidad de hacer el doble de daño.'],i:'M12 1l2.5 7L22 6l-5 6 5 6-7.5-2L12 23l-2.5-7L2 18l5-6-5-6 7.5 2z'},
  {id:'robo',r:'g',n:'Robo de vida',d:['Cada monstruo vencido te cura 2.','Cada monstruo vencido te cura 4.','Cada monstruo vencido te cura 6.'],i:'M12 22C4 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-2 7-10 14zM11 8v3H8v2h3v3h2v-3h3v-2h-3V8z',eo:1},
  {id:'furia',r:'g',n:'Furia',d:['Con menos de la mitad de vida, haces 35 % más daño.','Con menos de la mitad de vida, haces 70 % más daño.','Con menos de la mitad de vida, haces el doble de daño.'],i:'M13 1c1 5 6 7 6 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 0-6 2-9z'},
  {id:'vel',r:'c',n:'Pies ligeros',d:['Corres 8 % más rápido.','Corres 16 % más rápido.','Corres 24 % más rápido.'],i:'M9 3h5v8l6 4c2 1 2 5 1 6H7c0-3 2-4 2-7zM2 8h5v2H2zM1 12h5v2H1zM2 16h4v2H2z'},
  {id:'navaja',r:'c',n:'Navaja voladora',d:['Al golpear lanzas 1 navaja.','Al golpear lanzas 2 navajas.','Al golpear lanzas 3 navajas.'],i:'M22 2l-3 8-7 5-3-3 5-7zM8 13l3 3-6 6-3-3zM2 9l4-4 1 1-4 4zM14 21l4-4 1 1-4 4z'},
  {id:'agil',r:'c',n:'Esquive ágil',d:['Esquivar cansa 20 % menos.','Esquivar cansa 40 % menos.','Esquivar cansa 60 % menos.'],i:'M13 3l9 9-9 9v-5H7V8h6zM1 8h4v2H1zM0 11h5v2H0zM1 14h4v2H1z'},
  {id:'puas',r:'c',n:'Rastro de púas',d:['Al esquivar dejas púas que lastiman.','Las púas lastiman el doble.','Las púas lastiman el triple.'],i:'M12 2l2 8 8 3-8 2-2 7-2-7-8-2 8-3zM4 3l2 3-3 1zM20 3l1 4-3-1zM5 22l1-4 2 2zM19 22l-1-4-2 2z'},
  {id:'lluvia',r:'c',n:'Lluvia de flechas',d:['Cada 9 segundos caen flechas sobre un monstruo cercano.','Cada 6 segundos caen flechas sobre un monstruo cercano.','Cada 4 segundos caen flechas sobre un monstruo cercano.'],i:'M5 1h2v10h3l-4 6-4-6h3zM12 6h2v10h3l-4 6-4-6h3zM19 1h2v10h3l-4 6-4-6h3z'},
  {id:'vida',r:'s',n:'Corazón grande',d:['+20 de vida máxima.','+40 de vida máxima.','+60 de vida máxima.'],i:'M12 22C4 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-2 7-10 14z'},
  {id:'panza',r:'s',n:'Panza de camello',d:['El hambre baja 18 % más lento.','El hambre baja 36 % más lento.','El hambre baja 54 % más lento.'],i:'M12 6c5 0 7 4 7 8s-3 8-7 8-7-4-7-8 2-8 7-8zM7 1l3 4H8zM11 0h2v4h-2zM17 1l-1 4h-2z'},
  {id:'doble',r:'s',n:'Manos de chatarrero',d:['25 % de probabilidad de sacar el doble.','50 % de probabilidad de sacar el doble.','75 % de probabilidad de sacar el doble.'],i:'M4 10l8-4 8 4-8 4zM4 13l8 4 8-4v4l-8 4-8-4zM11 0h2v2h2v2h-2v2h-2V4H9V2h2z'},
  {id:'regen',r:'s',n:'Sangre de lagarto',d:['Recuperas vida poco a poco.','Recuperas vida el doble de rápido.','Recuperas vida el triple de rápido.'],i:'M12 1c4 6 7 9 7 14a7 7 0 0 1-14 0c0-5 3-8 7-14zM11 11v3H8v2h3v3h2v-3h3v-2h-3v-3z',eo:1},
  {id:'piel',r:'s',n:'Piel dura',d:['Recibes 12 % menos daño y tus muros aguantan más.','Recibes 24 % menos daño y tus muros aguantan más.','Recibes 36 % menos daño y tus muros aguantan más.'],i:'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z'}
];
const HAB=Object.fromEntries(HABS.map(k=>[k.id,k]));
const FIJAS=[
  {id:'vida',n:'Corazón fuerte',d:'+10 de vida máxima',p:[20,40,70,110,160],i:HAB.vida.i},
  {id:'brazo',n:'Brazo fuerte',d:'+8 % de daño',p:[20,40,70,110,160],i:HAB.dano.i},
  {id:'piernas',n:'Buenas piernas',d:'+4 % de velocidad',p:[30,60,100],i:HAB.vel.i},
  {id:'panza',n:'Aguante',d:'El hambre baja 8 % más lento',p:[25,50,90],i:HAB.panza.i},
  {id:'mochila',n:'Mochila',d:'Empiezas con 3 chatarras, 2 piedras y 1 tuna más',p:[15,35,60],i:'M8 5a4 4 0 0 1 8 0c3 1 4 3 4 6v10H4V11c0-3 1-5 4-6zM10 4.6h4a2 2 0 0 0-4 0zM7 13v5h10v-5z',eo:1},
  {id:'suerte',n:'Buena suerte',d:'+15 % de monedas',p:[30,60,100],i:'M12 2l3 7 7 .600-5.4 4.8L18.4 22 12 17.8 5.6 22l1.8-7.6L2 9.6 9 9z'},
  {id:'cambio',n:'Otra mano',d:'Una vez más por partida puedes cambiar las 3 cartas',p:[40,80,130],i:HAB.giro.i},
  {id:'otra',n:'Segunda oportunidad',d:'Una vez por partida revives con media vida',p:[150],i:HAB.regen.i,eo:1},
  {id:'zorro',n:'Amigo fiel',d:'Empiezas cada partida con tu zorro',p:[120],i:'M3 2l6 5h6l6-5v10l-4 5-5 5-5-5-4-5zM8 11l1 3 2-1zM16 11l-3 2 2 1zM10.500 17h3L12 19z',eo:1}
];
