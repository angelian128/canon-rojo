# Plan de Selva Mutante

## Cómo jugarlo
- **En el celular o en cualquier navegador:** https://angelian128.github.io/canon-rojo/selva/jugar/ (acostado, con los botones de la pantalla).
- **En tu PC:** descarga el archivo de Windows, descomprímelo y abre `SelvaMutante.exe`. También puedes abrir la carpeta `selva/` con Godot 4.8 y presionar F5.

## ¿Ya es profesional?
Ya es un juego jugable de principio a fin, pero no es un juego comercial terminado. Se siente como una **demo sólida**: tiene mundo, historia, combate, progreso y animales con vida propia. Lo que lo separa de uno profesional es sobre todo cantidad de contenido, voces, animaciones capturadas de personas reales y muchas horas de gente probándolo.

## Qué debe tener un juego así, comparado con el nuestro
De lo más urgente a lo menos urgente dentro de cada grupo.

### 1. Que se pueda jugar (crítico)
| Qué necesita | Cómo está |
|---|---|
| Jugarse desde el celular | **Listo en 0.4.** Falta probarlo en un iPhone de verdad |
| Correr fluido | **Mejorado en 0.5:** pasto en cuadros, perfil del celular, efectos listos desde la carga y contador en Ajustes. Falta el número real de tu PC y de tu iPhone |
| Guardar solo | Listo |
| Que otra gente lo pruebe y diga dónde se aburre o se atora | **Falta** |

### 2. Que enganche (crítico)
| Qué necesita | Cómo está |
|---|---|
| Un ciclo claro: explorar, cazar, fabricar, atreverse con algo más difícil | **Listo en 0.4:** equipo que se fabrica y premios por explorar |
| Golpes que se sientan | **Listo en 0.4:** pausa al acertar, números de daño, arco que se tensa, remate con machete |
| Enemigos que avisan antes de pegar | **Listo en 0.4:** destello rojo y sonido. Esquivar justo a tiempo frena el tiempo |
| Más de una forma de ganar cada pelea | A medias: coraza que se rompe, trampas y sigilo. Faltan armas |
| Variedad de jefes | **Falta:** hay un jefe y tres leyendas |

### 3. Historia y misiones (crítico)
| Qué necesita | Cómo está |
|---|---|
| Un motivo personal | **Listo en 0.4:** tu hermana Nela está enferma por el río |
| Alguien con quien hablar | **Listo en 0.4:** Inés, por la radio |
| Un final que cueste decidir | **Listo en 0.4:** hay una sola dosis |
| Misiones secundarias con historia | **Listo en 0.4:** seis encargos |
| Voces | **Falta** |
| Personajes que se vean en persona | **Falta** |

### 4. Mundo vivo (muy importante)
| Qué necesita | Cómo está |
|---|---|
| Muchos animales | **Listo en 0.4:** más de 300 grandes, más aves, monos, peces y mariposas |
| Animales que viven sin ti | **Listo en 0.4:** manadas que bajan a beber, depredadores que cazan, zopilotes |
| Lugares sorpresa | A medias: antenas, trampas, barriles y el rastro de Tomás. Faltan cuevas, ruinas y cascadas |
| Zonas que se sientan distintas | **Falta:** pantano y selva alta |

### 5. Gráficos (importante)
| Qué necesita | Cómo está |
|---|---|
| Luz que rebota, color de cine, hojas que dejan pasar el sol | **Listo en 0.4** en PC |
| Suelo, corteza y pasto creíbles | **Mejorado en 0.5:** hojarasca, corteza con musgo, helechos en grupos |
| Lluvia que moja y deja charcos | **Listo en 0.4** |
| Árboles y animales lejanos baratos | **Listo en 0.4** |
| Pies que pisan bien el terreno y cabezas que miran | **Listo en 0.4** (los pies, solo en PC) |
| Animaciones de personas y animales reales | **Falta.** Es lo que más se nota |

### 6. Después
Escalar, montar un animal, bote que se use, lanza, pesca, fotos, más islas o valles, control de vibración, otros idiomas y tienda para publicarlo.

## Lo siguiente que haría
1. Que lo juegues 20 minutos en el celular y me digas dónde te atoraste o te aburriste.
2. Medir la velocidad en tu PC.
3. Dos jefes nuevos con su propia zona: pantano y cueva.
4. Mejores animaciones del cazador al correr, trepar y golpear.
5. Voces para Nela, Inés y el cazador.

---
## El plan original

Todo lo de aquí es una **propuesta**. Cámbialo, quita o agrega lo que quieras antes de programar.

## La idea
Mundo abierto para PC en una selva con ríos y lagos, con animales normales y mutantes. Tercera persona, exploración, supervivencia y combate. Estilo visual inspirado en Horizon. Solo mundo abierto para un jugador. Todo con herramientas y recursos gratis.

**Equipo de destino:** Ryzen 7, RTX 5060, 32 GB de RAM. **Meta:** 1080p a 60 cuadros por segundo.
**Motor:** Godot 4, gratis.

## Grupos de trabajo

