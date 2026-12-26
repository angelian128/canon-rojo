shader_type spatial;
render_mode cull_disabled;
// Animales chicos. UV.x: ala o aleta (el signo es el lado), UV.y: parte del cuerpo. INSTANCE_CUSTOM: fase, ritmo, tinte
uniform int modo = 0; // 0 posado 1 volando 2 pez 3 mariposa 4 mono
uniform float opaco = 0.7;
varying vec3 tin;
void vertex() {
	float f = INSTANCE_CUSTOM.x; float r = INSTANCE_CUSTOM.y; float t = TIME;
	tin = vec3(1.0);
	if (modo == 0) { float b = sin(t * 2.1 + f); VERTEX.y *= 1.0 + 0.012 * b; VERTEX.x += 0.012 * sin(t * 0.8 + f) * VERTEX.y; }
	else if (modo == 1) { float a = abs(UV.x); float s = sin(t * r + f); VERTEX.y += (s * 0.95 + 0.18) * abs(VERTEX.x) * a * (0.6 + 0.5 * a); VERTEX.x *= 1.0 - 0.22 * a * abs(s); VERTEX.y -= s * 0.02; }
	else if (modo == 2) { VERTEX.x += sin(t * r + f + VERTEX.z * 9.0) * 0.05 * UV.x * UV.x; }
	else if (modo == 3) { float s = 0.35 + 0.95 * abs(sin(t * r + f)); float x = abs(VERTEX.x); VERTEX.y += x * sin(s); VERTEX.x *= cos(s);
		float k = fract(f * 1.7); tin = k < 0.45 ? vec3(0.02, 0.16, 0.95) : (k < 0.7 ? vec3(0.95, 0.38, 0.03) : (k < 0.88 ? vec3(0.9, 0.8, 0.12) : vec3(0.85, 0.9, 0.8))); }
	else { VERTEX.x += 0.03 * sin(t * 1.1 + f) * VERTEX.y + 0.05 * sin(t * 1.7 + f) * max(0.0, -VERTEX.y) ; VERTEX.z += 0.02 * sin(t * 1.4 + f * 2.0) * max(0.0, VERTEX.y); }
}
void fragment() { ALBEDO = COLOR.rgb * tin; ROUGHNESS = opaco; SPECULAR = 0.35; if (modo == 3) { EMISSION = ALBEDO * 0.25; } if (modo == 1) { BACKLIGHT = ALBEDO * 0.5; } }
