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
  {txt:'Rompe cristales con el machete reforzado',meta:4,n:J=>J.tot.cristal,obj:['cristal'],premio:{tuna:2}},
  {txt:'Prepara un remedio de tuna',meta:1,n:J=>J.hechos.remedio||0,foco:'bfab',obj:['nopal'],premio:{piedra:2}},
  {txt:'Construye muros para tu campamento',meta:3,n:J=>J.hechos.muro||0,foco:'bfab',obj:['chatarra','barril','roca1'],premio:{chatarra:4}},
  {txt:'Abre cofres escondidos',meta:3,n:J=>J.cofres,obj:['cofre','cofre_oro','equis'],premio:{cristal:1}},
  {txt:'Sobrevive hasta el día 4',meta:4,n:J=>J.dia,sinCuenta:1,premio:{tuna:3}}
];
// Al terminar la lista siguen encargos sin fin. base = lo que ya se tenía al empezar el encargo.
function encargo(i){const k=[['chatarra','Junta más chatarra',['chatarra','barril','auto']],['tuna','Junta tunas para el camino',['nopal']],['piedra','Junta más piedras',['roca3','roca1','roca2']],['mat','Vence más monstruos']][i%4],m=6+i;
  return{txt:k[1],meta:m,rel:1,n:J=>k[2]?J.tot[k[0]]:J.mat,obj:k[2],caza:!k[2],premio:{cristal:1}}}
const RECETAS=[
  {id:'machete',n:'Machete reforzado',d:'Rompe todo en la mitad de golpes y sirve para los cristales.',c:{chatarra:6,piedra:4},ic:'it_machete',una:1},
  {id:'fogata',n:'Fogata',d:'Da luz y calor de noche. Cerca del fuego recuperas vida.',c:{piedra:5,chatarra:2},ic:'fogata'},
  {id:'muro',n:'Muro de chatarra',d:'Cierra el paso. Se coloca frente a ti.',c:{chatarra:4,piedra:1},ic:'muro'},
  {id:'remedio',n:'Remedio de tuna',d:'Cura 45 de vida al momento.',c:{tuna:3},ic:'it_remedio'}
];
const NOMBRE={chatarra:'chatarra',piedra:'piedra',tuna:'tuna',cristal:'cristal'};
const PLURAL={chatarra:'chatarras',piedra:'piedras',tuna:'tunas',cristal:'cristales'};
