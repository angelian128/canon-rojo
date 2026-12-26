extends Control
# Controles para tocar: palanca a la izquierda, cámara a la derecha y botones. Se quitan solos si usas teclado, ratón o control.

const ORO := Color(0.95, 0.76, 0.3)
const HUESO := Color(0.96, 0.94, 0.88)
# botón: [desde la derecha, desde abajo, radio, dibujo, acción]; medidas en puntos de pantalla
const BOTONES := {"fuego": [96, 98, 43, "", ""], "saltar": [34, 40, 25, "saltar", "saltar"], "esquivar": [164, 42, 26, "correr", "esquivar"], "agacharse": [34, 156, 25, "agachado", "agacharse"],
	"cambiar": [92, 180, 25, "", "cambiar"], "instinto": [177, 102, 25, "ojo", "instinto"], "curar": [222, 38, 24, "curar", "curar"], "trampa": [150, 158, 24, "trampa", "trampa"], "rugir": [208, 152, 23, "craneo", "rugir"]}
# lugar de cada dibujo en ui/botones.svg (lo hace modelos/fuente/botones.py): los chicos miden 256 y su aro 116; los grandes 384
const CHICOS := ["ojo", "correr", "saltar", "trampa", "machete", "arco", "agachado", "curar", "craneo", "mochila", "rama", "mapa", "engrane", "perilla"]
const GRANDES := {"arco": [0, 130], "machete": [1, 130], "palanca": [2, 160], "aro": [3, 160]}

var juego
var _u := 1.0
var _m := Vector4.ZERO  # izquierda, arriba, derecha, abajo
var _dedos := {}        # dedo -> [qué, dónde empezó, dónde va]
var _palanca := Vector2.ZERO
var _t_fuego := -1.0
var _soltar := []       # [acción, segundos]
var _pildoras := []     # [Rect2, acción]
var _corre := false
var _estado := []

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	process_mode = Node.PROCESS_MODE_ALWAYS
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	resized.connect(_medir)
	_medir.call_deferred()

func _medir() -> void:
	# _u: cuánto mide un punto de pantalla (como los de iOS) en las unidades del juego
	var alto := 390.0
	_m = Vector4(14, 8, 14, 8)
	if OS.has_feature("web"):
		alto = float(JavaScriptBridge.eval("window.innerHeight"))
		var q = JSON.parse_string(str(JavaScriptBridge.eval("JSON.stringify(window.margenes ? window.margenes() : [0,0,0,0])")))
		if q is Array and q.size() == 4:
			_m = Vector4(maxf(q[0], 14), maxf(q[1], 8), maxf(q[2], 14), maxf(q[3], 8))
	_u = clampf(size.y / maxf(alto, 200.0), size.y / 900.0, size.y / 330.0)

func margen() -> Vector2:
	return Vector2(_m.x, _m.y) * _u

func activo() -> bool:
	return Estado.tactil and juego.listo and not juego.panel.visible

func _jugando() -> bool:
	return activo() and juego.jugador.libre and not juego.hud.ocupado() and not juego.hud.cine and not juego.hud.caido

func _donde(b: String) -> Vector2:
	var q: Array = BOTONES[b]
	return Vector2(size.x - (_m.z - 6 + q[0]) * _u, size.y - (_m.w - 4 + q[1]) * _u)

func _hay(b: String) -> bool:
	match b:
		"curar": return Estado.partida.inv.vendas > 0 or Estado.partida.inv.carne > 0 or Estado.partida.inv.hierba > 0 or juego.historia.paso() == 3
		"trampa": return Estado.partida.inv.trampas > 0
		"rugir": return Estado.tiene("rugido") if Estado.HABILIDADES.has("rugido") else false
	return true

