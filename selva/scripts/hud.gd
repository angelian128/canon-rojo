extends Lienzo
# Lo que se ve encima del juego

const ORO := Color(0.95, 0.76, 0.3)
const HUESO := Color(0.96, 0.94, 0.88)
const CONSEJOS := {0: "W A S D para moverte, ratón para mirar, E para usar", 1: "Las ramas están en el suelo; la fibra son las plantas amarillentas", 2: "El fuego guarda la partida y te deja descansar",
	3: "C para agacharte, clic derecho para apuntar, clic izquierdo para disparar", 4: "V enciende tu instinto y las huellas brillan", 5: "Q cambia al machete, Alt esquiva, H te cura", 8: "Dispárales o golpéalos con el machete. No están solos", 9: "Necesitas 3 muestras y 4 hierbas azules", 10: "Lleva flechas, vendas y trampas"}

var juego
var cargando := 0.0
var jefe = null
var cine := false
var caido := false
var acierto := 0.0
var curado := 0.0
var guardado := 0.0
var mision_nueva := 0.0

var _avisos := []
var _corto := ["", 0.0]
var _frase := ["", 0.0]
var _recogidos := []
var _dolor := 0.0
var _dir_dolor := Vector3.ZERO
var _xp := 0.0
var _lineas := []
var _linea := -1
var _t_linea := 0.0
var _fin := Callable()
var _telon := 0.0
var _telon_f := Callable()
var _telon_v := 0.0
var _nota := []
var _t_nota := 0.0
var _cine := 0.0
var _caido := 0.0
var _vida_vis := 100.0
var _fps := false
var _abre_ojo := 0.0

func _ready() -> void:
	super()
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func aviso(titulo: String, texto_: String, ic := "") -> void:
	_avisos.append([titulo, texto_, ic, 0.0])
	Estado.son("f_capitulo", -7)

func aviso_corto(s: String) -> void:
	_corto = [s, 2.6]

func decir(s: String, seg: float) -> void:
	_frase = [s, seg]

func xp(n: int, subio: bool) -> void:
	_xp = 3.0
	_recogidos.append(["+%d experiencia" % n, "upgrade", 0.0])
	if subio:
		aviso("NIVEL %d" % Estado.partida.nivel, "Tienes un punto de habilidad", "upgrade")

func recogido(l: Array) -> void:
	for p in l:
		_recogidos.append(["+%d  %s" % [p[1], Estado.RECURSOS[p[0]][0]], Estado.RECURSOS[p[0]][1], 0.0])
	while _recogidos.size() > 6:
		_recogidos.pop_front()

func herir(desde: Vector3) -> void:
	_dolor = 1.0
	_dir_dolor = desde

func escena(l: Array, fin: Callable) -> void:
	_lineas = l
	_linea = 0
	_t_linea = 0.0
	_fin = fin

func telon(f: Callable) -> void:
	_telon_v = 1.0
	_telon_f = f

func leer(titulo: String, cuerpo_: String) -> void:
	_nota = [titulo, cuerpo_]
	_t_nota = 0.0
	Estado.son("pagina", 0)
	juego.jugador.libre = false
	juego.jugador.velocity = Vector3.ZERO

func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("cuadros"):
		_fps = not _fps
	elif e.is_action_pressed("completa"):
		Estado.config.completa = not Estado.config.completa
		Estado.guardar_config()
	var toca: bool = e.is_action_pressed("usar") or e.is_action_pressed("saltar") or e.is_action_pressed("pausa") or e.is_action_pressed("atacar") or e.is_action_pressed("ui_accept")
	if not toca or e.is_echo():
		return
	if _linea >= 0 and _t_linea > 0.6:
		_t_linea = maxf(_t_linea, 90.0)
		get_viewport().set_input_as_handled()
	elif not _nota.is_empty() and _t_nota > 0.4:
		_nota = []
		Estado.son("cierra", -4)
		juego.jugador.set_deferred("libre", true)
		get_viewport().set_input_as_handled()

