extends Lienzo
# Inventario, habilidades, mapa, misiones, bestiario y configuración

const ORO := Color(0.95, 0.76, 0.3)
const HUESO := Color(0.96, 0.94, 0.88)
const APAGADO := Color(0.56, 0.53, 0.47)
const PAGINAS := ["INVENTARIO", "HABILIDADES", "MAPA", "MISIONES", "BESTIARIO"]
const OPCIONES := ["GENERAL", "PANTALLA", "GRÁFICOS", "SONIDO", "CONTROLES"]
const CAMINOS := [
	["rastreador", "RASTREADOR", "eagle-head", Color(0.18, 0.62, 0.46), "Lee el valle antes de que te lea a ti.\nInstinto, sigilo y resistencia."],
	["arquero", "ARQUERO", "high-shot", Color(0.93, 0.62, 0.18), "Mejora el arco y la puntería.\nFlechas especiales, disparos dobles\ny concentración para frenar\nel tiempo al apuntar."],
	["superviviente", "SUPERVIVIENTE", "snake", Color(0.78, 0.24, 0.18), "Aguanta más, golpea más fuerte\ny saca provecho de cada presa."],
	["mutacion", "MUTACIÓN", "dna2", Color(0.45, 0.25, 0.80), "Lo que cambió a los animales\ntambién puede cambiarte a ti."],
]
const NODOS := {1: Vector2(0, 250), 2: Vector2(-210, 120), 3: Vector2(210, 120), 4: Vector2(-240, -90), 5: Vector2(170, -70), 6: Vector2(-20, -260)}
const NODOS_M := {1: Vector2(0, 160), 2: Vector2(0, -130)}
const AJUSTES := {
	"GENERAL": [["dificultad", "Dificultad", ["Tranquila", "Normal", "Salvaje"], "Cuánta vida y fuerza tienen los animales que atacan."], ["subtitulos", "Subtítulos", null, "Muestra lo que piensa el cazador."], ["ayuda_punteria", "Ayuda de puntería", null, "Las flechas corrigen un poco hacia el animal que tienes en la mira."]],
	"PANTALLA": [["completa", "Pantalla completa", null, "También la cambias con F11."], ["limite", "Límite de cuadros", ["Sin límite", "30", "60", "120", "144"], "Limitar los cuadros baja el calor y el ruido de la PC."], ["vsync", "Sincronización vertical", null, "Evita que la imagen se corte al mover la cámara."], ["fov", "Campo de visión", [60, 100, 5], "Qué tan abierta es la cámara."]],
	"GRÁFICOS": [["calidad", "Bordes suaves", ["No", "Medio", "Medio", "Alto"], "Quita los dientes de sierra de los bordes."], ["escala", "Escala de resolución", [50, 100, 10], "Por debajo de 100 el juego dibuja menos y rellena el resto. Es lo que más ayuda si va lento."], ["vegetacion", "Vegetación", ["Ligera", "Media", "Densa"], "Cantidad de plantas y hierba en el mundo.\nBájala si el juego no se siente fluido."], ["sombras", "Sombras", ["Bajas", "Medias", "Altas"], "Nitidez y distancia de las sombras."], ["ssao", "Sombras de contacto", null, "Oscurece los rincones donde se juntan las cosas."], ["niebla", "Niebla volumétrica", null, "Rayos de luz entre los árboles."]],
	"SONIDO": [["general", "Volumen general", [0, 100, 5], "Volumen de todo el juego."], ["musica", "Música", [0, 100, 5], "Volumen de la música."], ["efectos", "Efectos y ambiente", [0, 100, 5], "Pasos, armas, animales y selva."]],
	"CONTROLES": [["sensibilidad", "Sensibilidad de la cámara", [5, 100, 5], "Velocidad de la cámara con el ratón y con el control."], ["invertir", "Invertir cámara vertical", null, "Mover hacia arriba mira hacia abajo."]],
}
const TECLAS := [["W A S D", "Moverte"], ["Mayús", "Correr"], ["Espacio", "Saltar"], ["C", "Agacharte"], ["Alt", "Esquivar"], ["Clic izq.", "Atacar"], ["Clic der.", "Apuntar"], ["Q", "Cambiar de arma"], ["E", "Usar y recoger"], ["V", "Instinto"], ["H", "Curarte"], ["T", "Poner trampa"], ["R", "Rugido"], ["Tab", "Inventario"], ["K", "Habilidades"], ["M", "Mapa"]]

var juego = null
var solo_config := false
var pag := "INVENTARIO"
var _config := false
var _op := "GRÁFICOS"
var _camino := -1
var _nodo := ""
var _abre := 0.0
var _mapa: ImageTexture
var _fila := ""
var _chispa := 0.0
var _al_final := []

