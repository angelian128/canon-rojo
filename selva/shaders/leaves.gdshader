shader_type spatial;
render_mode cull_disabled;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// UV.x dice cuánto se mueve cada vértice con el viento
	VERTEX.x += sin(TIME * 1.3 + w.x * 0.35 + w.z * 0.21) * 0.12 * UV.x;
	VERTEX.z += cos(TIME * 1.1 + w.z * 0.31) * 0.09 * UV.x;
}

void fragment() {
	ALBEDO = COLOR.rgb;
	ROUGHNESS = 0.85;
	BACKLIGHT = COLOR.rgb * 0.5;
}