func _process(d: float) -> void:
	super(d)
	if not juego.listo or get_tree().paused:
		return
	d /= maxf(Engine.time_scale, 0.05)
	acierto = maxf(0, acierto - d * 4)
	curado = maxf(0, curado - d)
	guardado = maxf(0, guardado - d)
	mision_nueva = maxf(0, mision_nueva - d * 0.25)
	_dolor = maxf(0, _dolor - d * 1.2)
	_xp = maxf(0, _xp - d)
	_corto[1] -= d
	_frase[1] -= d
	_t_nota += d
	_abre_ojo = minf(_abre_ojo + d * 0.7, 1.0) if _linea < 0 else 0.0
	_cine = move_toward(_cine, 1.0 if cine else 0.0, d * 2)
	_caido = move_toward(_caido, 1.0 if caido else 0.0, d * 0.7)
	_vida_vis = lerpf(_vida_vis, juego.jugador.vida, minf(d * 5, 1))
	for r in _recogidos.duplicate():
		r[2] += d
		if r[2] > 3.2:
			_recogidos.erase(r)
	if not _avisos.is_empty():
		_avisos[0][3] += d
		if _avisos[0][3] > 4.2:
			_avisos.pop_front()
	if _linea >= 0:
		_t_linea += d
		if _t_linea > 3.0 + _lineas[_linea].length() * 0.045:
			_linea += 1
			_t_linea = 0
			if _linea >= _lineas.size():
				_linea = -1
				_fin.call()
	if _telon_v > 0:
		_telon = minf(_telon + d * 1.8, 1.25)
		if _telon >= 1.25:
			_telon_v = -1.0
			_telon_f.call()
	elif _telon > 0:
		_telon = maxf(0, _telon - d * 1.2)

func _draw() -> void:
	empezar()
	if cargando >= 0:
		_dibuja_carga()
		return
	if _linea >= 0:
		todo(Color.BLACK)
		var dur: float = 3.0 + _lineas[_linea].length() * 0.045
		var a := clampf(minf(_t_linea * 1.4, (dur - _t_linea) * 1.4), 0, 1)
		var tam := 72 if _lineas[_linea] == "FIN" else 40
		parrafo(Vector2(260, 520), _lineas[_linea], 1400, tam, Color(HUESO, a), "barlow-400" if tam < 60 else "cinzel-700", HORIZONTAL_ALIGNMENT_CENTER)
		tecla(Vector2(1690, 1000), "E", "Seguir", 0.55)
		return
	var j = juego.jugador
	var inv: Dictionary = Estado.partida.inv
	# bordes
	if juego.instinto > 0:
		var k: float = clampf(juego.instinto, 0, 1) * 0.55
		_borde(Color(0.95, 0.6, 0.12, k * 0.5))
	if _dolor > 0:
		_borde(Color(0.75, 0.03, 0.02, _dolor * 0.75))
	elif j.vida < Estado.vida_max() * 0.28 and not j.muerto:
		_borde(Color(0.7, 0.02, 0.02, 0.35 + 0.15 * sin(reloj * 5)))
	if curado > 0:
		_borde(Color(0.3, 0.9, 0.4, curado * 0.35))
	if _cine > 0:
		franja(-_des.y / _esc - 4, (_des.y / _esc) + 4 + 110 * _cine, Color.BLACK)
		franja(1080 - 110 * _cine, 110 * _cine + _des.y / _esc + 4, Color.BLACK)
	var ver: bool = not cine and not juego.panel.visible and _nota.is_empty() and not caido
	if ver:
		_brujula()
		_mision()
		_barras(j, inv)
		_mira(j)
		_marcas()
		if juego.cerca != null and j.libre:
			_accion_cerca()
		var y := 560.0
		for r in _recogidos:
			var a := clampf(minf(r[2] * 5, 3.2 - r[2]), 0, 1)
			icono(r[1], Vector2(1500, y - 8), 30, Color(ORO, a))
			texto(Vector2(1526, y), r[0], 25, Color(HUESO, a), "rajdhani-700")
			y += 38
		if jefe != null and is_instance_valid(jefe):
			texto(Vector2(960, 962), jefe.t.nombre.to_upper(), 30, HUESO, "cinzel-700", 1, 0, 4)
			imagen("fila.png", Rect2(540, 974, 840, 30), Color(0, 0, 0, 0.65))
			draw_rect(Rect2(560, 983, 800 * clampf(jefe.vida / jefe.vida_total(), 0, 1), 11), Color(0.6, 0.2, 0.95))
	if _corto[1] > 0 and not juego.panel.visible:
		texto(Vector2(960, 690), _corto[0], 28, Color(HUESO, clampf(_corto[1] * 2, 0, 1)), "rajdhani-700", 1)
	if _frase[1] > 0 and Estado.config.subtitulos and not juego.panel.visible:
		var a := clampf(_frase[1] * 2, 0, 1)
		var w: float = fuente("barlow-500").get_string_size(_frase[0], 0, -1, 32).x
		imagen("fila.png", Rect2(960 - w / 2 - 40, 852, w + 80, 58), Color(0, 0, 0, 0.55 * a))
		texto(Vector2(960, 892), _frase[0], 32, Color(HUESO, a), "barlow-500", 1)
	if not _avisos.is_empty() and not juego.panel.visible:
		var v: Array = _avisos[0]
		var a := clampf(minf(v[3] * 2.5, (4.2 - v[3]) * 2), 0, 1)
		var cor := (1.0 - a) * 30
		imagen("brocha.png", Rect2(960 - 480, 172, 960, 190), Color(0, 0, 0, 0.72 * a))
		if v[2] != "":
			icono(v[2], Vector2(960, 168 - cor), 84, Color(ORO, a))
		texto(Vector2(960, 268), v[0], 54, Color(HUESO, a), "cinzel-700", 1, 0, 6)
		texto(Vector2(960, 312), v[1], 28, Color(ORO, a), "rajdhani-700", 1, 0, 1)
	if guardado > 0:
		icono("campfire", Vector2(1850, 1030), 38, Color(HUESO, minf(guardado, 1) * (0.6 + 0.4 * sin(reloj * 6))))
	if not _nota.is_empty():
		_dibuja_nota()
	if _caido > 0:
		todo(Color(0.08, 0, 0, _caido * 0.75))
		texto(Vector2(960, 540), "EL VALLE TE VENCIÓ", 76, Color(0.92, 0.2, 0.14, _caido), "cinzel-700", 1, 0, 8)
	if _abre_ojo < 1:
		todo(Color(0, 0, 0, 1 - _abre_ojo))
	if _telon > 0:
		todo(Color(0, 0, 0, minf(_telon, 1)))
	if _fps:
		texto(Vector2(20, 1060), "%d cuadros por segundo" % Engine.get_frames_per_second(), 22, ORO)

