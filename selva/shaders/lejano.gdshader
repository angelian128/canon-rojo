shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap;
// Árbol lejano: una foto que siempre mira a la cámara y trae su relieve, así el sol lo ilumina como si tuviera hojas
uniform sampler2D tex : source_color, repeat_disable, filter_linear_mipmap;
uniform sampler2D relieve : repeat_disable, filter_linear_mipmap;
uniform vec3 ojo;
uniform float cerca = 150.0;
uniform vec3 mancha = vec3(230.0, 170.0, 250.0);
varying float v; varying float cont; varying flat vec3 der; varying flat vec3 fr;
void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz; vec3 e = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), 1.0);
	v = fract(sin(dot(o.xz, vec2(12.98, 78.23))) * 43758.5);
	cont = 1.0 - smoothstep(mancha.z * 0.55, mancha.z * 0.95, distance(o.xz, mancha.xy) + v * 40.0);
	vec2 d = ojo.xz - o.xz; float dist = length(d); fr = normalize(vec3(d.x, 0.0, d.y) + vec3(0.001)); der = vec3(fr.z, 0.0, -fr.x);
	vec3 w = o + der * VERTEX.x * e.x + vec3(0.0, (VERTEX.y - 0.04) * e.y, 0.0);
	if (dist < cerca) { w = vec3(o.x, -300.0, o.z); }
	VERTEX = w; float n = floor(INSTANCE_CUSTOM.x + 0.5); UV = (vec2(mod(n, 4.0), floor(n / 4.0)) + clamp(UV, 0.004, 0.996)) * 0.25;
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(w, 1.0);
	VERTEX = (inverse(MODEL_MATRIX) * vec4(w, 1.0)).xyz;
}
void fragment() {
	vec4 t = texture(tex, UV); ALPHA = t.a; ALPHA_SCISSOR_THRESHOLD = 0.4;
	vec3 n = texture(relieve, UV).rgb * 2.0 - 1.0;
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(der * n.x + vec3(0.0, 1.0, 0.0) * n.y + fr * n.z), 0.0)).xyz);
	vec3 c = t.rgb * mix(vec3(0.82, 0.9, 0.7), vec3(1.12, 1.05, 0.95), v);
	c = mix(c, vec3(dot(c, vec3(0.45))) * vec3(1.25, 0.45, 1.75), cont * 0.5);
	ALBEDO = c; ROUGHNESS = 0.8; SPECULAR = 0.15; BACKLIGHT = c * vec3(1.0, 0.96, 0.4); EMISSION = c * cont * vec3(0.10, 0.0, 0.22);
}
