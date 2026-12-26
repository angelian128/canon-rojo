extends Node3D
# La vida chica del valle: guacamayas y tucanes en las ramas, monos, garzas, ranas, tortugas, peces,
# mariposas, bandadas, murciélagos y zopilotes sobre lo que muere. Solo existe lo que está cerca.

const ESPECIES := {
	# malla posada, malla volando, modo, tamaño, a qué distancia se asusta
	"guacamaya": ["guacamaya", "guacamaya_v", 0, 1.0, 11.0], "tucan": ["tucan", "tucan_v", 0, 1.0, 10.0], "garza": ["garza", "garza_v", 0, 1.15, 13.0],
	"mono": ["mono", "", 4, 1.25, 7.0], "rana": ["rana", "", 0, 1.3, 2.6], "tortuga": ["tortuga", "", 0, 1.2, 0.0], "pez": ["pez", "", 2, 1.3, 3.0]}

var juego
var _mm := {}
var _vivos := {}    # lugar -> [seres]
var _vacios := {}   # lugar -> hasta cuándo no hay nadie
var _t := 0.0
var _reloj := 0.0
var _mariposas := []
var _bandadas := []
var _murcielagos: Node3D
var _zopilotes := []
var _grito := 5.0

static func azar(x: float, z: float, k := 0.0) -> float:
	return fposmod(sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453, 1.0)

func montar() -> void:
	for e in ESPECIES:
		_mm[e] = _conjunto(ESPECIES[e][0], ESPECIES[e][2], 90.0)
		if ESPECIES[e][1] != "":
			_mm[e + "_v"] = _conjunto(ESPECIES[e][1], 1, 160.0)
	_mm["mariposa"] = _conjunto("mariposa", 3, 40.0)
	for i in (10 if Estado.movil else 26):
		_mariposas.append({"p": Vector3(9999, 0, 0), "f": randf() * 30.0, "a": randf() * TAU})
	for q in [["guacamaya_v", 21, 7.0, 1.35, 34.0, 0.0], ["guacamaya2_v", 14, 7.0, 1.35, 41.0, 5.0], ["garza_v", 15, 5.0, 1.3, 27.0, 9.0], ["tucan_v", 12, 4.0, 1.2, 24.0, 13.0]]:
		_bandadas.append(_bandada(q[0], q[1] if not Estado.movil else ceili(q[1] * Estado.perfil("aves")), q[2], q[3], q[4], q[5]))
	_murcielagos = _bandada("zopilote_v", 18 if Estado.movil else 48, 12.0, 0.32, 13.0, 21.0, {"vel": 4.5, "aleteo": 21.0, "tinte": Vector3(0.6, 0.5, 0.5)})

func _conjunto(malla: String, modo: int, hasta: float) -> Dictionary:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = Modelo.fauna(malla)
	mm.instance_count = 48
	mm.visible_instance_count = 0
	mm.custom_aabb = AABB(Vector3(-600, -30, -600), Vector3(1200, 260, 1200))
	var n := MultiMeshInstance3D.new()
	n.multimesh = mm
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/fauna.gdshader")
	m.set_shader_parameter("modo", modo)
	n.material_override = m
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if Estado.movil or modo in [2, 3] else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(n)
	return {"mm": mm, "n": 0, "hasta": hasta}

func _bandada(malla: String, cuantas: int, por: float, tam: float, bajo: float, semilla: float, mas := {}) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = Modelo.fauna(malla, true)
	mm.instance_count = cuantas
	for i in cuantas:
		mm.set_instance_transform(i, Transform3D())
	mm.custom_aabb = AABB(Vector3(-600, 0, -600), Vector3(1200, 160, 1200))
	var n := MultiMeshInstance3D.new()
	n.multimesh = mm
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/aves.gdshader")
	for k in {"por": por, "tam": tam, "bajo": bajo, "semilla": semilla}:
		m.set_shader_parameter(k, {"por": por, "tam": tam, "bajo": bajo, "semilla": semilla}[k])
	for k in mas:
		m.set_shader_parameter(k, mas[k])
	n.material_override = m
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	return n