func _dibuja_carga() -> void:
	fondo("fondo_menu.webp", Color(0.3, 0.3, 0.3))
	franja(900, 200, Color(0, 0, 0, 0.6))
	icono("paw-print", Vector2(110, 990), 62, Color(ORO, 0.7 + 0.3 * sin(reloj * 5)))
	texto(Vector2(165, 982), "El valle despierta...", 34, HUESO, "rajdhani-700", 0, 0, 2)
	imagen("fila.png", Rect2(160, 996, 1600, 26), Color(1, 1, 1, 0.14))
	draw_rect(Rect2(172, 1004, 1576 * cargando, 9), ORO)

func _borde(c: Color) -> void:
	var o := -_des / _esc
	var s := size / _esc
	var t := Color(c, 0)
	var g := 230.0
	for q in [[o, o + Vector2(s.x, 0), o + Vector2(s.x - g, g), o + Vector2(g, g)], [o + Vector2(0, s.y), o + s, o + s - Vector2(g, g), o + Vector2(g, s.y - g)],
			[o, o + Vector2(0, s.y), o + Vector2(g, s.y - g), o + Vector2(g, g)], [o + Vector2(s.x, 0), o + s, o + s - Vector2(g, g), o + Vector2(s.x - g, g)]]:
		draw_polygon(PackedVector2Array(q), PackedColorArray([c, c, t, t]))

func _brujula() -> void:
	var g: float = juego.jugador.giro
	imagen("linea.png", Rect2(660, 58, 600, 20), Color(1, 1, 1, 0.55))
	for k in 24:
		var a := k * TAU / 24.0
		var d := angle_difference(-g, a)
		if absf(d) < 1.05:
			var x := 960 + d * 270
			var al := 1.0 - absf(d) / 1.05
			if k % 6 == 0:
				texto(Vector2(x, 54), ["N", "E", "S", "O"][k / 6], 28, Color(HUESO, al), "rajdhani-700", 1)
			else:
				draw_line(Vector2(x, 48), Vector2(x, 56), Color(HUESO, al * 0.6), 2)
	var j: Vector3 = juego.jugador.global_position
	var m = juego.historia.marca()
	var l := []
	for c in juego.historia.campamentos().values():
		if c.fuego and c.pos.distance_to(j) < 260:
			l.append([c.pos, "campfire", Color(1, 0.6, 0.3), false])
	if m != null:
		l.append([m, "", ORO, true])
	for q in l:
		var v: Vector3 = q[0] - j
		var d := angle_difference(-g, atan2(v.x, -v.z))
		var x := 960 + clampf(d, -1.08, 1.08) * 270
		if q[3]:
			rombo(Vector2(x, 86), 9 + 2 * sin(reloj * 4), ORO)
			texto(Vector2(x, 122), "%d m" % int(Vector2(v.x, v.z).length()), 21, ORO, "rajdhani-700", 1)
		elif absf(d) < 1.05:
			icono(q[1], Vector2(x, 88), 24, q[2])

