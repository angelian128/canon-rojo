# Plan del juego de selva (borrador para revisar)

Todo lo de aquí es una **propuesta**. Cámbialo, quita o agrega lo que quieras antes de programar.

## La idea
Mundo abierto para PC en una selva con ríos y lagos, con animales normales y mutantes. Tercera persona, exploración, supervivencia y combate.

**Equipo de destino:** Ryzen 7, RTX 5060, 32 GB de RAM. **Meta:** 1080p a 60 cuadros por segundo.
**Motor:** Godot 4, gratis.

## Grupos de trabajo

### 1. Historia y diseño
- Quién es el protagonista y por qué está en la selva.
- Qué causó las mutaciones.
- El ciclo del juego: explorar, conseguir recursos, fabricar, cazar mutantes, abrir zonas nuevas.
- Propuesta de historia: eres guardabosques. Tu equipo desapareció cerca de un laboratorio abandonado que contaminó el río.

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
Machete, arco, lanza y un arma de fuego escasa. Sigilo en la vegetación. Fabricar flechas y vendas con lo recogido. Al caer, vuelves al último campamento.

### 6. Misiones
Una línea principal de 5 capítulos, encargos secundarios, nidos mutantes que destruir y notas escondidas. Guardado automático.

### 7. Arte y animación
Personaje, animales, plantas, rocas, ruinas y efectos. Es **lo más difícil**. Opciones:
- Modelos gratis de dominio público (Quaternius, Kenney, Poly Haven): sin costo, pero la variedad es limitada.
- Modelos generados con IA: a la medida, pero gastan créditos y suelen necesitar arreglos.
- Modelos comprados: mejor calidad, con costo.

### 8. Sonido
Ambiente de selva de día y de noche, agua, animales, pasos, combate y música.

### 9. Interfaz y controles
Menú, mapa, brújula, inventario, ajustes de gráficos, teclado con ratón y control.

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

## Lo que necesito que decidas
1. ¿Te gusta la historia propuesta o tienes otra idea?
2. ¿Estilo visual? Realista (más difícil de lograr) o estilizado, con colores vivos (se ve bien con menos trabajo). Recomiendo estilizado.
3. ¿Quieres gastar dinero en arte, o empezamos solo con recursos gratis?

Falta ponerle nombre al juego.