func abrir(p: String) -> void:
	_config = solo_config or p in OPCIONES
	if _config:
		_op = p if p in OPCIONES else "GRÁFICOS"
	else:
		pag = p
	_camino = -1
	visible = true
	_abre = 0.0
	sobre = ""
	Estado.son("abre", -4)
	if not solo_config:
		get_tree().paused = true
		get_viewport().disable_3d = true  # nada de selva detrás: descansa la tarjeta de video
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func cerrar() -> void:
	Estado.son("cierra", -4)
	Estado.guardar_config()
	visible = false
	if not solo_config:
		get_viewport().disable_3d = false
		get_tree().paused = false
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func atras() -> void:
	if _config and not solo_config:
		_config = false
		pag = "MISIONES"
		Estado.guardar_config()
		Estado.son("cierra", -4)
	elif _camino >= 0 and pag == "HABILIDADES" and not _config:
		_camino = -1
		Estado.son("cierra", -8)
	else:
		cerrar()

func _process(d: float) -> void:
	super(d)
	_abre = minf(_abre + d * 5, 1)
	_chispa = maxf(0, _chispa - d * 1.4)

func _unhandled_input(e: InputEvent) -> void:
	if not visible:
		return
	if e.is_action_pressed("pausa") or e.is_action_pressed("ui_cancel"):
		atras()
	elif e.is_action_pressed("inventario") and not _config:
		cerrar()
	elif e.is_action_pressed("pag_izq"):
		_pagina(-1)
	elif e.is_action_pressed("pag_der"):
		_pagina(1)
	elif _config and e.is_action_pressed("ui_left") and sobre.begins_with("a_"):
		_cambiar(sobre.substr(2), -1)
	elif _config and e.is_action_pressed("ui_right") and sobre.begins_with("a_"):
		_cambiar(sobre.substr(2), 1)
	else:
		super(e)
		return
	get_viewport().set_input_as_handled()

func _pagina(d: int) -> void:
	var l: Array = OPCIONES if _config else PAGINAS
	var i := l.find(_op if _config else pag)
	_ir(l[posmod(i + d, l.size())])

func _ir(p: String) -> void:
	if _config:
		_op = p
	else:
		pag = p
		_camino = -1
	sobre = ""
	Estado.son("pagina", -6)

func _draw() -> void:
	empezar()
	fondo("roca.webp", Color(1.45, 1.38, 1.3))
	if _config:
		_barra("CONFIGURACIÓN", OPCIONES, _op)
		_dibuja_config()
	else:
		match pag:
			"INVENTARIO": _inventario()
			"HABILIDADES": _habilidades()
			"MAPA": _dibuja_mapa()
			"MISIONES": _misiones()
			"BESTIARIO": _bestiario()
		if not (pag == "HABILIDADES" and _camino >= 0):
			_barra("", PAGINAS, pag)
	franja(996, 84 + _des.y / _esc + 2, Color(0, 0, 0, 0.92))
	if zona(Rect2(40, 1010, 200, 56), "atras", atras):
		draw_rect(Rect2(40, 1064, 170, 3), ORO)
	for f in _al_final:
		f.call()
	_al_final.clear()
	tecla(Vector2(48, 1018), "Esc", "Volver" if _config or _camino >= 0 else "Cerrar")
	if _abre < 1:
		todo(Color(0, 0, 0, 1 - _abre))

func _barra(titulo: String, l: Array, act: String) -> void:
	franja(-_des.y / _esc, 112 + _des.y / _esc, Color(0, 0, 0, 0.94))
	var x := 480.0
	if titulo != "":
		icono("cog", Vector2(70, 57), 42)
		texto(Vector2(108, 68), titulo, 31, HUESO, "rajdhani-700", 0, 0, 3)
	tecla(Vector2(x, 38), "Q")
	x += 88
	for p in l:
		var w: float = fuente("rajdhani-700").get_string_size(p, 0, -1, 29).x + p.length() * 3
		var s := zona(Rect2(x - 16, 24, w + 32, 66), "p_" + p, _ir.bind(p))
		texto(Vector2(x, 67), p, 29, Color.WHITE if p == act else (ORO if s else APAGADO), "rajdhani-700", 0, 0, 3)
		if p == act:
			imagen("linea.png", Rect2(x - 10, 74, w + 18, 22), Color.WHITE)
			if titulo == "":
				rombo(Vector2(x + w / 2, 101), 8, ORO)
		x += w + 56
	tecla(Vector2(x, 38), "E")
	if titulo == "":
		icono("upgrade", Vector2(1738, 56), 38, ORO)
		texto(Vector2(1766, 67), "%d %s" % [Estado.partida.puntos, "PUNTO" if Estado.partida.puntos == 1 else "PUNTOS"], 28, HUESO, "rajdhani-700", 0, 0, 1)

