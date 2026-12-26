extends SceneTree
# Paso 2 del informe: cuenta triángulos y órdenes en cámaras fijas, con y sin pasto, y guarda captura.
# CAMS=inicio,campamento,... SAL=prefijo. En los cuadros de espera se dibuja en chico para no tardar.
var E; var g
func cuadros(n): for i in n: await process_frame
func info(t):
	var v = root.get_viewport_rid(); var R = RenderingServer
	return [R.viewport_get_render_info(v, t, R.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME), R.viewport_get_render_info(v, t, R.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME)]
func _initialize():
	E = root.get_node("Estado"); E.probando = true; root.mode = Window.MODE_WINDOWED; root.size = Vector2i(1280, 720)
	E.nueva()
	for k in ["vegetacion", "sombras", "calidad"]: E.config[k] = 2
	E.config.escala = 100; E.config.auto = false; E.aplicar_config()
	RenderingServer.render_loop_enabled = false; change_scene_to_file("res://juego.tscn"); await cuadros(2); g = current_scene
	while not g.listo: await process_frame
	g.hud._linea = -1; g.jugador.libre = false; g.hud._abre_ojo = 1.0; g.hud._frase = ["", 0.0]; g._t_clima = 9999; g.hud.visible = false
	# sin animales, para que las dos medidas comparen solo el mundo
	g.manadas.process_mode = Node.PROCESS_MODE_DISABLED
	for a in g.animales.duplicate(): a.visible = false
	var s = g.mundo.sitios; var j = g.jugador
	for n in OS.get_environment("CAMS").split(","):
		var p: Vector3 = s.get(n.trim_suffix("_giro"), Vector3.ZERO); var mira: Vector3 = {"inicio": s.campamento, "campamento": s.inicio}.get(n, p + Vector3(-40, 0, -40))
		if n == "campamento_giro": mira = p + (p - s.inicio)
		if n == "cerro":
			var mejor := -99.0; var im: Image = s.tex_densidad.get_image()
			for x in range(-400, 400, 4):
				for z in range(-400, 400, 4):
					var h: float = g.mundo.altura(x, z)
					if h > mejor and h < 40 and g.mundo.pendiente(x, z) < 0.14 and im.get_pixel(int((x + 512) / 2.0), int((z + 512) / 2.0)).r > 0.8: mejor = h; p = Vector3(x, h, z)
			mira = p + Vector3(30, -6, 30); print("cerro ", p)
		j.global_position = g.mundo.suelo(p.x, p.z) + Vector3(0, 0.05, 0); j.velocity = Vector3.ZERO; j.mirar_a(mira + Vector3(0, 1, 0)); j.cuerpo.rotation.y = j.giro
		g.hora = 0.36; g.lluvia = 0.0; g.hud._avisos = []
		root.disable_3d = true; await cuadros(10); root.disable_3d = false; RenderingServer.render_loop_enabled = true; g.hora = 0.36; await cuadros(4)
		var v = info(0); var so = info(1); print("medida ", n, " pos ", j.global_position, " tri ", v[0], " draws ", v[1], " tri_sombra ", so[0], " draws_sombra ", so[1])
		root.get_texture().get_image().save_png(OS.get_environment("SAL") + n + ".png")
		g.mundo._pasto.visible = false; await cuadros(2); var w = info(0); print("sinpasto ", n, " pasto_tri ", v[0] - w[0], " pasto_draws ", v[1] - w[1]); g.mundo._pasto.visible = true
	quit()
