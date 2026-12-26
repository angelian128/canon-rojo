extends SceneTree
# animaciones nuevas dentro del juego: nado, ataques, rugido, caimán en el agua
var E
var g
func ok(c, t): print(("BIEN  " if c else "FALLA ") + str(t))
func espera(s): for i in int(s * 30): await process_frame
func _initialize():
	E = root.get_node("Estado"); E.probando = true; E.nueva(); RenderingServer.render_loop_enabled = false
	change_scene_to_file("res://juego.tscn"); await process_frame; await process_frame; g = current_scene
	while not g.listo: await process_frame
	root.disable_3d = true
	var j = g.jugador; j.libre = true
	# --- nadar
	var w = null
	for i in 4000:
		var x := randf_range(-400, 400); var z := randf_range(-400, 400)
		if g.mundo.altura(x, z) < -2.6 and g.mundo.altura(x + 6, z) < -2.4 and g.mundo.altura(x, z - 8) < -2.4 and g.mundo.altura(x, z + 8) < -2.4 and not g.mundo.contaminado(Vector3(x, 0, z)): w = Vector3(x, -1.1, z); break
	j.global_position = w; j.giro = 0.0; await espera(1.5)
	ok(j.nadando and j._clip == "swim_idle", "quieto en el agua flota: " + j._clip)
	var sk: Skeleton3D = j._m.raiz.find_children("*", "Skeleton3D", true, false)[0]
	var hu := func(n): return sk.global_transform * sk.get_bone_global_pose(sk.find_bone(n)).origin
	ok(hu.call("head").y > 0.0 and hu.call("hips").y < 0.0, "a flote: cabeza %.2f y cadera %.2f respecto al agua" % [hu.call("head").y, hu.call("hips").y])
	Input.action_press("adelante"); await espera(1.6)
	var v := Vector3(j.velocity.x, 0, j.velocity.z).normalized(); var c: Vector3 = hu.call("head") - hu.call("hips")
	ok(j._clip == "swim" and v.dot(c.normalized()) > 0.8, "nada con la cabeza por delante (%.2f de 1), va a %.1f m/s" % [v.dot(c.normalized()), j.velocity.length()])
	ok(absf(hu.call("chest").y) < 0.3 and hu.call("head").y > -0.05, "pecho %.2f y cabeza %.2f al ras del agua" % [hu.call("chest").y, hu.call("head").y])
	ok(not j._m.mallas.arco.visible and not j._m.mallas.machete.visible, "guarda las armas al nadar")
	Input.action_release("adelante")
	var s = g.mundo.sitios; j.global_position = g.mundo.suelo(s.campamento.x + 4, s.campamento.z + 4); await espera(1)
	ok(j._m.mallas.arco.visible or j._m.mallas.machete.visible, "las saca en tierra")
	# --- depredadores
	for q in ["jaguar", "ocelote", "jaguar_mutante", "ciervo_mutante", "tapir_mutante", "caiman", "caiman_mutante"]:
		for a in g.animales.duplicate(): g.quitar_animal(a)
		if not g.crear_animal("cria", Vector3(300, 0, 300)).t.has("dano") and q == "ocelote": continue
		j.vida = 100; j.muerto = false; j.global_position = g.mundo.suelo(s.campamento.x + 4, s.campamento.z + 4); var p: Vector3 = j.global_position + Vector3(9, 0, 0)
		var a = g.crear_animal(q, g.mundo.suelo(p.x, p.z)); a.casa = p; a.despertar(); var clips := {}; var golpes := 0; var va: float = j.vida; var cerca := 99.0
		for i in 30 * 14:
			await process_frame; clips[a._clip] = true
			if j.vida < va: golpes += 1
			j.vida = 100.0; va = 100.0; j._sin_dano = 0
			cerca = minf(cerca, a.global_position.distance_to(j.global_position))
		ok(golpes > 0 and clips.size() >= 3, "%s pega %d veces en 14 s, usa %s" % [q, golpes, clips.keys()])
	# --- golpe se siente, muere, y el caimán nada
	for a in g.animales.duplicate(): g.quitar_animal(a)
	var p2: Vector3 = j.global_position + Vector3(7, 0, 0); var b = g.crear_animal("jaguar", g.mundo.suelo(p2.x, p2.z)); await espera(0.3)
	b.recibir(25.0, j.global_position); await espera(0.08); ok(b._iner._go.length() > 0.02, "el flechazo lo sacude %.2f" % b._iner._go.length())
	b.recibir(999.0, j.global_position); await espera(2); ok(b._clip == "die", "muere")
	var b2 = g.crear_animal("caiman", w); await espera(1); ok(b2._clip == "swim", "el caimán nada: " + b2._clip)
	quit()