# ---------- habilidades ----------
func _gastados(c: String) -> Vector2i:
	var a := 0
	var b := 0
	for id in Estado.HABILIDADES:
		var h: Array = Estado.HABILIDADES[id]
		if h[0] == c:
			b += h[2]
			if Estado.tiene(id):
				a += h[2]
	return Vector2i(a, b)

func _habilidades() -> void:
	if _camino >= 0:
		_constelacion()
		return
	for i in 4:
		var c: Array = CAMINOS[i]
		var x := 330.0 + i * 420
		var s := zona(Rect2(x - 190, 150, 380, 810), "c_%d" % i, func():
			_camino = i
			_nodo = ""
			sobre = ""
			Estado.son("equipa", -6))
		var t := tex("pincel%d.png" % i)
		var w := 300.0
		var h := w * t.get_height() / t.get_width()
		var bloq: bool = c[0] == "mutacion" and not Estado.partida.mutacion
		draw_texture_rect(t, Rect2(x - w / 2, 560 - h / 2, w, h), false, Color(1, 1, 1, 1.0 if s else 0.5))
		if s:
			brillo(Vector2(x, 370), 520, Color(c[3], 0.28))
		icono(c[2], Vector2(x, 368 + (sin(reloj * 2) * 4 if s else 0.0)), 250 if s else 205, Color(0.95, 0.9, 0.8) if s else Color(0.03, 0.03, 0.03, 0.78))
		texto(Vector2(x, 596), c[1], 37, Color.WHITE if s else Color(0.75, 0.71, 0.63), "rajdhani-700", 1, 0, 4)
		var g := _gastados(c[0])
		texto(Vector2(x, 636), "BLOQUEADA" if bloq else "%d / %d" % [g.x, g.y], 27, ORO if s else APAGADO, "rajdhani-700", 1, 0, 1)
		if s:
			parrafo(Vector2(x - 240, 698), c[4] if not bloq else "Está en los nidos de cristal.\nTodavía no la has encontrado.", 480, 24, HUESO, "barlow-400", HORIZONTAL_ALIGNMENT_CENTER)
	_al_final.append(func(): tecla(Vector2(1640, 1018), "Enter", "Abrir"))

