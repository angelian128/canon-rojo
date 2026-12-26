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
# PC: tiempos de la tarjeta y del procesador, y prueba automática con F4
var _gpu := 0.0
var _cpu := 0.0
var _muestras := []    # [ms del cuadro, ms de tarjeta, ms de procesador] mientras corre la prueba
var _probando := false
var _tabla := []
var _paso := ""
var pasos := [["Todo, escala 100", {}], ["Escala 50", {"escala": 50}], ["Sin pasto", {"pasto": false}], ["Sin sombras", {"sol": false}], ["Sin niebla volumétrica", {"niebla": false}], ["Sin sombras de contacto", {"ssao": false}]]
var espera := [1.5, 4.0]

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not Estado.movil:
		RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true)

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo and e.physical_keycode == KEY_F4 and not Estado.movil:
		if _tabla.is_empty() or _probando:
			prueba()
		else:
			_tabla = []

func prueba() -> void:
	# mide la misma vista quitando una cosa a la vez; no cambia lo que tenías guardado
	var g = get_parent().get_parent()
	if _probando or not g.listo or get_tree().paused:
		return
	_probando = true
	_tabla = [["Prueba", "cuadros/s", "lento 5%", "tarjeta", "procesador"]]
	var antes: Dictionary = Estado.config.duplicate()
	var libre: bool = g.jugador.libre
	g.jugador.libre = false
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = 0
	for q in pasos:
		_paso = q[0]
		Estado.config.merge(antes, true)
		Estado.config.merge({"escala": 100, "auto": false, "vsync": false, "limite": 0}, true)
		for k in q[1]:
			if Estado.config.has(k):
				Estado.config[k] = q[1][k]
		Estado.aplicar_config()
		g.mundo._pasto.visible = not q[1].has("pasto")
		g._sol.shadow_enabled = not q[1].has("sol")
		await get_tree().create_timer(espera[0], true, false, true).timeout
		_muestras = []
		await get_tree().create_timer(espera[1], true, false, true).timeout
		if _muestras.is_empty():
			continue
		var m := [0.0, 0.0, 0.0]
		var l := []
		for x in _muestras:
			l.append(x[0])
			for i in 3:
				m[i] += x[i] / _muestras.size()
		l.sort()
		_tabla.append([q[0], "%d" % roundi(1000.0 / m[0]), "%.1f ms" % l[int(l.size() * 0.95)], "%.1f ms" % m[1], "%.1f ms" % m[2]])
	Estado.config.merge(antes, true)
	Estado.aplicar_config()
	g.mundo._pasto.visible = true
	g._sol.shadow_enabled = true
	g.jugador.libre = libre
	_paso = ""
	_probando = false
	var f := FileAccess.open("user://prueba_rendimiento.txt", FileAccess.WRITE)
	if f:
		f.store_line("%s, ventana %s" % [RenderingServer.get_video_adapter_name(), get_window().size])
		for x in _tabla:
			f.store_line(" | ".join(x))
	queue_redraw()

func _process(_d: float) -> void:
	# reloj real: ni la cámara lenta ni la pausa de impacto cambian la medida
	var ya := Time.get_ticks_usec()
	var ms := (ya - _antes) / 1000.0
	_antes = ya
	var g = get_parent().get_parent()
	if not g.listo or get_tree().paused or (ms > 3000.0 and not _probando):
		_t = 0.0
		_n = 0
		visible = false
		return
	visible = Estado.config.contador or _probando or not _tabla.is_empty()
	_jugado += ms / 1000.0
	_t += ms / 1000.0
	_n += 1
	if _jugado < 3.0 and not _probando:
		return
	if not Estado.movil:
		var v := get_viewport().get_viewport_rid()
		var gp := RenderingServer.viewport_get_measured_render_time_gpu(v)
		var cp := RenderingServer.viewport_get_measured_render_time_cpu(v) + RenderingServer.get_frame_setup_time_cpu()
		_gpu = lerpf(_gpu, gp, 0.08)
		_cpu = lerpf(_cpu, cp, 0.08)
		if _probando:
			_muestras.append([ms, gp, cp])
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
	if not Estado.movil:
		var R := RenderingServer
		l.append("Tarjeta: %.1f ms · Procesador: %.1f ms" % [_gpu, _cpu])
		l.append("Triángulos: %.2f millones · Órdenes: %d · Video: %d MB" % [R.get_rendering_info(R.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1e6, R.get_rendering_info(R.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), R.get_rendering_info(R.RENDERING_INFO_VIDEO_MEM_USED) / 1048576])
		l.append("F4: prueba de 35 segundos (quédate quieto)" if _tabla.is_empty() else ("Probando: " + _paso if _probando else "F4: quitar la tabla"))
	var fu := Lienzo.fuente("barlow-500")
	var y := size.y * 0.36
	draw_rect(Rect2(iz - 5 * u, y - 19 * u, (262 if Estado.movil else 285) * u, (25 + 15 * l.size() - 15 + (l.size() - 3)) * u), Color(0, 0, 0, 0.55))
	for i in l.size():
		draw_string(fu, Vector2(iz, y), l[i], 0, -1, int((17 if i == 0 else 11.5) * u), Color(0.95, 0.76, 0.3) if i == 0 else Color(0.96, 0.94, 0.88))
		y += (15 if i else 16) * u
	if _tabla.is_empty():
		return
	y += 14 * u
	draw_rect(Rect2(iz - 5 * u, y - 15 * u, 420 * u, (_tabla.size() * 17 + 8) * u), Color(0, 0, 0, 0.72))
	for f in _tabla:
		for i in f.size():
			draw_string(fu, Vector2(iz + [0, 165, 230, 295, 350][i] * u, y), f[i], 0, -1, int(11.5 * u), Color(0.95, 0.76, 0.3) if f == _tabla[0] else Color(0.96, 0.94, 0.88))
		y += 17 * u
