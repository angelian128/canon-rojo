// La historia: capítulos, misiones y conversaciones.
// Misión: txt · meta · n(J) cuánto lleva · pto lugar al que apunta la flecha · obj cosas que sirven · caza monstruo que hay que vencer
//         pide materiales que hay que llevar · rel cuenta desde que empieza · z zona donde se hace · antes y luego conversaciones · premio
'use strict';
const GENTE={tu:['Tú','cara_tu'],luna:['Luna','cara_luna'],radio:['Luna, por radio','cara_luna'],nota:['Grabación de Luna','cara_luna'],chayo:['Doña Chayo','cara_chayo'],chema:['Don Chema','cara_chema']};
const INICIO=[
  ['','Hace tres años el cielo se partió. Desde entonces hay tormentas de arena, y de noche salen monstruos.'],
  ['','Tu hermana Luna se fue al desierto a buscar la causa. Prometió volver en una semana. Nunca volvió.'],
  ['','Seguiste su rastro hasta el Cañón Rojo, pero una tormenta volcó tu caravana.'],
  ['tu','Un auto roto, un faro apagado y una radio muerta. Con eso tengo que encontrarte, Luna.']
];
const CAPS=[
 {n:'La voz en la radio',z:'canon',res:'Sobreviviste en el Cañón Rojo y arreglaste la radio. Luna está viva y pidió encender los faros.',m:[
  {txt:'Junta chatarra',meta:8,n:J=>J.tot.chatarra,obj:['chatarra','barril'],premio:{tuna:1}},
  {txt:'Rompe rocas y junta piedras',meta:6,n:J=>J.tot.piedra,obj:['roca3','roca1'],premio:{chatarra:2}},
  {txt:'Toca el martillo y fabrica el machete reforzado',meta:1,n:J=>J.arma,receta:'machete',premio:{piedra:3}},
  {txt:'Enciende el faro de tu campamento',meta:1,n:J=>J.faros.f_canon,pto:'f_canon',antes:[['tu','Ese faro todavía tiene aceite. Con luz sabré volver.']],luego:[['tu','Funciona. Si algo me pasa, despertaré junto al último faro que visité.']],premio:{tuna:1}},
  {txt:'Fabrica una fogata para la noche',meta:1,n:J=>J.hechos.fogata,receta:'fogata',premio:{tuna:2}},
  {txt:'Aguanta la primera noche',meta:2,n:J=>J.dia,sinCuenta:1,antes:[['tu','De noche llegan tres grupos de monstruos. Me quedo cerca del fuego: ahí me recupero.']],premio:{chatarra:3,piedra:3}},
  {txt:'Busca la jaula y rómpela a golpes',meta:1,n:J=>J.zorro,obj:['jaula'],antes:[['tu','Algo llora en el cañón. Suena a un animal encerrado.']],luego:[['tu','Tranquilo, ya pasó. Te voy a llamar Chispa.'],['','Chispa pelea a tu lado, te trae cosas y huele los tesoros.']],premio:{tuna:2}},
  {txt:'Rompe cristales con el machete reforzado',meta:3,n:J=>J.tot.cristal,obj:['cristal'],antes:[['tu','Los cristales guardan energía. Con 3 podría revivir la radio.']],premio:{tuna:1}},
  {txt:'Arregla la radio con 10 chatarras y 3 cristales',meta:1,n:J=>J.radio,pto:'radio',pide:{chatarra:10,cristal:3},luego:[
    ['radio','...si alguien me escucha... soy Luna...'],['tu','¡Luna! ¿Dónde estás?'],
    ['radio','...no puedo oírte... los faros se apagaron... sin ellos, los monstruos llegan a todos lados...'],
    ['radio','...enciendan el del bosque, al oeste... doña Chayo sabe... ella me ayudó...'],['tu','Está viva. Voy por ti.']]},
  {txt:'Fabrica una lanza, un martillo o un arco',meta:1,n:J=>Object.keys(J.armas).length,receta:'arma',antes:[['tu','Fuera del cañón los monstruos son más fuertes. Necesito un arma mejor antes de salir.']],premio:{tuna:3}}
 ]},
 {n:'El bosque de espinas',z:'oeste',res:'Doña Chayo te contó que Luna pasó por su casa. Venciste a la Reina Escorpión y recuperaste un motor.',m:[
  {txt:'Sal por el paso del oeste y enciende el faro del bosque',meta:1,n:J=>J.faros.f_oeste,pto:'f_oeste',premio:{monedas:15}},
  {txt:'Busca a doña Chayo en su choza',meta:1,n:J=>J.habla.chayo1,pto:'chayo'},
  {txt:'Llévale 8 tunas a doña Chayo',meta:1,n:J=>J.habla.chayo2,pto:'chayo',pide:{tuna:8},premio:{monedas:15}},
  {txt:'Vence lobos en el Bosque de espinas',meta:5,rel:1,n:J=>J.mats.lobo,caza:'lobo',z:'oeste',premio:{tuna:3}},
  {txt:'Entra al nido y vence a la Reina Escorpión',meta:1,n:J=>J.jefes.escorpion,pto:'nido',antes:[['tu','Si voy a ir al nido, mejor con la vida llena y tunas en la mochila.']]},
  {txt:'Cuéntale a doña Chayo',meta:1,n:J=>J.habla.chayo3,pto:'chayo',premio:{monedas:20,raro:1}}
 ]},
 {n:'El cementerio de autos',z:'este',res:'Con ayuda de don Chema reparaste tu auto. Luna llamó otra vez y pidió que nadie fuera por ella.',m:[
  {txt:'Enciende el faro del cementerio de autos, al este',meta:1,n:J=>J.faros.f_este,pto:'f_este',premio:{monedas:15}},
  {txt:'Busca a don Chema en su taller',meta:1,n:J=>J.habla.chema1,pto:'chema'},
  {txt:'Vence esqueletos para don Chema',meta:5,rel:1,n:J=>J.mats.esqueleto,caza:'esqueleto',z:'este',premio:{chatarra:10}},
  {txt:'Ponle llantas al auto de tu campamento',meta:1,n:J=>J.auto.llantas,auto:'llantas',premio:{tuna:3}},
  {txt:'Ponle batería al auto',meta:1,n:J=>J.auto.bateria,auto:'bateria',premio:{piedra:4}},
  {txt:'Termina de reparar el auto',meta:5,n:J=>Object.keys(J.auto).length,auto:1,premio:{monedas:25}},
  {txt:'Súbete y maneja',meta:60,sinCuenta:1,n:J=>J.maneja,auto:1,luego:[
    ['radio','...¿quién encendió los faros?... los veo desde aquí...'],['tu','¡Soy yo, Luna! ¡Soy yo!'],
    ['radio','...sea quien sea... gracias... pero no vengan por mí... si salgo de aquí, el Corazón vuelve a latir...'],
    ['tu','¿El Corazón? Doña Chayo dijo que grababas todo. Tus grabaciones deben estar en el valle, al norte.']],premio:{tuna:4}}
 ]},
 {n:'El valle de cristal',z:'norte',res:'Las grabaciones contaron la verdad: Luna lleva tres años encerrada, frenando una máquina que hace las tormentas.',m:[
  {txt:'Enciende el faro del Valle de cristal, al norte',meta:1,n:J=>J.faros.f_norte,pto:'f_norte',premio:{monedas:20}},
  {txt:'Escucha las grabaciones de Luna',meta:3,n:J=>Object.keys(J.notas).length,pto:['nota1','nota2','nota3'],premio:{monedas:20}},
  {txt:'Vence gólems en el Valle de cristal',meta:2,rel:1,n:J=>J.mats.golem,caza:'golem',z:'norte',antes:[['tu','La puerta de la torre abre con un cristal despierto. Los gólems los cuidan. Tendré que quitarlos del camino.']],premio:{cristal:3}},
  {txt:'Lleva 10 cristales al cristal gigante',meta:1,n:J=>J.llave,pto:'altar',pide:{cristal:10},luego:[['','El cristal gigante absorbe los demás y suelta uno que brilla y late en tu mano.'],['tu','Ya tengo la llave. Aguanta, Luna. Voy al sur.']],premio:{raro:1}}
 ]},
 {n:'El mar de sal',z:'sur',res:'Encendiste los generadores, venciste al Coloso y sacaste a Luna de la torre.',m:[
  {txt:'Enciende el faro del Mar de sal, al sur',meta:1,n:J=>J.faros.f_sur,pto:'f_sur',premio:{monedas:20}},
  {txt:'Enciende los 3 generadores',meta:3,n:J=>Object.keys(J.gens).length,pto:['gen1','gen2','gen3'],antes:[['tu','La torre está sin luz. Hay tres generadores cerca. El ruido va a atraer monstruos.']],premio:{monedas:25}},
  {txt:'Usa la llave en la puerta de la torre',meta:1,n:J=>J.torre,pto:'torre',antes:[['radio','...hay luz en la torre... ¿quién anda ahí afuera?...'],['radio','...cuidado con el Coloso... no deja que nadie toque la puerta...'],['tu','Junto al faro me recupero. Después, a la torre.']]},
  {txt:'Vence al Coloso',meta:1,n:J=>J.jefes.coloso,pto:'torre'},
  {txt:'Entra por Luna',meta:1,n:J=>J.habla.luna1,pto:'torre',premio:{monedas:100,raro:1}}
 ]}
];
const EPILOGO={n:'Ecos del Corazón',res:'El desierto sigue vivo y tu gente te necesita. Los encargos no se acaban.'};
// Lo que dice cada quien. Se escoge según lo que ya pasó
const CHARLAS={
  chayo1:[['chayo','¡Alto ahí! Ah, eres gente. Perdona, aquí todo muerde.'],['tu','Busco a mi hermana. Se llama Luna.'],['chayo','¿La muchacha de la radio? Durmió en mi casa hace tres años. Tienes sus mismos ojos.'],['chayo','Te cuento todo, pero primero ayúdame: no he comido en dos días. Tráeme 8 tunas.']],
  chayo2:[['chayo','¡Ay, qué falta me hacían! Siéntate.'],['chayo','Luna decía que las tormentas no son naturales, que alguien las hace. Se fue al este, por un auto.'],['chayo','El último camión que pasó se lo tragó la Reina Escorpión, con todo y motor. Si quieres un auto que camine, ese motor te sirve.'],['chayo','Primero quita a los lobos. Luego ve al nido, más al fondo del bosque.']],
  chayo3:[['chayo','¿La venciste? ¡Ay, criatura! Mira nada más cómo vienes.'],['chayo','Toma. Luna me dejó esto por si alguien venía a buscarla.'],['','Es una foto de ustedes dos. Atrás dice: "Si me tardo, pregunten por don Chema, en el cementerio de autos".'],['tu','Al este, entonces.']],
  chema1:[['chema','Si vienes a robar, llegas tarde. Ya no queda nada bueno.'],['tu','Vengo por mi hermana, Luna.'],['chema','¡Luna! Me cambió un radio por mi mejor auto. Lo dejó tirado en el norte, la muy canija.'],['chema','¿Y el auto volcado del Cañón Rojo es tuyo? Tiene arreglo. Le faltan llantas, batería, volante, motor y combustible.'],['chema','El volante búscalo en un cofre dorado. Pero antes échame la mano: los esqueletos no me dejan trabajar.']],
  gen:[['','El generador arranca. El suelo tiembla.']],
  nota1:[['nota','Día 12. Llegué al valle. Estos cristales no nacieron solos. Los sembró una máquina enterrada bajo el mar de sal.'],['nota','La gente de antes le decía el Corazón.']],
  nota2:[['nota','Día 19. Ya entendí. El Corazón se hizo para traer lluvia, pero se rompió.'],['nota','Cada latido suyo es una tormenta. Y los monstruos nacen de sus cristales.']],
  nota3:[['nota','Día 23. Se puede frenar desde la torre del sur. Pero alguien tiene que quedarse adentro, todos los días.'],['nota','La puerta solo abre con un cristal despierto. El gigante del valle puede despertar uno.'],['nota','Si escuchas esto, no te preocupes por mí. Mientras yo aguante, las tormentas no llegan a casa.'],['tu','Tres años. Sola. Para cuidarnos.']],
  luna1:[['luna','¿Quién...? No. No puede ser.'],['tu','Te tardaste más de una semana.'],['luna','¡Eres tú! ¡Tú encendiste los faros!'],['luna','El Coloso le daba fuerza al Corazón. Sin él ya no late solo. Puedo salir. Por fin puedo salir.'],['tu','Vámonos a casa.'],['luna','Todavía no. Quedaron ecos: monstruos que van a volver, y gente que necesita los faros encendidos.'],['luna','Me instalo en tu campamento. Tú cuida el desierto. Esta vez lo hacemos juntos.']],
  torre0:[['tu','La puerta tiene un hueco con forma de cristal. Sin la llave no abre.']],
  torre1:[['tu','No hay luz. Primero tengo que encender los 3 generadores.']]
};
// frases cortas cuando ya no hay nada nuevo que contar
const FRASES={
  chayo:['Junto a un faro o una fogata uno se recupera. No andes por ahí con la vida a medias.','Si viene la arena, pégate a una roca grande. A mí me salvó más de una vez.','Los lobos saltan derecho. Hazte a un lado y pégales cuando caigan.','Después de una tormenta la arena destapa tesoros. Fíjate en el mapa.'],
  chema:['Con el auto puedes atropellar a los chicos. A los gólems no, que me lo abollas.','El gusano avisa con un círculo. Salte y pégale cuando asome.','Las monedas gástalas en Mejoras. Ésas no se pierden nunca.','El martillo rompe rocas de un golpe. Para esqueletos, mejor el arco.'],
  luna:['El Corazón duerme, pero los ecos siguen saliendo. Por eso tienes encargos.','Desde un faro encendido puedes viajar a cualquier otro.','Oye, gracias por no rendirte.','Chispa te quiere más a ti que a mí. No es justo.']
};
// Después del final: encargos sin fin. Cada quinto encargo es el eco de un jefe
function encargo(i,J){const u=i%5,m=6+Math.min(14,i);
  if(u==4){const t=i%10==4?'escorpion':'coloso';return{eco:t,txt:t=='escorpion'?'Un eco de la Reina Escorpión volvió al nido':'Un eco del Coloso volvió a la torre',meta:1,rel:1,n:J=>J.jefes[t],pto:t=='escorpion'?'nido':'torre',antes:[['luna',t=='escorpion'?'La radio suena raro. La Reina volvió al nido, y viene más fuerte.':'Tiembla el sur. El Coloso se levantó otra vez, y viene más fuerte.']],premio:{monedas:60+i*2,raro:1}}}
  const l=[
    ()=>({txt:'Don Chema necesita chatarra',n:J=>J.tot.chatarra,meta:m+6,obj:['chatarra','barril','auto']}),
    ()=>({txt:'Vence lobos para doña Chayo',n:J=>J.mats.lobo,meta:m,caza:'lobo',z:'oeste'}),
    ()=>({txt:'Junta cristales para la radio de Luna',n:J=>J.tot.cristal,meta:m,obj:['cristal']}),
    ()=>({txt:'Junta tunas para el campamento',n:J=>J.tot.tuna,meta:m,obj:['nopal']}),
    ()=>({txt:'Vence esqueletos en el cementerio de autos',n:J=>J.mats.esqueleto,meta:m,caza:'esqueleto',z:'este'}),
    ()=>({txt:'Abre cofres o tesoros enterrados',n:J=>J.cofres,meta:3,obj:['cofre','cofre_oro','equis']}),
    ()=>({txt:'Vence gólems en el Valle de cristal',n:J=>J.mats.golem,meta:3+(i/10|0),caza:'golem',z:'norte'}),
    ()=>({txt:'Vence gusanos en el Mar de sal',n:J=>J.mats.gusano,meta:4+(i/10|0),caza:'gusano',z:'sur'})
  ][(i-(i/5|0))%8]();
  return Object.assign(l,{rel:1,premio:{monedas:18+i*2}})}