func _constelacion() -> void:
	var c: Array = CAMINOS[_camino]
	var col: Color = c[3]
	fondo("fondo_arbol.webp", Color(0.42, 0.42, 0.45))
	todo(Color(0, 0, 0, 0.35))
	var o := Vector2(720, 540)
	var pos: Dictionary = NODOS_M if c[0] == "mutacion" else NODOS
	brillo(o, 1050, Color(col, 0.20))
	for r in [330.0, 372.0]:
		draw_arc(o, r, 0, TAU, 96, Color(col, 0.16), 1.5, true)
	for k in 60:
		var a := k * TAU / 60.0 + reloj * 0.012
		draw_circle(o + Vector2(cos(a), sin(a)) * 351.0, 1.6 if k % 5 else 3.4, Color(1, 1, 1, 0.22))
	for k in 70:
		var q := Vector2(fmod(k * 173.7, 1400.0) + 20, fmod(k * 97.3, 840.0) + 120)
		draw_circle(q, 1.0 + k % 3 * 0.5, Color(1, 1, 1, 0.12 + 0.12 * sin(reloj * 1.3 + k)))
	icono(c[2], o, 330, Color(col, 0.10))
	# líneas
	for i in pos:
		var req: Array = [1] if c[0] == "mutacion" and i == 2 else (Estado.REQUIERE[i] if c[0] != "mutacion" else [])
		for p in req:
			var a1: String = Estado.id_de(c[0], i)
			var a2: String = Estado.id_de(c[0], p)
			var on: bool = Estado.tiene(a1) and Estado.tiene(a2)
			var med: bool = Estado.tiene(a2)
			var v1: Vector2 = o + pos[i]
			var v2: Vector2 = o + pos[p]
			if on:
				draw_line(v1, v2, Color(col, 0.35), 12, true)
			draw_line(v1, v2, Color(1, 0.96, 0.85, 0.95 if on else (0.5 if med else 0.18)), 3.0 if on else 1.6, true)
			if med and not on:
				brillo(v2.lerp(v1, fmod(reloj * 0.6, 1.0)), 22, Color(ORO, 0.9))
	for i in pos:
		var id: String = Estado.id_de(c[0], i)
		var h: Array = Estado.HABILIDADES[id]
		var p: Vector2 = o + pos[i]
		var fin: bool = i == 6 or (c[0] == "mutacion" and i == 2)
		var r := 62.0 if fin else 46.0
		var s := zona(Rect2(p - Vector2.ONE * r, Vector2.ONE * r * 2), "n_" + id, func():
			_nodo = id
			if Estado.aprender(id):
				_chispa = 1.0)
		if s:
			_nodo = id
		var tiene: bool = Estado.tiene(id)
		var libre: bool = Estado.desbloqueada(id)
		if tiene:
			brillo(p, r * 5.2, Color(col, 0.75))
		if s or _nodo == id:
			brillo(p, r * 4.4, Color(ORO, 0.4 + 0.12 * sin(reloj * 4)))
		if _chispa > 0 and _nodo == id:
			draw_arc(p, r + (1 - _chispa) * 150, 0, TAU, 64, Color(ORO, _chispa), 5, true)
		if fin:
			rombo(p, r + 14, Color(col.darkened(0.25), 1) if tiene else Color(0.05, 0.05, 0.06, 0.95), HUESO if tiene else (ORO if libre else APAGADO.darkened(0.3)), 3)
		else:
			draw_circle(p, r, Color(col.darkened(0.25), 1) if tiene else Color(0.05, 0.05, 0.06, 0.95))
			draw_arc(p, r, 0, TAU, 48, HUESO if tiene else (ORO if libre else APAGADO.darkened(0.3)), 3 if s else 2, true)
		icono(h[3], p, r * 1.15, HUESO if tiene else (Color(0.85, 0.8, 0.7) if libre else Color(0.35, 0.34, 0.32)))
		if not libre:
			icono("padlock", p + Vector2(r * 0.72, r * 0.72), 26, APAGADO)
	# título y ficha
	texto(Vector2(80, 110), c[1], 58, HUESO, "cinzel-700", 0, 0, 6)
	imagen("linea.png", Rect2(74, 124, 430, 22), col)
	icono("upgrade", Vector2(100, 182), 36, ORO)
	texto(Vector2(130, 193), "%d %s" % [Estado.partida.puntos, "punto disponible" if Estado.partida.puntos == 1 else "puntos disponibles"], 27, HUESO)
	imagen("panel.png", Rect2(1240, 190, 600, 640), Color(0, 0, 0, 0.72))
	if _nodo == "" or Estado.HABILIDADES[_nodo][0] != c[0]:
		_nodo = Estado.id_de(c[0], 1)
	var h: Array = Estado.HABILIDADES[_nodo]
	brillo(Vector2(1540, 340), 380, Color(col, 0.4))
	icono(h[3], Vector2(1540, 340), 150, HUESO)
	texto(Vector2(1540, 492), h[4], 42, HUESO, "rajdhani-700", 1)
	imagen("linea.png", Rect2(1360, 506, 360, 18), col)
	parrafo(Vector2(1300, 562), h[5], 480, 28, Color(0.86, 0.83, 0.77), "barlow-400", HORIZONTAL_ALIGNMENT_CENTER)
	var tx := "Aprendida"
	var tc := Color(0.6, 0.9, 0.65)
	if not Estado.tiene(_nodo):
		if not Estado.desbloqueada(_nodo):
			tx = "Primero aprende la anterior" if c[0] != "mutacion" or Estado.partida.mutacion else "Destruye un nido de cristal"
			tc = APAGADO
		else:
			tx = "Cuesta %d %s" % [h[2], "punto" if h[2] == 1 else "puntos"]
			tc = ORO if Estado.partida.puntos >= h[2] else Color(0.95, 0.4, 0.3)
	texto(Vector2(1540, 770), tx, 31, tc, "rajdhani-700", 1)
	var rs := zona(Rect2(1190, 1010, 330, 56), "reasignar", func(): Estado.reasignar())
	_al_final.append(func(): texto(Vector2(1200, 1046), "Reasignar todos los puntos", 25, ORO if rs else HUESO, "rajdhani-500"))
	_al_final.append(func(): tecla(Vector2(1640, 1018), "Enter", "Aprender"))

