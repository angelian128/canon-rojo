extends SceneTree
# costo por cuadro sin dibujar, caminando por el valle
func _initialize():
	var E = root.get_node("Estado"); E.probando = true; E.nueva(); E.partida.paso = 6; change_scene_to_file("res://juego.tscn"); await process_frame; await process_frame; var g = current_scene
	while not g.listo: await process_frame
	g.hud._linea = -1; g.jugador.libre = true; g.jugador._sin_dano = 9999.0; var l := []; var t0 := Time.get_ticks_usec()
	for n in ["", "sin fauna", "sin manadas", "sin animales", "sin juego", "sin hud", "sin mundo"].slice(0, 1):
		if n == "sin fauna": g.fauna.process_mode = Node.PROCESS_MODE_DISABLED
		if n == "sin manadas": g.manadas.process_mode = Node.PROCESS_MODE_DISABLED
		if n == "sin animales": for a in g.animales: a.process_mode = Node.PROCESS_MODE_DISABLED
		if n == "sin hud": g.hud.process_mode = Node.PROCESS_MODE_DISABLED; g.hud.visible = false; g.tactil.visible = false
		l.clear()
		for k in 240:
			g.jugador.global_position += Vector3(0.12, 0, 0.05); g.jugador.global_position.y = g.mundo.altura(g.jugador.global_position.x, g.jugador.global_position.z) + 0.1; var a := Time.get_ticks_usec(); await process_frame; l.append((Time.get_ticks_usec() - a) / 1000.0)
		l.sort(); print("costo ", n, " mediana ", l[120], " p95 ", l[228], " max ", l[-1], " animales ", g.animales.size())
	quit()
