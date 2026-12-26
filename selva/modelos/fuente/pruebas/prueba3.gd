extends SceneTree
var E
func espera(s: float): await create_timer(s, true).timeout
func ok(c: bool, t: String): print(("BIEN  " if c else "FALLA ") + t)
func tecla(k):
	for p in [true, false]:
		var e := InputEventKey.new(); e.physical_keycode = k; e.keycode = k; e.pressed = p; Input.parse_input_event(e); await espera(0.07)
func clic(l, id: String):
	for z in l.zonas:
		if z[1] == id:
			var p: Vector2 = z[0].get_center() * l._esc + l._des
			var m := InputEventMouseMotion.new(); m.position = p; m.global_position = p; root.push_input(m, true); await process_frame
			for b in [true, false]:
				var e := InputEventMouseButton.new(); e.position = p; e.global_position = p; e.button_index = MOUSE_BUTTON_LEFT; e.pressed = b; root.push_input(e, true); await process_frame
			return
	print("no está ", id, l.zonas.map(func(z): return z[1]))
func _initialize():
	E = root.get_node("Estado"); E.probando = true; root.size = Vector2i(1920, 1080)
	change_scene_to_file("res://main.tscn"); await espera(0.3); var m = current_scene
	await clic(m, "config"); await espera(0.2); ok(m.panel.visible, "clic en configuración"); await clic(m.panel, "p_SONIDO"); ok(m.panel._op == "SONIDO", "pestaña sonido")
	var v = E.config.musica; await espera(0.1); await clic(m.panel, "a_musica"); ok(E.config.musica != v, "cambia la música %s a %s" % [v, E.config.musica])
	await tecla(KEY_ESCAPE); ok(not m.panel.visible, "Esc cierra"); await clic(m, "nueva"); await espera(1.5)
	var g = current_scene; ok(g.name == "Juego", "nueva partida")
	while not g.listo: await process_frame
	ok(g.hud._linea == 0, "introducción"); await espera(1.0)
	for k in 9:
		if g.hud._linea >= 0: await tecla(KEY_E); await espera(1.0)
	ok(g.hud._linea == -1 and g.jugador.libre, "E salta la introducción")
	await espera(0.3); ok(g.cerca != null, "la nota está al alcance al empezar (%s)" % [g.cerca.texto if g.cerca and g.cerca.has("texto") else g.cerca])
	g.jugador.global_position = g.mundo.sitios.inicio + Vector3(1.6, 0.2, 0.3); await espera(0.4); await tecla(KEY_E); await espera(0.6); ok(not g.hud._nota.is_empty(), "E abre la nota"); await tecla(KEY_E); await espera(0.5); ok(g.hud._nota.is_empty() and g.jugador.libre, "E la cierra y no se vuelve a abrir")
	var p: Vector3 = g.jugador.global_position; var e := InputEventKey.new(); e.physical_keycode = KEY_W; e.pressed = true; Input.parse_input_event(e); await espera(1.0); e = e.duplicate(); e.pressed = false; Input.parse_input_event(e); ok(p.distance_to(g.jugador.global_position) > 2, "W camina")
	E.partida.puntos = 2; await tecla(KEY_K); await espera(0.3); ok(g.panel.visible and paused, "K abre habilidades"); await clic(g.panel, "c_1"); await espera(0.2); await clic(g.panel, "n_pulso"); ok(E.tiene("pulso"), "aprende con un clic"); await clic(g.panel, "n_tiempo"); ok(not E.tiene("tiempo"), "no deja saltarse pasos")
	await tecla(KEY_ESCAPE); await tecla(KEY_ESCAPE); ok(not paused, "Esc dos veces vuelve al juego")
	await tecla(KEY_ESCAPE); await espera(0.2); await clic(g.panel, "m_conf"); await espera(0.1); ok(g.panel._config, "configuración desde el juego"); await tecla(KEY_ESCAPE); await espera(0.1); await clic(g.panel, "m_seguir"); ok(not paused, "seguir jugando")
	await tecla(KEY_ESCAPE); await espera(0.2); await clic(g.panel, "m_menu"); await espera(0.5); ok(current_scene.name == "Menu" and not paused, "salir al menú")
	quit()
