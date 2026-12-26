# Plan de Selva Mutante

## Cómo jugarlo
**En tu PC:** descarga el archivo de Windows, descomprímelo y abre `SelvaMutante.exe`. **Con Godot 4.8:** abre la carpeta `selva/` y presiona F5.

## Qué ya está hecho (versión 0.3)
- Valle de 1 km × 1 km con ríos, cuatro lagos, riscos, selva densa, día y noche, lluvia y zona contaminada.
- Personajes nuevos: cazador, animales y mutantes rediseñados, con textura pintada, relieve, metal y brillo.
- Cazador: camina, corre, salta, se agacha, esquiva, nada, arco, machete y trampas.
- Siete animales: venado, carpincho, jaguar, caimán y sus mutantes, más el Primero (jefe final).
- Historia de cuatro capítulos con dos finales, 8 notas y 3 nidos.
- 20 habilidades en 4 caminos, inventario, fabricación, mapa con viaje rápido, bestiario, seis campamentos y guardado automático.
- Panel principal y configuración con el estilo de los bocetos.

## Qué falta
- Probarlo en tu PC: aquí no hay tarjeta de video, así que **no sé a cuántos cuadros corre**.
- Cascadas, cuevas, botes que se usen, peces, aves, monos y serpiente gigante.
- Escalar, lanza y rifle. Encargos secundarios. Voces.
- Nombre del cazador y nombre final del juego.

---
El plan original:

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
