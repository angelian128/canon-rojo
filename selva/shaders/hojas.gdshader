shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap;
uniform sampler2D tex : source_color, repeat_disable, filter_linear_mipmap_anisotropic;
uniform sampler2D relieve : hint_normal, repeat_disable, filter_linear_mipmap;
uniform float con_relieve = 0.0; // 1 = la planta trae su mapa de nervaduras
global uniform float lluvia;
uniform vec4 tinte : source_color = vec4(1.0);
uniform float viento = 1.0;
uniform float luz = 0.0;
uniform float copa = 0.0; // 1 = la normal ya viene orientada hacia afuera de la copa
varying float v; varying float cont;
uniform vec3 mancha = vec3(230.0, 170.0, 250.0);
void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v = fract(sin(dot(o.xz, vec2(12.98, 78.23))) * 43758.5);
	cont = 1.0 - smoothstep(mancha.z * 0.55, mancha.z * 0.95, distance(o.xz, mancha.xy) + v * 40.0);
	float h = clamp((w.y - o.y) * 0.22, 0.0, 2.2) * viento;
	float r = sin(TIME * 1.2 + o.x * 0.15 + o.z * 0.11) + 0.4 * sin(TIME * 3.1 + w.x * 1.7 + w.z * 1.3);
	VERTEX += (vec4(r * 0.055 * h, 0.0, r * 0.035 * h, 0.0) * MODEL_MATRIX).xyz / max(dot(MODEL_MATRIX[1], MODEL_MATRIX[1]), 0.01);
}
void fragment() {
	vec4 t = texture(tex, UV);
	// lo que queda pegado a la cámara se deshace para no tapar la vista
	float dc = smoothstep(0.7, 2.1, -VERTEX.z); if (dc < 1.0 && fract(sin(dot(floor(FRAGCOORD.xy), vec2(12.98, 78.23))) * 43758.5) > dc * 1.35 - 0.35) { discard; }
	ALPHA = t.a; ALPHA_SCISSOR_THRESHOLD = 0.42;
	vec3 c = t.rgb * tinte.rgb * mix(vec3(0.82, 0.9, 0.7), vec3(1.12, 1.05, 0.95), v) * mix(1.0, COLOR.r, copa);
	c = mix(c, vec3(dot(c, vec3(0.45))) * vec3(1.25, 0.45, 1.75), cont * 0.5);
	ALBEDO = c;
	if (copa > 0.5) { NORMAL = FRONT_FACING ? NORMAL : -NORMAL; }
	if (con_relieve > 0.5) { NORMAL_MAP = texture(relieve, UV).rgb; NORMAL_MAP_DEPTH = 1.1; }
	ROUGHNESS = mix(0.6, 0.28, lluvia); SPECULAR = mix(0.13, 0.35, lluvia); // seco: sin destello blanco a contraluz
	// la luz atraviesa la hoja y sale más amarilla
	BACKLIGHT = c * vec3(1.25, 1.2, 0.45); AO = mix(1.0, smoothstep(0.1, 0.85, COLOR.r), copa * 0.8); AO_LIGHT_AFFECT = 0.2;
	EMISSION = c * luz * vec3(0.8, 0.3, 1.4) + c * cont * vec3(0.10, 0.0, 0.22);
}
