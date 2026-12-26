extends SceneTree
# Mide el tiro dentro del juego: mano-arco, mano-cuerda, largo de huesos, ángulos del codo; y toma acercamientos
var E
var g
func cuadros(n): for i in n: await process_frame
func ang(a, b, c): return rad_to_deg((a - b).angle_to(c - b))
func mide(n):
	await g.jugador._arquero.get_skeleton().skeleton_updated
	var j = g.jugador; var ar = j._arquero; var sk = ar.get_skeleton()
	var P = {}
	for h in ["arm_l", "forearm_l", "hand_l", "arm_r", "forearm_r", "hand_r"]: P[h] = sk.get_bone_global_pose(sk.find_bone(h)).origin
	var lg = [P.arm_l.distance_to(P.forearm_l), P.forearm_l.distance_to(P.hand_l), P.arm_r.distance_to(P.forearm_r), P.forearm_r.distance_to(P.hand_r)]
	var cu = ar._cu[0].transform; var no = cu.origin - cu.basis.y / 2.0
	var no2 = cu.origin + cu.basis.y / 2.0
	print("MIDE %s tension %.2f peso %.2f | codo izq %.0f codo der %.0f | huesos %s | mano der-cuerda %.3f | cuerda %s" % [n, j.tension, ar.peso, ang(P.arm_l, P.forearm_l, P.hand_l), ang(P.arm_r, P.forearm_r, P.hand_r), lg.map(func(x): return snappedf(x, 0.001)), minf(P.hand_r.distance_to(no), P.hand_r.distance_to(no2)), no2])
var cm
var hoja: Image
var fila := 0
func foto():
	var c = g.jugador.cuerpo.global_transform; var x := 0
	for v in [Vector3(1.25, 1.75, 0.55), Vector3(-1.5, 1.6, -0.35), Vector3(0.75, 1.7, -1.7), Vector3(0.55, 1.95, 1.35)]:
		cm.global_position = c * v; cm.look_at(c * Vector3(0.0, 1.5, -0.3)); root.disable_3d = false; RenderingServer.render_loop_enabled = true; paused = true; await cuadros(2)
		var im = root.get_texture().get_image(); im.convert(Image.FORMAT_RGB8); RenderingServer.render_loop_enabled = false; root.disable_3d = true; paused = false
		if hoja == null: hoja = Image.create(im.get_width() * 4, im.get_height() * 4, false, Image.FORMAT_RGB8)
		hoja.blit_rect(im, Rect2i(Vector2i.ZERO, im.get_size()), Vector2i(x, fila * im.get_height())); x += im.get_width()
	fila += 1; hoja.save_png(OS.get_environment("S") + "/brazo.png")
func _initialize():
	E = root.get_node("Estado"); E.probando = true; root.mode = Window.MODE_WINDOWED; root.size = Vector2i(480, 420); E.nueva(); RenderingServer.render_loop_enabled = false
	change_scene_to_file("res://juego.tscn"); await cuadros(2); g = current_scene
	while not g.listo: await process_frame
	root.disable_3d = true; g.hud._linea = -1; g.hud._fin = Callable(); g.jugador.libre = true; g.hud.visible = false; g.hora = 0.40; g._t_clima = 9999
	var s = g.mundo.sitios; var j = g.jugador; j.global_position = g.mundo.suelo(s.mirador.x + 5, s.mirador.z + 5) + Vector3(0, 0.05, 0); j.mirar_a(s.mirador + Vector3(-60, 6, -60)); j._sin_dano = 999
	cm = Camera3D.new(); g.add_child(cm); cm.fov = 42; cm.current = true
	await cuadros(6); await mide("reposo")
	Input.action_press("apuntar"); await cuadros(5); await mide("subiendo"); await cuadros(20); await mide("tenso"); await foto()
	Input.action_press("atacar"); await cuadros(1); Input.action_release("atacar"); await cuadros(6); await mide("carcaj"); await foto()
	await cuadros(5); await mide("pone"); await cuadros(20)
	j.agachado = true; j.alza = -0.35; await cuadros(12); await mide("agachado"); await foto()
	j.agachado = false; j.alza = 0.0; Input.action_press("izquierda"); await cuadros(12); await mide("andando"); Input.action_release("izquierda"); await cuadros(5)
	E.partida.inv.flechas = 1; Input.action_press("atacar"); await cuadros(1); Input.action_release("atacar"); await cuadros(5); await mide("ultima"); print("apuntando ", j.apuntando); await foto(); await cuadros(16)
	print("SIN apuntando ", j.apuntando, " tension ", j.tension, " peso ", j._arquero.peso, " flechas ", E.partida.inv.flechas); quit()
