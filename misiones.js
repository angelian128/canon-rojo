// Tutorial, recetas, armas y piezas del auto. n(J) dice cuánto se lleva hecho; meta, cuánto se necesita.
// foco: botón que parpadea · obj: tipos de objeto que señala la flecha
'use strict';
const TUTORIAL=[
  {txt:'Desliza el pulgar en el lado izquierdo para caminar',meta:4,n:J=>J.anda,foco:'joy',sinCuenta:1},
  {txt:'Acércate a la chatarra de la flecha y toca el machete hasta romperla',meta:1,n:J=>J.rotos.chatarra||0,foco:'batq',obj:['chatarra'],sinCuenta:1},
  {txt:'Toca el botón azul para esquivar',meta:1,n:J=>J.esq,foco:'besq',sinCuenta:1},
  {txt:'Golpea el nopal para sacar tunas',meta:1,n:J=>J.tot.tuna,obj:['nopal'],sinCuenta:1},
  {txt:'Toca la tuna para comer y bajar el hambre',meta:1,n:J=>J.comidas,foco:'bcom',sinCuenta:1}
];
const RECETAS=[
  {id:'machete',n:'Machete reforzado',d:'Pega más fuerte y es lo único que rompe cristales.',c:{chatarra:6,piedra:4},ic:'it_machete',una:1},
  {id:'fogata',n:'Fogata',d:'Da luz y calor de noche. Cerca del fuego recuperas vida.',c:{piedra:5,chatarra:2},ic:'fogata'},
  {id:'muro',n:'Muro de chatarra',d:'Cierra el paso. Se coloca frente a ti.',c:{chatarra:4,piedra:1},ic:'muro'},
  {id:'remedio',n:'Remedio de tuna',d:'Te lo tomas al momento. Cura 45 de vida.',c:{tuna:3},ic:'it_remedio'},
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
  {id:'volante',n:'Volante',d:'Está en cualquier cofre dorado.',c:{},tiene:1,i:'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 4a8 8 0 0 0-7.7 6h15.400A8 8 0 0 0 12 4zM4 13a8 8 0 0 0 6 6.700V15zM20 13l-6 2v4.700A8 8 0 0 0 20 13z'},
  {id:'motor',n:'Motor',d:'Se lo tragó la Reina Escorpión, en el Bosque de espinas.',c:{},tiene:1,i:'M8 3h7v2h-2v2h4l2 3h1V8h3v11h-3v-3h-1l-2 4H7l-2-3v-3H3v3H1V9h2v3h2V9l3-2h2V5H8z'},
  {id:'combustible',n:'Combustible',d:'Jugo de tuna fermentado.',c:{tuna:12},i:'M6 2h7v3h3l4 4v13H4V5h2zM12 10c-3 4-4 5-4 7a4 4 0 0 0 8 0c0-2-1-3-4-7z'}
];
