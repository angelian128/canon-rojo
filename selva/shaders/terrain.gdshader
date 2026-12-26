shader_type spatial;

uniform sampler2D detail : repeat_enable, filter_linear_mipmap;
varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float a = texture(detail, wpos.xz * 0.11).r;
	float b = texture(detail, wpos.xz * 0.013).r;
	ALBEDO = COLOR.rgb * (0.65 + a * 0.45 + b * 0.3);
	ROUGHNESS = 0.95;
}
