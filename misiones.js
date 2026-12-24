// Textos y reglas de las misiones. n(J) dice cuánto se lleva hecho; meta, cuánto se necesita.
// foco: botón que parpadea · obj: tipos de objeto que señala la flecha · visita: se cumple al llegar · premio: lo que regala
'use strict';
const TUTORIAL=[
  {txt:'Desliza el pulgar en el lado izquierdo para caminar',meta:4,n:J=>J.anda,foco:'joy',sinCuenta:1},
  {txt:'Acércate a la chatarra de la flecha y toca el machete hasta romperla',meta:1,n:J=>J.rotos.chatarra||0,foco:'batq',obj:['chatarra'],sinCuenta:1},
  {txt:'Toca el botón azul para esquivar',meta:1,n:J=>J.esq,foco:'besq',sinCuenta:1},
  {txt:'Golpea el nopal para sacar tunas',meta:1,n:J=>J.tot.tuna,obj:['nopal'],sinCuenta:1},
  {txt:'Toca la tuna para comer y bajar el hambre',meta:1,n:J=>J.comidas,foco:'bcom',sinCuenta:1}
];
const MISIONES=[
  {txt:'Junta chatarra',meta:8,n:J=>J.tot.chatarra,obj:['chatarra','barril'],premio:{tuna:1}},
  {txt:'Rompe rocas y junta piedras',meta:6,n:J=>J.tot.piedra,obj:['roca3','roca1'],premio:{chatarra:2}},
  {txt:'Toca el martillo y fabrica el machete reforzado',meta:1,n:J=>J.hechos.machete||0,foco:'bfab',obj:['chatarra','roca3','roca1'],premio:{piedra:3}},
  {txt:'Fabrica una fogata para la noche',meta:1,n:J=>J.hechos.fogata||0,foco:'bfab',obj:['roca3','roca1','chatarra'],premio:{tuna:2}},
  {txt:'Vence monstruos con tu machete',meta:4,n:J=>J.mat,caza:1,premio:{tuna:2}},
  {txt:'Encuentra un auto y desármalo a machetazos',meta:1,n:J=>J.rotos.auto||0,obj:['auto'],premio:{tuna:1}},
  {txt:'Aguanta la primera noche',meta:2,n:J=>J.dia,sinCuenta:1,premio:{chatarra:3,piedra:3}},
  {txt:'Busca la jaula y rescata al zorro',meta:1,n:J=>J.zorro?1:0,obj:['jaula'],premio:{tuna:2}},
  {txt:'Rompe cristales con el machete reforzado',meta:4,n:J=>J.tot.cristal,obj:['cristal'],premio:{tuna:2}},
  {txt:'Prepara un remedio de tuna',meta:1,n:J=>J.hechos.remedio||0,foco:'bfab',obj:['nopal'],premio:{piedra:2}},
  {txt:'Construye muros para tu campamento',meta:3,n:J=>J.hechos.muro||0,foco:'bfab',obj:['chatarra','barril','roca1'],premio:{chatarra:4}},
  {txt:'Fabrica un arma nueva: lanza, martillo o arco',meta:1,n:J=>Object.keys(J.armas).length,foco:'bfab',obj:['chatarra','roca3','roca1'],premio:{piedra:4}},
  {txt:'Abre cofres escondidos',meta:3,n:J=>J.cofres,obj:['cofre','cofre_oro','equis'],premio:{cristal:1}},
  {txt:'Junta 20 chatarras y ponle llantas al auto de tu campamento',meta:1,n:J=>J.auto.llantas||0,auto:'llantas',premio:{tuna:3}},
  {txt:'Junta cristales y ponle batería al auto',meta:1,n:J=>J.auto.bateria||0,auto:'bateria',premio:{piedra:4}},
  {txt:'Busca el volante en un cofre dorado',meta:1,n:J=>J.tiene.volante||0,obj:['cofre_oro'],premio:{tuna:2}},
  {txt:'Prepárate: la Reina Escorpión llega en la noche 5 y tiene el motor',meta:1,n:J=>J.tiene.motor||0,premio:{cristal:3}},
  {txt:'Termina de reparar el auto',meta:5,n:J=>Object.keys(J.auto).length,auto:1,premio:{tuna:3}},
  {txt:'Arranca el auto y vence al Coloso',meta:1,n:J=>J.jefes.coloso||0,auto:1,premio:{cristal:2}},
  {txt:'Sube al auto y escapa',meta:1,n:J=>0,auto:1}
];
// Al terminar la lista siguen encargos sin fin. base = lo que ya se tenía al empezar el encargo.
function encargo(i){const k=[['chatarra','Junta más chatarra',['chatarra','barril','auto']],['tuna','Junta tunas para el camino',['nopal']],['piedra','Junta más piedras',['roca3','roca1','roca2']],['mat','Vence más monstruos']][i%4],m=6+i;
  return{txt:k[1],meta:m,rel:1,n:J=>k[2]?J.tot[k[0]]:J.mat,obj:k[2],caza:!k[2],premio:{cristal:1}}}