func _mision() -> void:
	var p: Array = juego.historia.dato()
	var c := HUESO.lerp(ORO, clampf(mision_nueva * 1.5, 0, 1))
	texto(Vector2(52, 72), p[0], 21, ORO, "rajdhani-700", 0, 0, 2)
	rombo(Vector2(60, 100), 7, ORO)
	var s: String = p[1]
	if p[2] > 1:
		s += "   %d / %d" % [Estado.partida.cuenta, p[2]]
	texto(Vector2(82, 111), s, 29, Color(0, 0, 0, 0.7), "rajdhani-700")
	texto(Vector2(80, 109), s, 29, c, "rajdhani-700")
	var co: String = CONSEJOS.get(Estado.partida.paso, "")
	if co != "":
		texto(Vector2(81, 143), co, 22, Color(0, 0, 0, 0.7), "barlow-500")
		texto(Vector2(80, 142), co, 22, Color(HUESO, 0.85), "barlow-500")

func _barras(j, inv: Dictionary) -> void:
	var mx: float = Estado.vida_max()
	imagen("fila.png", Rect2(40, 968, 440, 40), Color(0, 0, 0, 0.62))
	icono("health-normal", Vector2(70, 988), 26, HUESO)
	draw_rect(Rect2(94, 979, 370 * clampf(_vida_vis / mx, 0, 1), 18), Color(0.95, 0.85, 0.75, 0.8))
	draw_rect(Rect2(94, 979, 370 * clampf(j.vida / mx, 0, 1), 18), Color(0.80, 0.16, 0.10))
	if j.energia < 99:
		draw_rect(Rect2(94, 1006, 370, 5), Color(0, 0, 0, 0.5))
		draw_rect(Rect2(94, 1006, 370 * j.energia / 100.0, 5), Color(0.9, 0.8, 0.35) if not j._cansado else Color(0.9, 0.3, 0.2))
	if _xp > 0:
		var a := minf(_xp, 1)
		texto(Vector2(52, 956), "Nivel %d" % Estado.partida.nivel, 22, Color(HUESO, a), "rajdhani-700")
		draw_rect(Rect2(140, 946, 324, 5), Color(0, 0, 0, 0.5 * a))
		draw_rect(Rect2(140, 946, 324.0 * Estado.partida.xp / Estado.xp_para(Estado.partida.nivel), 5), Color(ORO, a))
	# arma
	icono("bow-arrow" if j.arma == 1 else "machete", Vector2(1800, 972), 92, Color(HUESO, 0.95))
	if j.arma == 1:
		texto(Vector2(1738, 1000), str(inv.flechas), 46, HUESO if inv.flechas > 0 else Color(0.95, 0.3, 0.2), "rajdhani-700", 2)
	var x := 520.0
	for q in [["H", "vendas", "bandage-roll"], ["T", "trampas", "wolf-trap"]]:
		if inv[q[1]] > 0:
			icono(q[2], Vector2(x + 20, 984), 36, HUESO)
			texto(Vector2(x + 44, 1003), str(inv[q[1]]), 25, HUESO)
			tecla(Vector2(x + 72, 966), q[0], "", 0.8)
			x += 140
	if Estado.partida.puntos > 0:
		tecla(Vector2(1610, 1030), "K", "%d %s" % [Estado.partida.puntos, "punto" if Estado.partida.puntos == 1 else "puntos"], 0.6 + 0.3 * sin(reloj * 3))
	if j.agachado:
		icono("hidden", Vector2(960, 1000), 44, Color(HUESO, 0.75))