func carrona(p: Vector3, seg := 150.0) -> void:
	# los zopilotes delatan desde lejos dónde hay un animal muerto
	if juego.noche() or p.y < -0.2:
		return
	while _zopilotes.size() >= 4:
		_zopilotes.pop_front().n.queue_free()
	var n := _bandada("zopilote_v", 5, 5.0, 1.25, 20.0, 0.0, {"planea": 1.0})
	n.global_position = p
	_zopilotes.append({"n": n, "t": seg})

func asustar(p: Vector3, radio: float) -> void:
	for k in _vivos:
		for s in _vivos[k]:
			if s.p.distance_to(p) < radio:
				_susto(s, k, p)

func contar() -> int:
	var n := 0
	for k in _vivos:
		n += _vivos[k].size()
	return n

# ---------- aparecer y desaparecer ----------
func _buscar(j: Vector3) -> void:
	var lejos: float = Estado.perfil("vida") if Estado.movil else 82.0
	for k in _vivos.keys():
		if _vivos[k].is_empty() or _vivos[k][0].casa.distance_to(j) > lejos + 14.0:
			_vivos.erase(k)
	var dia: bool = not juego.noche()
	var m = juego.mundo
	var c := Vector2i(floori(j.x / 32.0), floori(j.z / 32.0))
	var r := ceili(lejos / 32.0)
	for dz in range(-r, r + 1):
		for dx in range(-r, r + 1):
			for q in m.arboles.get(c + Vector2i(dx, dz), []):
				if q[0][0] != "a":
					continue
				var o: Vector3 = q[1].origin
				var a := azar(o.x, o.z)
				if a > 0.30 or o.distance_to(j) > lejos or _ocupado(o):
					continue
				var ramas: Array = Plantas.perchas.get(Plantas.semilla(q[0]), [])
				var que := "guacamaya" if a < 0.11 else ("tucan" if a < 0.18 else "mono")
				if m.contaminado(o) and que != "mono":
					continue
				if ramas.is_empty() or (not dia and que != "mono"):
					continue
				var l := []
				for i in mini(ramas.size(), {"guacamaya": 2, "tucan": 1, "mono": 3}[que]):
					var p: Vector3 = q[1] * ramas[i]
					l.append(_ser(que, p, azar(p.x, p.z) * TAU, o))
				_vivos[o] = l
	# orillas y agua
	for q in [["garza", 26.0, lejos, 0.55], ["tortuga", 38.0, 45.0, 0.5], ["rana", 15.0, 24.0, 0.6], ["pez", 17.0, 34.0, 0.75]]:
		var ce := Vector2i(floori(j.x / q[1]), floori(j.z / q[1]))
		var n := ceili(q[2] / q[1])
		for dz in range(-n, n + 1):
			for dx in range(-n, n + 1):
				var v := ce + Vector2i(dx, dz)
				var clave := "%s%d,%d" % [q[0], v.x, v.y]
				if _vivos.has(clave) or _ocupado(clave) or azar(v.x, v.y, q[1]) > q[3]:
					continue
				var hallado := false
				for i in 7:
					var x: float = (v.x + azar(v.x, v.y, i + 1.0)) * q[1]
					var z: float = (v.y + azar(v.x, v.y, i + 20.0)) * q[1]
					var h: float = m.altura(x, z)
					var va: bool = h < -1.5 if q[0] == "pez" else (h > -0.42 and h < 0.0 if q[0] == "garza" else h > 0.12 and h < (0.75 if q[0] == "tortuga" else 1.1))
					if not va or m.contaminado(Vector3(x, h, z)):
						continue
					if q[0] == "garza" and not dia:
						break
					var o := Vector3(x, h, z)
					var l := []
					if q[0] == "pez":
						for f in 5:
							l.append(_ser("pez", o, f * 1.26, o))
							l[-1].f = f * 2.3
					else:
						l.append(_ser(q[0], o, azar(x, z) * TAU, o))
					_vivos[clave] = l
					hallado = true
					break
				if not hallado:
					_vacios[clave] = _reloj + 1e6

func _ocupado(k) -> bool:
	return _vivos.has(k) or _vacios.get(k, 0.0) > _reloj