const RECETAS=[
  {id:'machete',n:'Machete reforzado',d:'Rompe todo en la mitad de golpes y sirve para los cristales.',c:{chatarra:6,piedra:4},ic:'it_machete',una:1},
  {id:'fogata',n:'Fogata',d:'Da luz y calor de noche. Cerca del fuego recuperas vida.',c:{piedra:5,chatarra:2},ic:'fogata'},
  {id:'muro',n:'Muro de chatarra',d:'Cierra el paso. Se coloca frente a ti.',c:{chatarra:4,piedra:1},ic:'muro'},
  {id:'remedio',n:'Remedio de tuna',d:'Cura 45 de vida al momento.',c:{tuna:3},ic:'it_remedio'},
  {id:'lanza',n:'Lanza',d:'Pega de lejos y atraviesa a varios en fila.',c:{chatarra:8,piedra:4},ic:'it_lanza',una:1,arma:1},
  {id:'martillo',n:'Martillo',d:'Lento y muy fuerte. Golpea en círculo y parte rocas.',c:{chatarra:10,piedra:12},ic:'it_martillo',una:1,arma:1},
  {id:'arco',n:'Arco',d:'Dispara de lejos y sus flechas no se acaban.',c:{chatarra:6,tuna:3,cristal:3},ic:'it_arco',una:1,arma:1}
];
// da daño · fps rapidez · golpe cuadro en que pega · mira distancia a la que apunta solo · hoja dibujos del héroe con esa arma
const ARMAS={
  machete:{fps:17,golpe:2,mira:2.7,hoja:'her'},
  lanza:{da:19,fps:17,golpe:2,mira:3.5,hoja:'lan'},
  martillo:{da:32,fps:10,golpe:3,mira:3,hoja:'mar'},
  arco:{da:22,fps:14,golpe:3,mira:9.5,hoja:'arc'}
};
const NOMBRE={chatarra:'chatarra',piedra:'piedra',tuna:'tuna',cristal:'cristal'};
const PLURAL={chatarra:'chatarras',piedra:'piedras',tuna:'tunas',cristal:'cristales'};
// Piezas del auto. c = materiales; tiene = objeto especial que hay que conseguir antes
const PIEZAS=[
  {id:'llantas',n:'Llantas',d:'Hechas con chatarra y goma.',c:{chatarra:20},i:'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z'},
  {id:'bateria',n:'Batería',d:'Los cristales guardan energía.',c:{cristal:8,chatarra:6},i:'M4 4h4v2h8V4h4v2h2v14H2V6h2zM13 8l-5 6h3l-1 4 5-6h-3z'},
  {id:'volante',n:'Volante',d:'Está en un cofre dorado.',c:{},tiene:1,i:'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 4a8 8 0 0 0-7.7 6h15.400A8 8 0 0 0 12 4zM4 13a8 8 0 0 0 6 6.700V15zM20 13l-6 2v4.700A8 8 0 0 0 20 13z'},
  {id:'motor',n:'Motor',d:'Lo tiene la Reina Escorpión, noche 5.',c:{},tiene:1,i:'M8 3h7v2h-2v2h4l2 3h1V8h3v11h-3v-3h-1l-2 4H7l-2-3v-3H3v3H1V9h2v3h2V9l3-2h2V5H8z'},
  {id:'combustible',n:'Combustible',d:'Jugo de tuna fermentado.',c:{tuna:12},i:'M6 2h7v3h3l4 4v13H4V5h2zM12 10c-3 4-4 5-4 7a4 4 0 0 0 8 0c0-2-1-3-4-7z'}
];
