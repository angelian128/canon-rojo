shader_type sky;
uniform vec3 arriba : source_color; uniform vec3 horizonte : source_color; uniform vec3 sol_color : source_color; uniform vec3 sol_dir; uniform float dia = 1.0; uniform float nubes = 0.5;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
float h(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
void sky() {
	float y = max(EYEDIR.y, 0.0); vec3 c = mix(horizonte, arriba, pow(y, 0.45)); float s = max(dot(EYEDIR, sol_dir), 0.0);
	c += sol_color * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.35) * (0.15 + dia);
	if (EYEDIR.y > 0.015) { vec2 u = EYEDIR.xz / (EYEDIR.y + 0.12); float n = texture(ruido, u * 0.045 + TIME * 0.0006).r * 0.6 + texture(ruido, u * 0.13 + TIME * 0.0011).r * 0.28 + texture(ruido, u * 0.37).r * 0.12; float a = smoothstep(0.62 - nubes * 0.28, 0.80 - nubes * 0.1, n) * smoothstep(0.015, 0.22, EYEDIR.y); float n2 = texture(ruido, (u + sol_dir.xz * 0.5) * 0.045 + TIME * 0.0006).r; vec3 nb = mix(horizonte * 0.72, mix(vec3(0.95), sol_color, 0.45), clamp(0.55 + (n - n2) * 2.2, 0.0, 1.0)) * (0.05 + 0.95 * dia) + sol_color * pow(s, 9.0) * 0.45 * dia; c = mix(c, nb, a * 0.88);
		vec3 q = floor(EYEDIR * 210.0); c += step(0.9975, h(q)) * h(q + 3.0) * (1.0 - a) * (1.0 - smoothstep(0.0, 0.35, dia)); }
	if (!AT_CUBEMAP_PASS) { c += sol_color * smoothstep(0.99965, 0.9998, s) * mix(1.2, 9.0, dia); }
	COLOR = mix(c, horizonte * 0.35, smoothstep(0.0, -0.25, EYEDIR.y));
}
