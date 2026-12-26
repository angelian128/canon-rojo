shader_type spatial;
render_mode cull_disabled, shadows_disabled;
// Bandadas que cruzan el valle; todo el vuelo se calcula aquí. giro: 0 cruzan, 1 dan vueltas sobre un punto (zopilotes)
uniform float por = 7.0; uniform float tam = 1.0; uniform vec3 tinte = vec3(1.0); uniform float bajo = 38.0; uniform float semilla = 0.0; uniform float vel = 1.0; uniform float aleteo = 9.0; uniform float planea = 0.0;
void vertex() {
	float id = float(INSTANCE_ID); float g = floor(id / por) + semilla; float k = mod(id, por); vec3 p; vec3 f; float al;
	if (planea > 0.5) {
		vec3 o = MODEL_MATRIX[3].xyz; float t = TIME * 0.32 * (1.0 + 0.12 * k) + k * 1.9; float r = 7.0 + k * 2.6; p = o + vec3(cos(t) * r, bajo + k * 2.3 + sin(TIME * 0.4 + k) * 1.2, sin(t) * r); f = vec3(-sin(t), 0.0, cos(t)); al = 0.16 + 0.35 * max(0.0, sin(TIME * 6.0 + k)) * step(0.86, sin(TIME * 0.31 + k * 2.0));
	} else {
		float t = TIME * vel * (0.055 + 0.012 * mod(g, 3.0)) + g * 1.7 - k * 0.012 * (1.0 + mod(k, 2.0)); float r = 70.0 + 45.0 * mod(g, 4.0) + (mod(k, 2.0) * 2.0 - 1.0) * k * 1.1;
		p = vec3(sin(g * 2.1) * 190.0 + cos(t) * r, bajo + 7.0 * mod(g, 3.0) + sin(t * 5.0 + k) * 2.0, cos(g * 3.3) * 190.0 + sin(t) * r); f = vec3(-sin(t), 0.0, cos(t)); al = sin(TIME * (aleteo + mod(k, 3.0)) + k * 1.9) * smoothstep(-0.5, 0.2, sin(TIME * 0.7 + id)) * 0.9 + 0.1;
	}
	vec3 l = vec3(f.z, 0.0, -f.x); vec3 v = VERTEX * tam; float a = abs(UV.x); v.y += abs(v.x) * a * al;
	vec3 w = p + l * v.x + vec3(0.0, v.y, 0.0) + f * v.z; vec3 n = l * NORMAL.x + vec3(0.0, NORMAL.y, 0.0) + f * NORMAL.z;
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(w, 1.0); VERTEX = w - MODEL_MATRIX[3].xyz; NORMAL = n;
}
void fragment() { ALBEDO = COLOR.rgb * tinte; ROUGHNESS = 0.8; BACKLIGHT = ALBEDO * 0.4; }
