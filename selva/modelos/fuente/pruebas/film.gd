extends SceneTree
var E
var g
func cuadros(n): for i in n: await process_frame
func foto(n):
	root.disable_3d = false; RenderingServer.render_loop_enabled = true; await process_frame; await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(OS.get_environment("S") + "/film_" + n + ".png"); RenderingServer.render_loop_enabled = false; root.disable_3d = true
func _initialize():
	E = root.get_node("Estado"); E.probando = true; root.mode = Window.MODE_WINDOWED; root.size = Vector2i(640, 360); E.nueva(); RenderingServer.render_loop_enabled = false
	change_scene_to_file("res://juego.tscn"); await cuadros(2); g = current_scene
	while not g.listo: await process_frame
	root.disable_3d = true; g.hud.visible = false; g._t_clima = 9999; g.hora = 0.42
	if g.get("tactil") != null: g.tactil.visible = false
	var j = g.jugador; j.libre = false; var s = g.mundo.sitios; var cam := Camera3D.new(); root.add_child(cam); cam.fov = 50; var modo := OS.get_environment("FILM"); var n := 0
	if modo == "nado":
		var w = null; seed(3)
		for i in 9000:
			var x := randf_range(-400, 400); var z := randf_range(-400, 400)
			if g.mundo.altura(x, z) < -2.2 and g.mundo.altura(x, z - 10) < -2.2 and g.mundo.altura(x + 7, z) < -1.5 and not g.mundo.contaminado(Vector3(x, 0, z)): w = Vector3(x, -1.15, z); break
		j.global_position = w; j.giro = 0; j.libre = true; await cuadros(30); Input.action_press("adelante"); await cuadros(40)
		for i in 6:
			cam.global_position = j.global_position + Vector3(2.8, 2.3, -1.2); cam.look_at(j.global_position + Vector3(0, 1.1, -0.2)); cam.make_current(); await foto("nado%d" % i); await cuadros(7)
		Input.action_release("adelante"); await cuadros(50)
		for i in 3: cam.global_position = j.global_position + Vector3(1.6, 2.2, -2.4); cam.look_at(j.global_position + Vector3(0, 1.1, 0)); await foto("nado%d" % (6 + i)); await cuadros(14)
	else:
		j.global_position = g.mundo.suelo(s.campamento.x + 6, s.campamento.z + 6); await cuadros(10)
		for q in modo.split(","):
			for a in g.animales.duplicate(): g.quitar_animal(a)
			var p: Vector3 = j.global_position + Vector3(4, 0, 9); var a = g.crear_animal(q.get_slice(":", 0), g.mundo.suelo(p.x, p.z)); a.fijo = true; a.mirar(j.global_position); await cuadros(4)
			for c in q.get_slice(":", 1).split("+"):
				a._clip = ""; a.animar(c, 1.0); var u: Vector3 = a.global_position; var k: float = a._esc * (1.0 if a.t.largo < 1.1 else 1.6)
				for i in 5:
					var ll: float = a._m.anim.get_animation(c).length; await cuadros(int(ll * 30 * [0.24, 0.17, 0.12, 0.14, 0.2][i])); cam.global_position = u + a.global_basis * (Vector3(-2.4, 0, -0.5) * k) + Vector3(0, 0.8 * k, 0); cam.look_at(u + Vector3(0, 0.55 * k, 0)); cam.make_current(); await foto("%s_%d" % [q.get_slice(":", 0), n]); n += 1
			n = 0
	quit()