func _ser(que: String, p: Vector3, a: float, casa: Vector3) -> Dictionary:
	return {"que": que, "p": p, "a": a, "casa": casa, "f": azar(p.x, p.z, 3.0) * 6.0, "e": "", "t": 0.0, "v": Vector3.ZERO, "espera": 4.0 + azar(p.x, p.z, 5.0) * 14.0}

func _susto(s: Dictionary, k, de: Vector3) -> void:
	if s.e != "":
		return
	match s.que:
		"guacamaya", "tucan", "garza":
			s.e = "vuela"
			s.t = 0.0
			var h: Vector3 = s.p - de
			h.y = 0
			s.v = h.normalized().rotated(Vector3.UP, randf_range(-0.8, 0.8)) * randf_range(6.0, 8.0)
			Estado.son3d("alas", s.p, -2.0)
			if s.que != "garza" and randf() < 0.7:
				Estado.son3d(s.que, s.p, 1.0)
			_vacios[k] = _reloj + 80.0
		"mono":
			_brinco(s, k)
			if randf() < 0.5:
				Estado.son3d("mono", s.p, 0.0, 1.2)
		"rana":
			s.e = "salta"
			s.t = 0.0
			s.desde = s.p
			var h: Vector3 = (s.p - de) * Vector3(1, 0, 1)
			var q: Vector3 = s.p + h.normalized() * 1.7
			s.hasta = Vector3(q.x, juego.mundo.altura(q.x, q.z), q.z)
			s.a = atan2(h.x, h.z)
			Estado.son3d("rana", s.p, -8.0)
		"pez":
			s.e = "huye"
			s.t = 1.2

func _brinco(s: Dictionary, k) -> void:
	# a otra rama del mismo árbol o de un vecino
	var m = juego.mundo
	var c := Vector2i(floori(s.p.x / 32.0), floori(s.p.z / 32.0))
	var op := []
	for q in m.arboles.get(c, []):
		if q[0][0] == "a" and q[1].origin.distance_to(s.p) < 17.0:
			for r in Plantas.perchas.get(Plantas.semilla(q[0]), []):
				var p: Vector3 = q[1] * r
				var d: float = p.distance_to(s.p)
				if d > 1.5 and d < 11.0:
					op.append(p)
	if op.is_empty():
		s.espera = 10.0
		return
	s.e = "salta"
	s.t = 0.0
	s.desde = s.p
	s.hasta = op[randi() % op.size()]
	s.a = atan2(s.hasta.x - s.p.x, s.hasta.z - s.p.z)

# ---------- cada cuadro ----------
func _process(d: float) -> void:
	if juego == null or not juego.listo:
		return
	_reloj += d
	var j: Vector3 = juego.jugador.global_position
	_t -= d
	if _t < 0:
		_t = 0.6
		_buscar(j)
	var dia: bool = not juego.noche() and juego.lluvia < 0.5
	for b in _bandadas:
		b.visible = dia
	_murcielagos.visible = juego.noche()
	_murcielagos.global_position = Vector3.ZERO
	for z in _zopilotes.duplicate():
		z.t -= d
		if z.t < 0 or juego.noche():
			z.n.queue_free()
			_zopilotes.erase(z)
	_grito -= d
	if _grito < 0:
		_grito = randf_range(9, 26)
		_canto(j)
	for e in _mm:
		_mm[e].n = 0
	var sigilo := 0.5 if juego.jugador.agachado else 1.0
	for k in _vivos:
		for s in _vivos[k].duplicate():
			_mover(s, k, d, j, sigilo)
	_aletear(d, j, dia)
	for e in _mm:
		_mm[e].mm.visible_instance_count = _mm[e].n

func _canto(j: Vector3) -> void:
	var l := []
	for k in _vivos:
		if _vivos[k][0].que in ["guacamaya", "tucan", "mono"] and _vivos[k][0].e == "":
			l.append(_vivos[k][0])
	if not l.is_empty():
		var s: Dictionary = l[randi() % l.size()]
		Estado.son3d(s.que, s.p, -3.0)

func _pon(e: String, t: Transform3D, f: float, r: float) -> void:
	var q: Dictionary = _mm[e]
	if q.n >= 48:
		return
	q.mm.set_instance_transform(q.n, t)
	q.mm.set_instance_custom_data(q.n, Color(f, r, 0, 0))
	q.n += 1

