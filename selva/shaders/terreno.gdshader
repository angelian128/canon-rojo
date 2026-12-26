shader_type spatial;
// COLOR: r=arena g=barro b=roca a=contaminación
uniform sampler2D hojas : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D hojas_n : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D pasto : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D arena : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D arena_n : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D barro : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D roca : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D roca_n : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
global uniform float lluvia;
varying vec3 w; varying vec3 wn;
void vertex() { w = VERTEX; wn = NORMAL; }
float lum(vec3 c) { return dot(c, vec3(0.35, 0.5, 0.15)); }
// dos tamaños girados y mezclados con ruido: así no se nota que la textura se repite
vec3 suelto(sampler2D t, vec2 u, float n) { return mix(texture(t, u).rgb, texture(t, mat2(vec2(0.62, 0.78), vec2(-0.78, 0.62)) * u * 0.61 + 0.37).rgb, smoothstep(0.35, 0.65, n)); }
// mezcla por altura: las piedras de una capa asoman entre la tierra de la otra
float capa(float m, float abajo, float arriba) { return smoothstep(0.38, 0.62, m + (arriba - abajo) * 0.55); }
vec3 dn(sampler2D t, vec2 u) { return texture(t, u).rgb * 2.0 - 1.0; }
void fragment() {
	vec2 u = w.xz * 0.28; vec3 no = normalize(wn);
	float n = texture(ruido, w.xz * 0.021).r; float n2 = texture(ruido, w.xz * 0.13).r; float n3 = texture(ruido, w.xz * 0.0052 + 0.3).r;
	float lejos = smoothstep(14.0, 60.0, -VERTEX.z);
	vec3 ho = suelto(hojas, u * 1.25, n2) * vec3(1.05, 0.95, 0.82);
	vec3 pa = suelto(pasto, u * 0.8, n2); pa = pow(pa, vec3(0.95)) * mix(vec3(0.185, 0.235, 0.12), vec3(0.245, 0.25, 0.145), n3);
	float k = capa(smoothstep(0.30, 0.70, n * 0.72 + n2 * 0.28), lum(ho) * 1.6, lum(pa) * 1.6);
	vec3 base = mix(ho, pa, k); vec2 d = dn(hojas_n, u).xy * mix(1.0, 0.7, k);
	vec3 ba = suelto(barro, u, n2) * vec3(0.47, 0.46, 0.42); vec3 ar = suelto(arena, u, n2) * vec3(0.78, 0.70, 0.56);
	float m = capa(COLOR.g + (n2 - 0.5) * 0.5, lum(base) * 1.4, lum(ba)); base = mix(base, ba, m);
	float s = capa(COLOR.r + (n2 - 0.5) * 0.5, lum(base) * 1.4, lum(ar)); base = mix(base, ar, s); d = mix(d, dn(arena_n, u).xy, s);
	// roca por tres lados, con relieve propio y musgo donde se junta el agua
	vec3 q = pow(abs(no), vec3(6.0)); q /= q.x + q.y + q.z; float e = 0.16; float e2 = 0.043;
	vec3 rc = texture(roca, w.zy * e).rgb * q.x + texture(roca, w.xz * e).rgb * q.y + texture(roca, w.xy * e).rgb * q.z;
	vec3 rl = texture(roca, w.zy * e2).rgb * q.x + texture(roca, w.xz * e2).rgb * q.y + texture(roca, w.xy * e2).rgb * q.z;
	float gr = lum(rc); rc = mix(vec3(gr), rc, 0.7) * vec3(0.66, 0.61, 0.54) * (0.45 + 1.25 * lum(rl));
	float estr = texture(ruido, vec2(w.y * 0.09 + n * 0.3, n3)).r; rc *= 0.78 + 0.45 * estr; // capas de la piedra
	float musgo = smoothstep(0.52, 0.78, no.y + (n2 - 0.5) * 0.55 + (gr - 0.4) * 0.3) * smoothstep(0.35, 0.6, n + 0.1); rc = mix(rc, pa * 0.9, musgo * 0.85);
	vec3 rn = vec3(0.0); vec2 a = dn(roca_n, w.zy * e).xy; rn += vec3(0.0, -a.y, a.x) * q.x; a = dn(roca_n, w.xz * e).xy; rn += vec3(a.x, 0.0, -a.y) * q.y; a = dn(roca_n, w.xy * e).xy; rn += vec3(a.x, -a.y, 0.0) * q.z;
	float r = capa(COLOR.b + (n2 - 0.5) * 0.35, lum(base), gr * 0.8); base = mix(base, rc, r);
	vec3 nw = normalize(no + mix(vec3(d.x, 0.0, -d.y), rn * 1.3, r) * mix(1.0, 0.35, lejos));
	float c = COLOR.a; float veta = smoothstep(0.47, 0.5, n2) * (1.0 - smoothstep(0.5, 0.53, n2)) * c;
	base = mix(base, base * vec3(0.62, 0.45, 0.72), c * 0.55);
	base *= 0.72 + n * 0.36 + n3 * 0.22;
	// agua: orillas mojadas, charcos cuando llueve y luz ondulando en el fondo
	float moja = max(1.0 - smoothstep(0.05, 1.0, w.y), lluvia * 0.75);
	float charco = smoothstep(0.978, 0.996, no.y) * smoothstep(0.50, 0.38, n2 * 0.6 + n * 0.4) * smoothstep(0.35, 0.95, lluvia) * step(0.3, w.y);
	base *= mix(1.0, 0.56, moja); base = mix(base, base * 0.55, charco); nw = normalize(mix(nw, vec3(0.0, 1.0, 0.0), charco * 0.96));
	if (w.y < 0.0) { float ca = 1.0 - abs(texture(ruido, w.xz * 0.21 + TIME * vec2(0.021, 0.013)).r + texture(ruido, w.xz * 0.27 - TIME * vec2(0.017, 0.022)).r - 1.0) * 7.0; base *= 1.0 + max(ca, 0.0) * 1.5 * smoothstep(-4.0, -0.2, w.y); }
	ALBEDO = base; NORMAL = normalize((VIEW_MATRIX * vec4(nw, 0.0)).xyz);
	ROUGHNESS = mix(mix(0.95, 0.42, moja), 0.04, charco); SPECULAR = mix(0.28, 0.5, max(charco, moja * 0.6));
	AO = mix(1.0, clamp(0.45 + lum(base) * 2.4, 0.0, 1.0), 0.45 * (1.0 - lejos)); AO_LIGHT_AFFECT = 0.25;
	EMISSION = vec3(0.35, 0.06, 0.6) * veta * 0.35;
}