# ---------- inventario ----------
func _inventario() -> void:
	texto(Vector2(90, 190), "MOCHILA", 33, ORO, "rajdhani-700", 0, 0, 3)
	var i := 0
	for k in Estado.RECURSOS:
		var n: int = Estado.partida.inv.get(k, 0)
		var p := Vector2(90 + (i % 4) * 205, 220 + (i / 4) * 215)
		imagen("panel.png", Rect2(p, Vector2(195, 205)), Color(0.17, 0.12, 0.085, 0.95) if n > 0 else Color(0.09, 0.07, 0.055, 0.8))
		icono(Estado.RECURSOS[k][1], p + Vector2(97, 84), 88, (Color(0.75, 0.5, 1.0) if k == "muestra" else (Color(0.5, 0.95, 0.65) if k in ["antidoto", "hierba"] else HUESO)) if n > 0 else Color(1, 1, 1, 0.12))
		texto(p + Vector2(97, 170), Estado.RECURSOS[k][0], 21, HUESO if n > 0 else APAGADO.darkened(0.3), "barlow-500", 1)
		if n > 0:
			texto(p + Vector2(176, 46), str(n), 32, ORO, "rajdhani-700", 2)
		i += 1
	imagen("barra_v.png", Rect2(945, 150, 22, 810), HUESO)
	texto(Vector2(1010, 190), "FABRICAR", 33, ORO, "rajdhani-700", 0, 0, 3)
	var y := 220.0
	for r in Estado.RECETAS:
		var ok: bool = Estado.puede_fabricar(r)
		var s := zona(Rect2(1000, y, 850, 150), "r_" + r[0], func(): Estado.fabricar(r))
		imagen("fila.png", Rect2(1000, y, 850, 150), (Color(0.52, 0.33, 0.19) if s else Color(0.19, 0.13, 0.09)) if ok else Color(0.09, 0.07, 0.055))
		icono(r[3], Vector2(1080, y + 74), 88, HUESO if ok else APAGADO.darkened(0.35))
		texto(Vector2(1150, y + 54), "%s%s" % [r[2], "  x%d" % r[1] if r[1] > 1 else ""], 33, HUESO if ok else APAGADO)
		texto(Vector2(1150, y + 84), r[5], 21, Color(0.8, 0.76, 0.68) if ok else APAGADO.darkened(0.2), "barlow-400")
		var x := 1162.0
		for k in r[4]:
			var t: int = Estado.partida.inv.get(k, 0)
			icono(Estado.RECURSOS[k][1], Vector2(x, y + 114), 28, HUESO if t >= r[4][k] else Color(0.9, 0.35, 0.25))
			var tx := "%d / %d" % [mini(t, 99), r[4][k]]
			texto(Vector2(x + 22, y + 122), tx, 23, HUESO if t >= r[4][k] else Color(0.9, 0.35, 0.25))
			x += 118
		if s:
			texto(Vector2(1818, y + 88), "Fabricar" if ok else "Falta material", 25, ORO if ok else APAGADO, "rajdhani-700", 2)
		y += 162
	_al_final.append(func(): tecla(Vector2(1590, 1018), "Enter", "Fabricar"))

# ---------- mapa ----------
func hacer_mapa() -> void:
	var m = juego.mundo
	var im := Image.create(m.N, m.N, false, Image.FORMAT_RGB8)
	for j in m.N:
		for i in m.N:
			var h: float = m.alturas[j * m.N + i]
			var h2: float = m.alturas[mini(j + 1, m.N - 1) * m.N + mini(i + 1, m.N - 1)]
			var c: Color
			if h < 0:
				var x: float = i * m.PASO - m.TAM / 2
				var z: float = j * m.PASO - m.TAM / 2
				var co := 1.0 - smoothstep(m.mancha.z * 0.6, m.mancha.z * 0.95, Vector2(x - m.mancha.x, z - m.mancha.y).length())
				c = Color(0.20, 0.36, 0.38).lerp(Color(0.42, 0.22, 0.55), co).darkened(clampf(-h * 0.05, 0, 0.3))
			else:
				c = Color(0.62, 0.55, 0.40).lerp(Color(0.40, 0.42, 0.27), smoothstep(1.0, 9.0, h)).lerp(Color(0.52, 0.47, 0.40), smoothstep(26.0, 80.0, h))
				c = c.lightened(clampf((h2 - h) * 0.16, 0, 0.35)) if h2 > h else c.darkened(clampf((h - h2) * 0.18, 0, 0.45))
				if h < 0.7:
					c = c.darkened(0.45)
				if h > 6 and int(h / 8.0) != int(h2 / 8.0):
					c = c.darkened(0.2)
			im.set_pixel(i, j, c)
	im.resize(1024, 1024, Image.INTERPOLATE_CUBIC)
	_mapa = ImageTexture.create_from_image(im)

func _en_mapa(p: Vector3) -> Vector2:
	return Vector2(545, 128) + Vector2((p.x + 512) / 1024.0, (p.z + 512) / 1024.0) * 850.0

