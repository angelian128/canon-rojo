---
name: graficos-juegos
description: Mejora gráficos, iluminación, materiales, agua, atmósfera, efectos y sensación de juego en videojuegos 2D o 3D. Usar cuando el usuario pida que su juego se vea más realista, más bonito, "de película" o que los golpes y movimientos se sientan mejor, o mencione técnicas como normal mapping, ambient occlusion, bloom o screen shake.
---

# Gráficos para juegos

## Antes de tocar nada
1. Averigua el motor o librería, si es 2D o 3D y en qué aparato se juega. Míralo en el proyecto; pregunta solo lo que no puedas ver.
2. Acuerda el estilo: realista, caricatura, pixel art u otro. No impongas realismo.
3. Toma una captura del estado actual y anota los cuadros por segundo.

## Cómo trabajar
- Aplica una o dos técnicas a la vez, en este orden: luz y sombras, materiales, agua y atmósfera, efectos, acabado final.
- Para cada una, di en una frase qué cambia a la vista y cuánto puede costar en rendimiento.
- Usa lo que el motor ya trae antes de escribir shaders propios.
- Deja cada efecto con una forma sencilla de apagarlo o bajar su calidad.
- Muestra capturas de antes y después desde la misma cámara. Si no puedes ejecutar el juego, dilo.

## Catálogo
| Objetivo | Técnicas |
|---|---|
| Terreno y variedad | procedural noise, decals |
| Relieve y materiales | PBR, normal mapping, roughness map, displacement mapping, wet surface shader |
| Luz y sombra | ambient occlusion, soft directional shadows, global illumination, HDRI lighting, subsurface scattering, fresnel rim light |
| Agua | planar reflection, water caustics |
| Atmósfera | volumetric fog, god rays, atmospheric perspective, particle system, wind sway |
| Acabado | emissive bloom, ACES filmic tone mapping, color grading (LUT), vignette, depth of field |
| Sensación de juego | screen shake, hit stop, squash and stretch, easing, camera lag |
| Profundidad en 2D | parallax scrolling, normal maps en sprites, sombras falsas |

## Límites
- En celular, cuidado con reflejos, niebla volumétrica, depth of field y bloom: mide antes y después.
- En 2D, muchas técnicas 3D se imitan (sombra pintada, degradado como niebla) o se hornean en las imágenes.
- Para screen shake y destellos, ofrece una opción para reducirlos.
