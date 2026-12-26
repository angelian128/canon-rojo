shader_type spatial;
// Terreno para celular: la altura sale de una imagen y se usan menos texturas
uniform sampler2D alturas : filter_nearest, repeat_disable;
uniform sampler2D tinta : filter_linear, repeat_disable;
uniform sampler2D hojas : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D pasto : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D arena : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D roca : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
global uniform float lluvia;
varying vec3 wn; varying vec3 w; varying vec4 tin;
float al(ivec2 p) { return texelFetch(alturas, clamp(p, ivec2(0), ivec2(512)), 0).r; }
void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz; ivec2 p = ivec2(floor((o.xz + VERTEX.xz + 512.0) * 0.5 + 0.5));
	VERTEX.y += al(p); w = o + VERTEX; tin = texelFetch(tinta, p, 0);
	NORMAL = normalize(vec3(al(p - ivec2(1, 0)) - al(p + ivec2(1, 0)), 4.0, al(p - ivec2(0, 1)) - al(p + ivec2(0, 1)))); wn = NORMAL;
}
void fragment() {
	vec2 u = w.xz * 0.28; float n = texture(ruido, w.xz * 0.021).r; float n2 = texture(ruido, w.xz * 0.13).r;
	vec3 ho = texture(hojas, u * 1.25).rgb * vec3(1.15, 1.04, 0.88); vec3 pa = texture(pasto, u * 0.8).rgb * mix(vec3(0.21, 0.29, 0.12), vec3(0.28, 0.30, 0.145), n);
	vec3 base = mix(ho, pa, smoothstep(0.36, 0.64, n * 0.7 + n2 * 0.3 + (pa.g - ho.g) * 0.8));
	vec3 q = pow(abs(normalize(wn)), vec3(5.0)); q /= q.x + q.y + q.z;
	vec3 rc = texture(roca, w.zy * 0.16).rgb * q.x + texture(roca, w.xz * 0.16).rgb * q.y + texture(roca, w.xy * 0.16).rgb * q.z;
	rc = mix(vec3(rc.g), rc, 0.7) * vec3(0.60, 0.55, 0.48) * (0.7 + 0.6 * texture(ruido, vec2(w.y * 0.09 + n * 0.3, n)).r); rc = mix(rc, pa * 0.9, smoothstep(0.55, 0.8, wn.y + (n2 - 0.5) * 0.5) * 0.8);
	vec3 ar = texture(arena, u).rgb;
	base = mix(base, ar * vec3(0.34, 0.265, 0.19), smoothstep(0.35, 0.65, tin.g + (n2 - 0.5) * 0.6));
	base = mix(base, ar * vec3(0.82, 0.74, 0.6), smoothstep(0.35, 0.65, tin.r + (n2 - 0.5) * 0.5));
	base = mix(base, rc, smoothstep(0.35, 0.6, tin.b + (n2 - 0.5) * 0.4));
	float c = tin.a; float veta = smoothstep(0.47, 0.5, n2) * (1.0 - smoothstep(0.5, 0.53, n2)) * c;
	base = mix(base, base * vec3(0.62, 0.45, 0.72), c * 0.55);
	float mojado = max(1.0 - smoothstep(0.1, 1.1, w.y), lluvia * 0.7);
	if (w.y < 0.0) { float ca = 1.0 - abs(texture(ruido, w.xz * 0.21 + TIME * vec2(0.021, 0.013)).r + n2 - 1.0) * 7.0; base *= 1.0 + max(ca, 0.0) * 1.2 * smoothstep(-3.0, -0.2, w.y); }
	ALBEDO = base * (0.75 + n * 0.45) * mix(1.0, 0.55, mojado); ROUGHNESS = mix(0.95, 0.5, mojado); SPECULAR = 0.25;
	EMISSION = vec3(0.35, 0.06, 0.6) * veta * 0.35;
}