func _input(e: InputEvent) -> void:
	if e is InputEventScreenTouch and e.pressed and not Estado.tactil:
		Estado.tactil = true
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif Estado.tactil and ((e is InputEventKey and e.pressed) or e is InputEventJoypadButton or (e is InputEventMouseButton and e.device != InputEvent.DEVICE_ID_EMULATION)):
		Estado.tactil = false
		_limpiar()
		if not juego.panel.visible:
			juego.atrapar_raton()
	if e is InputEventScreenTouch:
		if e.pressed:
			if activo():
				_toca(e.index, e.position)
				get_viewport().set_input_as_handled()
		elif _dedos.has(e.index):
			_levanta(e.index)
			get_viewport().set_input_as_handled()
	elif e is InputEventScreenDrag and _dedos.has(e.index):
		var q: Array = _dedos[e.index]
		if q[0] == "palanca":
			q[2] = e.position
		elif q[0] in ["ver", "fuego"]:
			juego.jugador.tocar_camara((e.position - q[2]) / _u)
			q[2] = e.position
		get_viewport().set_input_as_handled()

func _toca(i: int, p: Vector2) -> void:
	if juego.hud.ocupado():
		juego.hud.tocar()
		return
	for q in _pildoras:
		if q[0].grow(8 * _u).has_point(p):
			_dedos[i] = ["nada", p, p]
			q[1].call()
			return
	if not _jugando():
		return
	var mejor := ""
	var md := 1e9
	for b in BOTONES:
		var d: float = p.distance_to(_donde(b)) / _u - BOTONES[b][2]
		if _hay(b) and d < 9.0 and d < md:
			md = d
			mejor = b
	if mejor == "fuego":
		_dedos[i] = ["fuego", p, p]
		_t_fuego = 0.0
		Input.action_press("apuntar" if juego.jugador.arma == 1 else "atacar")
	elif mejor != "":
		_dedos[i] = [mejor, p, p]
		Input.action_press(BOTONES[mejor][4])
		_soltar.append([BOTONES[mejor][4], 0.1])
	elif p.x < size.x * 0.42:
		_dedos[i] = ["palanca", Vector2(maxf(p.x, (_m.x + 50) * _u), minf(p.y, size.y - 50 * _u)), p]
	else:
		_dedos[i] = ["ver", p, p]

func _levanta(i: int) -> void:
	if _dedos[i][0] == "fuego":
		_disparar()
	_dedos.erase(i)

func _disparar() -> void:
	if juego.jugador.arma == 1 and Input.is_action_pressed("apuntar") and Estado.partida.inv.flechas > 0:
		# un toque rápido también dispara, con el arco apenas tensado
		Input.action_press("atacar")
		_soltar.append(["atacar", 0.14])
		_soltar.append(["apuntar", 0.4])
	else:
		Input.action_release("atacar")
		Input.action_release("apuntar")
	_t_fuego = -1.0

func _limpiar() -> void:
	_dedos.clear()
	_soltar.clear()
	_palanca = Vector2.ZERO
	for a in ["adelante", "atras", "izquierda", "derecha", "correr", "atacar", "apuntar"]:
		Input.action_release(a)

