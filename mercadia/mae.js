'use strict';
const MAE = {
  id: 'mae', nombre: 'Maestría', icono: '📈', color: '#45d29a', lema: 'Estrategia y analítica para dirigir',
  intro: 'Una maestría sube del «qué es» al «qué decido»: estrategia, valor del cliente, analítica, marca, asignación de presupuesto, experimentos y productos nuevos.',
  niveles: [
    { t: 'Estrategia de crecimiento', tipo: 'clasificar', cliente: 'Una empresa de snacks quiere crecer y tiene 20 ideas revueltas.',
      lec: ['<b>Matriz de Ansoff</b>: penetración (producto actual, mercado actual), desarrollo de mercado (actual, nuevo), desarrollo de producto (nuevo, actual) y diversificación (nuevo, nuevo). El riesgo sube hacia la diversificación.',
        '<b>5 fuerzas de Porter</b>: rivalidad, nuevos entrantes, sustitutos, poder de proveedores y de compradores.',
        '<b>FODA</b> cruza lo interno (fortalezas, debilidades) con lo externo (oportunidades, amenazas). Sirve solo si termina en decisiones.'],
      pregunta: '¿Qué estrategia de Ansoff es?', cats: ['Penetración', 'Desarrollo de mercado', 'Desarrollo de producto', 'Diversificación'],
      items: [['Vender más papas a quienes ya compran, con packs', 0], ['Ganar clientes al competidor en tus mismas ciudades', 0], ['Promoción para subir la frecuencia de compra', 0],
        ['Exportar las mismas papas a otro país', 1], ['Vender el mismo snack a comedores de empresas por primera vez', 1], ['Llevar tu línea actual a una región donde no estás', 1],
        ['Lanzar papas horneadas para tus clientes de siempre', 2], ['Nuevo sabor para tu mercado actual', 2], ['Crear una salsa para tus compradores actuales', 2],
        ['Abrir una cadena de gimnasios', 3], ['Fabricar juguetes para otro país', 3], ['Lanzar un banco digital', 3]] },
    { t: 'El valor de cada cliente', tipo: 'calculo', cliente: 'Una app de recetas paga anuncios sin saber cuánto vale un suscriptor.',
      lec: ['<b>CLV</b> (valor de vida del cliente): valor presente de las ganancias futuras que deja un cliente.',
        'Versión de estado estable: <b>CLV = margen × retención ÷ (1 + tasa de descuento − retención)</b> (cobrando a partir del siguiente periodo).',
        '<b>CAC</b> = gasto de adquisición ÷ clientes nuevos. Regla práctica común (no es ley): CLV/CAC cercano a 3 o más.',
        'Vida promedio en periodos ≈ 1 ÷ tasa de abandono (churn).'],
      gens: [
        () => { const m = azar(2, 9) * 100, r = uno([0.6, 0.7, 0.8, 0.9]), d = 0.1, v = m * r / (1 + d - r); return { q: `Margen anual $${m}, retención ${r * 100}%, descuento 10%. ¿CLV? (margen × r ÷ (1 + d − r))`, r: v, u: '$', mal: [m / (1 - r), m * r, m / (1 + d - r)], e: `${m} × ${r} ÷ (1.1 − ${r}).` }; },
        () => { const n = azar(2, 20) * 100, c = azar(5, 40) * 10; return { q: `Gastaste $${n * c} y llegaron ${n} clientes nuevos. ¿CAC?`, r: c, u: '$', mal: [c * 10, c / 2], e: 'Gasto ÷ clientes nuevos.' }; },
        () => { const c = azar(2, 9) * 100, k = uno([1.5, 2, 3, 4, 5]); return { q: `CLV $${c * k} y CAC $${c}. ¿Razón CLV/CAC?`, r: k, mal: [1 / k, k - 1], e: 'CLV ÷ CAC.' }; },
        () => { const ch = uno([2, 4, 5, 10, 20]); return { q: `Pierdes ${ch}% de suscriptores cada mes. ¿Vida promedio en meses?`, r: 100 / ch, mal: [ch, 100 - ch], e: `1 ÷ ${ch / 100}.` }; }
      ] },
    { t: 'Qué quiere la gente de verdad', tipo: 'quiz', cliente: 'Un fabricante de laptops pregunta «¿qué es importante?» y todos dicen «todo».',
      lec: ['<b>Análisis conjunto (conjoint)</b>: la gente elige entre perfiles completos; así revela cuánto vale cada atributo (<i>part-worths</i>).',
        '<b>Importancia de un atributo</b> = su rango de utilidades ÷ suma de los rangos de todos.',
        '<b>Análisis de clúster</b>: agrupa personas parecidas para descubrir segmentos. <b>Regresión</b>: estima cómo se asocian variables con un resultado.'],
      pool: [
        ['La ventaja del conjoint sobre preguntar «¿qué te importa?» es que…', ['Obliga a sacrificar unos atributos por otros', 'No necesita participantes', 'Siempre predice exacto'], 'Elegir revela prioridades.'],
        ['Rangos: precio 6, batería 3, color 1. ¿Importancia del precio?', ['60%', '6%', '30%'], '6 ÷ (6+3+1).'],
        ['Rangos: marca 2, pantalla 5, peso 3. ¿Importancia de la pantalla?', ['50%', '5%', '25%'], '5 ÷ 10.'],
        ['Para descubrir segmentos según conductas parecidas usas…', ['Análisis de clúster', 'Punto de equilibrio', 'FODA'], 'Agrupa por similitud.'],
        ['Un part-worth es…', ['La utilidad de un nivel de un atributo', 'Una parte del presupuesto', 'El margen del distribuidor'], 'Por ejemplo, cuánto aporta «12 h de batería».'],
        ['Una regresión halla que más anuncios se asocian con más ventas. ¿Prueba causa?', ['No por sí sola', 'Sí, siempre', 'Sí, si hay muchos datos'], 'Quizá gastas más en temporadas de más demanda.'],
        ['Los segmentos hallados sirven si…', ['Puedes actuar distinto con cada uno', 'Son muchísimos', 'Todos quieren lo mismo'], 'Sin acción distinta no hay utilidad.']
      ] },
    { t: 'Capital de marca', tipo: 'ordenar', cliente: 'Una marca de chocolate es conocida, pero nadie la prefiere.',
      lec: ['<b>Capital de marca basado en el cliente</b> (Keller): el efecto que conocer la marca tiene en cómo responde la persona.',
        'Pirámide: <b>Identidad</b> (¿quién eres? prominencia) → <b>Significado</b> (desempeño e imagen) → <b>Respuesta</b> (juicios y sentimientos) → <b>Resonancia</b> (relación y lealtad).'],
      series: [
        { pregunta: 'Sube la pirámide de Keller', pasos: ['Identidad: «te reconozco»', 'Significado: «sé qué representas»', 'Respuesta: «opino y siento algo»', 'Resonancia: «eres mi marca»'], por: 'No hay lealtad profunda sin antes ser reconocida.' },
        { pregunta: 'Ordena cómo se construye preferencia por tu chocolate', pasos: ['Que lo recuerden al pensar en un antojo', 'Que lo asocien con cacao de calidad', 'Que lo juzguen superior', 'Que lo busquen y lo recomienden'], por: 'Cada escalón se apoya en el anterior.' }] },
    { t: 'La junta del presupuesto', tipo: 'presupuesto', cliente: 'Dirección te da $100 mil al mes y quiere resultados.', reto: 'Descubre qué canal rinde más probando mes a mes.',
      canales: ['Buscador', 'Redes', 'Video', 'Correo y CRM'],
      lec: ['Casi todo canal tiene <b>rendimientos decrecientes</b>: el peso número 100 rinde menos que el número 1.',
        'El reparto óptimo iguala el <b>retorno marginal</b> entre canales; no se trata de poner todo en el de mejor promedio.',
        'El <b>modelado de mezcla de medios (MMM)</b> estima estas curvas con datos históricos agregados.'] },
    { t: 'Experimentos A/B', tipo: 'ab', srm: true, cliente: 'Una tienda en línea cambia su web según quién grite más en la junta.',
      lec: ['En una prueba A/B se asigna <b>al azar</b> y se compara. El azar permite hablar de causa.',
        'Significancia al 95%: aquí, <b>|z| ≥ 1.96</b>. Si no llega, no hay evidencia suficiente (que no es lo mismo que «no hay efecto»).',
        'Define muestra y métrica antes. Mirar a cada rato y parar cuando «ya ganó» infla los falsos positivos.',
        'Si planeaste 50/50 y los grupos salen muy desiguales, hay un <b>sample ratio mismatch</b>: algo falló en el reparto y el resultado no es confiable.'] },
    { t: 'Lanzar algo nuevo', tipo: 'quiz', cliente: 'Una startup inventó una maceta que avisa cuando tiene sed.',
      lec: ['<b>Difusión de innovaciones</b> (Rogers): innovadores, primeros adoptantes, mayoría temprana, mayoría tardía y rezagados. Entre adoptantes tempranos y mayoría temprana suele haber un «abismo».',
        '<b>Modelo de Bass</b>: la adopción se explica con un coeficiente de <b>innovación p</b> (influencia externa) y uno de <b>imitación q</b> (boca a boca).',
        'Antes de escalar: probar concepto, prototipo y mercado de prueba.'],
      pool: [
        ['¿Quiénes compran primero?', ['Innovadores', 'Mayoría tardía', 'Rezagados'], 'Toleran riesgo y fallos.'],
        ['En el modelo de Bass, q representa…', ['Imitación o boca a boca', 'El costo por unidad', 'La calidad'], 'Influencia de quienes ya adoptaron.'],
        ['En el modelo de Bass, p representa…', ['Innovación o influencia externa', 'El precio', 'La participación'], 'Adoptan sin depender de otros.'],
        ['La mayoría temprana compra sobre todo cuando…', ['Ve pruebas de que funciona en gente como ella', 'Es totalmente experimental', 'Ya nadie lo usa'], 'Busca referencias y seguridad.'],
        ['Canibalización es…', ['Que tu producto nuevo reste ventas a otro tuyo', 'Copiar a la competencia', 'Vender bajo costo'], 'Hay que calcular la venta neta nueva.'],
        ['Un producto mínimo viable sirve para…', ['Aprender de usuarios reales con poca inversión', 'Vender algo roto a propósito', 'Saltarse la investigación'], 'Se prueba la hipótesis más riesgosa.'],
        ['Vendes 1,000 del producto nuevo y 300 compradores dejaron el viejo. Ventas netas adicionales en unidades:', ['700', '1,300', '1,000'], '1,000 − 300.']
      ] },
    { t: 'Comité directivo', tipo: 'jefe', cliente: 'Presentas tu plan anual ante dirección.',
      lec: ['Casos de dirección: estrategia, números y decisiones. <b>3 vidas.</b>'],
      pool: [
        ['Ventas suben 20% con un descuento, pero la ganancia cae. ¿Qué concluyes?', ['El margen perdido superó al volumen extra', 'La promoción fue un éxito total', 'El costo fijo desapareció'], 'Ingreso y ganancia no son lo mismo.'],
        ['Dos segmentos: A es enorme pero cuesta más que su CLV; B es chico y CLV/CAC = 4. ¿Dónde empiezas?', ['En B', 'En A', 'En ninguno nunca'], 'A destruye valor con cada cliente.'],
        ['Tu rival baja precios 30%. La primera jugada sensata:', ['Analizar a quién afecta y qué valor te distingue', 'Bajar 40% hoy', 'Ignorarlo para siempre'], 'Una guerra de precios puede dañar a ambos.'],
        ['¿Qué indicador mira al futuro y no solo al trimestre?', ['CLV y salud de marca', 'Likes de ayer', 'Número de juntas'], 'Capturan valor de largo plazo.'],
        ['Recortar toda la inversión de marca para subir ventas a corto plazo suele…', ['Dar un alivio hoy y debilitar la demanda futura', 'No tener ningún efecto', 'Fortalecer la marca'], 'La investigación de Binet y Field apoya equilibrar marca y activación.'],
        ['Tu mejor métrica para decidir escalar una campaña:', ['Retorno marginal incremental', 'Impresiones totales', 'Retorno promedio atribuido'], 'Importa lo que rinde el siguiente peso y lo que causa.']
      ] }
  ]
};
