shader_type spatial;
render_mode cull_disabled;

uniform sampler2D waves : hint_normal, repeat_enable, filter_linear_mipmap;
varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec3 a = texture(waves, wpos.xz * 0.045 + TIME * vec2(0.020, 0.012)).rgb;
	vec3 b = texture(waves, wpos.xz * 0.017 - TIME * vec2(0.008, 0.015)).rgb;
	NORMAL_MAP = mix(a, b, 0.5);
	NORMAL_MAP_DEPTH = 0.55;
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	ALBEDO = mix(vec3(0.015, 0.11, 0.10), vec3(0.10, 0.26, 0.24), fres);
	ALPHA = mix(0.78, 0.96, fres);
	ROUGHNESS = 0.06;
	METALLIC = 0.2;
}