func _process(d: float) -> void:
	Input.emulate_mouse_from_touch = juego.panel.visible or not juego.listo
	visible = activo()
	if not visible:
		if not _dedos.is_empty():
			_limpiar()
		return
	if not _jugando() and not _dedos.is_empty():
		_limpiar()
	for s in _soltar.duplicate():
		s[1] -= d
		if s[1] <= 0:
			Input.action_release(s[0])
			_soltar.erase(s)
	if _t_fuego >= 0:
		_t_fuego += d
	var v := Vector2.ZERO
	for i in _dedos:
		var q: Array = _dedos[i]
		if q[0] == "palanca":
			v = (q[2] - q[1]) / (44.0 * _u)
			if v.length() > 1.5:
				q[1] = q[2] - v.normalized() * 1.5 * 44.0 * _u  # la palanca sigue al dedo
	if v != Vector2.ZERO or _palanca != Vector2.ZERO:
		_corre = v.length() > 1.12 and v.y < 0.1
		_palanca = v.limit_length(1.0)
		var w := _palanca if _palanca.length() > 0.16 else Vector2.ZERO
		for q in [["izquierda", -w.x], ["derecha", w.x], ["adelante", -w.y], ["atras", w.y]]:
			if q[1] > 0.02:
				Input.action_press(q[0], q[1])
			else:
				Input.action_release(q[0])
		if _corre:
			Input.action_press("correr")
		else:
			Input.action_release("correr")
	# los botones solo se vuelven a dibujar si algo cambió: hacerlo en cada cuadro gastaba mucho procesador
	var j = juego.jugador
	var h = juego.hud
	var k: Dictionary = juego.cerca if juego.cerca != null else {}
	var e := [_dedos.keys(), _dedos.values().map(func(q): return q[0]), _m, _palanca, _corre, _u, size, j.arma, j.agachado, j.libre, snappedf(j.tension, 0.05), juego.instinto > 0, Estado.partida.inv.hash(), Estado.partida.puntos, k.get("que", ""), k.get("texto", ""), k.get("texto2", ""), h.ocupado(), h.cine, h.caido, h.cargando >= 0, juego.historia.pide(), Time.get_ticks_msec() / 300 % 2 if juego.historia.pide() != "" else 0]
	if e != _estado:
		_estado = e
		queue_redraw()

func _boton(n: String, c: Vector2, r: float, on := false, a := 1.0) -> void:
	var k := CHICOS.find(n)
	if on:
		r *= 0.95
	draw_texture_rect_region(Lienzo.tex("botones.svg"), Rect2(c - Vector2.ONE * r * 128 / 116, Vector2.ONE * r * 256 / 116), Rect2(k % 6 * 256, 384 + k / 6 * 256, 256, 256), Color(1, 1, 1, a))
	if on:
		_grande("aro", c, r)

func _grande(n: String, c: Vector2, r: float, a := 1.0) -> void:
	var q: Array = GRANDES[n]
	var t: float = r * 192 / q[1]
	draw_texture_rect_region(Lienzo.tex("botones.svg"), Rect2(c - Vector2.ONE * t, Vector2.ONE * t * 2), Rect2(q[0] * 384, 0, 384, 384), Color(1, 1, 1, a))

func _pildora(s: String, c: Vector2, col: Color, f: Callable) -> void:
	var fu := Lienzo.fuente("rajdhani-700")
	var t := int(17 * _u)
	var w := fu.get_string_size(s, 0, -1, t).x + 54 * _u
	c.x = minf(c.x, _donde("curar").x - 32 * _u - w / 2)  # un letrero largo no tapa los botones
	var r := Rect2(c - Vector2(w / 2, 19 * _u), Vector2(w, 38 * _u))
	var e := StyleBoxFlat.new()
	e.bg_color = Color(0.09, 0.095, 0.085, 0.86)
	e.border_color = Color(HUESO, 0.85)
	e.set_border_width_all(int(1.5 * _u))
	e.set_corner_radius_all(int(19 * _u))
	draw_style_box(e, r)
	# rombo de color, como los del botón grande
	var ro := Vector2(r.position.x + 21 * _u, c.y)
	draw_colored_polygon(PackedVector2Array([ro - Vector2(0, 7 * _u), ro + Vector2(5.5 * _u, 0), ro + Vector2(0, 7 * _u), ro - Vector2(5.5 * _u, 0)]), col)
	draw_string(fu, Vector2(r.position.x + 35 * _u, c.y + t * 0.33), s, 0, -1, t, HUESO)
	_pildoras.append([r, f])

