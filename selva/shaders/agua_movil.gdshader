shader_type spatial;
render_mode cull_disabled, shadows_disabled;
// Agua para celular: la profundidad sale del mapa de alturas y el reflejo del cielo es un color
uniform sampler2D alturas : filter_linear, repeat_disable;
uniform sampler2D olas : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform vec3 mancha = vec3(230.0, 170.0, 250.0);
uniform float dia = 1.0;
uniform vec3 cielo : source_color = vec3(0.55, 0.68, 0.78);
varying vec3 w;
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec3 a = texture(olas, w.xz * 0.055 + TIME * vec2(0.022, 0.014)).rgb; vec3 b = texture(olas, w.xz * 0.019 - TIME * vec2(0.008, 0.013)).rgb;
	vec3 m = mix(a, b, 0.5); NORMAL_MAP = m; NORMAL_MAP_DEPTH = 0.8;
	float d = -texture(alturas, (w.xz + 512.0) / 1024.0 * (512.0 / 513.0) + 0.5 / 513.0).r;
	float c = 1.0 - smoothstep(mancha.z * 0.62, mancha.z, distance(w.xz, mancha.xy));
	vec3 hondo = mix(vec3(0.016, 0.060, 0.040), vec3(0.10, 0.025, 0.16), c) * (0.12 + 0.88 * dia);
	float esp = texture(ruido, w.xz * 0.23 + TIME * 0.03).r; float orilla = (1.0 - smoothstep(0.0, 0.35, d)) * smoothstep(0.42, 0.6, esp);
	vec3 v = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); float fr = 0.04 + 0.96 * pow(1.0 - clamp(v.y + (m.x - 0.5) * 0.35, 0.0, 1.0), 4.0);
	ALBEDO = mix(hondo, vec3(0.75) * dia, orilla * 0.55);
	float brillo = c * smoothstep(0.52, 0.72, texture(ruido, w.xz * 0.05 + TIME * vec2(0.012, -0.009)).r);
	EMISSION = cielo * fr * 0.8 + vec3(0.42, 0.08, 0.75) * brillo * 0.55;
	ALPHA = clamp(1.0 - exp(-max(d, 0.0) * mix(1.1, 1.8, c)) + fr * 0.6 + orilla * 0.5, 0.0, 1.0);
	ROUGHNESS = 0.12; SPECULAR = 0.3;
}
