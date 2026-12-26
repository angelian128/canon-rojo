extends Control
# Contador que se activa en Ajustes: el número real de cuadros y lo necesario para saber por qué se traba.

var _t := 0.0
var _n := 0
var _fps := 0.0
var _jugado := 0.0
var _peores := []      # [segundo, milisegundos] de los últimos 10 segundos
var _tirones := []     # segundo de cada tirón del último minuto
var _antes := 0
var _suma := [0.0, 0]  # primer minuto: segundos y cuadros
var _ini := 0.0

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(_d: float) -> void:
	# reloj real: ni la cámara lenta ni la pausa de impacto cambian la medida
	var ya := Time.get_ticks_usec()
	var ms := (ya - _antes) / 1000.0
	_antes = ya
	var g = get_parent().get_parent()
	if not g.listo or get_tree().paused or ms > 3000.0:
		_t = 0.0
		_n = 0
		visible = false
		return
	visible = Estado.config.contador
	_jugado += ms / 1000.0
	_t += ms / 1000.0
	_n += 1
	if _jugado < 3.0:
		return
	_peores.append([_jugado, ms])
	if ms > maxf(70.0, 2200.0 / maxf(_fps, 10.0)):
		_tirones.append(_jugado)
	if _jugado < 63.0:
		_suma[0] += ms / 1000.0
		_suma[1] += 1
		_ini = _suma[1] / _suma[0]
	if _t >= 0.5:
		_fps = _n / _t
		_t = 0.0
		_n = 0
		_peores = _peores.filter(func(q): return q[0] > _jugado - 10.0)
		_tirones = _tirones.filter(func(q): return q > _jugado - 60.0)
		if visible:
			queue_redraw()

func datos() -> Array:
	var peor := 0.0
	for q in _peores:
		peor = maxf(peor, q[1])
	return [_fps, peor, _tirones.size(), _ini, _jugado / 60.0]

func _draw() -> void:
	var d := datos()
	var v := get_viewport()
	var u: float = get_parent().get_parent().tactil._u if Estado.tactil else size.y / 700.0
	var iz: float = get_parent().get_parent().tactil._m.x * u if Estado.tactil else 14.0 * u
	var l := ["%d cuadros por segundo" % roundi(d[0]), "El más lento: %d ms · Tirones en un minuto: %d" % [roundi(d[1]), d[2]],
		"Primer minuto: %d · Llevas %d min · Imagen: %d líneas" % [roundi(d[3]), int(d[4]), roundi(size.y * v.scaling_3d_scale * get_window().size.y / maxf(size.y, 1.0))]]
	var fu := Lienzo.fuente("barlow-500")
	var y := size.y * 0.36
	draw_rect(Rect2(iz - 5 * u, y - 19 * u, 262 * u, 55 * u), Color(0, 0, 0, 0.55))
	for i in 3:
		draw_string(fu, Vector2(iz, y), l[i], 0, -1, int((17 if i == 0 else 11.5) * u), Color(0.95, 0.76, 0.3) if i == 0 else Color(0.96, 0.94, 0.88))
		y += (15 if i else 16) * u
