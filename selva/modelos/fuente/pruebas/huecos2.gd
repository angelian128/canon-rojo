extends SceneTree
# 1) giro en cerro, mirador e inicio: compara cada vista con las cajas reales y con cajas enormes (nada se descarta). Deben ser idénticas.
# 2) camina 10 m con el tiempo detenido: cuánto cambia la imagen por paso, con relevo de mallas y con una sola malla.
var E; var g; var cam
func cuadros(n): for i in n: await process_frame
func img() -> Image: await cuadros(3); return root.get_texture().get_image()
func dif(a: Image, b: Image) -> Array:
	var x := a.get_data(); var y := b.get_data(); var n := 0; var tot := 0; var paso: int = x.size() / (a.get_width() * a.get_height())
	for i in range(0, x.size(), paso): var d: int = absi(x[i + 1] - y[i + 1]); tot += d; if d > 24: n += 1
	return [n, snappedf(float(tot) / (x.size() / paso), 0.001)]
func _initialize():
	E = root.get_node("Estado"); E.probando = true; root.mode = Window.MODE_WINDOWED; root.size = Vector2i(960, 540); E.nueva()
	E.config.merge({"vegetacion": 2, "sombras": 0, "calidad": 0, "ssao": false, "niebla": false, "luz": 0, "acabado": false, "auto": false, "escala": 100}, true); E.aplicar_config()
	change_scene_to_file("res://juego.tscn"); await cuadros(2); g = current_scene
	while not g.listo: await process_frame
	g.hud.visible = false; g._t_clima = 9999; g.hora = 0.36
	for x in [g.manadas, g.fauna, g.jugador, g.historia]: x.process_mode = Node.PROCESS_MODE_DISABLED
	g.jugador.visible = false; g.fauna.visible = false
	for a in g.animales: a.visible = false
	cam = Camera3D.new(); g.add_child(cam); cam.fov = 70; cam.current = true; await cuadros(2)
	g.process_mode = Node.PROCESS_MODE_DISABLED; Engine.time_scale = 0.0
	var m = g.mundo; var s = m.sitios; var parte := OS.get_environment("PARTE")
	g._sol.shadow_enabled = false; root.size = Vector2i(800, 450)
	for c in m.get_children(): if c is Node3D and c != m._pasto and not (c is OccluderInstance3D) and not str(c.name).contains("oc") and (c is MultiMeshInstance3D or c == m.get("agua")): c.visible = false
	if parte == "giro":
		for p in [["cerro", Vector3(-4, 0, 124)], ["otravez", Vector3(-4, 0, 124)]]:
			var o: Vector3 = p[1]; o.y = m.altura(o.x, o.z) + 1.8; cam.global_position = o; m.seguir(o, o)
			for k in 1:
				cam.rotation = Vector3(-0.12, k * PI / 2 + 0.4, 0); var a = await img(); var a2 = await img()
				for q in m._cuadros: for n in m._cuadros[q]: n.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
				var b = await img(); a.save_png(OS.get_environment("S") + "/ha_%s.png" % p[0]); b.save_png(OS.get_environment("S") + "/hb_%s.png" % p[0]); print("giro ", p[0], k, " control ", dif(a, a2), " cajas ", dif(a, b))
				for q in m._cuadros: for n in m._cuadros[q]: n.custom_aabb = m._caja(q)
				root.use_occlusion_culling = false; var c = await img(); print("giro ", p[0], k, " oclusion ", dif(a, c)); root.use_occlusion_culling = true
	else:
		var d: Vector3 = (s.campamento - s.inicio); d.y = 0; d = d.normalized(); var ims := []
		for modo in 2:
			var ant: Image = null; var l := []
			m.set("_prueba", modo)
			for k in 14:
				var o: Vector3 = s.inicio + d.rotated(Vector3.UP, 0.7) * k * 0.4; o.y = m.altura(o.x, o.z) + 1.8; cam.global_position = o; cam.look_at(o + d.rotated(Vector3.UP, 0.7) * 10 + Vector3(0, -1.2, 0)); m._ojo_pasto = Vector3(9999, 0, 0); m.seguir(o, o)
				if modo == 1:
					# una sola malla en todo el campo, como antes
					m.mat_pasto.set_shader_parameter("nivel", 0)
					for q in m._cuadros: m._cuadros[q][0].visible = true; m._cuadros[q][1].visible = false
				var i = await img()
				if ant: l.append(dif(ant, i)[1])
				ant = i; if modo == 0 and k % 3 == 0: i.save_png(OS.get_environment("S") + "/paso_%d.png" % k)
			print("caminar ", ["con relevo", "una malla"][modo], " ", l)
	quit()
