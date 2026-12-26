shader_type spatial;
// Pinta tela, cuero, pelo y escamas. UV y UV2.x guardan la posición en reposo.
uniform vec4 color : source_color = vec4(1.0);
uniform vec4 color2 : source_color = vec4(1.0);
uniform vec4 brillo : source_color = vec4(0.0);
uniform float fuerza = 0.0;
uniform float aspereza = 0.8;
uniform float metal = 0.0;
uniform float grano = 60.0;
uniform float relieve = 0.35;
uniform int patron = 0; // 0 tela 1 rosetas 2 venado 3 cerdas 4 escamas 5 alfa 6 piel humana
uniform float golpe = 0.0;
uniform float marcado = 0.0;
uniform float escala = 1.0;
varying vec3 r;
float h31(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float celda(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 9.0;
	for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 g = vec3(float(a), float(b), float(c)); vec3 o = vec3(h31(i + g), h31(i + g + 7.7), h31(i + g + 3.3)); vec3 q = g + o * 0.8 - f; d = min(d, dot(q, q)); }
	return sqrt(d); }
void vertex() { r = vec3(UV, UV2.x) / escala; }
void fragment() {
	vec3 c = color.rgb; float g = vn(r * grano); float g2 = vn(r * 9.0); vec3 em = brillo.rgb * fuerza; float alto = g; float asp = aspereza;
	if (patron == 0) { c *= 0.72 + 0.35 * g2 + 0.25 * (vn(r * vec3(grano * 6.0, grano, grano * 6.0)) - 0.3); }
	else if (patron == 6) { c *= 0.88 + 0.2 * g2; }
	else {
		vec3 e = r * vec3(70.0, 70.0, 16.0); float pelo = vn(e) * 0.6 + vn(e * 2.3) * 0.4; alto = pelo;
		float panza = 1.0 - smoothstep(0.40, 0.60, r.y);
		c = mix(c, color2.rgb, panza * 0.75);
		if (patron == 1 || patron == 5) { float d = celda(r * vec3(11.0, 11.0, 8.5) + 0.3 * vn(r * 20.0)); float an = smoothstep(0.24, 0.31, d) * (1.0 - smoothstep(0.42, 0.5, d)) * smoothstep(0.25, 0.42, vn(r * 24.0));
			if (patron == 1) { c = mix(c, c * 0.72, 1.0 - smoothstep(0.30, 0.36, d)); c = mix(c, vec3(0.02, 0.013, 0.008), an); } else { c *= 1.0 - an * 0.5; } }
		if (patron == 2) { float d = celda(r * vec3(9.0, 9.0, 9.0)); c = mix(c, vec3(0.62, 0.5, 0.36), (1.0 - smoothstep(0.10, 0.15, d)) * smoothstep(0.62, 0.72, r.y) * 0.6); }
		if (patron == 4) { float d = celda(r * vec3(26.0, 26.0, 20.0)); c *= 0.55 + 0.75 * smoothstep(0.1, 0.5, 0.75 - d); alto = 1.0 - d; asp = 0.5; }
		c *= 0.66 + 0.62 * pelo; c *= 0.85 + 0.3 * g2;
		float veta = vn(r * 4.2 + 3.0) + 0.16 * vn(r * 15.0); veta = smoothstep(0.545, 0.575, veta) * (1.0 - smoothstep(0.585, 0.615, veta)) * smoothstep(0.35, 0.6, vn(r * 2.3 + 9.0)); em *= veta * (0.6 + 0.4 * sin(TIME * 2.2 + r.z * 4.0));
	}
	ALBEDO = mix(c, vec3(1.0, 0.25, 0.15), golpe * 0.6);
	ROUGHNESS = asp; METALLIC = metal; SPECULAR = 0.35;
	vec3 dx = dFdx(VERTEX), dy = dFdy(VERTEX); float hx = dFdx(alto), hy = dFdy(alto); vec3 R1 = cross(dy, NORMAL), R2 = cross(NORMAL, dx); float det = dot(dx, R1);
	vec3 gr = sign(det) * (hx * R1 + hy * R2); NORMAL = normalize(abs(det) * NORMAL - gr * relieve * 0.012 * smoothstep(14.0, 4.0, -VERTEX.z));
	float bo = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	EMISSION = em + vec3(1.0, 0.62, 0.15) * bo * marcado * 2.5 + vec3(0.6, 0.08, 0.04) * golpe;
}