func _dibuja_mapa() -> void:
	draw_rect(Rect2(537, 120, 866, 866), Color(0, 0, 0, 0.8))
	draw_texture_rect(_mapa, Rect2(545, 128, 850, 850), false, Color(0.92, 0.88, 0.8))
	for k in 5:
		draw_line(Vector2(545 + k * 212.5, 128), Vector2(545 + k * 212.5, 978), Color(0, 0, 0, 0.12), 1)
		draw_line(Vector2(545, 128 + k * 212.5), Vector2(1395, 128 + k * 212.5), Color(0, 0, 0, 0.12), 1)
	var camps: Dictionary = juego.historia.campamentos()
	for id in camps:
		var c: Dictionary = camps[id]
		if not c.fuego:
			continue
		var p := _en_mapa(c.pos)
		var s := zona(Rect2(p - Vector2(24, 24), Vector2(48, 48)), "v_" + id, func():
			cerrar()
			juego.viajar(c.pos))
		draw_circle(p, 21 if s else 17, Color(0.08, 0.05, 0.03, 0.9))
		draw_arc(p, 21 if s else 17, 0, TAU, 32, ORO, 2, true)
		icono("campfire", p, 26, ORO)
		if s:
			texto(p + Vector2(0, -34), "Viajar a " + c.nombre, 24, Color(0, 0, 0), "rajdhani-700", 1)
			texto(p + Vector2(-1, -35), "Viajar a " + c.nombre, 24, Color.WHITE, "rajdhani-700", 1)
	if Estado.partida.paso >= 8:
		for n in juego.historia.nidos():
			icono("crystal-growth", _en_mapa(n.pos), 34, Color(0.8, 0.5, 1.0))
	var m = juego.historia.marca()
	if m != null:
		rombo(_en_mapa(m), 12 + 2 * sin(reloj * 4), ORO, Color.BLACK)
	var j := _en_mapa(juego.jugador.global_position)
	var g: float = -juego.jugador.giro
	var f := Vector2(sin(g), -cos(g))
	var l := Vector2(-f.y, f.x)
	draw_colored_polygon(PackedVector2Array([j + f * 22, j + l * 13 - f * 11, j - f * 4, j - l * 13 - f * 11]), Color.BLACK)
	draw_colored_polygon(PackedVector2Array([j + f * 17, j + l * 9 - f * 8, j - f * 3, j - l * 9 - f * 8]), Color.WHITE)
	texto(Vector2(80, 200), "EL VALLE", 44, HUESO, "cinzel-700", 0, 0, 4)
	parrafo(Vector2(80, 252), "Elige un campamento encendido para viajar hasta él.", 400, 25, Color(0.8, 0.76, 0.68))
	var y := 372.0
	for q in [["campfire", "Campamento", ORO], ["crystal-growth", "Nido de cristal", Color(0.8, 0.5, 1)]]:
		icono(q[0], Vector2(100, y), 34, q[2])
		texto(Vector2(132, y + 9), q[1], 25, HUESO, "rajdhani-500")
		y += 52
	rombo(Vector2(100, y), 11, ORO)
	texto(Vector2(132, y + 9), "Objetivo", 25, HUESO, "rajdhani-500")
	draw_rect(Rect2(86, y + 40, 28, 18), Color(0.42, 0.22, 0.55))
	texto(Vector2(132, y + 58), "Agua contaminada", 25, HUESO, "rajdhani-500")

