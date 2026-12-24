// La historia: capítulos, misiones, conversaciones, decisiones y cintas.
// Misión: txt · meta · n(J) cuánto lleva · pto lugar al que apunta la flecha · obj cosas que sirven · caza monstruo que hay que vencer
//         pide materiales que hay que llevar · rel cuenta desde que empieza · z zona donde se hace · antes y luego conversaciones · ch charlas que se oyen en ella
//         sigue lugar al que guía el zorro · defiende lugar que hay que cuidar · premio
// Renglón: [quién, texto, {g gesto: t triste, f feliz, e enojo · c lugar que muestra la cámara · r recuerdo · fx efecto · m con música · op decisión}]
// Decisión: {k nombre, q:[[valor, lo que dices, renglones que siguen], ...]}. Queda en J.dec
'use strict';
const GENTE={tu:['Tú','cara_tu'],luna:['Luna','cara_luna'],radio:['Luna, por radio','cara_luna'],nota:['Grabación de Luna','cara_luna'],carta:['Carta de Luna','cara_luna'],chayo:['Doña Chayo','cara_chayo'],chema:['Don Chema','cara_chema'],nico:['Cinta de Nico','cara_nico']};
const INICIO=[
  ['','Hace tres años el cielo se partió. Desde entonces hay tormentas de arena, y de noche salen monstruos.',{c:'torre'}],
  ['','Tu hermana Luna se fue al desierto a buscar la causa. Dijo que volvería en una semana.',{c:'f_sur'}],
  ['','Con el tiempo, todos dejaron de esperarla. Menos tú.'],
  ['tu','Un auto volcado, un faro apagado y una radio muerta. Con eso tengo que encontrarte, Luna.'],
  ['tu','Y esta vez te voy a decir lo que no te dije.']
];
const CAPS=[
 {n:'La voz en la radio',z:'canon',res:'Sobreviviste en el Cañón Rojo, soltaste a un zorro enjaulado y arreglaste la radio. Luna está viva. Alguien apagó los faros.',m:[
  {txt:'Junta chatarra',meta:8,n:J=>J.tot.chatarra,obj:['chatarra','barril'],premio:{tuna:1}},
  {txt:'Rompe rocas y junta piedras',meta:6,n:J=>J.tot.piedra,obj:['roca3','roca1'],premio:{chatarra:2}},
  {txt:'Toca el martillo y fabrica el machete reforzado',meta:1,n:J=>J.arma,receta:'machete',premio:{piedra:3}},
  {txt:'Enciende el faro de tu campamento',meta:1,n:J=>J.faros.f_canon,pto:'f_canon',antes:[['tu','Ese faro todavía tiene aceite. Con luz sabré volver.']],luego:[['tu','Funciona. Si algo me pasa, despertaré junto al último faro que visité.'],['tu','Qué raro. La mecha estaba cortada con cuchillo.']],premio:{tuna:1}},
  {txt:'Fabrica una fogata para la noche',meta:1,n:J=>J.hechos.fogata,receta:'fogata',premio:{tuna:2}},
  {txt:'Aguanta la primera noche',meta:2,n:J=>J.dia,sinCuenta:1,antes:[['tu','De noche llegan tres grupos de monstruos. Me quedo cerca del fuego: ahí me recupero.']],premio:{chatarra:3,piedra:3}},
  {txt:'Busca la jaula y rómpela a golpes',meta:1,n:J=>J.zorro,obj:['jaula'],antes:[['tu','Algo llora en el cañón. Suena a un animal encerrado.']],luego:[['tu','Tranquilo, ya pasó. ¿Quién te encerró aquí?'],['','El zorro trae un listón rojo en el cuello, roto. Alguien le quitó lo que llevaba.'],['tu','Te voy a llamar Chispa, como el perro que teníamos Luna y yo.'],['','Chispa pelea a tu lado, te trae cosas y huele los tesoros.']],premio:{tuna:2}},
  {txt:'Rompe cristales con el machete reforzado',meta:3,n:J=>J.tot.cristal,obj:['cristal'],antes:[['tu','Los cristales guardan energía. Con 3 podría revivir la radio.']],premio:{tuna:1}},
  {txt:'Arregla la radio con 10 chatarras y 3 cristales',meta:1,n:J=>J.radio,pto:'radio',pide:{chatarra:10,cristal:3},luego:[
    ['radio','...si alguien me escucha... soy Luna...'],['tu','¡Luna! ¿Dónde estás?'],
    ['radio','...no puedo oír si contestan... alguien apagó los faros... sin ellos, los monstruos llegan a todos lados...',{g:'t'}],
    ['radio','...enciendan el del bosque, al oeste... doña Chayo los va a ayudar...'],
    ['tu','Está viva. Tres años, y está viva.'],['tu','Los faros no se apagaron solos. ¿Quién haría algo así?']]},
  {txt:'Fabrica una lanza, un martillo o un arco',meta:1,n:J=>Object.keys(J.armas).length,receta:'arma',antes:[['tu','Fuera del cañón los monstruos son más fuertes. Necesito un arma mejor antes de salir.']],premio:{tuna:3}}
 ]},
 {n:'El plato limpio',z:'oeste',res:'Doña Chayo espera a su hijo Nico desde la primera tormenta. Cuidaste su casa y venciste a la Reina Escorpión. Luna dejó un aviso: "Pregunten por Chema. Que no les mienta".',m:[
  {txt:'Sal por el paso del oeste y enciende el faro del bosque',meta:1,n:J=>J.faros.f_oeste,pto:'f_oeste',luego:[
    ['','La luz gira sobre las espinas, y te acuerdas de algo.',{r:1}],
    ['','De chicos dormían en cuartos separados. Luna te enseñó a platicar con una linterna, de ventana a ventana.',{r:1}],
    ['','Tres destellos: "Estoy bien". Un destello: "Ven por mí". Luego decía: "Buenas noches, Pulga".',{r:1}],
    ['tu','Nunca usamos el de un destello. Ninguno de los dos.']],premio:{monedas:15}},
  {txt:'Busca a doña Chayo en su choza',meta:1,n:J=>J.habla.chayo1,pto:'chayo',ch:['chayo1']},
  {txt:'Llévale 8 tunas a doña Chayo',meta:1,n:J=>J.habla.chayo2,pto:'chayo',pide:{tuna:8},ch:['chayo2'],premio:{monedas:15}},
  {txt:'Vence lobos en el Bosque de espinas',meta:5,rel:1,n:J=>J.mats.lobo,caza:'lobo',z:'oeste',premio:{tuna:3}},
  {txt:'Defiende la choza de doña Chayo',meta:1,n:J=>J.habla.defensa,pto:'chayo',defiende:'choza',antes:[['tu','Los lobos no se fueron. Se están juntando alrededor de la choza.']],ch:['defensa'],luego:[
    ['chayo','¡No tocaron ni la puerta!',{g:'f'}],['chayo','Nico también se ponía enfrente. Siempre enfrente.',{g:'t'}],['chayo','Anda, ve por ese motor. La Reina duerme al fondo del bosque.']],premio:{monedas:20}},
  {txt:'Entra al nido y vence a la Reina Escorpión',meta:1,n:J=>J.jefes.escorpion,pto:'nido',antes:[['tu','Si voy a ir al nido, mejor con la vida llena y tunas en la mochila.']]},
  {txt:'Cuéntale a doña Chayo',meta:1,n:J=>J.habla.chayo3,pto:'chayo',ch:['chayo3'],premio:{monedas:20,raro:1}}
 ]},
 {n:'La carta escondida',z:'este',res:'Reparaste el auto con ayuda de don Chema. Chispa encontró lo que él escondía: una carta donde Luna pedía ayuda. También fue él quien apagó los faros.',m:[
  {txt:'Enciende el faro del cementerio de autos, al este',meta:1,n:J=>J.faros.f_este,pto:'f_este',luego:[
    ['','Entre los autos muertos, otro recuerdo.',{r:1}],
    ['','La última noche Luna tenía la mochila junto a la puerta.',{r:1}],
    ['tu','Le dije que solo pensaba en ella. Que si cruzaba esa puerta, mejor no volviera.',{r:1}],
    ['','Luna apagó la luz del pasillo y se fue sin hacer ruido.',{r:1}],
    ['tu','Eso fue lo último que oyó de mí.']],premio:{monedas:15}},
  {txt:'Busca a don Chema en su taller',meta:1,n:J=>J.habla.chema1,pto:'chema',ch:['chema1']},
  {txt:'Vence esqueletos para don Chema',meta:5,rel:1,n:J=>J.mats.esqueleto,caza:'esqueleto',z:'este',premio:{chatarra:10}},
  {txt:'Ponle llantas al auto de tu campamento',meta:1,n:J=>J.auto.llantas,auto:'llantas',premio:{tuna:3}},
  {txt:'Ponle batería al auto',meta:1,n:J=>J.auto.bateria,auto:'bateria',premio:{piedra:4}},
  {txt:'Termina de reparar el auto',meta:5,n:J=>Object.keys(J.auto).length,auto:1,premio:{monedas:25}},
  {txt:'Súbete y maneja',meta:60,sinCuenta:1,n:J=>J.maneja,auto:1,luego:[
    ['radio','...¿quién encendió los faros?... los veo desde aquí...'],['tu','¡Soy yo, Luna! ¡Soy yo!'],
    ['radio','...sea quien sea, gracias... pero no vengan por mí... si salgo de aquí, el Corazón vuelve a latir...',{g:'t'}],
    ['radio','...mandé a mi zorro con una carta... si les llegó, ya saben por qué...'],
    ['tu','Su zorro. El listón roto... ¡Chispa, eras tú!'],
    ['','Chispa mira hacia el este y gruñe.',{fx:'zorro'}],
    ['tu','Alguien te quitó esa carta. Y tú sabes quién.']],premio:{tuna:4}},
  {txt:'Regresa con Chispa al taller de don Chema',meta:1,n:J=>J.habla.chema2,pto:'chema',ch:['chema2'],premio:{raro:1}}
 ]},
 {n:'Donde se oye el viento',z:'norte',res:'Las grabaciones contaron la verdad: Nico y don Chema rompieron el Corazón, y Luna lleva tres años frenándolo. Chispa te llevó a la tumba de Nico, y le entregaste su ocarina a doña Chayo.',m:[
  {txt:'Enciende el faro del Valle de cristal, al norte',meta:1,n:J=>J.faros.f_norte,pto:'f_norte',luego:[
    ['','La luz se rompe en mil colores, y el valle te devuelve un recuerdo.',{r:1}],
    ['','Al primer año quitaron su plato de la mesa. Al segundo guardaron sus cosas en cajas.',{r:1}],
    ['','Al tercero, en una radio vieja, entre el ruido, oíste su voz. Una sola palabra: "faros".',{r:1}],
    ['tu','Esa noche hice la mochila. Yo tampoco hice ruido al salir.']],premio:{monedas:20}},
  {txt:'Escucha las grabaciones de Luna',meta:3,n:J=>Object.keys(J.notas).length,pto:['nota1','nota2','nota3'],ch:['nota1','nota2','nota3'],premio:{monedas:20}},
  {txt:'Sigue a Chispa',meta:1,n:J=>J.habla.tumba,pto:'tumba',sigue:'tumba',antes:[['','Chispa se adelanta unos pasos y voltea a verte.'],['tu','¿Sabes dónde está Nico? Te sigo.']],ch:['tumba']},
  {txt:'Vence gólems en el Valle de cristal',meta:2,rel:1,n:J=>J.mats.golem,caza:'golem',z:'norte',antes:[['tu','La puerta de la torre abre con un cristal despierto. Los gólems los cuidan. Tendré que quitarlos del camino.']],premio:{cristal:3}},
  {txt:'Lleva 10 cristales al cristal gigante',meta:1,n:J=>J.llave,pto:'altar',pide:{cristal:10},luego:[['','El cristal gigante absorbe los demás y suelta uno que brilla y late en tu mano.',{fx:'brilla'}],['tu','Ya tengo la llave. Pero antes de ir al sur le debo una visita a alguien.']],premio:{raro:1}},
  {txt:'Llévale la ocarina a doña Chayo',meta:1,n:J=>J.habla.chayo4,pto:'chayo',ch:['chayo4'],premio:{monedas:30}}
 ]},
 {n:'Un destello',z:'sur',res:'Venciste al Coloso, abriste la torre y abrazaste a Luna. Juntos decidieron qué hacer con el Corazón.',m:[
  {txt:'Enciende el faro del Mar de sal, al sur',meta:1,n:J=>J.faros.f_sur,pto:'f_sur',luego:[
    ['','La luz cruza la sal hasta el fondo. Allá, en lo alto de la torre, algo contesta.',{c:'torre'}],
    ['','Un destello.',{c:'torre',fx:'destello'}],
    ['','Y nada más.',{c:'torre'}],
    ['tu','Por radio dice que no vaya. Pero con la luz dice otra cosa.'],
    ['tu','"Ven por mí." Ya voy, Luna.']],premio:{monedas:20}},
  {txt:'Enciende los 3 generadores',meta:3,n:J=>Object.keys(J.gens).length,pto:['gen1','gen2','gen3'],antes:[['tu','La torre está sin luz. Hay tres generadores cerca. El ruido va a atraer monstruos.']],premio:{monedas:25}},
  {txt:'Alguien te espera junto al faro del mar',meta:1,n:J=>J.habla.chema3,pto:'chema',ch:['chema3'],antes:[['','Junto al faro del mar hay alguien con sombrero, haciendo señas.']]},
  {txt:'Usa la llave en la puerta de la torre',meta:1,n:J=>J.torre,pto:'torre',antes:[['radio','...hay luz en la torre... ¿quién anda ahí afuera?...'],['radio','...no abran... por favor... si abren, todo empieza otra vez...',{g:'t'}],['tu','Un destello, Luna. Te entendí. Me recupero junto al faro y voy.']]},
  {txt:'Vence al Coloso',meta:1,n:J=>J.jefes.coloso,pto:'torre'},
  {txt:'Entra por Luna',meta:1,n:J=>J.habla.luna1,pto:'torre',ch:['luna1']},
  {txt:'Acércate al Corazón con Luna y decide',meta:1,n:J=>J.dec.corazon&&J.fin,pto:'corazon',ch:['corazon'],premio:{monedas:100,raro:1}}
 ]}
];
const EPILOGO={n:'Tres destellos',res:'Luna está en casa. El desierto sigue vivo y tu gente te necesita. Los encargos no se acaban.'};
// Conversaciones. Algunas cambian según lo que decidiste: por eso son funciones
const CHARLAS={
  chayo1:[['chayo','¡Alto ahí! Ah, eres gente. Perdona, aquí todo muerde.',{g:'e'}],['tu','Busco a mi hermana. Se llama Luna.'],['chayo','¿La muchacha de la radio? Durmió en mi casa hace tres años. Tienes sus mismos ojos.',{g:'f'}],
    ['','En la mesa hay dos platos. Uno está limpio, con la cuchara derecha, sin usar.'],['tu','¿Espera a alguien?'],
    ['chayo','A mi hijo Nico. Trabajaba con Chema, mi hermano. La primera tormenta se lo llevó. Nunca apareció.',{g:'t'}],
    ['chayo','Ya hablaremos. Llevo dos días sin comer. Tráeme 8 tunas y te cuento lo que sé.']],
  chayo2:[['chayo','¡Ay, qué falta me hacían! Siéntate.',{g:'f'}],['chayo','Luna decía que las tormentas no son naturales, que alguien las despertó. Se fue al este, a ver a Chema.'],
    ['tu','¿Su hermano?'],['chayo','Con ese no hablo. Vino a darme la noticia de Nico y no pudo verme a los ojos.',{g:'e'}],
    ['chayo','Si quieres un auto que camine, la Reina Escorpión se tragó un camión con todo y motor.'],['chayo','Pero primero ayúdame con los lobos. Cada noche se acercan más.']],
  defensa:[['chayo','Vienen todos juntos. Si entran, me quedo sin casa.',{g:'t'}],['tu','No van a entrar. Quédese detrás de mí.']],
  chayo3:[['chayo','¿La venciste? ¡Ay, criatura! Mira nada más cómo vienes.',{g:'f'}],['chayo','Toma. Luna me dejó esto por si alguien venía a buscarla.'],
    ['','Es una foto de ustedes dos, de chicos, con una linterna cada quien.'],['','Atrás dice: "Si me tardo, pregunten por Chema, en el cementerio de autos. Que no les mienta".'],
    ['tu','¿Que no les mienta?'],['chayo','Yo tampoco entendí. Pregúntale tú. A mí no me contesta.',{g:'t'}]],
  chema1:[['chema','Si vienes a robar, llegas tarde. Ya no queda nada bueno.'],['tu','Vengo por mi hermana, Luna.'],['','A don Chema se le cae una llave de las manos.'],
    ['chema','Luna... Me cambió un radio por mi mejor auto. No sé más.',{g:'t'}],['','Chispa se eriza y le gruñe. Nunca le había gruñido a una persona.',{fx:'zorro'}],
    ['tu','Doña Chayo pregunta por usted.'],['chema','¿El auto volcado del cañón es tuyo? Tiene arreglo. Le faltan llantas, batería, volante, motor y combustible.'],['tu','No me contestó.'],
    ['chema','El volante búscalo en un cofre dorado. Y échame la mano: los esqueletos no me dejan trabajar.']],
  chema2:[['','Chispa corre al fondo del taller y rasca una caja de herramientas.'],['chema','Deja eso. Por favor.',{g:'t'}],['','Adentro hay un pedazo de listón rojo y una carta doblada.'],
    ['carta','"Entré a la torre del sur para frenar el Corazón. La puerta se cierra por fuera. Chema la cerró, porque yo se lo pedí."'],
    ['carta','"Creí que iba a aguantar. Ya no puedo. Si alguien lee esto, venga. No quiero estar sola."',{g:'t'}],
    ['tu','¿Desde cuándo tiene esta carta?'],['chema','Dos años. Agarré al zorro en el cañón y lo encerré. También apagué los faros, para que nadie llegara a la torre.',{g:'t'}],
    ['chema','Si ella sale, vuelve la tormenta que se llevó a Nico. No iba a dejar que pasara otra vez.',{g:'t'}],
    ['tu','Luna pidió ayuda, y él la guardó en una caja.',{op:{k:'chema',q:[
      ['si','Tuvo miedo. Lo entiendo.',[['chema','No me lo merezco. Pero lo voy a pagar.',{g:'t'}],['chema','Hay cosas que todavía no te digo. Cuando llegues a la torre, ahí voy a estar.']]],
      ['no','Eso no se perdona.',[['chema','Ya lo sé. Yo tampoco me perdono.',{g:'t'}],['','Te entrega una bolsa con todas sus monedas y no vuelve a levantar la vista.']]]]}}],
    ['tu','Luna grababa todo. Si hay otra forma de sacarla, está en sus grabaciones. En el valle, al norte.']],
  nota1:[['nota','Día 12. Llegué al valle. Estos cristales no nacieron solos. Los sembró una máquina enterrada bajo el mar de sal.'],['nota','La gente de antes le decía el Corazón. Se hizo para traer lluvia. Y la trajo, cien años.']],
  nota2:[['nota','Día 19. Ya sé qué lo rompió. Dos hombres excavaron para vender sus cristales y le quebraron una costilla.'],['nota','Uno se llamaba Nico. El otro era Chema.',{g:'t'}],['nota','Ahora cada latido es una tormenta. Y los monstruos nacen de sus pedazos.'],['tu','Por eso no pudo verla a los ojos.']],
  nota3:[['nota','Día 23. El Corazón se puede frenar desde la torre del sur. Pero alguien tiene que quedarse adentro, todos los días.'],['nota','La puerta abre con un cristal despierto. El gigante del valle puede despertar uno.'],
    ['nota','Encontré a Nico. Lo enterré aquí, donde se oye el viento, con su ocarina. Mi zorro sabe llegar.',{g:'t'}],
    ['nota','Y si me oyes tú, Pulga: lo de la última noche ya se me olvidó. A ti también se te tiene que olvidar.',{g:'f'}],
    ['tu','Tres años sin dormir por eso. Y ella ya me había perdonado.']],
  tumba:[['','Una cruz de madera. Un pañuelo naranja. Una ocarina entre las piedras.',{m:1}],['','Chispa se echa junto a la cruz y no hace ruido.'],['tu','Nico. Tu mamá todavía te pone plato.'],['','El viento pasa por los cristales y suena casi como una canción.'],['','Te llevas la ocarina.']],
  chayo4:[['','Pones la ocarina sobre la mesa, junto al plato limpio.',{m:1}],['chayo','La hice yo. Con barro del río, cuando había río.',{g:'t'}],['chayo','¿Dónde está?',{g:'t'}],['tu','En el valle, donde se oye el viento. Luna lo enterró. No está solo.'],
    ['chayo','¿Y cómo fue?',{g:'t'}],
    ['tu','Chema nunca le contó.',{op:{k:'chayo',q:[
      ['si','Contarle toda la verdad',[['tu','Nico y Chema rompieron el Corazón, buscando cristales. Así empezó todo.'],['chayo','Tres años viendo pasar a mi hermano de lejos. Tres años callado.',{g:'e'}],['','Toma su bastón y mira hacia el este.'],['chayo','Gracias por no mentirme. Duele, pero se puede cargar.',{g:'t'}]]],
      ['no','Decirle solo que no sufrió',[['tu','Fue rápido. No le dolió.'],['chayo','Qué bueno. Eso era lo que no me dejaba dormir.',{g:'t'}],['tu','Hay algo que no le dije. Se lo tiene que decir otra persona.']]]]}}],
    ['','Doña Chayo levanta el plato limpio y lo guarda. Luego toca la ocarina.'],['tu','Conozco esa canción. Luna la silbaba.']],
  chema3:J=>[['chema','Vi la luz del faro. Hacía tres años que no la veía.'],
    J.dec.chayo=='no'?['chema','Fui con mi hermana y le conté todo. Tú me dejaste esa parte a mí. Hiciste bien.',{g:'t'}]:['chema','Mi hermana fue a verme. Me gritó una hora entera. Luego me hizo de comer.',{g:'f'}],
    ['chema','Falta una cosa. Al Coloso lo hice yo, con mis autos, para que nadie abriera esa puerta. El Corazón se le metió adentro y ya no me obedece.',{g:'t'}],
    ...(J.dec.chema=='no'?[['chema','No me perdonaste, y está bien. Toma, es lo que saqué de vender el taller. Sácala de ahí.']]:[['chema','Pero me conoce. Me acerqué despacio y le aflojé una pierna. Va a pelear más débil.',{g:'f'}]]),
    ['chema','Cuando levante los brazos, hazte a un lado. Y cuando la veas... dile que ya no tuve miedo.']],
  luna1:[['luna','¿Quién...? No. No puede ser.',{g:'t'}],['tu','Te tardaste más de una semana.'],['luna','¿Pulga?',{g:'t'}],['','Se abrazan. Durante un rato nadie dice nada.',{m:1}],['tu','Luna, lo que te dije esa noche...'],['luna','¿Cuál noche?',{g:'f'}],
    ['','El suelo se abre junto a la torre.',{fx:'tiembla'}],['luna','El Corazón. Sin mí adentro, nada lo frena. Ven, ¡rápido!',{g:'t'}]],
  corazon:J=>[['luna','Míralo. Cien años trajo la lluvia, hasta que le rompieron una costilla.',{g:'t'}],['luna','Tu cristal despierto alcanza para una sola cosa: apagarlo o repararlo.'],
    ['luna','Apagado, casi no habrá tormentas y las noches serán más tranquilas. Pero la lluvia no vuelve nunca.'],['luna','Reparado, la lluvia vuelve y el desierto da más tunas. Las tormentas y los monstruos se irán despacio, no hoy.'],
    ['luna','Yo ya decidí tres años por todos. Ahora te toca a ti, Pulga.',{op:{k:'corazon',q:[
      ['apagar','Apagarlo. Que descanse.',[['','El cristal se hunde en la máquina. La luz roja tiembla, baja y se apaga.',{fx:'apaga'}],['','Por primera vez en tres años, silencio.'],['luna','Adiós, viejo. Ya hiciste bastante.',{g:'t'}]]],
      ['reparar','Repararlo. Que vuelva la lluvia.',[['','El cristal se acomoda en la costilla rota. La luz roja se vuelve azul.',{fx:'repara'}],['','Cae una gota en la sal. Luego otra.',{fx:'llueve'}],['luna','Está lloviendo, Pulga. ¡Está lloviendo!',{g:'f'}]]]]}}],
    J.dec.chayo=='no'?['','En el bosque, don Chema tocó la puerta con el sombrero en la mano. Doña Chayo tardó, pero abrió.',{c:'choza',m:1,fx:'chema'}]:['','En el bosque, doña Chayo volvió a poner dos platos. Esta vez los dos se usaron.',{c:'choza',m:1,fx:'chema'}],
    ['','En el valle, alguien dejó una linterna encendida junto a una cruz.',{c:'tumba',fx:'linterna'}],
    ['','Y en el Cañón Rojo, el primer faro no se ha vuelto a apagar.',{c:'f_canon'}],
    ['','Un zorro cruza el campamento y le salta encima a Luna.',{c:'camp',fx:'casa'}],['luna','¡Llegaste! ¡Sí llegaste! ¿Cómo le dices?',{g:'f',c:'camp'}],['tu','Chispa.',{c:'camp'}],['luna','No. ¿En serio? Yo también le puse Chispa.',{g:'f',c:'camp'}],
    ['luna','Quedan ecos sueltos por ahí, y gente que necesita los faros. Me quedo. Esta vez lo hacemos juntos.',{c:'camp'}]],
  torre0:[['tu','La puerta tiene un hueco con forma de cristal. Sin la llave no abre.']],
  torre1:[['tu','No hay luz. Primero tengo que encender los 3 generadores.']],
  torre2:[['tu','Alguien me hace señas junto al faro del mar. Mejor voy a ver antes de abrir.']]
};
// Cintas escondidas: se oyen en orden, sin importar cuál encuentres primero
const CINTAS=[
  [['nico','Cinta uno. Habla Nico. Mi tío Chema dice que grabe todo, por si nos hacemos ricos.'],['nico','Le enseñé a mi mamá a usar la grabadora. Gritó tan fuerte que casi la descompone.']],
  [['nico','Cinta dos. Encontramos cristales bajo la sal. Brillan de noche, como si respiraran.'],['nico','Mi tío dice que con uno solo le arreglamos el techo a mi mamá.']],
  [['nico','Cinta tres. Conocí a una muchacha que anda midiendo el cielo. Se llama Luna.'],['nico','Silba la canción de mi ocarina. La silba muy mal. No le he dicho.']],
  [['nico','Cinta cuatro. Luna dice que ya no saquemos cristales, que abajo hay algo dormido.'],['nico','Yo le creo. Mi tío dice que uno más y ya.']],
  [['nico','Cinta cinco. Se rompió algo. Sonó como una campana enorme. El cielo tiene una raya roja.'],['nico','Tío, vámonos. Deja eso. ¡Tío, vámonos!'],['','La cinta sigue girando, pero ya solo se oye viento.']],
  [['nota','Encontré las cintas de Nico. Las voy a dejar cerca de los faros, por todo el desierto.',{g:'t'}],['nota','Alguien tiene que saber que vivió aquí, que era chistoso y que tocaba la ocarina.'],['tu','Yo te oí, Nico.',{m:1}]]
];
// lo que dice cada quien cuando ya no hay nada nuevo que contar
const FRASES={
  chayo:J=>J.fin?['Chema ronca igual que de chico. Ni con la edad se le quita.','Tu hermana come como si no hubiera comido en tres años. Bueno.','Ayer soñé con Nico. No estaba triste.','Le enseñé la canción a Luna. Ya casi la silba bien.']:['Junto a un faro o una fogata uno se recupera. No andes por ahí con la vida a medias.','Si viene la arena, pégate a una roca grande. A mí me salvó más de una vez.','Los lobos saltan derecho. Hazte a un lado y pégales cuando caigan.','Después de una tormenta la arena destapa tesoros. Fíjate en el mapa.'],
  chema:J=>J.fin?[J.dec.chema=='no'?'No te pido que me perdones. Te pido chamba.':'Me entendiste cuando ni yo me entendía. No se me olvida.','Todos los días le subo a la mecha del faro. Todos.','Tu zorro ya no me gruñe. Me roba las tuercas, pero no me gruñe.','El martillo rompe rocas de un golpe. Para esqueletos, mejor el arco.']:['Con el auto puedes atropellar a los chicos. A los gólems no, que me lo abollas.','El gusano avisa con un círculo. Salte y pégale cuando asome.','Las monedas gástalas en Mejoras. Ésas no se pierden nunca.','El martillo rompe rocas de un golpe. Para esqueletos, mejor el arco.'],
  luna:J=>[J.dec.corazon=='reparar'?'¿Ya viste los nopales? Con la lluvia se llenan solos.':'De noche me despierta el silencio. Es la mejor manera de despertar.','Desde un faro encendido puedes viajar a cualquier otro.','Oye, Pulga. Gracias por no hacerme caso.','Chispa te quiere más a ti que a mí. No es justo.','Un destello. No creí que te ibas a acordar.']
};
// la vida después: una escena corta antes de los primeros encargos
const VIDA={
  0:[['chema','Voy a hacer una mesa grande, para que quepamos todos. Me falta chatarra.']],
  1:[['chayo','Quiero volver a sembrar en el bosque. Con tanto lobo no se puede.']],
  2:[['luna','La radio agarra una señal nueva, muy lejos. Con más cristales la podría oír mejor.']],
  3:[['chayo','Hoy es cumpleaños de Nico. Voy a hacer dulce de tuna, como le gustaba.',{g:'f'}],['luna','Yo pongo la música. Prometo no silbar.',{g:'f'}]],
  5:[['chema','Volvieron los esqueletos al taller. Y yo que ya había barrido.',{g:'t'}]],
  6:[['luna','¿Te acuerdas cuando enterrábamos tesoros en el patio? Vamos a buscar unos de verdad.',{g:'f'}]],
  7:[['luna','Volví a oír la señal. No es ruido. Los gólems del valle me la tapan.']],
  8:[['luna','Viene del otro lado del mar de sal. Los gusanos no me dejan poner la antena.']],
  10:[['chema','Estoy armando un barco que camina en la sal. No se rían.'],['chayo','Me estoy riendo.',{g:'f'}]],
  11:[['chayo','Chema y yo fuimos a ver a Nico. De regreso nos siguieron los lobos.',{g:'t'}]],
  12:[['luna','Pulga, ya entendí la señal. No es una voz. Es una luz que prende y apaga.'],['luna','Tres destellos. Alguien, allá lejos, está bien.',{g:'f',m:1}],['tu','Entonces no somos los únicos.'],['luna','El barco de Chema va a servir para algo.',{g:'f'}]]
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
  return Object.assign(l,{rel:1,antes:VIDA[i],premio:{monedas:18+i*2}})}