func _mover(s: Dictionary, k, d: float, j: Vector3, sigilo: float) -> void:
	var e: Array = ESPECIES[s.que]
	if s.e == "" and e[4] > 0 and s.p.distance_to(j) < e[4] * sigilo:
		_susto(s, k, j)
	var b := Basis(Vector3.UP, s.a)
	var p: Vector3 = s.p
	match s.e:
		"vuela":
			s.t += d
			s.p += s.v * d + Vector3(0, minf(1.0 + s.t * 1.6, 4.5) * d, 0)
			if s.t > 9.0:
				_vivos[k].erase(s)
				return
			b = Basis.looking_at(-(s.v.normalized() + Vector3(0, 0.25, 0)))
			_pon(s.que + "_v", Transform3D(b.scaled(Vector3.ONE * e[3]), s.p), s.f, 11.0 if s.que == "garza" else 17.0)
			return
		"salta":
			s.t += d / (0.45 if s.que == "rana" else 0.85)
			var x := minf(s.t, 1.0)
			p = s.desde.lerp(s.hasta, x) + Vector3(0, sin(x * PI) * (0.45 if s.que == "rana" else 1.3), 0)
			if s.t >= 1.0:
				s.p = s.hasta
				s.e = ""
				s.espera = randf_range(6, 22)
				if s.que == "rana" and s.p.y < 0:
					Estado.son3d("chapoteo", s.p, -14.0, 1.6)
					_vivos[k].erase(s)
					_vacios[k] = _reloj + 60.0
					return
		"huye":
			s.t -= d
			if s.t < 0:
				s.e = ""
	if s.que == "pez":
		s.f += d * (0.55 if s.e == "" else 2.2)
		var r := 2.2 + 0.6 * sin(s.a * 7.0) + (1.5 if s.e == "huye" else 0.0)
		p = s.casa + Vector3(cos(s.f) * r, 0, sin(s.f) * r)
		p.y = -0.42 - 0.35 * absf(sin(s.a * 3.0))
		b = Basis(Vector3.UP, -s.f)
	elif s.que == "mono" and s.e == "":
		s.espera -= d
		if s.espera < 0:
			_brinco(s, k)
		b = Basis(Vector3.UP, atan2(j.x - s.p.x, j.z - s.p.z) if s.p.distance_to(j) < 20 else s.a)
	elif s.que == "tortuga":
		s.f += d * 0.05
		var q: Vector3 = s.casa + Vector3(cos(s.f), 0, sin(s.f)) * 1.6
		p = Vector3(q.x, juego.mundo.altura(q.x, q.z) - 0.01, q.z)
		b = Basis(Quaternion(Vector3.UP, juego.mundo.normal(q.x, q.z))) * Basis(Vector3.UP, -s.f)
	_pon(s.que, Transform3D(b.scaled(Vector3.ONE * e[3]), p), s.f, 9.0)

func _aletear(d: float, j: Vector3, dia: bool) -> void:
	if not dia:
		return
	for m in _mariposas:
		if m.p.distance_to(j) > 17.0:
			var a := randf() * TAU
			var r := randf_range(4, 14)
			m.p = juego.mundo.suelo(j.x + cos(a) * r, j.z + sin(a) * r) + Vector3(0, randf_range(0.5, 1.7), 0)
			if m.p.y < 0.4:
				m.p.y = 9999.0
				continue
		m.a += sin(_reloj * 1.3 + m.f * 5.0) * 2.6 * d
		m.p += Vector3(sin(m.a), 0, cos(m.a)) * 0.9 * d
		var h: float = juego.mundo.altura(m.p.x, m.p.z)
		m.p.y = lerpf(m.p.y, maxf(h, 0.0) + 1.0 + 0.55 * sin(_reloj * 0.9 + m.f), minf(d * 2.0, 1.0)) + sin(_reloj * 7.0 + m.f) * 0.4 * d
		_pon("mariposa", Transform3D(Basis(Vector3.UP, m.a).scaled(Vector3.ONE * 1.5), m.p), m.f, 8.0)
