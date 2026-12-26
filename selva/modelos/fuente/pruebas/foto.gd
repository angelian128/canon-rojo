extends SceneTree
# Fotos rápidas: cada escena espera pocos cuadros. Lista en la variable FOTOS
var E
var g
func cuadros(n): for i in n: await process_frame
func foto(n):
	print("foto_prep ", Time.get_ticks_msec() / 1000.0); root.disable_3d = false; RenderingServer.render_loop_enabled = true; await cuadros(1); print("foto_1 ", Time.get_ticks_msec() / 1000.0); await cuadros(2); root.get_texture().get_image().save_png(OS.get_environment("S") + "/f_" + n + ".png"); print("foto ", n, " ", Time.get_ticks_msec() / 1000.0); RenderingServer.render_loop_enabled = false; root.disable_3d = true
func ir(p: Vector3, mira = null):
	g.jugador.global_position = g.mundo.suelo(p.x, p.z) + Vector3(0, 0.05, 0); g.jugador.velocity = Vector3.ZERO
	if mira != null: g.jugador.mirar_a(mira); g.jugador.cuerpo.rotation.y = g.jugador.giro
func _initialize():
	E = root.get_node("Estado"); E.probando = true; root.mode = Window.MODE_WINDOWED; root.size = Vector2i(1280, 720)
	var l := OS.get_environment("FOTOS").split(",")
	E.nueva()
	if "menu" in l: change_scene_to_file("res://main.tscn"); await cuadros(4); await foto("menu"); current_scene.panel.abrir("GRÁFICOS"); await cuadros(12); await foto("config")
	if l.size() == 1 and l[0] == "menu": quit(); return
	RenderingServer.render_loop_enabled = false
	change_scene_to_file("res://juego.tscn"); await cuadros(2); g = current_scene
	while not g.listo: await process_frame
	root.disable_3d = true
	print("foto_listo ", Time.get_ticks_msec() / 1000.0)
	g.hud._linea = -1; g.jugador.libre = true; g.hud._abre_ojo = 1.0; g.hud._frase = ["", 0.0]; g._t_clima = 9999
	var s = g.mundo.sitios
	for n in l:
		if n == "menu": continue
		root.size = Vector2i(1280, 720) if n in ["hab", "arbol", "inv", "mapa", "mis", "best"] else Vector2i(1152, 648)
		g.hud._avisos = []; g.hora = 0.36; g.jugador.visible = true; g.jugador.libre = true; g.hud.visible = n in ["inicio", "mirador", "caza", "hab", "arbol", "inv", "mapa", "mis", "best"]; E.partida.paso = 6 if n == "caza" else 0
		if OS.get_environment("TAM") != "": var tt = OS.get_environment("TAM").split("x"); root.size = Vector2i(int(tt[0]), int(tt[1]))
		match n:
			"inicio": ir(s.inicio, s.campamento + Vector3(0, 1, 0))
			"bote": ir(s.inicio.lerp(s.campamento, 0.3), s.bote)
			"lago": ir(s.bote + (s.inicio - s.bote).normalized() * 2.0, Vector3(120, 4, -290))
			"mirador": g.hora = 0.33; ir(s.mirador + Vector3(5, 0, 5), s.mirador + Vector3(-60, 4, -60))
			"camp": E.partida.campamentos = ["orilla"]; g.historia._camp.orilla.fuego = g.fogata(s.campamento); g.historia._refugio.visible = true; g.hora = 0.735; ir(s.campamento + Vector3(-3, 0, 4.5), s.campamento + Vector3(1, 1, -1))
			"heroe": ir(s.mirador + Vector3(5, 0, 5), s.mirador + Vector3(-60, 4, -60)); var cm = Camera3D.new(); g.add_child(cm); cm.fov = 38; var jp = g.jugador.global_position; cm.global_position = jp + g.jugador.cuerpo.global_basis * Vector3(1.3, 1.5, -2.9); cm.look_at(jp + Vector3(0, 1.15, 0)); cm.current = true; g.jugador.libre = false
			"noche": g.hora = 0.02; ir(s.campamento + Vector3(-3, 0, 4.5), s.campamento + Vector3(1, 1, -1))
			"estacion": ir(s.estacion + Vector3(-9, 0, 15), s.estacion + Vector3(1, 2, 0))
			"morado": ir(g.mundo.seco(230, 70), Vector3(230, 0, 170))
			"nido": var q = g.mundo.sitios.nidos[1]; ir(q + Vector3(8, 0, 6), q + Vector3(0, 1, 0))
			"alto": g.jugador.libre = false; ir(Vector3(-60, 0, -200), Vector3(0, 30, 0)); g.jugador.global_position.y += 45
			"manada", "aves", "capi":
				var ss = null; var md := 1e9
				for x in g.manadas.seres:
					var ab = x.pos.distance_to(s.inicio)
					if x.tipo == ("carpincho" if n == "capi" else "venado") and ab < md and ab > 40: md = ab; ss = x
				var pp: Vector3 = ss.pos
				var PL = load("res://scripts/plantas.gd")
				if n == "aves":
					var ml := 1e9
					for cc in g.mundo.arboles:
						for q in g.mundo.arboles[cc]:
							var o: Vector3 = q[1].origin
							if q[0][0] == "a" and g.fauna.azar(o.x, o.z) < 0.11 and o.distance_to(s.campamento) < ml and not PL.perchas.get(PL.semilla(q[0]), []).is_empty(): ml = o.distance_to(s.campamento); pp = q[1] * PL.perchas[PL.semilla(q[0])][0]
				ir(pp + Vector3(13, 0, 8)); await cuadros(8)
				var cm = Camera3D.new(); g.add_child(cm); cm.fov = 40 if n != "aves" else 14; cm.global_position = g.jugador.global_position + Vector3(0, 1.7, 0); g.jugador.visible = false; g.jugador.libre = false
				if n != "aves": pp = ss.pos + Vector3(0, 0.6, 0)
				cm.look_at(pp); cm.current = true; print("aves ", g.fauna.contar(), " animales ", g.animales.size(), " ", pp); await cuadros(4)
			"animales", "animales2", "animales3":
				var c: Vector3 = s.arena
				var i := 0
				for t in {"animales": ["cierva", "cria", "pecari", "tapir"], "animales2": ["ocelote", "pantera", "jaguar", "sombra"], "animales3": ["ciervo_mutante", "tapir_mutante", "alfa"]}[n]:
					var a = g.crear_animal(t, g.mundo.suelo(c.x + i * 1.9 - 2.4, c.z - 1.6 - (1.8 if t == "alfa" else 0.0))); a.fijo = true; a.mirar(a.global_position + Vector3(0.9, 0, 1)); i += 1
				ir(c + Vector3(0.6, 0, 0.6), c + Vector3(0.6, 0.6, -3)); g.jugador.visible = false; g.jugador.libre = false; var cm = Camera3D.new(); g.add_child(cm); cm.fov = 42; var m0 = g.mundo.suelo(c.x + 0.7, c.z - 1.4); cm.global_position = m0 + (Vector3(1.9, 1.3, 6.4) if n != "animales3" else Vector3(1.2, 1.5, 7.0)); cm.look_at(m0 + Vector3(0, 0.55 if n != "animales3" else 0.9, 0)); cm.current = true; await cuadros(6)
			"pelea":
				var a = g.crear_animal("alfa", g.mundo.suelo(s.arena.x, s.arena.z - 6)); a.fijo = true; ir(s.arena + Vector3(1.2, 0, 0), a.centro()); a.mirar(g.jugador.global_position); a._anima("walk"); Input.action_press("apuntar"); await cuadros(8)
			"caza": 
				var a = g.crear_animal("jaguar_mutante", g.mundo.suelo(s.mirador.x + 9, s.mirador.z - 1)); a.fijo = true; ir(s.mirador + Vector3(5, 0, 4.5), a.centro()); a.mirar(g.jugador.global_position); Input.action_press("apuntar"); await cuadros(10)
			"hab", "arbol", "inv", "mapa", "mis", "best":
				E.partida.puntos = 3; E.partida.habilidades = ["pulso", "recupera", "ojo"]; E.partida.bestiario = {"venado": 2, "jaguar_mutante": 1}; E.partida.inv.madera = 7; E.partida.inv.piedra = 3; E.partida.inv.hierba = 2; E.partida.notas = ["bote", "oeste", "tomas1"]; E.partida.encargos = {"radio": [0], "agua": [], "leyendas": [1]}; E.partida.encargos_hechos = ["tomas"]; E.partida.equipo = ["botas", "arco_guia"]; E.partida.sigue = "radio"; g.panel._fila = "radio"; g.historia.revelar(Vector3(-330, 0, -240), 250)
				g.panel.abrir({"hab": "HABILIDADES", "arbol": "HABILIDADES", "inv": "INVENTARIO", "mapa": "MAPA", "mis": "MISIONES", "best": "BESTIARIO"}[n]); await cuadros(2)
				if n == "arbol": g.panel._camino = 1; g.panel._nodo = "doble"; g.panel.sobre = "n_doble"
				if n == "hab": g.panel.sobre = "c_1"
				if n == "best": g.panel._fila = "bjaguar_mutante"
				await cuadros(10)
		if not g.panel.visible: await cuadros(7)
		await foto(n)
	print("dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " triángulos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	quit()