func _draw() -> void:
	_pildoras.clear()
	if juego.hud.ocupado() or juego.hud.cine or juego.hud.caido or juego.hud.cargando >= 0:
		return
	var fu := Lienzo.fuente("rajdhani-700")
	# palanca
	var c := Vector2((_m.x + 78) * _u, size.y - (_m.w + 82) * _u)
	for i in _dedos:
		if _dedos[i][0] == "palanca":
			c = _dedos[i][1]
	_grande("palanca", c, 46 * _u, 0.9)
	if _corre and _palanca != Vector2.ZERO:
		_grande("aro", c, 46 * _u)
	_boton("perilla", c + _palanca * 40 * _u, 19 * _u, false, 0.8 if _palanca == Vector2.ZERO else 1.0)
	# botones
	var j = juego.jugador
	var pide: String = juego.historia.pide()
	var usados := _dedos.values().map(func(q): return q[0])
	for b in BOTONES:
		if not _hay(b):
			continue
		var p := _donde(b)
		var r: float = BOTONES[b][2] * _u
		var on: bool = b in usados or (b == "agacharse" and j.agachado) or (b == "instinto" and juego.instinto > 0)
		if b == "fuego":
			_grande("arco" if j.arma == 1 else "machete", p, r * (0.96 if on else 1.0))
			if j.tension > 0:
				draw_arc(p, r + 3 * _u, -PI / 2, -PI / 2 + TAU * j.tension, 48, ORO if j.tension >= 1 else HUESO, 5 * _u, true)
		elif b == "cambiar":
			_boton("machete" if j.arma == 1 else "arco", p, r, on)
		else:
			_boton(BOTONES[b][3], p, r, on)
		if b == "curar" and pide == "curar":
			_llama(p, r)
		var n := -1
		match b:
			"fuego": n = Estado.partida.inv.flechas if j.arma == 1 else -1
			"curar": n = Estado.partida.inv.vendas if Estado.partida.inv.vendas > 0 else (Estado.partida.inv.carne if Estado.partida.inv.carne > 0 else Estado.partida.inv.hierba)
			"trampa": n = Estado.partida.inv.trampas
		if n >= 0:
			var tn := int(15 * _u)
			var pn := p + Vector2(r * 0.78, r * 0.74)
			var an := maxf(fu.get_string_size(str(n), 0, -1, tn).x + 8 * _u, 17 * _u)
			draw_rect(Rect2(pn - Vector2(an / 2, 9 * _u), Vector2(an, 18 * _u)), Color(0.07, 0.075, 0.065, 0.88))
			draw_string(fu, pn + Vector2(-an / 2, 5.5 * _u), str(n), HORIZONTAL_ALIGNMENT_CENTER, an, tn, HUESO if n > 0 else Color(1, 0.35, 0.25))
	# arriba a la derecha
	var x := size.x - (_m.z + 20) * _u
	for q in [["engrane", "MISIONES"], ["mapa", "MAPA"], ["rama", "HABILIDADES"], ["mochila", "INVENTARIO"]]:
		var p := Vector2(x, (_m.y + 22) * _u)
		_boton(q[0], p, 20 * _u, q[1] == "HABILIDADES" and Estado.partida.puntos > 0)
		var pag: String = q[1]
		if pag == "INVENTARIO" and pide in ["vendas", "antidoto"]:
			_llama(p, 20 * _u)
		_pildoras.append([Rect2(p - Vector2.ONE * 19 * _u, Vector2.ONE * 38 * _u), func(): juego.panel.abrir(pag)])
		x -= 47 * _u
	# usar
	if juego.cerca != null and j.libre:
		var k: Dictionary = juego.cerca
		var s: String = "Recoger " + Estado.RECURSOS[k.que][0].to_lower() if k.has("que") else k.texto
		var p := Vector2(size.x * 0.5, size.y - (_m.w + 36) * _u)
		_pildora(s, p, ORO, _accion.bind("usar"))
		if k.has("usar2") and Estado.partida.inv.antidoto > 0:
			_pildora(k.texto2, p - Vector2(0, 46 * _u), Color(0.6, 0.95, 0.7), _accion.bind("usar2"))

func _llama(c: Vector2, r: float) -> void:
	# late alrededor del botón que pide la misión
	var k := Time.get_ticks_msec() / 300 % 2
	draw_arc(c, r + (4 + 4 * k) * _u, 0, TAU, 40, Color(ORO, 1.0 - 0.35 * k), 3 * _u, true)

func _accion(a: String) -> void:
	Input.action_press(a)
	_soltar.append([a, 0.1])
