extends SceneTree
var E
var g
func espera(s: float): await create_timer(s, false).timeout
func ok(c: bool, t: String): print(("BIEN  " if c else "FALLA ") + t)
func tecla(a: String, s: float): Input.action_press(a); await espera(s); Input.action_release(a)
func boton(a: String):
	var e := InputEventAction.new(); e.action = a; e.pressed = true; root.push_input(e); await process_frame; await process_frame
func entrar():
	change_scene_to_file("res://juego.tscn"); await process_frame; await process_frame; g = current_scene
	while not g.listo: await process_frame
	while g.hud._linea >= 0: g.hud._t_linea = 99.0; await process_frame
	await espera(0.3)
func _initialize():
	E = root.get_node("Estado"); E.nueva(); E.partida.paso = 0
	await entrar(); var j = g.jugador
	var p: Vector3 = j.global_position; await tecla("adelante", 3.0); var d := Vector2(j.global_position.x - p.x, j.global_position.z - p.z).length(); ok(d > 6 and d < 12, "camina %.1f m en 3 s" % d)
	p = j.global_position; Input.action_press("correr"); await tecla("adelante", 2.0); Input.action_release("correr"); d = Vector2(j.global_position.x - p.x, j.global_position.z - p.z).length(); ok(d > 8, "corre %.1f m en 2 s, energía %d, clip %s" % [d, j.energia, j._clip])
	p = j.global_position; Input.action_press("saltar"); await espera(0.05); Input.action_release("saltar"); await espera(0.3); ok(j.global_position.y > g.mundo.altura(j.global_position.x, j.global_position.z) + 0.6, "salta %.2f" % (j.global_position.y - p.y)); await espera(1.0); ok(j.is_on_floor(), "cae al suelo")
	p = j.global_position; Input.action_press("izquierda"); Input.action_press("esquivar"); await espera(0.05); Input.action_release("esquivar"); await espera(0.35); Input.action_release("izquierda"); ok(p.distance_to(j.global_position) > 2.0, "esquiva %.1f m" % p.distance_to(j.global_position))
	Input.action_press("agacharse"); await espera(0.05); Input.action_release("agacharse"); await espera(0.3); ok(j.agachado and j._clip == "crouch", "se agacha")
	Input.action_press("agacharse"); await espera(0.05); Input.action_release("agacharse")
	Input.action_press("apuntar"); await espera(0.4); var f: int = E.partida.inv.flechas; await tecla("atacar", 0.1); await espera(0.3); ok(E.partida.inv.flechas == f - 1, "dispara, clip " + j._clip); Input.action_release("apuntar")
	await espera(1); Input.action_press("machete"); await espera(0.05); Input.action_release("machete"); await espera(0.2); await tecla("atacar", 0.1); ok(j.arma == 0 and j._clip == "attack" and j._m.mallas.machete.visible and not j._m.mallas.arco.visible, "machete")
	j.global_position = Vector3(120, 0, -290); await espera(1.5); p = j.global_position; ok(j.nadando and j._clip == "swim_idle", "nada a %.2f" % p.y); await tecla("adelante", 1.5); ok(p.distance_to(j.global_position) > 1.8, "avanza nadando")
	for k in ["pausa", "pausa", "inventario", "inventario", "mapa", "pausa"]: await boton(k); print("   ", k, " panel ", g.panel.visible, " ", g.panel.pag, " pausa ", paused)
	ok(not paused and not g.panel.visible and not root.disable_3d, "abre y cierra el panel")
	j.global_position = g.mundo.sitios.mirador + Vector3(0, 0.5, 0); E.partida.paso = 3; E.partida.inv.madera = 9; E.partida.puntos = 2; E.aprender("pulso"); await espera(0.5); g.guardar(); p = j.global_position
	change_scene_to_file("res://main.tscn"); await process_frame; await process_frame; ok(current_scene.zonas.size() == 4, "menú con Continuar")
	E.nueva(); ok(E.cargar(), "carga"); await entrar(); ok(g.jugador.global_position.distance_to(p) < 1.5 and E.partida.inv.madera == 9 and E.tiene("pulso") and g.historia.paso() == 3 and typeof(E.partida.inv.madera) == TYPE_INT, "continúa donde quedó")
	var t := Time.get_ticks_usec(); for i in 120: await process_frame
	print("lógica por cuadro %.2f ms" % ((Time.get_ticks_usec() - t) / 120000.0))
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://partida.json")); quit()
