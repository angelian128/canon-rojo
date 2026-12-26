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
varying vec3 w; varying vec3 wn;
void vertex() { w = VERTEX; wn = NORMAL; TANGENT = vec3(1.0, 0.0, 0.0); BINORMAL = vec3(0.0, 0.0, -1.0); }
void fragment() {
	vec2 u = w.xz * 0.28;
	float n = texture(ruido, w.xz * 0.021).r;
	float n2 = texture(ruido, w.xz * 0.13).r;
	vec3 base = mix(texture(hojas, u).rgb * vec3(0.50, 0.50, 0.38), texture(pasto, u * 0.8).rgb * vec3(0.27, 0.38, 0.17), smoothstep(0.42, 0.62, n * 0.7 + n2 * 0.3));
	vec3 nor = texture(hojas_n, u).rgb;
	float s = smoothstep(0.35, 0.65, COLOR.r + (n2 - 0.5) * 0.5);
	float m = smoothstep(0.35, 0.65, COLOR.g + (n2 - 0.5) * 0.6);
	float r = smoothstep(0.35, 0.6, COLOR.b + (n2 - 0.5) * 0.4);
	base = mix(base, texture(barro, u).rgb * 0.6, m);
	base = mix(base, texture(arena, u).rgb * vec3(0.82, 0.74, 0.6), s);
	nor = mix(nor, texture(arena_n, u).rgb, s);
	vec3 k = pow(abs(normalize(wn)), vec3(4.0)); k /= k.x + k.y + k.z;
	vec3 rc = texture(roca, w.zy * 0.16).rgb * k.x + texture(roca, w.xz * 0.16).rgb * k.y + texture(roca, w.xy * 0.16).rgb * k.z;
	base = mix(base, rc * 0.85, r);
	nor = mix(nor, texture(roca_n, w.xz * 0.16).rgb, r);
	float c = COLOR.a;
	float veta = smoothstep(0.47, 0.5, n2) * (1.0 - smoothstep(0.5, 0.53, n2)) * c;
	base = mix(base, base * vec3(0.62, 0.45, 0.72), c * 0.55);
	float mojado = 1.0 - smoothstep(0.1, 1.1, w.y);
	ALBEDO = base * (0.75 + n * 0.45) * mix(1.0, 0.55, mojado);
	NORMAL_MAP = nor;
	ROUGHNESS = mix(0.95, 0.45, mojado);
	SPECULAR = 0.3;
	EMISSION = vec3(0.35, 0.06, 0.6) * veta * 0.35;
}