func _mira(j) -> void:
	var c := Vector2(960, 540)
	if j.apuntando:
		var r := 13.0 + acierto * 8
		for v in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1)]:
			draw_line(c + v * r, c + v * (r + 11), HUESO, 2.5, true)
		draw_circle(c, 2.6, ORO)
	elif j.arma == 1:
		draw_circle(c, 2.4, Color(HUESO, 0.55))
	if acierto > 0:
		for v in [Vector2(1, 1), Vector2(-1, 1), Vector2(1, -1), Vector2(-1, -1)]:
			draw_line(c + v * 9, c + v * 17, Color(1, 0.35, 0.2, acierto), 3, true)
	if _dolor > 0.1:
		var v: Vector3 = _dir_dolor - j.global_position
		var a := angle_difference(-j.giro, atan2(v.x, -v.z)) - PI / 2
		draw_arc(c, 150, a - 0.3, a + 0.3, 16, Color(0.95, 0.12, 0.08, _dolor), 9, true)

func _marcas() -> void:
	# ojos sobre los animales que te están notando y vida de los heridos
	var cam: Camera3D = juego.jugador.cam
	for a in juego.animales:
		if not a.vivo() or a.fijo or a == jefe:
			continue
		var d: float = a.global_position.distance_to(cam.global_position)
		if d > 60:
			continue
		var p3: Vector3 = a.centro() + Vector3(0, a.t.alto * 0.7 + 0.45, 0)
		if cam.is_position_behind(p3):
			continue
		var p := (cam.unproject_position(p3) - _des) / _esc
		if not p.is_finite():
			continue
		if a.estado in ["alerta"] and a.alerta > 0.05:
			icono("semi-closed-eye", p, 34, Color(HUESO.lerp(Color(1, 0.35, 0.1), a.alerta), 0.95))
			draw_arc(p, 24, -PI / 2, -PI / 2 + TAU * minf(a.alerta, 1), 24, Color(1, 0.6, 0.2), 4, true)
		elif a.vida < a.vida_total() and a.estado in ["persigue", "ataca", "atrapado"]:
			draw_rect(Rect2(p - Vector2(36, 3), Vector2(72, 6)), Color(0, 0, 0, 0.6))
			draw_rect(Rect2(p - Vector2(36, 3), Vector2(72 * clampf(a.vida / a.vida_total(), 0, 1), 6)), Color(0.85, 0.2, 0.12))

func _accion_cerca() -> void:
	var c: Dictionary = juego.cerca
	var s: String = "Recoger " + Estado.RECURSOS[c.que][0].to_lower() if c.has("que") else c.texto
	var w: float = fuente("rajdhani-700").get_string_size(s, 0, -1, 29).x + 60
	imagen("fila.png", Rect2(960 - w / 2 - 30, 738, w + 60, 62), Color(0, 0, 0, 0.6))
	tecla(Vector2(960 - w / 2, 750), "E")
	texto(Vector2(960 - w / 2 + 54, 779), s, 29, HUESO)
	if c.has("usar2") and Estado.partida.inv.antidoto > 0:
		w = fuente("rajdhani-700").get_string_size(c.texto2, 0, -1, 29).x + 60
		imagen("fila.png", Rect2(960 - w / 2 - 30, 806, w + 60, 62), Color(0, 0, 0, 0.6))
		tecla(Vector2(960 - w / 2, 818), "F")
		texto(Vector2(960 - w / 2 + 54, 847), c.texto2, 29, Color(0.6, 0.95, 0.7))

func _dibuja_nota() -> void:
	todo(Color(0, 0, 0, 0.62 * minf(_t_nota * 4, 1)))
	var y := 170 + 40 * (1.0 - minf(_t_nota * 4, 1))
	imagen("panel.png", Rect2(560, y, 800, 720), Color(0.87, 0.82, 0.69))
	texto(Vector2(640, y + 120), _nota[0], 42, Color(0.2, 0.12, 0.06), "rajdhani-700")
	imagen("linea.png", Rect2(630, y + 134, 640, 22), Color(0.45, 0.25, 0.1, 0.8))
	parrafo(Vector2(640, y + 205), _nota[1], 640, 30, Color(0.17, 0.12, 0.08), "barlow-500")
	tecla(Vector2(885, y + 640), "E", "")
	texto(Vector2(940, y + 667), "Cerrar", 28, Color(0.2, 0.12, 0.06), "rajdhani-700")
