# Aligera la selva y luego embellécela

El peso explica solo una parte. En tu PC no está demostrado que el juego vaya pesado: por conteo dibuja unos 2.6 a 3 millones de triángulos (las piezas con las que se arma todo modelo) por cuadro, y eso no parece excesivo para una RTX 5060. En el celular sí: es unas 4 a 6 veces lo que recomendamos. Lo primero es **medir en tu PC**, porque nadie ha probado el juego en una tarjeta de video real. El primer arreglo de código es **el pasto**, que solo él pone entre 61 y 69 % de los triángulos visibles. Después van los árboles lejanos y las sombras. En una copia de prueba, esos tres cambios quitaron cerca de un tercio de los triángulos y entre 36 y 55 % de las órdenes de dibujo, con capturas fijas casi iguales. Pero optimizar solo libera espacio: para acercarte a la imagen de Gemini también hacen falta mejores hojas, árboles, materiales y luz. Esa imagen es una guía de color, densidad y luz; Godot no la va a reproducir igual.

**Cómo leer este informe.** Lo que lleva enlace viene de una fuente. Lo que dice "medido" sale de ejecutar tu juego (versión 0.3). Lo que dice "estimación" o "criterio nuestro" es opinión. Las mediciones son **conteos, no cuadros por segundo**: se hicieron sin tarjeta de video y sin probar ningún celular.

## Tu PC tiene margen y tu celular no

| Lugar (medido, vegetación y sombras al máximo) | Triángulos visibles | De ellos, pasto | Triángulos de sombras | Órdenes de dibujo, con sombras |
|---|---|---|---|---|
| Inicio | 1.79 M | 69 % | 0.93 M | 1,826 |
| Campamento | 2.02 M | 61 % | 0.57 M | 2,274 |
| Mirador | 1.82 M | 68 % | 0.77 M | 1,896 |

Esta tabla se midió a 640x360; a 1280x720 el total sube hasta 3 millones. Una **orden de dibujo** es cada vez que el procesador le pide algo a la tarjeta. Si son muchas, el procesador se atasca aunque la tarjeta esté libre.

