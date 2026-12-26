shader_type canvas_item;
render_mode unshaded;
uniform sampler2D foto : hint_screen_texture, filter_linear, repeat_disable;
void fragment() {
	vec2 p = SCREEN_PIXEL_SIZE; vec3 c = texture(foto, SCREEN_UV).rgb;
	vec3 a = texture(foto, SCREEN_UV + vec2(p.x, 0.0)).rgb; vec3 b = texture(foto, SCREEN_UV - vec2(p.x, 0.0)).rgb; vec3 d = texture(foto, SCREEN_UV + vec2(0.0, p.y)).rgb; vec3 e = texture(foto, SCREEN_UV - vec2(0.0, p.y)).rgb;
	// enfoque que se frena donde ya hay contraste, para no marcar halos
	vec3 mi = min(c, min(min(a, b), min(d, e))); vec3 ma = max(c, max(max(a, b), max(d, e))); vec3 k = sqrt(clamp(min(mi, 1.0 - ma) / max(ma, 0.001), 0.0, 1.0)) * -0.14;
	c = clamp((c + (a + b + d + e) * k) / (1.0 + 4.0 * k), 0.0, 1.0);
	vec2 v = SCREEN_UV - 0.5; c *= 1.0 - smoothstep(0.32, 0.95, length(v * vec2(1.0, 0.85))) * 0.42;
	float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, c * mix(vec3(0.93, 0.99, 1.07), vec3(1.05, 1.0, 0.94), smoothstep(0.08, 0.6, l)), 0.6); // sombras frías, luces cálidas
	float g = fract(sin(dot(FRAGCOORD.xy + fract(TIME) * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += g * 0.022 * (1.0 - l * 0.7);
	COLOR = vec4(c, 1.0);
}
