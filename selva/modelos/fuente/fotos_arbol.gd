extends SceneTree
# Retrata cada árbol y palma para verlos de lejos: color y relieve en dos imágenes de 4 x 4. Necesita pantalla (xvfb)
const T := 256
const COD := """shader_type spatial; render_mode unshaded, cull_disabled;
uniform sampler2D tex : source_color; uniform bool relieve; uniform bool corte; uniform vec3 tinte;
float lin(float c) { return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4); }
void fragment() { vec4 t = texture(tex, UV); if (corte && t.a < 0.42) { discard; } vec3 n = normalize(NORMAL); if (!corte && !FRONT_FACING) n = -n;
 if (relieve) { vec3 q = n * 0.5 + 0.5; ALBEDO = vec3(lin(q.x), lin(q.y), lin(q.z)); } else { ALBEDO = t.rgb * tinte * (corte ? COLOR.r : 0.8); } }"""
func _initialize(): _va.call_deferred()
func _va():
	var P = load("res://scripts/plantas.gd"); var sv := SubViewport.new(); sv.size = Vector2i(T * 2, T * 2); sv.transparent_bg = true; sv.own_world_3d = true; sv.msaa_3d = Viewport.MSAA_4X; sv.render_target_update_mode = SubViewport.UPDATE_ALWAYS; root.add_child(sv)
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.tonemap_mode = 0; sv.add_child(e)
	var cam := Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; sv.add_child(cam); cam.current = true; cam.far = 200
	var mi := MeshInstance3D.new(); sv.add_child(mi); var sh := Shader.new(); sh.code = COD
	var hojas := [Color(0.78, 0.95, 0.62), Color(0.9, 1.05, 0.75), Color(1.0, 1.0, 0.62)]; var alto := [17.0, 21.0, 14.0, 25.0, 12.0, 19.0]
	var sal := [Image.create(T * 4, T * 4, false, Image.FORMAT_RGBA8), Image.create(T * 4, T * 4, false, Image.FORMAT_RGBA8)]
	for c in P.FOTOS:
		var k := int(c.substr(1)); var pal: bool = c[0] == "p"; mi.mesh = P.palma(k * 7 + 2, [6.5, 8.5, 10.5][k], 0) if pal else P.arbol(k * 31 + 5, alto[k], k % 3, 0)
		print(c, " ", mi.mesh.get_aabb()); var l: float = P.LADO[c]; cam.size = l
		for vista in (1 if pal else 2):
			var a: float = vista * 1.9 + 0.4; cam.position = Vector3(sin(a) * 60, l * 0.46, cos(a) * 60); cam.look_at(Vector3(0, l * 0.46, 0))
			for q in 2:
				for i in 2:
					var m := ShaderMaterial.new(); m.shader = sh; m.set_shader_parameter("relieve", q == 1); m.set_shader_parameter("corte", i == 1)
					m.set_shader_parameter("tex", load("res://texturas/%s.webp" % ("corteza" if i == 0 else ("fronda" if pal else "racimos"))))
					var t: Color = (Color(0.95, 1.1, 0.75) if pal else hojas[k % 3]) if i == 1 else Color(0.66, 0.58, 0.5); m.set_shader_parameter("tinte", Vector3(t.srgb_to_linear().r, t.srgb_to_linear().g, t.srgb_to_linear().b)); mi.set_surface_override_material(i, m)
				for f in 3: await process_frame
				await RenderingServer.frame_post_draw; var im := sv.get_texture().get_image(); im.convert(Image.FORMAT_RGBA8); im.fix_alpha_edges(); im.resize(T, T, Image.INTERPOLATE_LANCZOS); im.fix_alpha_edges()
				var n: int = P.FOTOS[c][vista]; sal[q].blit_rect(im, Rect2i(0, 0, T, T), Vector2i(n % 4, n / 4) * T)
	sal[1].convert(Image.FORMAT_RGB8); sal[0].save_webp("res://texturas/lejos.webp", true, 0.92); sal[1].save_webp("res://texturas/lejos_n.webp", true, 0.92); sal[0].save_png(OS.get_environment("S") + "/lejos.png"); quit()
