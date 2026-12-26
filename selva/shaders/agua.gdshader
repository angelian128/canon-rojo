shader_type spatial;
render_mode cull_disabled, depth_draw_always;
uniform sampler2D olas : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform sampler2D fondo : hint_screen_texture, filter_linear_mipmap;
uniform sampler2D prof : hint_depth_texture, filter_linear;
uniform vec3 mancha = vec3(230.0, 170.0, 250.0); // x, z, radio de la contaminación
uniform float dia = 1.0;
varying vec3 w;
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
float lejos(vec2 uv, mat4 inv) { vec4 p = inv * vec4(uv * 2.0 - 1.0, texture(prof, uv).r, 1.0); return -p.z / p.w; }
void fragment() {
	vec3 a = texture(olas, w.xz * 0.055 + TIME * vec2(0.022, 0.014)).rgb;
	vec3 b = texture(olas, w.xz * 0.019 - TIME * vec2(0.008, 0.013)).rgb;
	vec3 nm = normalize(mix(a, b, 0.5) * 2.0 - 1.0);
	NORMAL_MAP = mix(a, b, 0.5); NORMAL_MAP_DEPTH = mix(0.5, 0.3, smoothstep(20.0, 120.0, -VERTEX.z)); // lago tranquilo, y más liso a lo lejos
	float d = lejos(SCREEN_UV, INV_PROJECTION_MATRIX) + VERTEX.z;
	vec2 uv2 = SCREEN_UV + nm.xy * 0.025 * clamp(d, 0.0, 1.0);
	float d2 = lejos(uv2, INV_PROJECTION_MATRIX) + VERTEX.z;
	if (d2 < 0.0) { uv2 = SCREEN_UV; d2 = d; }
	float c = 1.0 - smoothstep(mancha.z * 0.62, mancha.z, distance(w.xz, mancha.xy));
	float t = exp(-max(d2, 0.0) * mix(0.34, 1.1, c));
	vec3 hondo = mix(vec3(0.012, 0.045, 0.028), vec3(0.09, 0.02, 0.14), c) * (0.12 + 0.88 * dia);
	vec3 abajo = textureLod(fondo, uv2, 0.0).rgb * mix(vec3(0.74, 0.88, 0.76), vec3(0.7, 0.45, 0.85), c);
	float esp = texture(ruido, w.xz * 0.23 + TIME * 0.03).r;
	float orilla = (1.0 - smoothstep(0.0, 0.45, d)) * smoothstep(0.42, 0.6, esp);
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 5.0);
	ALBEDO = mix(hondo, vec3(0.8) * dia, orilla * 0.55);
	float brillo = c * smoothstep(0.52, 0.72, texture(ruido, w.xz * 0.05 + TIME * vec2(0.012, -0.009)).r);
	EMISSION = abajo * t * (1.0 - fr) * (1.0 - orilla * 0.5) + vec3(0.42, 0.08, 0.75) * brillo * 0.55;
	ROUGHNESS = mix(0.08, 0.5, orilla); SPECULAR = 0.5;
}
