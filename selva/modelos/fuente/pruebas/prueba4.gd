extends SceneTree
# Lo que reportó quien juega: venda con el dedo, arco sin flechas, aguante de los animales; y coherencia de cada paso
var E
var g
func espera(s: float): await create_timer(s, true).timeout
func ok(c: bool, t: String): print(("BIEN  " if c else "FALLA ") + t)
func toque(p: Vector2, seg := 0.12):
	for b in [true, false]:
		var e := InputEventScreenTouch.new(); e.index = 0; e.position = root.get_final_transform() * p; e.pressed = b; Input.parse_input_event(e); await espera(seg if b else 0.1)
func boton(b: String, seg := 0.12): await toque(g.tactil._donde(b), seg)
func pildora(i): await toque(g.tactil._pildoras[i][0].get_center())
func en_panel(id: String):
	for z in g.panel.zonas:
		if z[1] == id: await toque(z[0].get_center() * g.panel._esc + g.panel._des); return
	print("FALLA no está en el panel ", id)
func ir(p: Vector3): g.jugador.global_position = g.mundo.suelo(p.x, p.z) + Vector3(0, 0.2, 0); g.jugador.velocity = Vector3.ZERO
func recoger_marca() -> bool:
	var m = g.historia.marca(); if m == null: return false
	ir(m); await espera(0.35)
	if g.cerca == null: return false
	Input.action_press("usar"); await espera(0.1); Input.action_release("usar"); await espera(0.6); return true
