shader_type spatial;
render_mode cull_disabled;
// Personajes y animales con textura pintada. dato: R brillo violeta, G aspereza, B metal
uniform sampler2D color : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D normal : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D dato : hint_default_black, filter_linear_mipmap;
global uniform float lluvia;
uniform vec4 brillo : source_color = vec4(0.45, 0.12, 1.0, 1.0);
uniform float fuerza = 0.0;
uniform float luz = 1.0;
uniform float relieve = 1.0;
uniform float pelo = 0.0;
uniform float golpe = 0.0;
uniform float marcado = 0.0;
uniform float aviso = 0.0; // destello rojo antes de atacar
void fragment() {
	vec3 c = texture(color, UV).rgb * luz; vec3 d = texture(dato, UV).rgb;
	float bo = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	c *= 1.0 + pelo * bo * 0.7;
	c *= 1.0 - lluvia * 0.3;
	ALBEDO = mix(min(c, vec3(0.92)), vec3(1.0, 0.25, 0.15), golpe * 0.6);
	NORMAL_MAP = texture(normal, UV).rgb; NORMAL_MAP_DEPTH = relieve;
	ROUGHNESS = mix(d.g, 0.32, lluvia * 0.7); METALLIC = d.b; SPECULAR = 0.4;
	if (!FRONT_FACING) { ALBEDO *= 0.45; }
	EMISSION = c * 0.06 + brillo.rgb * d.r * fuerza * (0.8 + 0.2 * sin(TIME * 2.2 + UV.y * 20.0)) + vec3(1.0, 0.62, 0.15) * bo * marcado * 2.5 + vec3(0.6, 0.08, 0.04) * golpe + vec3(1.0, 0.13, 0.04) * (bo * 2.6 + 0.10) * aviso;
}
