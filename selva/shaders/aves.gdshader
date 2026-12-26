shader_type spatial;
render_mode cull_disabled, shadows_disabled;
// Bandadas de guacamayas que cruzan el valle; todo el vuelo se calcula aquí
varying vec3 c;
void vertex() {
	float id = float(INSTANCE_ID); float g = floor(id / 7.0); float k = mod(id, 7.0);
	float t = TIME * (0.055 + 0.012 * mod(g, 3.0)) + g * 1.7 - k * 0.012 * (1.0 + mod(k, 2.0));
	float r = 70.0 + 45.0 * mod(g, 4.0) + (mod(k, 2.0) * 2.0 - 1.0) * k * 0.9;
	vec3 ce = vec3(sin(g * 2.1) * 190.0, 38.0 + 7.0 * mod(g, 3.0) + sin(t * 5.0 + k) * 2.0, cos(g * 3.3) * 190.0);
	vec3 p = ce + vec3(cos(t) * r, 0.0, sin(t * 1.0) * r);
	vec3 f = normalize(vec3(-sin(t), 0.0, cos(t))); vec3 l = vec3(f.z, 0.0, -f.x);
	float al = sin(TIME * (9.0 + mod(k, 3.0)) + k * 1.9) * smoothstep(-0.5, 0.2, sin(TIME * 0.7 + id));
	vec3 v = VERTEX * 1.5; v.y += abs(VERTEX.x) * al * 1.1;
	VERTEX = p + l * v.x + vec3(0.0, v.y, 0.0) + f * v.z;
	NORMAL = vec3(0.0, 1.0, 0.0);
	c = mix(vec3(0.62, 0.03, 0.02), mix(vec3(0.75, 0.42, 0.02), vec3(0.02, 0.12, 0.5), step(0.42, abs(UV.x))), step(0.2, abs(UV.x)));
	if (mod(g, 2.0) > 0.5) { c = mix(vec3(0.02, 0.16, 0.45), vec3(0.65, 0.42, 0.03), step(0.3, abs(UV.x))); }
}
void fragment() { ALBEDO = c; ROUGHNESS = 0.8; }