### 1. Historia y diseño
**Propuesta de historia:**
- Eres un cazador. En tu tierra corre el rumor de un animal que nadie ha podido identificar, y decides ir a buscarlo.
- Las huellas te llevan muy lejos de casa, a un valle de selva aislado que casi no sale en los mapas.
- Al llegar pierdes tu bote y no puedes regresar. Para salir tienes que cruzar todo el valle.
- Allí descubres que varios ríos están contaminados y que los animales que beben de ellos mutan.
- El animal extraño que seguías fue el primero en mutar. Te observa desde el principio y aparece varias veces antes de que puedas enfrentarlo.
- Al final decides: cazarlo, o usarlo para detener la contaminación y dejarlo vivir.

El ciclo del juego: explorar, rastrear, cazar, fabricar mejores armas y llegar a zonas más peligrosas.

### 2. Mundo
| Zona | Qué tiene | Peligro |
|---|---|---|
| Campamento y orilla | Refugio, fabricación, primeras misiones | Bajo |
| Selva densa | Árboles altos, ruinas, cuevas | Medio |
| Lagos y pantano | Niebla, botes, caimanes | Medio alto |
| Río y cascadas | Corriente, puentes rotos | Alto |
| Zona contaminada | Laboratorio y jefe final | Muy alto |

Además: día y noche, lluvia y niebla. Tamaño inicial: 1 km por 1 km; crece cuando eso ya sea divertido.

### 3. Personaje
Caminar, correr, saltar, nadar, agacharse, trepar. Vida, energía, hambre (opcional) e inventario.

### 4. Animales y mutantes
| Normales | Mutantes |
|---|---|
| Venado, capibara, mono, guacamaya, peces | Jaguar, caimán, serpiente gigante, simios en manada, jefe Alfa |

Comportamientos: huir, andar en grupo, cazar, emboscar, defender su territorio y cambiar de noche.

### 5. Combate y supervivencia
Rastreo de huellas. Arco, lanza, machete, trampas y un rifle con pocas balas. Sigilo en la vegetación. Fabricar flechas y vendas con lo recogido. Al caer, vuelves al último campamento.

**Rama de habilidades** (bocetos en `bocetos/`): una pantalla de cuatro caminos pintados y, al abrirlos, una constelación con una huella en el centro.

| Camino | Mejora |
|---|---|
| Rastreador | Huellas, sigilo, ver puntos débiles |
| Arquero | Arco, puntería, flechas especiales |
| Superviviente | Vida, lanza, trampas, curación |
| Mutación (oculto) | Poderes que se descubren en los ríos contaminados, con un costo |

Se ganan puntos al subir de nivel y al explorar. Cada camino termina en una habilidad especial y se pueden reasignar los puntos.

### 6. Misiones
Una línea principal de 5 capítulos, encargos secundarios, nidos mutantes que destruir y notas escondidas. Guardado automático.

### 7. Arte y animación
La meta es un estilo **inspirado en Horizon**: paisaje semirrealista, vegetación densa, buena luz y atardeceres. No tendrá el nivel de detalle de Horizon, que lo hizo un estudio grande durante años.

Todo gratis:
- Plantas, rocas, texturas y cielos: [Poly Haven](https://polyhaven.com) y [ambientCG](https://ambientcg.com), de dominio público.
- Cuerpo del cazador: MakeHuman. Animaciones: Mixamo (gratis con cuenta de Adobe).
- Modelado y arreglos: Blender, que se puede usar desde la nube. Bob se descarta por ahora: es muy nuevo y no lo hemos comprobado.
- Terreno: Terrain3D, de GitHub.

**Riesgo principal:** casi no hay animales realistas, animados y gratis. Habrá que adaptar modelos o hacerlos, y los mutantes se pueden crear modificando animales normales.

De cada recurso de GitHub u otra página se revisa la licencia antes de usarlo.

### 8. Sonido
Ambiente de selva de día y de noche, agua, animales, pasos, combate y música.

### 9. Interfaz y controles
Menú principal con paisaje al atardecer; pestañas de mapa, inventario, habilidades, misiones, bestiario y configuración (ver `bocetos/`). Brújula en pantalla, teclado con ratón y control.

### 10. Pruebas y rendimiento
Yo reviso que arranque y no dé errores. Tú lo juegas en tu PC y me dices qué se siente mal y a cuántos cuadros corre.

## Etapas
Cada etapa termina con algo que puedes jugar. No pasamos a la siguiente hasta que te guste.

| Etapa | Contenido | Lista cuando |
|---|---|---|
| 0. Plan | Este documento | Lo apruebas |
| 1. Moverse | Valle con río y lago, personaje y cámara | Da gusto recorrerlo |
| 2. Vida | Animales normales y dos mutantes | Reaccionan de forma creíble |
| 3. Combate | Machete, arco, vida y daño | Una pelea se siente bien |
| 4. Supervivencia | Recursos, fabricación, inventario, campamento | Hay razones para explorar |
| 5. Historia | Misiones, personajes, guardado | Se juega el capítulo 1 completo |
| 6. Arte y sonido | Modelos finales, animaciones, música | Ya no parece prototipo |
| 7. Mundo completo | Las 5 zonas y el jefe | Se puede terminar |

## Ya decidido
Protagonista cazador, mundo abierto de selva con mutantes y ríos contaminados, estilo tipo Horizon y todo gratis.

## Falta decidir
- Si te gusta la historia propuesta.
- Nombre del cazador y del juego.
