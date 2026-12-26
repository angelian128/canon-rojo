shader_type spatial;
render_mode unshaded, blend_add, depth_test_disabled, cull_disabled, shadows_disabled;
uniform sampler2D tex; uniform vec4 color : source_color = vec4(1.0, 0.7, 0.25, 1.0); uniform float fuerza = 0.0;
void fragment() { ALBEDO = color.rgb; ALPHA = texture(tex, UV).a * fuerza * (0.65 + 0.35 * sin(TIME * 3.0 - VERTEX.z * 0.4)); }