# ---------- misiones ----------
func _misiones() -> void:
	var p: Array = juego.historia.dato()
	imagen("brocha.png", Rect2(70, 150, 780, 130), Color(0.32, 0.29, 0.26))
	texto(Vector2(110, 236), p[0], 37, HUESO, "rajdhani-700", 0, 0, 2)
	rombo(Vector2(114, 326), 9, ORO)
	parrafo(Vector2(140, 338), p[1], 700, 32, HUESO, "barlow-500")
	var y := 430.0
	texto(Vector2(100, y), "Nivel %d" % Estado.partida.nivel, 30, ORO)
	draw_rect(Rect2(230, y - 16, 500, 10), Color(1, 1, 1, 0.12))
	draw_rect(Rect2(230, y - 16, 500.0 * Estado.partida.xp / Estado.xp_para(Estado.partida.nivel), 10), ORO)
	texto(Vector2(750, y), "%d / %d" % [Estado.partida.xp, Estado.xp_para(Estado.partida.nivel)], 23, APAGADO)
	y = 520
	for it in [["seguir", "SEGUIR JUGANDO", cerrar], ["guardar", "GUARDAR", func():
			juego.guardar()
			Estado.son("equipa", -4)], ["conf", "CONFIGURACIÓN", func():
			_config = true
			_op = "GRÁFICOS"
			sobre = ""], ["menu", "GUARDAR Y SALIR AL MENÚ", func():
			if juego.jefe == null and not juego.jugador.muerto:
				juego.guardar()
			get_viewport().disable_3d = false
			get_tree().paused = false
			Engine.time_scale = 1.0
			get_tree().change_scene_to_file("res://main.tscn")]]:
		var s := zona(Rect2(90, y - 44, 620, 62), "m_" + it[0], it[2])
		if s:
			imagen("linea.png", Rect2(120, y + 8, 520, 22), ORO)
			rombo(Vector2(104, y - 11), 9, ORO)
		texto(Vector2(134, y), it[1], 37, ORO if s else HUESO, "rajdhani-700", 0, 0, 3)
		y += 76
	imagen("barra_v.png", Rect2(945, 150, 22, 810), HUESO)
	texto(Vector2(1010, 190), "NOTAS   %d / %d" % [Estado.partida.notas.size(), juego.historia.NOTAS.size()], 33, ORO, "rajdhani-700", 0, 0, 3)
	y = 215
	for id in juego.historia.NOTAS:
		var t: bool = id in Estado.partida.notas
		var s := zona(Rect2(1000, y, 850, 60), "t_" + id, func(): pass) and t
		imagen("fila.png", Rect2(1000, y, 850, 60), Color(0.52, 0.33, 0.19) if s else Color(0.19, 0.13, 0.09))
		texto(Vector2(1036, y + 40), juego.historia.NOTAS[id][0] if t else "Sin encontrar", 27, HUESO if t else APAGADO.darkened(0.25), "barlow-500")
		if s:
			_fila = id
		y += 65
	if _fila in Estado.partida.notas:
		parrafo(Vector2(1010, y + 38), juego.historia.NOTAS[_fila][1], 830, 23, Color(0.84, 0.8, 0.73))

# ---------- bestiario ----------
func _bestiario() -> void:
	var info := {
		"venado": ["deer", "Come en claros y cerca del río. Escucha antes de ver: acércate agachado y con el arco listo."], "carpincho": ["beaver", "Vive en grupo junto al agua. Si uno corre, corren todos."],
		"jaguar": ["tiger-head", "Caza solo. Te mira de frente antes de atacar. Esquiva hacia un lado, no hacia atrás."], "caiman": ["snake", "Espera quieto en la orilla. En tierra se cansa: aléjate del agua y te dejará en paz."],
		"jaguar_mutante": ["lion", "El cristal le quitó el miedo. De noche te nota desde más lejos. La cabeza sigue siendo su punto débil."], "caiman_mutante": ["spiky-eclipse", "Más grande, más lento y con mucha más fuerza. Las trampas lo detienen."],
		"alfa": ["death-skull", "El primero que cambió. Lleva once años solo."]}
	var i := 0
	var ver := ""
	for id in info:
		var n: int = int(Estado.partida.bestiario.get(id, 0))
		var visto: bool = n > 0 or (id == "alfa" and Estado.partida.paso > 4)
		var p := Vector2(90 + (i % 3) * 280, 165 + (i / 3) * 268)
		var s := zona(Rect2(p, Vector2(266, 254)), "b_" + id, func(): _fila = "b" + id)
		if s:
			_fila = "b" + id
		var act: bool = _fila == "b" + id
		imagen("panel.png", Rect2(p, Vector2(266, 254)), Color(0.45, 0.29, 0.17) if act else Color(0.16, 0.115, 0.08))
		icono(info[id][0] if visto else "uncertainty", p + Vector2(133, 106), 128, HUESO if visto else Color(1, 1, 1, 0.14))
		texto(p + Vector2(133, 218), preload("res://scripts/animal.gd").TIPOS[id].nombre if visto else "???", 27, HUESO if visto else APAGADO, "rajdhani-700", 1)
		if act and visto:
			ver = id
		i += 1
	imagen("barra_v.png", Rect2(975, 150, 22, 810), HUESO)
	if ver == "":
		texto(Vector2(1050, 230), "Caza un animal para llenar su ficha", 30, APAGADO, "barlow-400")
		return
	var t: Dictionary = preload("res://scripts/animal.gd").TIPOS[ver]
	var mu: bool = t.get("mutante", false)
	icono("paw-print", Vector2(1560, 600), 520, Color(0.45, 0.25, 0.7, 0.13) if mu else Color(0.6, 0.35, 0.15, 0.12))
	imagen("brocha.png", Rect2(1030, 150, 780, 130), Color(0.36, 0.2, 0.52) if mu else Color(0.36, 0.25, 0.16))
	texto(Vector2(1070, 236), t.nombre.to_upper(), 46, HUESO, "rajdhani-700", 0, 0, 3)
	parrafo(Vector2(1070, 340), info[ver][1], 720, 30, HUESO)
	var y := 520.0
	for q in [["Vida", t.vida / 900.0 if ver == "alfa" else t.vida / 200.0], ["Fuerza", t.get("dano", 0.0) / 32.0], ["Velocidad", t.corre / 10.5], ["Vista", minf(t.ve / 30.0, 1)]]:
		texto(Vector2(1070, y), q[0], 28, Color(0.8, 0.76, 0.68))
		for k in 10:
			draw_rect(Rect2(1250 + k * 46, y - 18, 38, 14), (Color(0.7, 0.4, 1.0) if mu else ORO) if k < int(ceil(q[1] * 10)) else Color(1, 1, 1, 0.1))
		y += 54
	texto(Vector2(1070, y + 30), "Cazados: %d" % int(Estado.partida.bestiario.get(ver, 0)), 30, ORO)