func _initialize():
	E = root.get_node("Estado"); E.probando = true; E.tactil = true; root.content_scale_size = Vector2i(2336, 1080); root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_IGNORE; E.nueva(); seed(7)
	change_scene_to_file("res://juego.tscn"); await process_frame; await process_frame; g = current_scene
	while not g.listo: await process_frame
	while g.hud._linea >= 0: g.hud._t_linea = 99.0; await process_frame
	await espera(1.8); E.tactil = true; var h = g.historia
	E.partida.paso = 1; var n := 0
	while h.paso() == 1 and n < 14: await recoger_marca(); h._busca_t = -9999; n += 1
	ok(h.paso() == 2, "el rombo lleva a la madera y la fibra (%d paradas)" % n)
	E.partida.inv.fibra = 2; ir(g.mundo.sitios.campamento + Vector3(1.3, 0, 1.3)); await espera(0.4); Input.action_press("usar"); await espera(0.1); Input.action_release("usar"); await espera(0.4)
	ok(h.paso() == 3 and E.partida.inv.fibra == 0, "fogata: gasta la fibra, quedan %d" % E.partida.inv.fibra); print("   ", h.tarea())
	print("   tam ", g.tactil.size, " ", root.get_final_transform(), " ", g.tactil._donde("curar"), " u ", g.tactil._u, " jug ", g.tactil._jugando())
	ok(g.tactil._hay("curar"), "el botón de curar se ve desde ya"); await boton("curar"); ok("3 de fibra" in g.hud._corto[0], "sin venda explica: " + g.hud._corto[0])
	n = 0
	while E.partida.inv.fibra < 3 and n < 8: await recoger_marca(); h._busca_t = -9999; n += 1
	ok(E.partida.inv.fibra >= 3, "junta fibra siguiendo el rombo (%d paradas)" % n); print("   ", h.tarea(), " pide ", h.pide()); await espera(0.4)
	await pildora(3); await espera(0.4); ok(g.panel.visible and g.panel.pag == "INVENTARIO", "la mochila abre con el dedo")
	await en_panel("r_trampas"); ok("Te falta" in g.panel._dijo[0], "si falta algo lo dice: " + g.panel._dijo[0])
	await en_panel("r_vendas"); ok(E.partida.inv.vendas == 1, "fabrica la venda con el dedo: " + g.panel._dijo[0]); await en_panel("atras"); await espera(0.4); ok(not g.panel.visible, "cierra"); print("   ", h.tarea(), " pide ", h.pide())
	var v: float = g.jugador.vida; await boton("curar"); await espera(0.4); ok(g.jugador.vida > v and h.paso() == 4, "se cura %d a %d y la misión avanza" % [v, g.jugador.vida])
	# descansar también cuenta
	E.partida.paso = 3; E.partida.cuenta = 0; g.jugador.vida = E.vida_max(); await espera(0.3); ok(h.paso() == 4, "si ya estás sano, el paso no se atora")
	# sin flechas
	E.partida.inv.flechas = 1; g.jugador.poner_arma(1); await toque(g.tactil._donde("fuego"), 1.0); await espera(0.2); ok(E.partida.inv.flechas == 0, "dispara la última"); ok(not g.jugador._arquero.con_flecha, "no busca otra en el carcaj"); await espera(1.2)
	var e := InputEventScreenTouch.new(); e.index = 0; e.position = root.get_final_transform() * g.tactil._donde("fuego"); e.pressed = true; Input.parse_input_event(e); await espera(0.7)
	ok(not g.jugador.apuntando and g.jugador.tension == 0.0 and g.jugador._arquero.peso == 0.0, "sin flechas no tensa ni levanta el arco: " + g.hud._corto[0]); e = e.duplicate(); e.pressed = false; Input.parse_input_event(e); await espera(0.2); ok(E.partida.inv.flechas == 0, "ni dispara")
	print("   ", h.tarea()); ok(h.marca() != null, "el paso 4 marca una presa")
	# cuántas flechas aguanta cada quien: arco tenso, al cuerpo, sin mejoras
	g.jugador._sin_dano = 9999
	var base := 22.0 * 1.28; var malos := []
	for tipo in ["cria", "carpincho", "ocelote", "cierva", "venado", "pecari", "jaguar", "pantera", "caiman", "tapir", "ciervo_mutante", "jaguar_mutante", "caiman_mutante", "tapir_mutante"]:
		var q := []
		for ca in [1.0, 2.0]:
			var a = g.crear_animal(tipo, g.mundo.suelo(g.jugador.global_position.x + 60, g.jugador.global_position.z)); var c := 0
			a.set_process(false)
			while a.vivo() and c < 60: a.recibir(base * ca, g.jugador.global_position, true, ca > 1); a.aturdido = 0; c += 1
			q.append(c); g.interactivos = g.interactivos.filter(func(x): return x.get("animal") != a); g.quitar_animal(a) if a in g.animales else null
		print("   flechas ", tipo, " cuerpo ", q[0], " cabeza ", q[1]); if q[0] < 2 and not tipo.begins_with("cria"): malos.append(tipo)
	ok(malos.is_empty(), "ninguno cae de una sola flecha al cuerpo %s" % [malos])
	var a = g.crear_animal("venado", g.mundo.suelo(g.jugador.global_position.x + 12, g.jugador.global_position.z)); a.recibir(base, g.jugador.global_position); a.flechazo(); var v0: float = a.vida; await espera(3.0); ok(a.vida < v0 - 3 and a.herido() < 1.0 and a.estado == "huye", "herido huye, sangra (%.0f a %.0f) y corre al %d%%" % [v0, a.vida, a.herido() * 100])
	a.recibir(999, g.jugador.global_position); await espera(0.3); ok(h.marca() != null and "Despoja" in h.tarea()[0], "marca el despojo: " + h.tarea()[0]); var u = g.interactivos.filter(func(x): return x.get("animal") == a)[0]; u.usar.call(); ok(E.partida.inv.flechas == 1, "recupera flechas al despojar"); ok(h.paso() == 5, "avanza")
	# descansar o viajar con algo encima
	var b = g.crear_animal("jaguar", g.mundo.suelo(g.jugador.global_position.x + 10, g.jugador.global_position.z)); b.estado = "persigue"; b.alerta = 1; ok(g.perseguido(), "no deja dormir si te cazan"); g.quitar_animal(b)
	# textos: en el celular ningún paso habla de teclas
	var mal := []
	for p in 16:
		E.partida.paso = p; var t: Array = h.tarea()
		for k in ["Tab", "clic", "Alt", " V ", "W A S", "Presiona", " H ", "ratón"]: if k in t[1] or k in t[0]: mal.append([p, k])
		if p < 13 and p != 3 and h.marca() == null and p not in [0]: mal.append([p, "sin lugar"])
	ok(mal.is_empty(), "los 16 pasos tienen texto de celular y lugar %s" % [mal])
	E.partida.paso = 11; E.partida.inv.hierba = 4; E.partida.inv.vendas = 0; E.partida.inv.carne = 0; E.partida.inv.fibra = 0; g.jugador.vida = 50; g.curar(); ok(E.partida.inv.hierba == 4, "no gasta la hierba del antídoto: " + g.hud._corto[0])
	g.jugador._sin_dano = 0
	E.partida.paso = 6; var mz = null
	for k in 400:
		var q := Vector3(g.mundo.mancha.x + cos(k * 2.4) * k * 0.5, 0, g.mundo.mancha.y + sin(k * 2.4) * k * 0.5)
		if g.mundo.altura(q.x, q.z) < -2.5 and g.mundo.contaminado(q): mz = q; break
	if mz: g.jugador.global_position = Vector3(mz.x, -1.0, mz.z); g.jugador.vida = 80; await espera(2.0); ok(g.jugador.vida < 78, "el agua morada lastima: 80 a %.0f" % g.jugador.vida)
	else: print("FALLA no hay agua morada")
	quit()
