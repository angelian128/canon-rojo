shader_type spatial;
// Animales lejanos: la animación viene guardada en una imagen (cada fila un cuadro, cada columna un vértice)
uniform sampler2D anim : filter_nearest, repeat_disable;
uniform sampler2D color : source_color, filter_linear_mipmap;
uniform sampler2D dato : hint_default_black, filter_linear_mipmap;
uniform float fuerza = 0.0;
varying float br;
void vertex() {
	// INSTANCE_CUSTOM: primera fila, cuadros, ciclos por segundo, fase
	int col = int(UV2.x * float(textureSize(anim, 0).x)); float q = fract(TIME * INSTANCE_CUSTOM.z + INSTANCE_CUSTOM.w) * INSTANCE_CUSTOM.y; float a = floor(q); float b = mod(a + 1.0, INSTANCE_CUSTOM.y);
	VERTEX = mix(texelFetch(anim, ivec2(col, int(INSTANCE_CUSTOM.x + a)), 0).xyz, texelFetch(anim, ivec2(col, int(INSTANCE_CUSTOM.x + b)), 0).xyz, q - a);
}
void fragment() { vec3 c = texture(color, UV).rgb; ALBEDO = c; ROUGHNESS = 0.9; EMISSION = c * 0.05 + vec3(0.45, 0.12, 1.0) * texture(dato, UV).r * fuerza; }
