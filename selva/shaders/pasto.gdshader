shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap;
global uniform float lluvia;
// El pasto vive en cuadros fijos del valle; la altura y la densidad se leen del mapa
uniform sampler2D alturas : repeat_disable, filter_linear;
uniform sampler2D densidad : repeat_disable, filter_linear;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform float tam = 1024.0;
uniform float radio = 45.0;
uniform float claro = 1.0;
uniform int nivel = 0;       // 0 solo una malla, 1 la de cerca, 2 la de lejos
uniform float cambio = 20.0; // distancia en la que una malla releva a la otra
uniform vec3 ojo;
uniform vec3 pie;
uniform vec3 mancha = vec3(230.0, 170.0, 250.0);
varying vec3 col; varying float alto;
void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz;
	vec2 id = floor(o.xz + 0.5);
	float h1 = fract(sin(dot(id, vec2(12.98, 78.23))) * 43758.5);
	float h2 = fract(sin(dot(id, vec2(39.34, 11.13))) * 24634.6);
	float an = h1 * 6.283; mat2 rot = mat2(vec2(cos(an), sin(an)), vec2(-sin(an), cos(an)));
	vec2 xz = id + (vec2(h1, h2) - 0.5) * 0.9 + rot * VERTEX.xz;
	vec2 uv = (xz + tam * 0.5) / tam * (512.0 / 513.0) + 0.5 / 513.0;
	float dens = texture(densidad, uv).r;
	float n = texture(ruido, xz * 0.017).r;
	float dist = distance(xz, ojo.xz);
	float s = smoothstep(0.25, 0.6, dens) * smoothstep(0.30, 0.55, n + h2 * 0.18) * (1.0 - smoothstep(radio * 0.7, radio, dist)) * (0.45 + 0.65 * h2) * mix(0.62, 1.42, smoothstep(0.32, 0.68, texture(ruido, xz * 0.071 + 0.4).r)); // matas altas y bajas por grupos
	// cada mata cambia a su propia distancia y las dos mallas se enciman un momento: así no se nota el relevo
	float dm = distance(id, ojo.xz), lim = cambio - 3.5 + h1 * 2.0;
	if (nivel == 1) { s *= 1.0 - smoothstep(lim, lim + 1.5, dm); }
	if (nivel == 2) { s *= smoothstep(lim - 1.5, lim, dm); }
	float k = VERTEX.y; // 0 en la base, hasta 1 en la punta
	// ráfagas que cruzan el campo y se ven venir
	float raf = texture(ruido, xz * 0.012 - TIME * vec2(0.035, 0.021)).r; raf = smoothstep(0.35, 0.75, raf) * (1.0 + lluvia);
	float r = sin(TIME * 1.7 + xz.x * 0.4 + xz.y * 0.3) * 0.5 + 0.35 * sin(TIME * 4.3 + xz.x * 1.9 + h1 * 6.0);
	vec2 mv = (vec2(0.85, 0.5) * raf * 0.30 + vec2(r, r * 0.6) * 0.055) * k * k;
	vec2 dp = xz - pie.xz; float ap = 1.0 - smoothstep(0.2, 0.9, length(dp)); mv += normalize(dp + 0.001) * ap * 0.35 * k;
	vec3 w = vec3(xz.x + mv.x, texture(alturas, uv).r - 0.04 + k * s * (1.0 - ap * 0.5), xz.y + mv.y);
	if (s < 0.08) { w = vec3(o.x, -50.0, o.z); }
	VERTEX = w - o; // las matas solo se trasladan
	// la luz del pasto sigue la del suelo, con un poco de redondez en cada hoja
	vec2 tx = vec2(1.5 / 513.0, 0.0); vec3 ns = normalize(vec3(texture(alturas, uv - tx).r - texture(alturas, uv + tx).r, 6.0, texture(alturas, uv - tx.yx).r - texture(alturas, uv + tx.yx).r));
	vec3 nh = NORMAL; nh.xz = rot * nh.xz; NORMAL = normalize(ns + nh * 0.42); alto = k;
	float c = 1.0 - smoothstep(mancha.z * 0.55, mancha.z * 0.95, distance(xz, mancha.xy));
	float h3 = fract(UV.x + h1); vec3 punta = mix(vec3(0.040, 0.098, 0.018), vec3(0.112, 0.160, 0.036), clamp(h2 * 0.5 + n * 0.6 - 0.1 + h3 * 0.3, 0.0, 1.0));
	if (h3 > 0.955) { punta = vec3(0.31, 0.25, 0.115); } // hojas secas
	col = mix(vec3(0.024, 0.038, 0.012), punta * (0.8 + 0.4 * h3), smoothstep(0.0, 0.75, k));
	col *= mix(mix(1.0, claro, 0.7), claro, k);
	col = mix(col, vec3(dot(col, vec3(0.6))) * vec3(1.2, 0.5, 1.6), c * 0.5);
}
void fragment() {
	float dc = smoothstep(0.5, 1.7, -VERTEX.z); if (dc < 1.0 && fract(sin(dot(floor(FRAGCOORD.xy), vec2(12.98, 78.23))) * 43758.5) > dc * 1.35 - 0.35) { discard; }
	ALBEDO = col; ROUGHNESS = mix(0.62, 0.3, lluvia); SPECULAR = 0.16; BACKLIGHT = col * vec3(0.95, 0.9, 0.35); AO = mix(0.5, 1.0, smoothstep(0.0, 0.6, alto)); AO_LIGHT_AFFECT = 0.3; if (!FRONT_FACING) { NORMAL = -NORMAL; } }