# ---------- configuración ----------
func _valor(a: Array) -> String:
	var v = Estado.config[a[0]]
	if a[2] == null:
		return "Sí" if v else "No"
	if a[2][0] is String:
		return a[2][int(v)]
	return str(int(v))

func _cambiar(id: String, d: int) -> void:
	for a in AJUSTES[_op]:
		if a[0] != id:
			continue
		if a[2] == null:
			Estado.config[id] = not Estado.config[id]
		elif a[2][0] is String:
			Estado.config[id] = posmod(int(Estado.config[id]) + d, a[2].size())
		else:
			Estado.config[id] = clampi(int(Estado.config[id]) + d * a[2][2], a[2][0], a[2][1])
	Estado.son("toque", -6)
	Estado.aplicar_config()

func _dibuja_config() -> void:
	var y := 150.0
	var act: Array = AJUSTES[_op][0]
	for a in AJUSTES[_op]:
		var s := zona(Rect2(56, y, 860, 58), "a_" + a[0], func(): _cambiar(a[0], -1 if _raton.x < 660 and _raton.x > 500 and not _usa_mando else 1))
		if s or _fila == a[0]:
			act = a
		if s:
			_fila = a[0]
		imagen("fila.png", Rect2(46, y - 6, 880, 70), Color(0.52, 0.33, 0.19) if s else Color(0.19, 0.13, 0.09))
		texto(Vector2(82, y + 39), a[1], 27, HUESO if s else Color(0.86, 0.83, 0.77), "barlow-500")
		texto(Vector2(690, y + 39), _valor(a), 27, HUESO, "barlow-500", 1)
		for q in [[541.0, -1.0], [838.0, 1.0]]:
			draw_polyline(PackedVector2Array([Vector2(q[0] - 6 * q[1], y + 18), Vector2(q[0] + 6 * q[1], y + 29), Vector2(q[0] - 6 * q[1], y + 40)]), HUESO, 4, true)
		y += 64
	imagen("barra_v.png", Rect2(945, 144, 22, 810), HUESO)
	draw_arc(Vector2(1550, 640), 330, 0, TAU, 96, Color(0.5, 0.28, 0.14, 0.4), 3, true)
	for k in 48:
		var an := k * TAU / 48 + reloj * 0.02
		draw_circle(Vector2(1550, 640) + Vector2(cos(an), sin(an)) * 262, 3, Color(0.5, 0.28, 0.14, 0.5))
	icono("paw-print", Vector2(1550, 640), 150, Color(0.42, 0.23, 0.12, 0.8))
	if _op == "CONTROLES":
		var i := 0
		for t in TECLAS:
			var p := Vector2(1010 + (i / 8) * 440, 170 + (i % 8) * 74)
			tecla(p, t[0], t[1])
			i += 1
		texto(Vector2(1010, 800), "También puedes jugar con un control de Xbox o PlayStation.", 24, Color(0.8, 0.76, 0.68), "barlow-400")
		return
	imagen("brocha.png", Rect2(985, 130, 560, 110), Color(0.32, 0.31, 0.29))
	texto(Vector2(1010, 200), act[1].to_upper(), 42, HUESO, "rajdhani-700", 0, 0, 1)
	parrafo(Vector2(1010, 268), act[3], 800, 27, Color(0.82, 0.79, 0.73))
	if _op == "GENERAL":
		parrafo(Vector2(1010, 800), "Creado con Godot. Plantas y texturas de Poly Haven (CC0). Iconos de game-icons.net (CC BY 3.0). Letras Cinzel, Rajdhani y Barlow (OFL). Animales y cazador modelados con Bob.", 820, 22, APAGADO)
