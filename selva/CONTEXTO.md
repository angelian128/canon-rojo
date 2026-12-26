# Contexto de Selva Mutante

Documento para seguir el juego en otro chat y en otro repositorio sin haber visto la conversación original.
Escrito el 26 de diciembre de 2026, con la **versión 0.7** (código del juego: commit `46b4ced`).

**Cómo leerlo.** "Comprobado" quiere decir que se ejecutó y se vio el resultado. Lo que nadie ha probado está dicho así. Todo se desarrolló en una computadora en la nube **sin tarjeta de video, sin bocinas y sin un iPhone real**: hay conteos, imágenes y pruebas de lógica, pero **ningún dato de cuadros por segundo real**.

Contenido: [1 El juego](#1-el-juego) · [2 Lo pedido y las reglas](#2-lo-pedido-lo-que-gustó-lo-que-no-y-las-reglas) · [3 Estado](#3-estado-y-pendientes) · [4 Archivos](#4-cómo-está-organizado) · [5 Comandos](#5-abrir-probar-exportar-y-publicar) · [6 Errores resueltos](#6-errores-resueltos) · [7 Mudanza y partida](#7-mudarlo-a-otro-repositorio) · [8 Origen y licencias](#8-origen-y-licencias) · [9 Lo que no se subió](#9-lo-que-no-se-subió)

---

## 1. El juego

Mundo abierto de un jugador, en tercera persona, estilo inspirado en Horizon: explorar, rastrear, cazar, fabricar y enfrentar mutantes en un valle de selva de 1 km por lado. Hecho en Godot 4.8 con GDScript. Hay dos versiones del mismo proyecto: **PC** (gráficos completos) y **navegador/celular** (`jugar/`, más ligera). Todo en español.

### Historia
- El protagonista es un cazador **sin nombre** (nunca se decidió uno). El río de su pueblo enfermó; luego su hermana **Nela**, con fiebre y una luz morada bajo la piel.
- Sigue tres semanas las huellas de un animal que nadie ha podido nombrar. Este le parte el bote y queda atrapado en el valle.
- En una estación abandonada descubre que la doctora **Lea Montiel** tiró al lago una medicina para animales enfermos. Los curó y no se detuvo: se volvió cristal, formó nidos y contamina el agua. Lea hizo un antídoto que solo alcanza para uno.
- **El Primero** (nombre interno `alfa`) fue el primer cachorro tratado. No es malo: se acostaba cuando Lea le cantaba. Perdona la vida al cazador en el primer encuentro.
- **Inés**, hija de Lea, lleva once años llamando por la radio. Contesta en la estación y guía desde entonces.
- **Tomás** fue el guía de Lea; dejó marcas hacia el oeste.
- **Dos finales**, según para quién sea la única dosis: `caza` (se salva Nela, el río sigue enfermo) o `antidoto` (se cura el Primero, el agua se limpia y Nela sana despacio). El texto cambia si se le leyó a Inés la carta de su mamá. Después el valle sigue abierto.

### Misiones principales
Están en `scripts/historia.gd`, constante `PASOS`. El número es `partida.paso`.

| Paso | Capítulo | Qué pide |
|---|---|---|
| 0 | 1 · La orilla | Revisar el bote (leer la nota) |
| 1 | 1 | Juntar 4 de madera y 2 de fibra |
| 2 | 1 | Encender la fogata |
| 3 | 1 | Fabricar una venda (3 de fibra) y curarse |
| 4 | 1 | Cazar un venado o un carpincho y despojarlo |
| 5 | 1 | Usar el instinto y seguir las huellas hasta el Mirador |
| 6 | 2 · El agua morada | Cazar dos mutantes |
| 7, 8, 9 | 2 | Encontrar la estación, leer la bitácora, contestar la radio |
| 10 | 3 · Los nidos | Destruir tres nidos de cristal. Al primero se abre el camino Mutación |
| 11 | 3 | Fabricar el antídoto (3 muestras y 4 hierbas) |
| 12, 13, 14 | 4 · El Primero | Ir al claro del este, sobrevivir a la pelea y decidir |
| 15 | El valle | Juego libre |

### Encargos (opcionales, en cualquier orden)
| Encargo | Qué pide | Premio |
|---|---|---|
| Trampas ajenas | Liberar 4 animales | Los animales te notan más tarde |
| El último guía | Seguir 4 marcas de Tomás, en orden | Arco de Tomás: 25 % más daño |
| Tres leyendas | Cazar a Corona (venado blanco), Sombra (pantera) y el Abuelo (caimán) | Manto: 12 % menos daño |
| La voz de la antena | Encender 3 antenas | Inés marca las manadas en el mapa |
| Agua limpia | Cerrar 4 barriles | 25 puntos más de vida |
| Carta para Inés | Leerle la carta en la estación | 150 de experiencia |

### Sistemas
- **Combate:** arco que se tensa, machete, trampas, sigilo. Los enemigos brillan en rojo antes de pegar; esquivar justo a tiempo frena el tiempo. Los mutantes tienen coraza que se rompe. La cabeza recibe el doble.
- **Fabricación:** 8 flechas (2 madera, 1 piedra), venda (3 fibra), trampa, antídoto; y equipo de una sola vez: arco reforzado, peto, botas, filo de cristal.
- **Habilidades:** 20 en cuatro caminos: Rastreador, Arquero, Superviviente y Mutación (oculto). Se eligen en columnas pintadas (como Horizon) que se abren en constelación (como Valhalla).
- **Animales:** venado, cierva, carpincho, pecarí, tapir, jaguar, pantera, ocelote y caimán, con crías; mutantes: jaguar, ciervo de cristal, tapir coloso, caimán y el Primero. Más de 300 grandes con manadas, sed y depredadores que cazan, además de aves, monos, peces, ranas, tortugas y mariposas.
- **Mundo:** día y noche, lluvia, 6 campamentos con viaje rápido, agua contaminada que hace daño.
- **Guardado:** solo, cada 45 s fuera de peleas, al avanzar la historia y en las fogatas.

### Controles
| Acción | PC | Control (Xbox) | Celular |
|---|---|---|---|
| Moverse / mirar | WASD / ratón | Palancas | Palanca izquierda / arrastrar a la derecha |
| Correr | Shift izquierdo | Presionar palanca izquierda | Empujar la palanca a fondo |
| Saltar | Espacio | A | Botón de flechas arriba |
| Agacharse | C o Ctrl | Presionar palanca derecha | Botón de agachado |
| Esquivar | Alt | B | Botón de correr |
| Apuntar / atacar | Clic derecho / izquierdo | LT / RT | Mantener el botón grande tensa, soltar dispara; con machete, tocar |
| Machete / arco / cambiar | 1 / 2 / Q | Y cambia | Botón junto al grande |
| Usar / segunda opción | E / F | X / RB | Tocar el letrero |
| Instinto | V | LB | Botón del ojo |
| Curarse / trampa / rugido | H / T / R | Cruceta arriba / abajo / derecha | Botones que salen cuando sirven |
| Mochila / habilidades / mapa / pausa | Tab o I / K / M / Esc | Back; Start pausa | Cuatro botones de arriba a la derecha |
| Pantalla completa / contador / prueba | F11 / F3 / F4 | – | Contador en Ajustes → PANTALLA |

El control nunca se ha probado con uno de verdad.

---

## 2. Lo pedido, lo que gustó, lo que no y las reglas

Quien pidió el juego habla español, juega en un **iPhone 16** y tiene una PC con **Ryzen 7, RTX 5060, 32 GB de RAM y 1 TB SSD**. No conoce los términos técnicos: hay que explicarle con palabras simples, breve y sin adornos.

### Lo que pidió, en orden
1. Un juego de PC de mundo abierto tipo Horizon, GTA o Red Dead Redemption 2.
2. Que fuera nuevo: selva con lagos, ríos, animales normales y mutantes. Planear bien cada parte antes de hacerlo.
3. Un cazador tras un animal extraño, que termina muy lejos de casa donde hay mutantes y ríos contaminados. Tipo Horizon. Todo gratis. Solo mundo abierto.
4. Una rama de habilidades con estilo propio, inspirada en Valhalla y Horizon, igual que el panel principal y la configuración.
5. Rehacer los bocetos con efecto "wow", que no se vieran chafas ni hechos por IA.
6. Tenerlo en GitHub y en la pantalla de inicio de su iPhone.
7. Hacer el juego completo en una hora sin preguntar, usando herramientas rápidas de modelado.
8. Rehacer los personajes con Nano Banana u otra opción gratis y luego Blender, en estilo parecido a Horizon.
9. Una lista por grupo de lo que falta para ser profesional: que enganche, que la historia y las misiones tengan sentido, que todo se sienta vivo. Más animales. Jugar en el celular, no solo ver un resumen.
10. Mejores gráficos, más realistas y optimizados, con técnicas profesionales. Mandó un informe (`modelos/fuente/referencias/optimizar_graficos.md`), una guía (`guia_graficos.md`) y dos imágenes de Gemini (`gemini_pc.jpg` y `gemini_celular.jpg`).
11. Averiguar por qué se trababa el celular antes de seguir con lo visual: preparar efectos en la carga, perfil propio de celular y contador de cuadros en Ajustes.
12. Botones como los de la imagen de Gemini.
13. Arreglar: no podía hacer la venda, recargaba sin flechas, brazo y codo raros al apuntar, animales que morían de una flecha. "Checa cada detalle": buscar incongruencias por iniciativa propia.
14. Que el arquero toque de verdad el arco y el brazo parezca tener huesos.
15. Lista de tecnicismos para saber si está listo, con qué hay y qué falta. Reportó: la venda otra vez, "Cerrar" no responde, malas animaciones de ataque y nado muy raro. Preguntó por qué no se hacían buenas animaciones en Blender y por qué Roblox tiene juegos mejores.
16. Pasarlo a su propio repositorio, con este documento.

### Lo que gustó
- La **organización** de los primeros bocetos.
- Los estilos de habilidades de **Valhalla y Horizon**.
- Las **imágenes de Gemini**: sus botones y el aspecto de la selva. Son la meta visual.
- Dijo que ya tenía ansias de jugarlo.

### Lo que no gustó
- Los primeros bocetos: "se ve horrible", chafa y de IA.
- Los personajes de la 0.2: "están horribles".
- Un enlace que solo mostraba un resumen, no el juego.
- Muy pocos animales y muertes de una sola flecha.
- Que se trabara en el celular.
- Que algo reportado (la venda) siguiera fallando en la siguiente versión.
- Animaciones de ataque tiesas y nado raro. **Aún no ha dicho si la 0.7 le gusta.**

### Reglas que dio
- **No tocar Cañón Rojo.**
- Todo gratis. Diseños originales: Horizon y Valhalla son inspiración, no para copiar arte ni nombres.
- Un cambio a la vez; medir y capturar antes y después. Si no mejora los números o empeora la imagen, revertirlo y decirlo.
- **Separar lo medido de lo estimado.** No decir "va a 60 fps" si no se midió en su equipo.
- Las imágenes de Gemini son referencia de color, densidad y luz; **no usarlas como texturas**.
- Primero la fluidez, después lo visual.
- Permisos: el informe pedía aprobación antes de guardar o publicar; después dijo "apruebo todo, no me pidas permiso". Eso fue en la conversación original: el chat nuevo debe seguir lo que se le diga ahí.
- No gastar créditos de Higgsfield sin avisar (quedaban 4.09).

---

## 3. Estado y pendientes

### Terminado
- Historia completa jugable de principio a fin con dos finales, 6 encargos, guardado, menús, habilidades, mapa y bestiario.
- Versión de celular con controles táctiles, perfil propio (Fluido/Detallado), resolución que se ajusta sola y efectos preparados en la carga.
- Arco con brazos por cinemática inversa, cuerda que se dobla y codo corregido.
- **0.7:** animaciones nuevas de siete cuerpos (andar, acechar, galopar, comer, caer, 2 o 3 ataques; rugido en felinos y caimanes; nado del caimán), inercia del cuerpo y la cola, crol y flotar del cazador, animales quietos inclinados con la ladera.
- **0.7:** los menús responden siempre al dedo.

### A medias
- **Plan de optimización** (`referencias/optimizar_graficos.md`): hechos el pasto por cuadros, las sombras y la mayor parte del aspecto. Los árboles lejanos ya son imágenes. Faltan mejores árboles cercanos y decidir FSR 2.2, que esperan los números reales de su PC.
- **Parecido con Gemini:** en el celular todavía está lejos.

### Fallas conocidas
- Sombras casi negras en el suelo del celular.
- El caimán resbala un poco al correr.
- El vientre de los felinos hace pliegues en las posturas más encogidas.
- El cazador camina, corre y usa el machete con las animaciones viejas y tiesas.
- Falta adjuntar el texto de la licencia OFL junto a las letras (ver sección 8).
- `plantas/grass_medium_01.*` ya no lo usa ningún script.

### Sin comprobar por nadie
- Cuadros por segundo y calor en el iPhone 16 y en la PC.
- Que la venda y "Cerrar" funcionen en su iPhone: solo se probó con toques simulados que imitan los de iOS.
- Cómo suena todo. El `.exe` en un Windows real. Un control real. El ritmo y el balance con una persona jugando.

### Falta, por prioridad
1. **Saber si ya pudo hacer la venda** y seguir la historia, y **qué número marca el contador** en su iPhone. En PC: F4 dentro de la partida y quedarse quieto 35 segundos.
2. Si el número es bajo, fluidez antes que nada.
3. **Primeros 10 minutos impecables:** que nunca haya duda de qué hacer.
4. Animaciones del cazador: caminar, correr, machete.
5. Selva del celular: suavizar sombras, pasto más tupido, mejores hojas, rocas en lugar de cerros lisos.
6. Combate: más enemigos y ataques, jefes con su propia zona (pantano, cueva), más armas.
7. Mundo: cuevas, cascadas, ruinas, zonas distintas.
8. Voces y personajes en persona. Física en las caídas (*ragdoll*), que en celular puede costar.
9. Más adelante: escalar, montar, bote, pesca, otros idiomas.

---

## 4. Cómo está organizado

Las rutas son desde `selva/`, que es la carpeta del proyecto de Godot.

| Ruta | Qué es |
|---|---|
| `project.godot` | Configuración: nombre, versión, pantalla, física Jolt, ratón emulado apagado |
| `main.tscn`, `juego.tscn` | Menú y partida. Casi vacías: todo se construye por código |
| `export_presets.cfg` | Exportación de Windows. La de web está en `modelos/fuente/web/` |
| `index.html`, `manifest.webmanifest` | Página con el botón JUGAR |
| `jugar/` | Versión de navegador **ya exportada**. No se edita a mano |
| `mundo_movil.dat` | Valle precalculado para el celular (lo hace `hornear.gd`) |
| `scripts/`, `shaders/` | Código y materiales |
| `modelos/` | Modelos completos (PC). `ligero/` celular, `lejos/` a distancia, `tex/` texturas |
| `plantas/`, `texturas/`, `sonidos/`, `ui/` | Recursos del juego |
| `capturas/`, `bocetos/` | Fotos para la página y diseños iniciales |
| `PLAN.md`, `CREDITOS.md` | Plan original y créditos |
| `export/`, `.godot/` | Se generan solas; no van a Git |

### Scripts
| Archivo | Qué hace |
|---|---|
| `estado.gd` | Siempre cargado. Partida, habilidades, recetas, configuración, perfiles, sonido. `Estado.movil` y `Estado.tactil` |
| `juego.gd` | Une todo: luz, clima, combate, objetos, guardado |
| `historia.gd` | Pasos, notas, encargos, consejos, brújula, nidos, jefe, finales |
| `mundo.gd`, `plantas.gd` | Terreno, agua, selva, pasto; árboles hechos por código |
| `jugador.gd`, `arquero.gd`, `pies.gd` | Cazador, brazos del arco y pies sobre el terreno |
| `animal.gd` | Tipos, vida, conducta y ataques |
| `inercia.gd`, `mirada.gd` | Curva del cuerpo y cola; cabeza que mira. En ese orden |
| `manadas.gd`, `fauna.gd` | Animales lejanos como datos; aves, peces y demás |
| `modelo.gd` | Carga modelos y materiales |
| `lienzo.gd` | Base de menús. Lee el dedo directamente |
| `menu.gd`, `panel.gd`, `hud.gd`, `tactil.gd` | Menú, panel, pantalla de juego y botones |
| `entrada.gd`, `contador.gd`, `calentar.gd` | Controles; cuadros por segundo y F4; preparar efectos en la carga |

### `modelos/fuente/`: herramientas (Godot la ignora, no entra al juego)
| Ruta | Qué es |
|---|---|
| `pruebas/` | Pruebas automáticas, fotos, mediciones y navegador |
| `animar/` | Rehace las animaciones. `partida/` guarda los `.glb` de los que parte |
| `personajes/` | Cómo se hicieron: `disenos/`, `mallas/` (forma base), `viejo/` (modelos 0.2, dan el esqueleto) y scripts |
| `taller.sh` | Saca las versiones ligeras después de cambiar un `.glb` |
| `web/` | Arma la versión de celular |
| `cazador.pipe`, `props.pipe`, `animales.py`, `uv.py` | Modelos 0.2 y objetos, con Bob |
| `fauna.py`, `variantes.py`, `hojas.py`, `plantas/veg.py`, `importar.py` | Aves y peces, pieles de variantes, racimos de hojas, plantas aligeradas |
| `hornear.gd`, `fotos_arbol.gd` | Valle del celular y fotos de árboles lejanos |
| `ambiente.py`, `sonidos_canon.mjs`, `botones.py` | Sonidos por código, sonidos de Cañón Rojo, botones |
| `referencias/` | Imágenes de Gemini, informe, guía y tiras de la 0.7 |

**Convenciones:** en los modelos, el frente es +Z y la izquierda +X. Los nombres del código están en español.

---

## 5. Abrir, probar, exportar y publicar

### Versiones usadas
| Herramienta | Versión | Para qué |
|---|---|---|
| Godot | 4.8-stable (`4.8.stable.official.6b1d9928d`) | Todo |
| Plantillas de exportación | 4.8.stable | Exportar |
| Python | 3.13.18, con numpy 2.5.3, scipy 1.18.1, opencv-python-headless 5.1.0.95, pillow 13.0.0, numba 0.68.1, fonttools 4.69.1 | Web y herramientas |
| Blender como módulo (`bpy`) | 5.3.1 | Retratar animaciones, rehacer personajes. No hace falta para jugar ni exportar |
| Node / Playwright / Chromium | 22.24.0 / 1.63.0 / 159 | Pruebas de navegador |
| ffmpeg | 6.1.1 | Rehacer sonidos |

### Preparar un equipo Linux
```bash
mkdir -p ~/godot && cd ~/godot
B=https://github.com/godotengine/godot/releases/download/4.8-stable
curl -LO $B/Godot_v4.8-stable_linux.x86_64.zip && unzip Godot_v4.8-stable_linux.x86_64.zip
curl -LO $B/Godot_v4.8-stable_export_templates.tpz && unzip Godot_v4.8-stable_export_templates.tpz
mkdir -p ~/.local/share/godot/export_templates && mv templates ~/.local/share/godot/export_templates/4.8.stable
export G=~/godot/Godot_v4.8-stable_linux.x86_64
pip install numpy scipy opencv-python-headless pillow
```
De las plantillas solo se usan `web_nothreads_release.zip` y `windows_release_x86_64.exe`; las demás se pueden quitar para ahorrar disco.

### Abrir
- **Windows:** baja [Godot 4.8](https://github.com/godotengine/godot/releases/download/4.8-stable/Godot_v4.8-stable_win64.exe.zip), importa `project.godot` y presiona F5.
- **Linux, la primera vez:** `$G --headless --path . --import` (unos 12 s).
- Simular el celular: `$G --path . --rendering-method gl_compatibility -- --movil --tactil`

### Probar
Desde la carpeta del proyecto, con `G` definida. Los resultados caen en `S` (por omisión `/tmp/selva_pruebas`).
```bash
bash modelos/fuente/pruebas/todas.sh                              # las seis pruebas, unos 2 min
bash modelos/fuente/pruebas/corre.sh 110 prueba4.gd 70 --movil    # una sola
bash modelos/fuente/pruebas/fotos.sh movil inicio,caza 110 --tactil
bash modelos/fuente/pruebas/pelicula.sh jaguar:attack+die         # o: nado
bash modelos/fuente/pruebas/medir.sh pc base inicio,campamento,mirador
bash modelos/fuente/pruebas/navegador.sh ios                      # después de exportar la web
```
**Resultado esperado en la 0.7:** `prueba` 33 en PC y 33 en móvil, `prueba2` 14, `prueba3` 18, `prueba4` 25, `prueba5` 15, y 0 FALLA.

| Prueba | Qué cubre |
|---|---|
| `prueba` | Historia completa, de la nota del bote al final |
| `prueba2` | Moverse, saltar, esquivar, nadar, disparar, guardar y continuar |
| `prueba3` | Menús, configuración y habilidades con teclado y ratón |
| `prueba4` | Lo reportado: venda con el dedo, arco sin flechas, aguante de animales |
| `prueba5` | Animaciones nuevas dentro del juego |
| `navegador.sh ios` | Abre y cierra la mochila tres veces con toques como los del iPhone. **Hay que mirar `ios.png`**: arriba el panel, abajo el juego |
| `navegador.sh partida`, `tirones`, `guarda` | Partida corta, tirones por efectos, y si la partida sobrevive al cambio de dirección |

Las fotos necesitan `xvfb-run`; sin tarjeta de video son lentas.

### Exportar
```bash
# Celular: escribe en jugar/ (20 a 100 s). La segunda carpeta es una copia de trabajo, fuera del proyecto
python3 modelos/fuente/web/construir.py . /tmp/selva_web $G
# PC: un solo .exe de unos 240 MB
mkdir -p export && $G --headless --path . --export-release "Windows" export/SelvaMutante.exe
cd export && zip -j SelvaMutante-Windows.zip SelvaMutante.exe ../CREDITOS.md
```
El zip pesa unos 140 MB y **GitHub no acepta archivos de más de 100 MB** en el repositorio; se puede adjuntar en *Releases*.

### Cambiar animaciones
```bash
bash modelos/fuente/animar/todo.sh modelos/fuente/partida   # escribe modelos/*.glb
bash modelos/fuente/taller.sh                                # versiones ligeras
PY=<python con bpy> bash modelos/fuente/pruebas/blender/retrata.sh j "jaguar attack:8,run:8 90 2.4 0.5"
```
Siempre se parte de `partida/`, nunca de un `.glb` ya animado. Comprobado: jaguar, venado, carpincho, caimán y cazador salen idénticos a los del juego.

### Publicar una versión
1. Subir el número en `project.godot`, `scripts/menu.gd` e `index.html`.
2. `todas.sh`, exportar la web y `navegador.sh ios`.
3. Guardar en Git **incluyendo `jugar/`** y subir a `main`. GitHub Pages publica solo en 1 o 2 minutos.
4. Comprobar que lo publicado es lo nuevo: `curl -s "<dirección>/jugar/index.pck?v=<commit>" | cmp - jugar/index.pck`

Hoy se publica en https://angelian128.github.io/canon-rojo/selva/ desde la rama `main` de `angelian128/canon-rojo`.

---

## 6. Errores resueltos

| Qué pasaba | Causa | Solución |
|---|---|---|
| "Cerrar" y la venda no respondían en iPhone | En iOS cada toque trae un número nuevo; el ratón que Godot imita se atoraba tras cerrar un menú | Los menús leen `InputEventScreenTouch` y `emulate_mouse_from_touch=false`. **No volver a activarlo.** Probar con `navegador.sh ios`, no con toques comunes |
| No se podía hacer la venda | La fogata gastaba la fibra y nada lo decía | Fibra junto al fuego, rombo que guía, botón iluminado y texto "Te falta" |
| Tirones en el celular | 14 efectos se preparaban a media partida | `calentar.gd` los dibuja durante la carga. **Todo efecto nuevo debe agregarse ahí** |
| Lentitud en el celular | Demasiadas órdenes de dibujo | Perfil propio: de 552 a 229 estando quieto (medido en navegador simulado) |
| Pasto muy pesado en PC | Un solo bloque que nunca se recortaba | Cuadros con versión ligera de lejos: 47 a 49 % menos triángulos visibles |
| Codo como manguera | Piel mal repartida entre huesos | `personajes/codo.py` |
| El cazador nadaba con los pies por delante | Animación heredada al revés | `animar/cazador.py` |
| Ataques tiesos | Se conservaban animaciones de la 0.2 | Rehechas en `animar/` |
| Grietas en la piel al doblarse | Al exportar solo caben 4 huesos por punto y se perdía el quinto | `animar/piel.py` junta huesos y reparte el quinto |
| Muertos hundidos 30 cm | La caída no miraba el piso | `apoya()` en `huesos.py`; `mide.py` lo mide |
| Animales quietos hundidos en laderas | Se quedaban horizontales | `_pegar_suelo(1.0)` en `mirar()` y `preparar()` |
| Manchas negras en la cara | Se veían caras interiores de la cabeza | Dejar de dibujar las caras de atrás en la cabeza |
| El juego se caía en una escena | `historia.gd` usaba un animal ya borrado | Comprobar `is_instance_valid` |
| Hojas blancas a contraluz | Brillo del material | `hojas.gdshader` |
| Dormir perseguido, agua morada sin daño, curarse gastaba la hierba del antídoto, ponerse de pie al apuntar agachado | Incongruencias | Corregidas en la 0.6 |

**Lecciones:** mirar las imágenes, no solo los números. Una prueba que pasa no sirve si no imita el aparato real. No dar algo por arreglado en iPhone hasta que lo confirme quien juega.

---

## 7. Mudarlo a otro repositorio

### Qué cambia
Casi nada: el juego usa rutas relativas. **Comprobado:** se copió `selva/` a una carpeta limpia con otro nombre y ahí funcionaron las seis pruebas, la exportación de celular y Windows y las pruebas de navegador.

1. **Pasar los archivos.** El contenido de `selva/` debe quedar en la **raíz** del repositorio nuevo. Conservando el historial:
   ```bash
   git clone https://github.com/angelian128/canon-rojo && cd canon-rojo
   git subtree split --prefix=selva -b solo-selva
   git push https://github.com/angelian128/<repo-nuevo> solo-selva:main
   ```
2. **Agregar un archivo vacío `.nojekyll`** en la raíz (hoy está en la de Cañón Rojo, no en `selva/`).
3. **Activar Pages:** Settings → Pages → Deploy from a branch → `main` → `/ (root)`. En una cuenta gratis el repositorio debe ser público.
4. **Dirección nueva:** `https://angelian128.github.io/<repo-nuevo>/`. Cambiarla en `PLAN.md` (línea 4) y en este documento. No está escrita en ningún otro lado del juego.
5. **`sonidos_canon.mjs`** es lo único que necesita Cañón Rojo, y solo para volver a sacar los sonidos: los `.mp3` ya están aquí.
6. No borrar `selva/` del repositorio viejo hasta que la nueva dirección funcione y la partida aparezca.

**No cambiar `config/name="Selva Mutante"`** en `project.godot`: la partida se guarda en una carpeta con ese nombre.

### ¿Se pierde la partida?
La partida vive en el aparato, no en GitHub (`user://partida.json` y `config.json`).

| Dónde se juega | ¿Se conserva? |
|---|---|
| Navegador, nueva dirección en `angelian128.github.io` | **Sí.** El navegador guarda por sitio, no por carpeta. Comprobado en Chromium: aparece "Continuar" |
| Navegador, otra cuenta de GitHub o dominio propio | **No.** Comprobado |
| **iPhone, icono en la pantalla de inicio** | **Probablemente no.** El icono viejo abre la dirección vieja, y iOS le da a cada icono su propio espacio, aparte de Safari. No se probó en un iPhone |
| PC | Sí, mientras no cambie el nombre del juego. Está en `%APPDATA%\Godot\app_userdata\Selva Mutante\` |

El juego **no tiene** exportar ni importar partida. Si no quiere arriesgarla, lo más seguro es terminar en el icono viejo o agregar esa opción **antes** de mudarse y publicarla en la dirección vieja. Safari también puede borrar datos de sitios que no se abren en varios días.

### Un beneficio
Cañón Rojo instala un programa (`sw.js`) que guarda copias de todo lo que hay bajo `/canon-rojo/`, incluida la selva. Si la red tarda más de 6 segundos, entrega la copia vieja: es una causa probable de "sigo viendo la versión anterior". En un repositorio aparte eso ya no ocurre.

---

## 8. Origen y licencias

| Qué | De dónde salió | Licencia |
|---|---|---|
| Motor | Godot 4.8 | MIT |
| Cazador, venado, carpincho, jaguar, caimán, sus mutantes y el Primero | Diseños originales pintados con Nano Banana Pro (Google) desde Higgsfield; forma base con SAM 3D (Meta); limpieza, pintura y esqueleto en Blender | Originales del proyecto. **Antes de vender, revisar los términos de Higgsfield, Google y la licencia de SAM 3D**: no se revisaron |
| Cierva, tapir, pecarí, pantera, ocelote, ciervo y tapir mutantes, Corona | Variantes de los anteriores (`variantes.py`, `taller.gd`) | Igual que arriba |
| Animaciones | Animales y nado: por código (`animar/`). Resto del cazador: hechas en la 0.2 con Bob, más `arquero.gd` | Propias |
| `props.glb` (armas, bote, campamento, estación, nidos) | `props.pipe` con Bob | Propio; Bob es MIT |
| `fauna.glb` | `fauna.py` | Propio |
| Árboles, palmas, pasto, cielo, agua | Por código | Propio |
| Plantas y rocas: `fern_02`, `pachira_aquatica_01`, `anthurium_botany_01`, `calathea_orbifolia_01`, `shrub_04`, `weed_plant_02`, `nettle_plant`, `grass_medium_01`, `rock_moss_set_01` y `02`, `dead_tree_trunk_02` | Poly Haven, aligeradas | CC0 |
| `texturas/corteza` / `palma` / `hojas` / `pasto` | Poly Haven: `bark_brown_02` / `palm_bark` / `forest_leaves_03` / `forrest_ground_01` | CC0 |
| `texturas/barro` / `roca` / `arena` | Poly Haven: `brown_mud_leaves_01` / `mossy_rock` / `coast_sand_01` | CC0 |
| `texturas/racimos`, `fronda` | `hojas.py`, con hojas de Poly Haven (`island_tree_01`) | CC0 |
| `texturas/lejos` | Fotos de los árboles del juego (`fotos_arbol.gd`) | Propio |
| `ui/fondo_menu`, `fondo_arbol`, `roca` e iconos de la app | Escena propia en Blender (`bocetos/escena.py`) con recursos de Poly Haven | Propio, sobre CC0 |
| Logo, pinceles, líneas, `botones.svg` | `bocetos/piezas.py`, `ui.py`, `botones.py` | Propio |
| `ui/iconos/*.svg` | game-icons.net (Delapouite, Lorc y colaboradores), recoloreados | **CC BY 3.0: el crédito es obligatorio** |
| Cinzel, Rajdhani, Barlow | Google Fonts / Fontsource | OFL. **Pendiente:** incluir el texto de la licencia junto a los `.ttf` |
| `capturas/`, `v07_*.jpg` | Fotos del juego | Propio |
| `gemini_*.jpg` | Hechas con Gemini por quien pidió el juego | Solo referencia; no van en el juego |

### Sonidos
- **Por código (`ambiente.py`):** agua, alas, aviso, caiman, chapoteo, grunido, guacamaya, instinto, mono, perfecta, radio, rana, rugido, selva_dia, selva_noche, tensa, tucan.
- **Música** (`musica_*.mp3`) **y frases** (`f_*.mp3`): compuestas para Cañón Rojo con instrumentos de [FreePats](https://freepats.zenvoid.org/) (CC0).
- **Los demás efectos** (pasos, arco, flechas, machete, cristal, fuego, lluvia, viento, truenos, grillos, menús): recortados de Cañón Rojo, que mezcla grabaciones **CC0** de [OpenGameArt](https://opengameart.org/): "100 CC0 SFX", "100 CC0 SFX #2", "80 CC0 creature SFX", "80 CC0 RPG SFX", "100 CC0 metal and wood SFX" y "40 CC0 water/splash/slime SFX" de rubberduck; "50 RPG sound effects" de Kenney; y "Wind", "Crickets Ambient Noise", "Fire Crackling", "Rain (loopable)" y "Wolf monster sound". `corazon.mp3` está hecho por código.

La receta exacta de cada efecto está en `arte/efectos.py` y la música en `arte/musica.py`, ambos en el repositorio de Cañón Rojo.

---

## 9. Lo que no se subió

| Qué | Por qué | Cómo recuperarlo |
|---|---|---|
| `SelvaMutante-Windows.zip` | Pesa 140 MB; GitHub permite 100 | Se exporta con la sección 5 |
| Capturas de Horizon Forbidden West y Valhalla usadas como guía de menús | Son de sus dueños y el repositorio es público | https://interfaceingame.com/games/horizon-forbidden-west/ y https://interfaceingame.com/games/assassins-creed-valhalla/ |
| Cuatro videos enviados | Son de otros creadores | Trataban de: diez repositorios gratis para juegos (Jolt, Terrain3D, Recast, meshoptimizer...), Control Rig de Unreal, trucos de textura y animación, y mapas de normales en árboles |
| Originales de Poly Haven | Pesados y públicos | `bocetos/get.py` y `plantas/veg.py` los descargan |
| Láminas en PNG | Se guardaron en JPG del mismo tamaño | Los scripts de `personajes/` piden `.png`: basta convertirlas |
| Archivos intermedios de personajes (`m_*.npz`) | Se generan solos | `personajes/malla.py` |
| Godot, Blender y Bob | Programas | Sección 5; Bob: https://github.com/Bndrwe/bob |

Los scripts de `personajes/`, `plantas/`, `fauna.py` y `bocetos/` se corrigieron de rutas pero **no se volvieron a ejecutar completos** desde la carpeta nueva. Las pruebas, las exportaciones, `animar/`, `retrata.sh` `taller.sh` y `sonidos_canon.mjs` sí se ejecutaron.
