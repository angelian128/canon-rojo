shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap;
// El pasto sigue a la cámara; la altura y la densidad se leen del mapa
uniform sampler2D alturas : repeat_disable, filter_linear;
uniform sampler2D densidad : repeat_disable, filter_linear;
uniform sampler2D ruido : repeat_enable, filter_linear_mipmap;
uniform float tam = 1024.0;
uniform float radio = 45.0;
uniform vec3 ojo;
uniform vec3 pie;
uniform vec3 mancha = vec3(230.0, 170.0, 250.0);
varying vec3 col;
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
	float s = smoothstep(0.25, 0.6, dens) * smoothstep(0.30, 0.55, n + h2 * 0.18) * (1.0 - smoothstep(radio * 0.7, radio, dist)) * (0.55 + 0.75 * h2);
	float k = VERTEX.y; // 0 en la base, hasta 1 en la punta
	float r = sin(TIME * 1.7 + xz.x * 0.4 + xz.y * 0.3) + 0.5 * sin(TIME * 3.7 + xz.x * 1.9);
	vec2 mv = vec2(r, r * 0.6) * 0.07 * k * k;
	vec2 dp = xz - pie.xz; float ap = 1.0 - smoothstep(0.2, 0.9, length(dp)); mv += normalize(dp + 0.001) * ap * 0.35 * k;
	vec3 w = vec3(xz.x + mv.x, texture(alturas, uv).r - 0.04 + k * s * (1.0 - ap * 0.5), xz.y + mv.y);
	if (s < 0.08) { w = vec3(o.x, -50.0, o.z); }
	VERTEX = (inverse(MODEL_MATRIX) * vec4(w, 1.0)).xyz;
	NORMAL = normalize(vec3(0.0, 1.0, 0.0) + NORMAL * 0.25);
	float c = 1.0 - smoothstep(mancha.z * 0.55, mancha.z * 0.95, distance(xz, mancha.xy));
	col = mix(vec3(0.028, 0.055, 0.012), mix(vec3(0.075, 0.155, 0.028), vec3(0.17, 0.20, 0.055), h2 * n), k);
	col = mix(col, vec3(dot(col, vec3(0.6))) * vec3(1.2, 0.5, 1.6), c * 0.5);
}
void fragment() {
	float dc = smoothstep(0.5, 1.7, -VERTEX.z); if (dc < 1.0 && fract(sin(dot(floor(FRAGCOORD.xy), vec2(12.98, 78.23))) * 43758.5) > dc * 1.35 - 0.35) { discard; }
	ALBEDO = col; ROUGHNESS = 0.8; SPECULAR = 0.2; BACKLIGHT = col * 0.8; if (!FRONT_FACING) { NORMAL = -NORMAL; } }
