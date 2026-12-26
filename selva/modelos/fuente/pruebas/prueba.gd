extends SceneTree
# Juega la historia completa sin pantalla
var E
var g
func espera(s: float): await create_timer(s, false).timeout
func ok(c: bool, t: String): print(("BIEN  " if c else "FALLA ") + t)
func ir(p: Vector3): g.jugador.global_position = g.mundo.suelo(p.x, p.z) + Vector3(0, 0.3, 0); g.jugador.velocity = Vector3.ZERO
func usar(txt: String) -> bool:
	for u in g.interactivos.duplicate():
		if u.texto == txt and u.pos.distance_to(g.jugador.global_position) < 6.0:
			u.usar.call(); return true
	return false
func cerrar_nota(): await espera(0.6); g.hud._nota = []; g.jugador.libre = true
func pasar():
	while g.hud._linea >= 0: g.hud._t_linea = 99.0; await process_frame
func _initialize():
	E = root.get_node("Estado"); E.probando = true
	change_scene_to_file("res://main.tscn"); await process_frame; await process_frame
	var m = current_scene; print("menu ", m.zonas.size()); m.panel.abrir("GRÁFICOS"); await process_frame; m.panel.cerrar()
	E.nueva(); var t0 := Time.get_ticks_msec()
	change_scene_to_file("res://juego.tscn"); await process_frame; await process_frame
	g = current_scene
	while not g.listo: await process_frame
	print("carga ", (Time.get_ticks_msec() - t0) / 1000.0, " s  animales ", g.animales.size(), " cosas ", g.cosas.size(), " sitios ", g.mundo.sitios.inicio, g.mundo.sitios.campamento, g.mundo.sitios.nidos)
	await pasar(); await espera(0.3); ok(g.jugador.libre, "abre la historia")
	ok(usar("Leer tu nota"), "nota"); ok(g.historia.paso() == 1, "paso 1"); await cerrar_nota()
	var n := 0
	for c in g.cosas:
		if c.que in ["madera", "fibra"] and g.historia.paso() == 1 and n < 60:
			ir(c.pos); g._ver_cosas(); await physics_frame
			if c.nodo and ((c.que == "madera" and E.partida.inv.madera < 4) or (c.que == "fibra" and E.partida.inv.fibra < 2)): g._recoger(c); n += 1
	ok(g.historia.paso() == 2, "recursos %s" % E.partida.inv)
	ir(g.mundo.sitios.campamento + Vector3(1.5, 0, 0)); await espera(0.2); ok(usar("Encender la fogata"), "fogata"); ok(g.historia.paso() == 3, "paso 3")
	E.partida.inv.fibra = 6; ok(E.fabricar(E.RECETAS[1]) or E.partida.inv.vendas > 0, "venda"); await espera(0.2); g.curar(); await espera(1.5); g.curar(); g.jugador.vida = E.vida_max(); await espera(0.5); ok(g.historia.paso() == 4, "curado, paso %d vida %d" % [g.historia.paso(), g.jugador.vida])
	print("seres ", g.manadas.seres.size(), " cerca ", g.animales.size())
	var se = g.manadas.cerca(g.mundo.sitios.campamento, ["venado"]); ir(se.pos + Vector3(30, 0, 0)); await espera(2.0)
	# caza real con flechas
	var v = null
	for a in g.animales:
		if a.tipo == "venado" and a.vivo() and (v == null or a.global_position.y > v.global_position.y): v = a
	print("seres venado: alto ", v.global_position.y if v else -99.0, " ser ", se.pos, " nodo ", se.nodo)
	ir(v.global_position + Vector3(9, 0, 0)); E.partida.inv.flechas = 40
	for k in 30:
		if not v.vivo(): break
		g.jugador.mirar_a(v.centro()); await espera(0.15)
		var c = g.jugador.cam; c.look_at(v.centro()); g.disparar(); await espera(0.35)
		if g.jugador.global_position.distance_to(v.global_position) > 14: ir(v.global_position + Vector3(7, 0, 0))
	ok(not v.vivo(), "venado cazado, flechas %d" % E.partida.inv.flechas)
	ir(v.global_position + Vector3(1, 0, 0)); await espera(0.2); ok(usar("Despojar"), "despojar"); ok(g.historia.paso() == 5, "paso 5")
	g.usar_instinto(); await process_frame; await process_frame; ok(g.historia._huellas[5].visible, "huellas %d" % g.historia._huellas.size())
	ir(g.mundo.sitios.mirador + Vector3(6, 0, 0)); await espera(9.5); ok(g.historia.paso() == 6, "encuentro"); ok(g.jugador.libre, "libre")
	for i in 2:
		ir(g.manadas.cerca(g.jugador.global_position, ["jaguar_mutante"]).pos + Vector3(14, 0, 0)); await espera(1.0)
		for a in g.animales.duplicate():
			if a.vivo() and a.t.get("mutante", false) and a.tipo == "jaguar_mutante":
				ir(a.global_position + Vector3(2.2, 0, 0)); E.partida.inv.flechas = 30; g.jugador.vida = 100
				await espera(2.5); print("   vida tras pelea ", g.jugador.vida, " estado ", a.estado)
				for k in 14:
					if not a.vivo(): break
					var d = a.global_position - g.jugador.global_position; g.jugador.cuerpo.rotation.y = atan2(-d.x, -d.z); g.golpe_machete(); await espera(0.1)
					if d.length() > 3: ir(a.global_position + Vector3(1.8, 0, 0))
				break
	ok(g.historia.paso() == 7, "mutantes, paso %d" % g.historia.paso())
	ir(g.mundo.sitios.estacion + Vector3(0, 0, 12)); await espera(0.4); ok(g.historia.paso() == 8, "estación")
	ir(g.mundo.sitios.estacion + Vector3(3, 0, -1)); await espera(0.3); ok(usar("Leer la bitácora"), "bitácora"); await cerrar_nota(); ok(g.historia.paso() == 9, "paso 9"); ir(g.mundo.sitios.estacion + Vector3(-1, 0, -1)); await espera(0.3); ok(usar("Usar la radio"), "radio")
	for k in 26: await espera(0.3); g.hud._frase[1] = -1.0
	ok(g.historia.paso() == 10 and E.partida.encargos.has("radio"), "Inés, paso %d %s" % [g.historia.paso(), E.partida.encargos.keys()])
	for ne in g.historia._nidos.duplicate():
		ir(ne.pos + Vector3(3, 0, 0)); g.jugador.vida = 100; await espera(0.3)
		for k in 12: g.historia.machete(ne.pos, 30.0); await process_frame
	ok(g.historia.paso() == 11, "nidos"); ok(E.partida.mutacion, "mutación abierta")
	E.partida.inv.hierba = 4; E.fabricar(E.RECETAS[3]); await espera(0.2); ok(g.historia.paso() == 12, "antídoto")
	E.partida.puntos = 40
	for id in E.HABILIDADES: E.aprender(id)
	for id in E.HABILIDADES: E.aprender(id)
	ok(E.partida.habilidades.size() == 20, "habilidades %d" % E.partida.habilidades.size())
	ir(g.mundo.sitios.arena); await espera(4.0); ok(g.jefe != null and g.jefe.estado in ["persigue", "ataca"], "jefe activo")
	var al = g.jefe
	g.jugador._sin_dano = 999
	for q in g.historia._lugares:
		if q.encargo in ["leyendas"]:
			ir(q.ser.pos + Vector3(6, 0, 0)); await espera(1.0)
			var b = q.ser.nodo
			if b == null: print("sin nodo ", q.i, " ", q.ser.pos, " jug ", g.jugador.global_position, " anim ", g.animales.size(), " en lista ", q.ser in g.manadas.seres, " muerto ", g.jugador.muerto); continue
			while b.vivo(): b.recibir(400, g.jugador.global_position); await process_frame
		else:
			ir(q.pos); await espera(0.25); g.jugador.libre = true
			for u in g.interactivos.duplicate():
				if not u.has("animal") and u.pos.distance_to(q.pos) < 0.1: u.usar.call(); break
			await cerrar_nota()
	print("   encargos hechos ", E.partida.encargos_hechos, " equipo ", E.partida.equipo); ok(E.partida.encargos_hechos.size() == 5, "encargos")
	E.partida.encargos["carta"] = []; g.historia._hablar(); ok("carta" in E.partida.encargos_hechos, "carta")
	g.historia.evento("muerte_jugador", null); g._soltar_jefe() if g.has_method("_soltar_jefe") else null
	ir(g.mundo.sitios.arena); await espera(4.0); al = g.jefe if g.jefe else al
	while g.jefe != null and al.vida > 5: al.recibir(90, g.jugador.global_position); await espera(0.5)
	al.recibir(900, g.jugador.global_position); await espera(0.3)
	ok(g.historia.paso() == 14, "jefe vencido, paso %d" % g.historia.paso())
	ir(al.global_position + Vector3(3, 0, 0)); await physics_frame; await physics_frame; g._buscar_cerca()
	for u in g.interactivos.duplicate():
		if u.has("usar2"): u.usar2.call()
	await espera(9.5); await pasar(); await espera(0.3); ok(g.historia.paso() == 15 and E.partida.final == "antidoto", "final"); ok(g.mundo.mancha.z < 2, "agua limpia")
	print("   mutantes tras el final ", g.manadas.seres.filter(func(x): return x.t.get("mutante", false)).size()); g.poner_trampa(); g.panel.abrir("HABILIDADES")
	for p in g.panel.PAGINAS: g.panel._ir(p); await process_frame; await process_frame
	g.panel.pag = "MISIONES"; g.panel._lista = "NOTAS"; g.panel._fila = "oeste"; await process_frame; await process_frame; g.panel.pag = "HABILIDADES"; g.panel._camino = 1; await process_frame; await process_frame
	g.panel.abrir("GRÁFICOS"); await process_frame; g.panel.atras(); g.panel.cerrar(); await process_frame
	g.jugador._sin_dano = 0; g.jugador.danar(9999, Vector3.ZERO); g.jugador._sin_dano = 0; g.jugador.danar(9999, Vector3.ZERO); ok(g.jugador.muerto, "muere")
	await espera(6.5); ok(not g.jugador.muerto, "revive")
	g.viajar(g.mundo.sitios.campamento); await espera(2.5); ok(g.jugador.global_position.distance_to(g.mundo.sitios.campamento) < 5, "viaje")
	quit()
