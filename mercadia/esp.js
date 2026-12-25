'use strict';
const ESPECIALIDADES = [
{ id: 'perf', nombre: 'Marketing digital y performance', icono: '🚀', color: '#ffb547', lema: 'Medir lo que de verdad causa ventas',
  intro: 'Enfoque: captar demanda en medios digitales y demostrar, con métodos causales, cuánto aportó cada peso.',
  niveles: [
    { t: 'Buscadores e intención', tipo: 'clasificar', cliente: 'Una tienda de café en grano quiere aparecer en el buscador.',
      lec: ['La <b>intención de búsqueda</b> dice qué quiere la persona: <b>informativa</b> (aprender), <b>navegacional</b> (llegar a un sitio), <b>comercial</b> (comparar) o <b>transaccional</b> (comprar).',
        '<b>SEO</b>: contenido útil, técnica y autoridad. <b>SEM</b>: subasta; la calidad y relevancia del anuncio y la página influyen en posición y costo.'],
      pregunta: '¿Qué intención tiene esta búsqueda?', cats: ['Informativa', 'Navegacional', 'Comercial', 'Transaccional'],
      items: [['cómo preparar café en prensa francesa', 0], ['qué es el café de especialidad', 0], ['por qué mi café sabe amargo', 0], ['iniciar sesión tienda Grano Vivo', 1], ['página oficial Grano Vivo', 1], ['Grano Vivo contacto', 1],
        ['mejores molinos de café comparativa', 2], ['café de Chiapas vs de Veracruz', 2], ['opiniones suscripción de café', 2], ['comprar café en grano 1 kg', 3], ['cupón suscripción café', 3], ['pedir molino envío hoy', 3]] },
    { t: 'El tablero de métricas', tipo: 'calculo', n: 6, cliente: 'El dueño pregunta: «¿esos números son buenos?»',
      lec: ['<b>CTR</b> = clics ÷ impresiones. <b>CPC</b> = gasto ÷ clics. <b>CPM</b> = gasto ÷ impresiones × 1,000.',
        '<b>Tasa de conversión</b> = compras ÷ clics. <b>CPA</b> = gasto ÷ compras. <b>ROAS</b> = ingresos atribuidos ÷ gasto.',
        'ROAS de equilibrio = 1 ÷ margen bruto. Con 25% de margen necesitas 4.'],
      gens: [
        () => { const i = azar(2, 20) * 10000, c = uno([0.5, 1, 2, 3, 4]); return { q: `${i.toLocaleString('es-MX')} impresiones y ${i * c / 100} clics. ¿CTR?`, r: c, u: '%', mal: [c * 10, c / 10], e: 'Clics ÷ impresiones.' }; },
        () => { const k = azar(2, 20) * 100, c = azar(3, 15); return { q: `Gasto $${k * c}, ${k} clics. ¿CPC?`, r: c, u: '$', mal: [c * 10, c / 10], e: 'Gasto ÷ clics.' }; },
        () => { const v = azar(2, 20) * 10, c = azar(5, 30) * 10; return { q: `Gasto $${v * c} y ${v} compras. ¿CPA?`, r: c, u: '$', mal: [v, c * 2], e: 'Gasto ÷ compras.' }; },
        () => { const m = uno([20, 25, 40, 50]); return { q: `Margen bruto ${m}%. ¿ROAS mínimo para no perder?`, r: 100 / m, mal: [m / 10, 1 + m / 100], e: `1 ÷ ${m / 100}.` }; },
        () => { const k = azar(2, 20) * 500, t = uno([1, 2, 3, 5]); return { q: `${k} clics y ${k * t / 100} compras. ¿Tasa de conversión?`, r: t, u: '%', mal: [100 / t, t * 10], e: 'Compras ÷ clics.' }; }
      ] },
    { t: 'La mentira del ROAS', tipo: 'quiz', cliente: 'El retargeting «da ROAS 15» y quieren meterle todo.',
      lec: ['La <b>atribución</b> reparte crédito entre contactos; no demuestra causa.',
        '<b>Incrementalidad</b>: ventas que no habrían ocurrido sin el anuncio. Se mide con grupo de control (holdout) o experimentos por zonas (geo-lift).',
        '<b>iROAS</b> = ingresos incrementales ÷ gasto. <b>MMM</b>, atribución y experimentos se complementan; los experimentos sirven para calibrar.'],
      pool: [
        ['Con anuncios: $130 mil; control equivalente sin anuncios: $100 mil; gasto $20 mil. ¿iROAS?', ['1.5', '6.5', '5'], '(130 − 100) ÷ 20.'],
        ['¿Por qué el retargeting suele inflar su ROAS?', ['Llega a gente que ya iba a comprar', 'Es gratis', 'No registra clics'], 'Se atribuye demanda existente.'],
        ['La forma más directa de medir incrementalidad:', ['Un grupo de control aleatorio sin anuncios', 'Sumar lo que reporta cada plataforma', 'Contar likes'], 'Permite estimar qué habría pasado sin anuncio.'],
        ['Tres plataformas reportan juntas más ventas que las que tuviste. Explicación:', ['Varias se atribuyen la misma venta', 'Vendiste en secreto', 'El banco se equivocó'], 'Cada una mide con sus reglas.'],
        ['Atribución de último clic…', ['Da todo el crédito al último contacto', 'Reparte en partes iguales', 'Mide causalidad'], 'Suele favorecer el final del embudo.'],
        ['Un MMM trabaja sobre todo con…', ['Series agregadas de gasto y ventas', 'El historial de cada persona', 'Solo encuestas'], 'No necesita seguir usuarios individuales.'],
        ['Para decidir el siguiente peso importa…', ['El retorno marginal', 'El retorno promedio', 'El canal de moda'], 'El promedio puede ocultar saturación.']
      ] },
    { t: 'Presupuesto con trampa', tipo: 'presupuesto', cliente: 'Un canal presume resultados que no causa.', reto: 'Cada plataforma «reporta» sus ventas. Decide con las incrementales, no con las reportadas.',
      canales: ['Buscador', 'Video', 'Redes', 'Retargeting'], trampa: true, meses: 6,
      lec: ['Compara siempre <b>incremental</b> contra <b>reportado</b>.', 'Mueve presupuesto poco a poco y observa qué pasa con las ventas reales.'] },
    { t: 'Dirección de crecimiento', tipo: 'jefe', cliente: 'Te nombran responsable de crecimiento.', lec: ['Caso final de performance. <b>3 vidas.</b>'],
      pool: [
        ['Sube el CTR y bajan las compras. Primera sospecha:', ['El anuncio atrae clics poco calificados o la página no cumple', 'Todo va perfecto', 'Hay que subir el gasto'], 'El clic no es el objetivo.'],
        ['Antes de optimizar la web, lo primero es…', ['Verificar que las conversiones se midan bien', 'Cambiar todos los colores', 'Duplicar anuncios'], 'Sin medición confiable no hay optimización.'],
        ['Para probar si la TV sirve, con 30 ciudades, harías…', ['Un experimento geográfico', 'Un clic en el anuncio de TV', 'Nada'], 'Unas zonas con TV y otras sin.'],
        ['Las aperturas de correo son métrica poco fiable porque…', ['Funciones de privacidad pueden abrirlos automáticamente', 'Nadie usa correo', 'Son siempre cero'], 'Mira clics y ventas.'],
        ['Tienes ROAS 3 y margen de 25%. Estás…', ['Perdiendo dinero en esa venta', 'Ganando mucho', 'En equilibrio exacto'], 'El equilibrio es 4 (sin contar valor futuro del cliente).']
      ] }
  ] },

{ id: 'marca', nombre: 'Gestión de marca', icono: '💎', color: '#ff7ac6', lema: 'Que te recuerden y te encuentren',
  intro: 'Enfoque: construir activos que hagan a la marca fácil de pensar y de comprar durante años.',
  niveles: [
    { t: 'Cómo crecen las marcas', tipo: 'quiz', cliente: 'Una marca de galletas quiere crecer solo exprimiendo a sus fans.',
      lec: ['Enfoque <b>Ehrenberg-Bass</b> (Byron Sharp): las marcas crecen sobre todo ganando más compradores, incluidos los ocasionales.',
        '<b>Disponibilidad mental</b>: que te piensen en situaciones de compra. <b>Disponibilidad física</b>: que sea fácil encontrarte y comprarte.',
        '<b>Doble riesgo</b>: las marcas pequeñas tienen menos compradores y además algo menos de lealtad.',
        'Es una postura muy influyente, debatida frente a enfoques centrados en diferenciación y lealtad.'],
      pool: [
        ['Según este enfoque, el motor principal del crecimiento es…', ['Sumar compradores', 'Que los fans compren diez veces más', 'Cambiar de logo cada año'], 'La penetración pesa más que la frecuencia.'],
        ['El doble riesgo dice que la marca chica tiene…', ['Menos compradores y algo menos de lealtad', 'Menos compradores pero mucha más lealtad', 'Más de ambos'], 'Es una regularidad empírica.'],
        ['Que alguien piense en ti al organizar una merienda es…', ['Disponibilidad mental', 'Disponibilidad física', 'Margen'], 'Te recuerda en la situación.'],
        ['Estar en la tiendita, en la app y en la caja del súper es…', ['Disponibilidad física', 'Capital humano', 'Posicionamiento perceptual'], 'Fácil de comprar.'],
        ['Un «punto de entrada a la categoría» es…', ['La situación o necesidad que hace pensar en la categoría', 'La puerta de la tienda', 'El precio de lista'], 'Ejemplo: «algo dulce con el café».'],
        ['¿A quién conviene dirigir la publicidad según este enfoque?', ['A todos los compradores de la categoría', 'Solo a los fans', 'A nadie'], 'Los compradores ocasionales son muchísimos.']
      ] },
    { t: 'Activos distintivos', tipo: 'clasificar', cliente: 'Quieren cambiar su color, personaje y jingle «para refrescar».',
      lec: ['Un <b>activo distintivo</b> (color, forma, personaje, sonido, frase) hace que reconozcan la marca sin leer el nombre.',
        'Se evalúa con dos medidas (Romaniuk): <b>fama</b> (cuántos lo ligan a ti) y <b>unicidad</b> (cuántos lo ligan solo a ti).'],
      pregunta: 'Según fama y unicidad, ¿qué haces?', cats: ['Usarlo y protegerlo', 'Invertir: único pero poco conocido', 'Evitar depender de él: es genérico'],
      items: [['Personaje: 85% lo reconoce y casi todos dicen tu marca', 0], ['Jingle: 78% fama, 90% unicidad', 0], ['Forma del envase: 80% fama, 85% unicidad', 0], ['Frase que casi todos completan con tu nombre', 0],
        ['Mascota nueva: 12% fama, 95% unicidad', 1], ['Sonido propio recién lanzado: 9% fama, sin confusiones', 1], ['Patrón gráfico: 20% fama, 88% unicidad', 1],
        ['Color rojo que usan todas las marcas del pasillo', 2], ['Foto de una galleta con chispas, igual que la competencia', 2], ['La palabra «delicioso»', 2], ['Espiga de trigo típica de la categoría: 70% fama, 8% unicidad', 2]] },
    { t: 'Arquitectura de marcas', tipo: 'clasificar', cliente: 'Un grupo tiene 12 productos y ningún orden.',
      lec: ['<b>Casa de marca</b> (branded house): una marca maestra para todo. <b>Submarcas</b>: la maestra manda con un nombre propio.',
        '<b>Marcas respaldadas</b>: marca propia «by» la corporativa. <b>Casa de marcas</b> (house of brands): marcas independientes; la empresa casi no se ve.',
        'Más independencia permite atender públicos distintos, pero cuesta más sostener cada marca.'],
      pregunta: '¿Qué arquitectura es? (empresa inventada: «Orbe»)', cats: ['Casa de marca', 'Submarca', 'Respaldada', 'Casa de marcas'],
      items: [['Orbe Banco, Orbe Seguros, Orbe Viajes', 0], ['Orbe Música y Orbe Nube, mismo logo y estilo', 0], ['Orbe Salud y Orbe Hogar', 0],
        ['Orbe Vega (un teléfono con personalidad propia bajo Orbe)', 1], ['Orbe Turbo: la línea deportiva de los autos Orbe', 1], ['Orbe Kids Rocket', 1],
        ['«Luma», un hotel by Orbe', 2], ['«Cacao Real», con el sello pequeño «una marca Orbe»', 2], ['«Nido», respaldado por Orbe', 2],
        ['Jabón «Brisa», sin mención de Orbe', 3], ['Dos champús rivales de la misma empresa, con nombres sin relación', 3], ['Comida para perro «Toby», nadie sabe que es de Orbe', 3]] },
    { t: 'Caja de herramientas', tipo: 'parejas', cliente: 'Tu equipo usa palabras de marca sin saber qué significan.',
      lec: ['Vocabulario de dirección de marca: identidad, imagen, posicionamiento, extensión y dilución.', '<b>Identidad</b> es lo que quieres ser; <b>imagen</b>, lo que la gente percibe.'],
      pares: [['Identidad de marca', 'Cómo quiere la empresa que la vean'], ['Imagen de marca', 'Cómo la percibe la gente'], ['Extensión de línea', 'Nueva variante en la misma categoría'], ['Extensión de marca', 'Usar la marca en una categoría nueva'],
        ['Dilución', 'Debilitar asociaciones por usar mal la marca'], ['Co-branding', 'Dos marcas en una oferta conjunta'], ['Notoriedad espontánea', 'Recordar la marca sin ayuda'], ['Brand tracking', 'Medir la salud de la marca en el tiempo']] },
    { t: 'La crisis', tipo: 'jefe', cliente: 'Se vuelve viral un lote defectuoso.', lec: ['Dirige la marca bajo presión. <b>3 vidas.</b>'],
      pool: [
        ['Primera respuesta ante un defecto real:', ['Reconocer, proteger a la gente y explicar qué harás', 'Negar todo', 'Borrar comentarios y callar'], 'Rapidez y honestidad protegen la confianza.'],
        ['Tu marca de lujo quiere vender llaveros baratos en el súper. Riesgo:', ['Dilución', 'Más exclusividad', 'Ninguno'], 'Rompe las asociaciones que justifican el precio.'],
        ['Antes de cambiar el diseño del envase conviene…', ['Medir qué elementos reconoce la gente', 'Cambiarlo todo de golpe', 'Preguntar solo a dirección'], 'Puedes borrar activos valiosos.'],
        ['Una extensión de marca funciona mejor cuando…', ['Hay encaje y la marca aporta algo creíble', 'Es lo más lejano posible', 'No importa la marca'], 'El encaje transfiere confianza.'],
        ['Construcción de marca y activación de ventas…', ['Se complementan', 'Se excluyen', 'Son idénticas'], 'Una crea demanda futura y la otra la cosecha.']
      ] }
  ] },

{ id: 'neuro', nombre: 'Neuromarketing y comportamiento', icono: '🧠', color: '#5fd4ff', lema: 'Cómo decide la mente',
  intro: 'Enfoque: usar psicología y neurociencia para entender atención, emoción y decisión, sin prometer «botones de compra».',
  niveles: [
    { t: 'El laboratorio', tipo: 'parejas', cliente: 'Un museo quiere saber qué miran sus visitantes.',
      lec: ['<b>Eye tracking</b>: hacia dónde se mira. <b>EEG</b>: actividad eléctrica, muy rápida y poco precisa en el lugar. <b>fMRI</b>: buena ubicación, lenta y cara.',
        '<b>Respuesta galvánica</b>: activación por sudor (no dice si es agradable). <b>IAT</b>: asociaciones implícitas por tiempos de respuesta.'],
      pares: [['Eye tracking', 'Registra dónde y cuánto se fija la mirada'], ['EEG', 'Actividad eléctrica con gran detalle en el tiempo'], ['fMRI', 'Ubica actividad cerebral por cambios en la sangre'], ['Respuesta galvánica', 'Activación a través de la sudoración'],
        ['Codificación facial', 'Infiere expresiones a partir del rostro'], ['IAT', 'Asociaciones según la velocidad de respuesta'], ['Mapa de calor', 'Resumen visual de las zonas más miradas']] },
    { t: 'Atajos mentales', tipo: 'clasificar', cliente: 'Una tienda quiere entender por qué eligen lo que eligen.',
      lec: ['<b>Anclaje</b>: el primer número influye. <b>Prueba social</b>: hacemos lo que hacen otros.',
        '<b>Aversión a la pérdida</b>: perder duele más que ganar. <b>Señuelo</b>: una opción peor hace ver mejor a otra.',
        'Son tendencias, no leyes: su tamaño cambia con el contexto y conviene probarlas.'],
      pregunta: '¿Qué efecto es?', cats: ['Anclaje', 'Prueba social', 'Aversión a la pérdida', 'Señuelo'],
      items: [['«Antes $999, hoy $499»', 0], ['Mostrar primero el modelo más caro', 0], ['Sugerir «dona $500» antes de dejar elegir monto', 0],
        ['«El más vendido esta semana»', 1], ['«12,000 personas ya se inscribieron»', 1], ['Reseñas y estrellas junto al producto', 1],
        ['«Tus puntos vencen el viernes»', 2], ['Prueba gratis y luego «no pierdas tus listas»', 2], ['«Estás dejando de ahorrar $300 al mes»', 2],
        ['Palomitas medianas casi al precio de las grandes', 3], ['Plan «solo impreso» al mismo precio que «impreso + digital»', 3], ['Añadir un paquete claramente peor para que destaque el premium', 3]] },
    { t: 'Mitos y límites', tipo: 'rapido', cliente: 'Un proveedor promete «hackear el cerebro».',
      lec: ['Desconfía de promesas mágicas. Las muestras pequeñas y la <b>inferencia inversa</b> (deducir una emoción solo porque se activó una zona) son riesgos reales.',
        'Las señales fisiológicas complementan, no sustituyen, a la conducta real.'],
      pool: [
        vf('Usamos solo el 10% del cerebro.', false, 'Es un mito.'),
        vf('Hay un «botón de compra» en el cerebro.', false, 'Decidir involucra muchas redes.'),
        vf('Mirar algo mucho tiempo garantiza que gusta.', false, 'Puede ser confusión.'),
        vf('El EEG es preciso en el tiempo.', true, 'Capta cambios en milisegundos.'),
        vf('La sudoración indica activación, pero no si es positiva o negativa.', true, 'Hay que combinar medidas.'),
        vf('Los mensajes subliminales controlan la conducta de cualquiera.', false, 'Los efectos demostrados son pequeños y condicionados.'),
        vf('Un estudio con 6 personas basta para generalizar a un país.', false, 'Muestra insuficiente.'),
        vf('Todos los estudios clásicos de psicología del consumidor se han replicado.', false, 'Algunos efectos resultaron más débiles o no replicaron.'),
        vf('Medir conducta real es una buena forma de validar una señal cerebral.', true, 'Las ventas y elecciones son la prueba.')
      ] },
    { t: 'Ética de la influencia', tipo: 'clasificar', cliente: 'Cada táctica funciona. ¿Cuáles se valen?',
      lec: ['Un <b>nudge</b> (Thaler y Sunstein) orienta sin prohibir ni cambiar mucho los incentivos.', 'Prueba útil: ¿lo harías igual si la persona supiera exactamente qué haces? ¿Le beneficia o la atrapa?'],
      pregunta: '¿Ayuda o manipula?', cats: ['Ayuda a decidir', 'Manipula'],
      items: [['Ordenar opciones saludables a la vista', 0], ['Recordar una cita médica', 0], ['Mostrar el costo total anual con claridad', 0], ['Poner por defecto el ahorro, fácil de cambiar', 0], ['Comparar tres planes en una tabla honesta', 0],
        ['Contador regresivo que se reinicia', 1], ['«Quedan 2» cuando hay miles', 1], ['Cargos que aparecen al final', 1], ['Botón de rechazar que avergüenza: «no, prefiero ser pobre»', 1], ['Suscripción fácil de activar y casi imposible de cancelar', 1]] },
    { t: 'Consultoría de la mente', tipo: 'jefe', cliente: 'Un banco quiere que la gente ahorre más.', lec: ['Diseña intervenciones que funcionen y respeten. <b>3 vidas.</b>'],
      pool: [
        ['Para subir el ahorro, una intervención con buen respaldo es…', ['Inscripción por defecto con salida libre', 'Regañar al cliente', 'Esconder la comisión'], 'Los valores por defecto influyen mucho.'],
        ['Antes de lanzarla a todos…', ['La pruebas con un experimento', 'Asumes que funciona', 'Preguntas a tu familia'], 'Los efectos dependen del contexto.'],
        ['El eye tracking muestra que nadie ve la comisión. Haces…', ['Hacerla visible y clara', 'Dejarla así porque conviene', 'Reducir la letra'], 'La transparencia cuida la confianza.'],
        ['Demasiadas opciones pueden…', ['A veces dificultar la elección, según el contexto', 'Garantizar más ventas', 'No influir nunca'], 'La «sobrecarga de elección» no aparece siempre.'],
        ['Un proveedor muestra solo un mapa cerebral bonito. Pides…', ['Método, muestra y relación con conducta real', 'Más colores', 'Nada'], 'Evidencia antes que espectáculo.']
      ] }
  ] },

{ id: 'pmm', nombre: 'Product marketing', icono: '🧩', color: '#9be564', lema: 'El puente entre producto y mercado',
  intro: 'Enfoque: posicionar, redactar el mensaje, fijar empaques y precio, lanzar y ayudar a ventas.',
  niveles: [
    { t: 'Posicionamiento paso a paso', tipo: 'ordenar', cliente: 'Una app de inventarios se describe como «plataforma integral sinérgica».',
      lec: ['Método popular (April Dunford): alternativas competitivas → atributos únicos → valor que generan → clientes a quienes más importa → categoría de mercado.',
        'Se empieza por lo que la gente haría si no existieras, que a menudo es una hoja de cálculo.'],
      series: [
        { pregunta: 'Ordena el método', pasos: ['Alternativas que usaría el cliente', 'Atributos que solo tú tienes', 'Valor que esos atributos generan', 'Clientes a los que más les importa', 'Categoría donde competir'], por: 'La categoría se elige al final, para que el valor resalte.' },
        { pregunta: 'Ordena una página de producto', pasos: ['Para quién es y qué problema resuelve', 'Beneficio principal', 'Cómo lo logra', 'Prueba (casos, datos)', 'Siguiente paso'], por: 'Primero relevancia, después detalles.' }] },
    { t: 'Mensajes que se entienden', tipo: 'quiz', cliente: 'El sitio está lleno de jerga y nadie se registra.',
      lec: ['Habla del <b>resultado</b> para la persona, con sus palabras. Las funciones son la prueba, no el titular.', 'La investigación de clientes y las llamadas de ventas son la mina de oro del lenguaje.'],
      pool: [
        ['Mejor titular para la app de inventarios:', ['Deja de quedarte sin producto: avisos antes de que se agote', 'Solución sinérgica 360 de nueva generación', 'Tenemos 48 funciones'], 'Dice problema y resultado.'],
        ['«Sincroniza cada 5 minutos» es una…', ['Función', 'Emoción', 'Categoría'], 'El beneficio sería «siempre sabes cuánto tienes».'],
        ['¿De dónde sacas las palabras del mensaje?', ['De entrevistas, reseñas y llamadas', 'De un generador de frases', 'Solo del equipo técnico'], 'Usa el lenguaje de quien compra.'],
        ['Una buyer persona útil se basa en…', ['Investigación sobre problemas y decisiones reales', 'Un nombre y una foto inventados', 'Tus gustos'], 'Lo demás es decoración.'],
        ['«Jobs to be done» pregunta…', ['Qué progreso busca la persona al «contratar» tu producto', 'Qué puesto tiene en su empresa', 'Cuántos empleos creas'], 'Enfoca la situación y la meta.'],
        ['Probar dos mensajes antes del lanzamiento sirve para…', ['Elegir con evidencia', 'Retrasar', 'Gastar'], 'Lo que suena bien adentro puede no entenderse afuera.']
      ] },
    { t: 'Tamaño del lanzamiento', tipo: 'clasificar', cliente: 'El equipo quiere fiesta por cada botón nuevo.',
      lec: ['Los lanzamientos se gradúan en <b>niveles (tiers)</b>: 1 = cambia el negocio; 2 = mejora importante; 3 = ajuste menor.',
        '<b>Go-to-market</b>: a quién, con qué mensaje, por qué canal, a qué precio, con qué apoyo a ventas y con qué métricas.'],
      pregunta: '¿Qué nivel de lanzamiento merece?', cats: ['Nivel 1: campaña grande', 'Nivel 2: comunicación dirigida', 'Nivel 3: nota de cambios'],
      items: [['Producto nuevo que abre otro mercado', 0], ['Rediseño total con nuevo modelo de precios', 0], ['Entrada a un país nuevo', 0],
        ['Integración muy pedida por clientes actuales', 1], ['Función nueva que ayuda a retener el plan profesional', 1], ['Versión móvil de una función ya conocida', 1],
        ['Corrección de un error menor', 2], ['Botón que cambia de lugar', 2], ['Carga un poco más rápida una pantalla', 2], ['Nuevo formato de fecha en un reporte', 2]] },
    { t: 'Precio y paquetes', tipo: 'precio', cliente: 'Hay que fijar el precio mensual del plan.', reto: 'Ahora también hay costos fijos que cubrir.', costo: [20, 50], fijo: 300, intentos: 5,
      lec: ['<b>Precio por valor</b>: parte de cuánto vale para el cliente.', '<b>Van Westendorp</b> pregunta a qué precio algo es muy barato, barato, caro y demasiado caro, para hallar un rango aceptable.',
        '<b>Bueno-mejor-óptimo</b>: tres paquetes para distintas necesidades. Los costos fijos cambian la ganancia total, pero no el precio que la maximiza.'] },
    { t: 'Día del lanzamiento', tipo: 'jefe', cliente: 'Todo sale mañana.', lec: ['Coordina producto, ventas y mercado. <b>3 vidas.</b>'],
      pool: [
        ['Ventas no sabe responder objeciones. Creas…', ['Una ficha comparativa (battlecard) y entrenamiento', 'Un nuevo logo', 'Otra reunión sin agenda'], 'Es habilitación de ventas.'],
        ['¿Cómo mides un buen lanzamiento?', ['Con metas definidas antes: activación, adopción, pipeline', 'Con aplausos internos', 'Con el número de diapositivas'], 'Sin meta previa todo parece éxito.'],
        ['Muchos se registran y casi nadie usa la función principal. Problema de…', ['Activación', 'Notoriedad', 'Impresión de folletos'], 'No llegan al primer valor.'],
        ['El producto se retrasa dos semanas. Haces…', ['Mover la comunicación y avisar a todos', 'Anunciar algo que no existe', 'Callar al equipo de ventas'], 'No prometas lo que no está.'],
        ['Tras lanzar, el PMM…', ['Recoge respuesta del mercado y la lleva a producto', 'Desaparece', 'Borra los datos'], 'Se cierra el ciclo.']
      ] }
  ] },

{ id: 'b2b', nombre: 'Marketing B2B', icono: '🏢', color: '#ff8a5c', lema: 'Vender a empresas, decidir en grupo',
  intro: 'Enfoque: compras largas, con varias personas, mucho riesgo percibido y relación estrecha con ventas.',
  niveles: [
    { t: 'El comité de compra', tipo: 'parejas', cliente: 'Vendes software a un hospital y «el contacto» ya dijo que sí.',
      lec: ['En B2B decide un <b>centro de compra</b>: iniciador, usuario, influenciador, decisor, comprador, aprobador y portero (gatekeeper).', 'Una misma persona puede tener varios papeles. Cada quien teme cosas distintas.'],
      pares: [['Iniciador', 'Detecta la necesidad y la plantea'], ['Usuario', 'Trabajará a diario con la solución'], ['Influenciador', 'Aporta criterios, como el área técnica'], ['Decisor', 'Elige al proveedor'],
        ['Aprobador', 'Autoriza el presupuesto final'], ['Comprador', 'Negocia condiciones y tramita'], ['Portero', 'Controla qué información entra']] },
    { t: 'La regla 95-5', tipo: 'quiz', cliente: 'Quieren anunciar solo a quien «compra este mes».',
      lec: ['La regla <b>95-5</b> (John Dawes, Ehrenberg-Bass, con LinkedIn B2B Institute): en muchas categorías B2B, solo una pequeña parte está comprando en un momento dado. Es una heurística, no una cifra exacta.', 'Por eso hay que construir memoria en quienes comprarán después, además de captar a quien compra hoy.'],
      pool: [
        ['Una empresa cambia de proveedor cada 5 años. ¿Qué parte está en mercado en un año?', ['Alrededor de 20%', '100%', '1% exacto'], '1 de cada 5 por año; por trimestre, cerca de 5%.'],
        ['Para quien no compra todavía, el objetivo es…', ['Que te recuerde cuando llegue el momento', 'Cerrar hoy a la fuerza', 'Ignorarlo'], 'Disponibilidad mental.'],
        ['En B2B, las emociones…', ['También pesan: nadie quiere arriesgar su reputación', 'No existen', 'Solo en tiendas'], 'El riesgo percibido influye mucho.'],
        ['Venta basada en valor es…', ['Demostrar el impacto económico para ese cliente', 'Dar siempre descuento', 'Recitar funciones'], 'Traduce tu producto a dinero, tiempo o riesgo.'],
        ['Un buen caso de éxito muestra…', ['Problema, solución y resultado medible', 'Solo el logo', 'Tu historia desde la fundación'], 'Reduce el riesgo percibido.'],
        ['Demanda creada vs. capturada: un anuncio de búsqueda suele…', ['Capturar demanda existente', 'Crear toda la demanda', 'Ninguna'], 'La persona ya estaba buscando.']
      ] },
    { t: 'Cuentas clave (ABM)', tipo: 'ordenar', cliente: 'Solo 30 empresas pueden comprarte algo grande.',
      lec: ['<b>ABM</b>: marketing y ventas eligen cuentas concretas, las priorizan y atienden a todo el grupo de compra.', 'Se mide con oportunidades, tasa de cierre y tamaño de contrato, no con volumen de contactos.'],
      series: [
        { pregunta: 'Ordena un programa ABM', pasos: ['Acordar con ventas el cliente ideal', 'Elegir y priorizar cuentas', 'Mapear el comité de cada una', 'Crear mensajes por cuenta y papel', 'Activar contactos coordinados', 'Medir oportunidades y cierres'], por: 'Sin acuerdo con ventas, ABM es solo publicidad cara.' },
        { pregunta: 'Ordena el camino de una oportunidad', pasos: ['Contacto', 'Lead calificado por marketing', 'Lead calificado por ventas', 'Oportunidad', 'Cliente'], por: 'Las definiciones deben acordarse entre ambos equipos.' }] },
    { t: 'La matemática del pipeline', tipo: 'calculo', cliente: 'Dirección quiere $X en ventas y pregunta cuántos leads hacen falta.',
      lec: ['Ventas = oportunidades × tasa de cierre × ticket promedio.', '<b>Velocidad del pipeline</b> = oportunidades × ticket × tasa de cierre ÷ días del ciclo.'],
      gens: [
        () => { const o = azar(2, 20) * 10, w = uno([20, 25, 30, 40]), t = azar(1, 9) * 10000; return { q: `${o} oportunidades, cierre ${w}%, ticket $${t}. ¿Ventas esperadas?`, r: o * w / 100 * t, u: '$', mal: [o * t, o * t / w], e: `${o} × ${w}% × ${t}.` }; },
        () => { const v = azar(2, 20), w = uno([20, 25, 50]), c = uno([10, 20, 25]), o = v * 100 / w; return { q: `Quieres ${v} clientes. Cierras ${w}% de oportunidades y ${c}% de leads se vuelven oportunidad. ¿Leads necesarios?`, r: o * 100 / c, mal: [o, v * w * c / 100], e: `${v} ÷ ${w}% = ${o} oportunidades; ÷ ${c}% = leads.` }; },
        () => { const o = azar(2, 9) * 10, t = uno([9000, 18000, 36000]), d = uno([60, 90, 120]); return { q: `${o} oportunidades, ticket $${t}, cierre 25%, ciclo ${d} días. ¿Velocidad por día?`, r: o * t * 0.25 / d, u: '$', mal: [o * t / d, o * t * 0.25], e: `${o} × ${t} × 25% ÷ ${d}.` }; }
      ] },
    { t: 'El gran contrato', tipo: 'jefe', cliente: 'Licitación millonaria: un año de trabajo en juego.', lec: ['Gana la confianza de todo el comité. <b>3 vidas.</b>'],
      pool: [
        ['Tu aliada interna apoya, pero finanzas duda. Le das…', ['Un caso de negocio con retorno y riesgos', 'Más funciones', 'Una gorra'], 'Cada papel necesita su argumento.'],
        ['El ciclo dura 9 meses. Juzgar la campaña a las 2 semanas es…', ['Prematuro', 'Lo ideal', 'Obligatorio'], 'Usa indicadores intermedios acordados.'],
        ['Marketing celebra 2,000 leads y ventas no cierra ninguno. Revisas…', ['La definición de lead calificado y el perfil ideal', 'El color del formulario', 'Nada'], 'Volumen sin calidad no sirve.'],
        ['El área de TI bloquea tu información. Es un papel de…', ['Portero', 'Usuario', 'Iniciador'], 'Hay que atender sus requisitos.'],
        ['Tras firmar, para crecer la cuenta importa…', ['Que logren resultados con tu solución', 'Desaparecer', 'Subir precios sin avisar'], 'La retención y expansión nacen del éxito del cliente.']
      ] }
  ] }
];