**En la PC**, nuestro presupuesto estimado es de 3 a 6 millones de triángulos y 2,000 a 3,000 órdenes. Tu juego queda cerca o por debajo. Además, la RTX 5060 promedia [89 cuadros por segundo en Cyberpunk 2077 en Ultra a 1080p](https://gamersnexus.net/gpus/forbidden-review-nvidia-rtx-5060-gpu-benchmarks), un juego mucho más complejo. Si el tuyo va lento, la causa puede no ser la cantidad de modelos.

**En el celular**, Arm, que diseña muchos de esos chips, aconseja [menos de 500 órdenes con OpenGL ES y menos de 1,000 con Vulkan](https://documentation-service.arm.com/static/67a62b17091bfc3e0a947695), los dos sistemas gráficos habituales en Android. Un análisis no oficial de Genshin Impact móvil contó [entre 500 y 850 mil triángulos](https://habr.com/en/articles/874866). Tu juego en Vegetación Ligera y Sombras Bajas sigue en 1.15 a 1.32 millones, con 1,288 a 2,046 órdenes. Bajar las opciones actuales no alcanza: el celular necesita su propia versión.

**Contar triángulos no dice qué te frena.** El otro sospechoso es el **sobredibujado**: pintar el mismo punto de la pantalla varias veces porque hay muchas hojas encimadas. Guerrilla, el estudio de Horizon, describe su problema como [vegetación recortada y animada con sobredibujado masivo](https://media.gdcvault.com/GDC+2022/Speaker+Slides/AdventuresWithDeferred_McLaren_James.pdf). En un juego de bosque para navegador, [casi un millón de triángulos de pasto y plantas no era el problema; lo caro eran las hojas transparentes](https://csarko.sh/research/grass-and-trail-realism). Por eso el plan empieza midiendo.

## Los profesionales dibujan menos de lo que parece

El truco común es gastar cerca de la cámara y engañar lejos. En Horizon Zero Dawn, un árbol pasa de [unos 10,000 triángulos de cerca a 12 de lejos](https://media.gdcvault.com/gdc2018/presentations/gilbert_sanders_between_tech_and.pdf). En Ghost of Yōtei, un paisaje de más de un millón de árboles, rocas y arbustos se reduce a [unos 60,000 elementos dibujados](https://blog.playstation.com/2025/10/23/ghost-of-yotei-tech-deep-dive/).

| Técnica | Qué es | Quién la usa | ¿La tiene tu juego? |
|---|---|---|---|
| Copias en grupo (MultiMesh) | Dibujar muchas plantas iguales con una sola orden | [Ghost of Tsushima](https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/ghost_streaming_gdc2021.pdf) | Sí |
| Niveles de detalle (LOD) | Modelos más simples a mayor distancia | [Horizon Zero Dawn](https://media.gdcvault.com/gdc2018/presentations/gilbert_sanders_between_tech_and.pdf) | Árboles y palmas sí; pasto no |
| Descartar lo que no se ve | No procesar lo que queda fuera de cámara | [Ghost of Yōtei](https://blog.playstation.com/2025/10/23/ghost-of-yotei-tech-deep-dive/) | Árboles sí; pasto no |
| Pasto lejano barato | Menos hojas, pero más anchas | [Ejemplo de AMD](https://gpuopen.com/learn/mesh_shaders/mesh_shaders-procedural_grass_rendering/) | No |
| Impostores | Árbol lejano convertido en imagen plana | [Horizon](https://media.gdcvault.com/gdc2018/presentations/gilbert_sanders_between_tech_and.pdf) | No |
| Sombras con modelos simples | La sombra usa un modelo más barato que el visible | [God of War](https://advances.realtimerendering.com/s2019/Feeley-Advances_in_RTR-Interactive_Wind_in_God_of_War-web.pptx) | No |
| Control de sobredibujado | Una pasada previa barata, para pintar cada punto una vez | [Horizon](https://media.gdcvault.com/gdc2018/presentations/gilbert_sanders_between_tech_and.pdf) | En parte; Godot [ya hace esa pasada en PC](https://docs.godotengine.org/en/4.8/tutorials/3d/occlusion_culling.html) |
| Reconstruir la imagen | Dibujar menos puntos y completar el resto | [Ghost of Yōtei](https://blog.playstation.com/2025/10/23/ghost-of-yotei-tech-deep-dive/) | Solo FSR 1, la versión básica |
| Niebla a baja resolución | Calcular la niebla en grande y suavizarla | [Red Dead Redemption 2](https://advances.realtimerendering.com/s2019/slides_public_release.pptx) | Sí, en PC |
| Texturas comprimidas | Imágenes que ocupan [4 a 6 veces menos memoria](https://docs.godotengine.org/en/4.8/tutorials/assets_pipeline/importing_images.html) | Es estándar | Sí, 65 de 65 |

Tu juego ya tiene buena base. El hueco está en tres lugares.

**El pasto es un solo bloque.** Son 6,625 matas de 186 triángulos en un círculo de 46 metros que sigue a la cámara. Godot [no descarta plantas una por una dentro de un MultiMesh](https://docs.godotengine.org/en/4.8/tutorials/performance/using_multimesh.html), así que también procesa el pasto que tienes a la espalda. Además, cada hojita mide unos 2 cm de ancho. Según nuestro cálculo, a 1080p ocupa menos de un punto de pantalla pasados unos 15 metros: cuesta trabajo y casi solo produce ruido.

**Los árboles lejanos se piden de a poquitos.** Medido: entre 64 y 82 % de las órdenes visibles son árboles y palmas lejanos, que aportan apenas 7 a 16 % de los triángulos.

**Las sombras repiten la selva.** Son entre 22 y 34 % de todos los triángulos. Godot calcula la sombra del sol en cuatro zonas, y un objeto grande presente en todas [se dibuja cinco veces](https://docs.godotengine.org/en/4.8/tutorials/3d/lights_and_shadows.html).

## El orden correcto: medir, aligerar, embellecer

Probamos los pasos 2, 3 y parte del 4 en una copia aparte, sin tocar tu GitHub. Los porcentajes marcados "medido" comparan antes y después en los mismos tres lugares, a 1280x720 y con la cámara quieta. Falta revisarlos en movimiento.

| Orden | Cambio | Efecto esperado |
|---|---|---|
| 1 | Medir en tu PC, con la sincronización vertical apagada | Dice si frena la tarjeta o el procesador |
| 2 | Pasto en cuadros de 16 m, con versión ligera pasados 20 m | **Medido:** 72 % menos triángulos de pasto; 43 a 49 % menos triángulos visibles |
| 3 | Juntar los árboles lejanos en bloques de 256 m | **Medido:** 41 a 61 % menos órdenes visibles, a cambio de 2 a 5 % más triángulos |
| 4 | Sombra solo de árboles cercanos; probar sombra más corta y menos difusa | **Medido** (solo quitar la de árboles medios): 17 a 20 % menos triángulos y 31 a 32 % menos órdenes de sombra |
| 5 | Limpiar el material de las hojas y probar FSR 2.2 | **Estimación:** es lo que más ayudaría si el freno son los puntos de pantalla |
| 6 | Gastar lo ganado en belleza | Mejora el aspecto y consume parte del margen |
| 7 | Versión propia para celular | **Estimación:** imprescindible; los pasos 2 a 4 no bastan |

**El paso 1 lo haces cuando vuelvas a tu PC.** Mientras tanto, tu otro chat puede adelantar el paso 2, que ayuda en los dos equipos. Apaga la sincronización vertical, quita el límite de cuadros y presiona F3 para ver los cuadros por segundo. Anota el número con la Escala de resolución en 100 y luego en 50. Si sube mucho, frena la cantidad de puntos: haz el paso 5 justo después del 2. Si casi no cambia, [suele haber demasiadas órdenes de dibujo](https://docs.godotengine.org/en/4.8/tutorials/3d/resolution_scaling.html): haz primero el 3. Si ya pasas de 60 cuadros estables, haz los pasos 2 a 4 por el celular y dedica tu esfuerzo de PC al 6.

**Sobre el paso 5.** FSR 2.2 dibuja la escena más chica y la reconstruye usando los cuadros anteriores. En modo Calidad usa [0.67 de la resolución por lado](https://docs.godotengine.org/en/4.8/classes/class_viewport.html), o sea, menos de la mitad de los puntos. Puede dejar estelas en las hojas que se mueven, así que hay que revisarlo caminando y no solo en una foto. Godot [no trae DLSS](https://github.com/godotengine/godot/blob/4.8-stable/thirdparty/README.md), la opción de NVIDIA.

**El paso 6 es el que te acerca a Gemini.** Al revisar el código encontramos mejoras concretas, y las primeras cuestan poco:

- **Relieve en las hojas.** Tus plantas ya traen imágenes de relieve, pero el material de hojas no las usa.
- **Hojas que no adelgazan de lejos.** Godot 4.8 trae [una opción para conservar su espesor](https://docs.godotengine.org/en/4.8/tutorials/assets_pipeline/importing_images.html), y en tus texturas está apagada.
- **Pasto del color del suelo.** Far Cry 5 hace que su pasto más lejano [tome altura y color del terreno](https://media.gdcvault.com/gdc2018/presentations/TerrainRenderingFarCry5.pdf). Eso une la escena.
- **Sombras de contacto.** Son sombritas donde el pasto toca el suelo. Godot las recomienda [justo para vegetación que no proyecta sombra normal](https://godotengine.org/releases/4.8/).
- **Mejores árboles cercanos.** Los tuyos tienen unos 1,650 triángulos, contra 10,000 en Horizon. Aquí conviene gastar parte de lo que ahorre el pasto.

La luz cálida y la neblina ya existen en tu juego; falta ajustarlas comparando con la imagen. **Sí, dale las imágenes de Gemini al otro chat**, como referencia visual. No pesan por verlas; solo pesarían si se metieran al juego como texturas grandes.

## Dos versiones del mismo mundo

Todos los números de esta tabla son **estimaciones nuestras para empezar**, no límites publicados.

| Ajuste | PC con RTX 5060 | Celular, como app |
|---|---|---|
| Meta | 1080p a 60 cuadros | 30 cuadros estables |
| Resolución de la escena | 1080p, o FSR 2.2 en 0.67 a 0.75 si hace falta | 648 a 720 líneas; menús a resolución completa |
| Triángulos con sombras | 3 a 6 millones como máximo | 400 a 700 mil |
| Órdenes de dibujo | Hasta 2,000 a 3,000 | Hasta 500 |
| Pasto | 46 m; 80 m si sobra margen | 25 a 30 m, con 40 % de las matas |
| Árboles lejanos | Bloques; impostor desde 150 a 200 m | Impostor desde 60 m |
| Sombra del sol | 4 zonas, 110 a 170 m | 2 zonas, unos 50 m |
| Niebla | Volumétrica (con rayos de luz) y normal | Solo normal, por distancia y altura |
| Texturas | Hasta 3 GB | Hasta 300 MB |

En el celular, **la resolución es la palanca más fuerte**: Netmarble midió que era [lo que más influía en la carga y el calor](https://developer.android.com/stories/games/netmarble-got-adpf). Pero bajarla tiene un precio, y tu captura muy pixelada apunta a que ya se bajó demasiado. Es mejor recortar pasto, árboles y sombras y recuperar resolución. Unity aconseja [usar solo el 65 % del tiempo de cada cuadro](https://unity.com/how-to/best-practices-for-profiling-game-performance) para que el teléfono no se caliente. Por eso hay que probar 20 minutos seguidos, no uno.

También importa si es app o página web. En el navegador, Godot [solo puede usar su modo gráfico más sencillo](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_for_web.html), y la niebla volumétrica, las sombras de contacto y FSR 2.2 [solo existen en el modo de PC](https://docs.godotengine.org/en/4.8/tutorials/rendering/renderers.html). Para que se vea bien en el teléfono, recomendamos una app. La versión de celular no está en tu GitHub, así que no pudimos medirla.

## Lo que esto cambia

La idea de "se ve feo porque está pesado" mezcla dos trabajos. Aligerar es ingeniería: tiene números y se comprueba. Embellecer es arte: se juzga con capturas al lado de la referencia. Si haces los dos a la vez, no sabrás qué cambio ayudó y cuál estorbó.

Con los tres primeros arreglos juntos, la copia de prueba quedó en 1.8 a 1.9 millones de triángulos y 1,025 a 1,168 órdenes, sombras incluidas. Eso deja espacio en la PC para mejores árboles, pero sigue siendo unas tres veces lo que conviene en un celular. Falta saber cuántos cuadros da tu PC y cuánto cuestan de verdad las hojas, la niebla y las sombras. Eso solo lo dirá el paso 1.

## Texto para tu otro chat

```text
OPTIMIZACIÓN Y ASPECTO DE SELVA MUTANTE (Godot 4.8, Forward+, carpeta selva/)

REGLAS
- Un solo cambio a la vez. Mide y captura antes y después de cada uno.
- No hagas commit, push, exportación ni publicación sin mi aprobación.
- Si un cambio no mejora los números o empeora la imagen, reviértelo y dímelo.
- Las imágenes de Gemini son referencia de color, densidad y luz. No las uses como texturas.
- Separa lo medido de lo estimado. No digas "va a 60 fps" si no se midió en mi PC.
- Los números de línea base son de la versión 0.3 (commit abb1591). Si el código ya
  cambió, vuelve a medir la base antes de empezar.

CÁMARAS FIJAS (siempre las mismas)
mundo.sitios.inicio, .campamento y .mirador; hora = 0.36; lluvia = 0; 1280x720;
vegetación, sombras y calidad en 2. Espera los mismos cuadros antes de capturar, porque
la luz y la niebla tardan en asentarse.

LÍNEA BASE a 1280x720 (conteos sin GPU real, no fps)
             tri visibles  draws visibles  tri sombra  draws sombra
inicio       1,849,235     1,014           1,147,302   814
campamento   2,076,046     1,830             671,026   443
mirador      1,880,654     1,195             886,248   709
Se leen con RenderingServer.viewport_get_render_info (VISIBLE y SHADOW).

PASO 1. MEDIR (no cambies gráficos todavía)
- hud.gd ya muestra los fps con F3. Agrega: ms de CPU y de GPU
  (viewport_set_measure_render_time y viewport_get_measured_render_time_cpu/gpu),
  triángulos, draws, memoria de video y percentil 95 del tiempo de cuadro.
- Dame una prueba corta para mi PC (RTX 5060, 1080p, vsync apagado, sin límite de fps):
  las 3 cámaras con escala 100 y 50; luego, de una en una, sin pasto, sin sombras,
  sin niebla volumétrica y sin SSAO.
- Decide el orden con MIS resultados:
  a) si la GPU frena y escala 50 sube mucho los fps: paso 2, luego 5, 3 y 4.
  b) si la CPU frena o escala 50 casi no cambia: paso 3, luego 2, 4 y 5.
- Ahora no estoy en mi PC. Mientras no tenga esos números, haz solo el paso 2 y la primera
  pregunta del paso 7. Los pasos 3 a 6 esperan a la tabla de mi PC.
- Listo cuando: tengas la tabla con números de mi PC.

PASO 2. PASTO (mundo.gd: _hacer_pasto, aplicar_calidad, seguir; plantas.gd: pasto)
- Hoy es un MultiMesh de 6,625 matas x 186 triángulos que nunca se recorta.
- Divídelo en cuadros de 16 m alineados al mundo, reutilizando los nodos al avanzar.
- custom_aabb por cuadro con la altura real del terreno. Si queda corta, el pasto
  desaparece en los cerros: pruébalo también en un cerro alto.
- Omite cuadros sin pasto según el mapa de densidad.
- Más allá de 20 m usa otra malla: unas 22 hojas de 4 a 7 cm de ancho
  (hoy son 62 hojas de 1.4 a 2.6 cm). Disimula el cambio.
- Conserva viento, pisadas, mancha y las opciones Ligera/Media/Densa.
- Listo cuando: triángulos visibles bajen al menos 40 % en las 3 cámaras
  (el prototipo dio 43 a 49 %), sin huecos al girar rápido ni salto notorio al caminar.

PASO 3. ÁRBOLES LEJANOS (mundo.gd: _selva, _multi)
- Hoy cada celda de 64 m crea un MultiMesh lejano por variedad, y cada uno cuesta
  2 draws (corteza y hojas). Los lejanos son 64 a 82 % de los draws visibles.
- Junta la malla lejana por variedad en bloques de 256 m, con visibility_range_begin de
  unos 300 m, y pon ese bloque como visibility_parent de los nodos de celda.
- Listo cuando: draws visibles bajen al menos 35 % en las 3 cámaras (el prototipo dio
  41 a 61 %) y ningún árbol falte ni salga doble al cruzar los límites.
- Impostores después, solo si la medición lo justifica. Revisa la licencia del addon.

PASO 4. SOMBRAS (mundo.gd: _multi; juego.gd: _ambiente, _config)
- Quita la sombra a los árboles de nivel medio (72 a 190 m). El prototipo dio 17 a 20 %
  menos triángulos y 31 a 32 % menos draws de sombra.
- Después, por separado: distancia 170 contra 110 m, y light_angular_distance 0.6
  contra 0 (la sombra suave es cara).
- Prueba las sombras de contacto de Godot 4.8 para el pasto; consulta la documentación.
- Listo cuando: baje el tiempo de GPU en mi PC y el suelo no pierda sombra a la vista.

PASO 5. HOJAS Y RESOLUCIÓN (hojas.gdshader, estado.gd: aplicar_config)
- hojas.gdshader combina depth_prepass_alpha, alpha scissor y discard. Prueba solo alpha
  scissor, y saca el discard cercano a una variante que usen solo las plantas junto a la
  cámara. Quédate con lo que mida mejor.
- Activa mipmaps/preserve_alpha_test_coverage en las texturas de hojas, con el mismo
  umbral del shader (0.42). Hoy está en false en todas.
- Agrega FSR 2.2 (SCALING_3D_MODE_FSR2) como opción, con 0.67 y 0.75. Compáralo con FSR 1
  y con 100 % nativo. Revisa si aún conviene MSAA.
- Busca estelas en hojas y pasto caminando: hoy el pasto se mueve a saltos de 1 m con la
  cámara y eso puede confundir a FSR 2.2. Haz el paso 2 antes de juzgarlo.
- Listo cuando: haya mejora en ms y un video corto en movimiento sin estelas molestas.

PASO 6. ASPECTO (de uno en uno, comparando con las imágenes de Gemini)
1. Usa los mapas *_n.webp de las plantas en hojas.gdshader; hoy no se leen.
2. Tiñe la base del pasto con el color del terreno; varía color y altura por grupos.
3. Mejora la malla de los árboles a menos de 25 a 30 m (hoy unos 1,650 triángulos;
   prueba 4,000 a 6,000) y corrige la corteza estirada en las raíces.
4. Más rocas, hojarasca y helechos en grupos, no repartidos parejo.
5. Luz cálida, neblina y exposición en juego.gd, al final.
- Listo cuando: yo apruebe las capturas y el tiempo de GPU siga en 13 ms o menos a 1080p.

PASO 7. CELULAR
- Primero dime si la versión actual es web o app, qué renderizador usa, en qué rama está
  y a qué resolución interna corre. No está en el GitHub que se revisó.
- Recomendación: app de Android con el renderizador Mobile. En web solo hay Compatibility.
- Metas iniciales (estimaciones): 30 fps, 400 a 700 mil triángulos con sombras,
  500 draws o menos, 648 a 720 líneas de escena con menús a resolución completa,
  pasto a 25-30 m con 40 % de matas, 2 zonas de sombra hasta 50 m, niebla normal,
  texturas ASTC, 300 MB o menos.
- Listo cuando: aguante 20 minutos en mi teléfono sin bajar de 30 fps de forma visible.

AL TERMINAR CADA PASO, ENTREGA
1. Qué archivos cambiaste. 2. Tabla antes/después. 3. Capturas de las 3 cámaras.
4. Qué no pudiste comprobar. 5. Espera mi aprobación antes de seguir o publicar.
```
