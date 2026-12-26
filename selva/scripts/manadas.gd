extends Node3D
# Todos los animales grandes del valle, vivan o no cerca del cazador.
# Lejos son datos y una malla mínima cuya animación viene en una imagen (miles caben en la tarjeta de video);
# al acercarse se convierten en animales completos, y al alejarse vuelven a ser datos.

const Animal := preload("res://scripts/animal.gd")
const FILAS := {"idle": [0, 6, 0.25], "walk": [6, 14, 1.15], "run": [20, 14, 1.35], "eat": [34, 8, 0.25]}
# [quiénes van juntos: {tipo: [mín, máx]}, cuántos grupos]
const GRUPOS := [
	[{"venado": [1, 1], "cierva": [2, 4], "cria": [0, 2]}, 17], [{"carpincho": [3, 5], "cria_carpincho": [0, 3]}, 13], [{"pecari": [4, 8]}, 9], [{"tapir": [1, 2]}, 9],
	[{"jaguar": [1, 1]}, 9], [{"pantera": [1, 1]}, 4], [{"ocelote": [1, 1]}, 10], [{"caiman": [1, 3]}, 9],
	[{"jaguar_mutante": [1, 2]}, 10], [{"ciervo_mutante": [2, 3]}, 5], [{"tapir_mutante": [1, 1]}, 4], [{"caiman_mutante": [1, 1]}, 8]]
const SANO := {"jaguar_mutante": "jaguar", "ciervo_mutante": "venado", "tapir_mutante": "tapir", "caiman_mutante": "caiman"}

class Ser:
	var tipo := ""
	var t: Dictionary
	var pos := Vector3.ZERO
	var rumbo := 0.0
	var vel := 0.0
	var meta := Vector3.ZERO
	var espera := 0.0
	var grupo: Dictionary
	var nodo = null
	var escala := 1.0
	var fase := 0.0
	var clip := "idle"
	var vida := -1.0    # la que le quedaba la última vez que estuvo cerca
	var unico := false  # leyendas: no se reponen

var juego
var seres: Array[Ser] = []
var _mm := {}
var _turno := 0
var _acum := PackedFloat32Array([0, 0, 0, 0, 0, 0])
var _rng := RandomNumberGenerator.new()

func radio() -> float:
	return Estado.perfil("vida") if Estado.movil else 105.0

func poblar(semilla: int) -> void:
	_rng.seed = semilla
	var presas := []
	for g in GRUPOS:
		var tipos: Array = g[0].keys()
		for i in g[1]:
			var tt: Dictionary = Animal.TIPOS[tipos[0]]
			var p = _lugar(tipos[0], _rng, 75.0 if tt.has("dano") else 26.0)
			if tt.get("caza", false) and not tt.get("mutante", false) and not tt.get("agua", false):
				# los depredadores viven cerca de lo que comen
				for k in 40:
					var a: float = _rng.randf() * TAU
					var q: Vector3 = presas[_rng.randi() % presas.size()] + Vector3(cos(a), 0, sin(a)) * _rng.randf_range(38, 62)
					if _apto(tt, tipos[0], q, 75.0):
						p = juego.mundo.suelo(q.x, q.z)
						break
			elif not tt.has("dano") and p != null:
				presas.append(p)
			if i == 0 and tipos[0] in ["venado", "carpincho", "pecari", "tapir", "ocelote"]:
				# los primeros de cada especie viven junto a la orilla donde empieza la historia
				for k in 60:
					var a: float = _rng.randf() * TAU
					var q: Vector3 = juego.mundo.sitios.inicio + Vector3(cos(a), 0, sin(a)) * _rng.randf_range(27, 52)
					if _apto(tt, tipos[0], q, 24.0):
						p = juego.mundo.suelo(q.x, q.z)
						break
			if p == null:
				continue
			var gr := {"pasto": p, "agua": _agua(p), "turno": _rng.randf_range(-0.03, 0.05), "tipo": tipos[0]}
			var k := 0
			for tipo in tipos:
				for n in _rng.randi_range(g[0][tipo][0], g[0][tipo][1]):
					var q: Vector3 = p + Vector3(_rng.randf_range(-6, 6), 0, _rng.randf_range(-6, 6)) * (1.0 if k > 0 else 0.0)
					agregar(tipo, juego.mundo.suelo(q.x, q.z), gr)
					k += 1

func agregar(tipo: String, p: Vector3, grupo := {}) -> Ser:
	var s := Ser.new()
	s.tipo = tipo
	s.t = Animal.TIPOS[tipo]
	s.pos = p
	s.meta = p
	s.rumbo = randf() * TAU
	s.fase = randf()
	s.espera = randf() * 8.0
	s.escala = s.t.get("esc", 1.0) * randf_range(0.93, 1.09)
	s.grupo = grupo if not grupo.is_empty() else {"pasto": p, "agua": p, "turno": 9.0, "tipo": tipo}
	seres.append(s)
	return s

func _lugar(tipo: String, rng, lejos_inicio: float):
	var t: Dictionary = Animal.TIPOS[tipo]
	var m = juego.mundo
	for k in 900:
		var x: float = rng.randf_range(-425, 425)
		var z: float = rng.randf_range(-425, 425)
		var p: Vector3 = m.suelo(x, z)
		if _apto(t, tipo, p, lejos_inicio):
			return p
	return null

func _apto(t: Dictionary, _tipo: String, p: Vector3, lejos_inicio: float) -> bool:
	var m = juego.mundo
	if absf(p.x) > 430 or absf(p.z) > 430:
		return false
	p.y = m.altura(p.x, p.z)
	if t.get("mutante", false) != m.contaminado(p):
		return false
	if t.get("agua", false):
		if p.y > 0.9 or p.y < -1.6:
			return false
	elif p.y < 1.3 or p.y > 30 or m.pendiente(p.x, p.z) > 0.28:
		return false
	return p.distance_to(m.sitios.inicio) >= lejos_inicio and not m.en_claro(p.x, p.z, 8.0)

func _agua(p: Vector3) -> Vector3:
	# la orilla más cercana: ahí baja a beber el grupo al amanecer y al atardecer
	for r in range(10, 130, 6):
		for k in 16:
			var a := k * TAU / 16.0
			var h: float = juego.mundo.altura(p.x + cos(a) * r, p.z + sin(a) * r)
			if h > 0.25 and h < 0.9:
				return Vector3(p.x + cos(a) * r, h, p.z + sin(a) * r)
	return p

func casa_de(g: Dictionary) -> Vector3:
	var h: float = fposmod(juego.hora - g.turno, 1.0)
	return g.agua if (h > 0.25 and h < 0.34) or (h > 0.66 and h < 0.75) else g.pasto

func contar(tipo: String) -> int:
	var n := 0
	for s in seres:
		if s.tipo == tipo:
			n += 1
	return n

func cerca(p: Vector3, tipos: Array) -> Ser:
	var mejor: Ser = null
	var md := 1e9
	for s in seres:
		if s.tipo in tipos:
			var d := s.pos.distance_to(p)
			if d < md:
				md = d
				mejor = s
	return mejor

func murio(s: Ser) -> void:
	seres.erase(s)
	if s.unico:
		return
	await get_tree().create_timer(150.0, false).timeout
	var p = _lugar(s.tipo, _rng, 40.0)
	if p != null and p.distance_to(juego.jugador.global_position) > radio() + 30.0:
		agregar(s.tipo, p, s.grupo if not s.grupo.is_empty() and s.grupo.pasto.distance_to(p) < 150.0 else {})

func sanar() -> void:
	# el agua vuelve a estar limpia: los mutantes vuelven a ser lo que eran
	for s in seres.duplicate():
		if SANO.has(s.tipo):
			if s.nodo:
				juego.quitar_animal(s.nodo)
			seres.erase(s)
			agregar(SANO[s.tipo], s.pos, s.grupo)

func _process(d: float) -> void:
	if not juego.listo:
		return
	var j: Vector3 = juego.jugador.global_position
	var r := radio()
	for i in 6:
		_acum[i] += d
	_turno = (_turno + 1) % 6
	var dt := _acum[_turno]
	_acum[_turno] = 0.0
	var gana: Ser = null
	var cerca_ := r
	var tope: int = Estado.perfil("animales") if Estado.movil else 60
	var vivos := 0
	for a in juego.animales:
		if a.estado != "muerto":
			vivos += 1
	for i in range(_turno, seres.size(), 6):
		var s := seres[i]
		if s.nodo != null:
			if not is_instance_valid(s.nodo):
				s.nodo = null
				continue
			s.pos = s.nodo.global_position
			s.rumbo = s.nodo._rumbo
			s.vida = s.nodo.vida if s.nodo.vida < s.nodo.vida_total() else -1.0
			s.nodo.casa = casa_de(s.grupo) if s.nodo.estado == "calma" else s.nodo.casa
			if s.pos.distance_to(j) > r + 22.0 and s.nodo.estado in ["calma", "huye"] and not s.nodo.fijo:
				juego.quitar_animal(s.nodo)
				s.nodo = null
			continue
		var l := s.pos.distance_to(j)
		if l < cerca_:
			cerca_ = l
			gana = s
		_andar(s, dt)
	if gana != null and vivos >= tope:
		# ya hay muchos: el más lejano le deja su lugar al que está más cerca
		var peor = null
		var lp := cerca_ + 8.0
		for s in seres:
			if s.nodo != null and is_instance_valid(s.nodo) and s.nodo.estado in ["calma", "alerta", "huye"] and not s.nodo.fijo and s.pos.distance_to(j) > lp:
				lp = s.pos.distance_to(j)
				peor = s
		if peor == null:
			gana = null
		else:
			juego.quitar_animal(peor.nodo)
			peor.nodo = null
	if gana != null:
		# uno por cuadro, para que no se sienta un tirón
		var a = juego.crear_animal(gana.tipo, gana.pos, gana.escala)
		a.ser = gana
		if gana.vida > 0.0:
			a.vida = minf(gana.vida, a.vida_total())
		a._rumbo = gana.rumbo
		a.casa = casa_de(gana.grupo)
		gana.nodo = a
	_dibujar(j)

func _andar(s: Ser, d: float) -> void:
	s.espera -= d
	var h := s.meta - s.pos
	h.y = 0
	var l := h.length()
	if l < 1.5:
		s.vel = 0.0
		if s.espera < 0:
			s.espera = randf_range(6, 20)
			s.clip = "eat" if randf() < 0.5 else "idle"
			var c := casa_de(s.grupo)
			s.meta = c + Vector3(randf_range(-12, 12), 0, randf_range(-12, 12))
			if not _pisa(s, s.meta):
				s.meta = s.pos
		return
	s.vel = s.t.anda * (2.4 if l > 45.0 else 1.0)
	s.clip = "run" if s.vel > 2.0 else "walk"
	s.rumbo = rotate_toward(s.rumbo, atan2(-h.x, -h.z), 1.6 * d)
	var p := s.pos + Vector3(-sin(s.rumbo), 0, -cos(s.rumbo)) * s.vel * d
	if _pisa(s, p):
		s.pos = Vector3(p.x, maxf(juego.mundo.altura(p.x, p.z), -0.4), p.z)
	else:
		s.meta = s.pos

func _pisa(s: Ser, p: Vector3) -> bool:
	if absf(p.x) > 440 or absf(p.z) > 440:
		return false
	var h: float = juego.mundo.altura(p.x, p.z)
	return h < 1.4 and h > -3.5 if s.t.get("agua", false) else h > 0.2 and h < 40.0

# ---------- los que se ven de lejos ----------
func _dibujar(j: Vector3) -> void:
	for k in _mm:
		_mm[k].n = 0
	var lejos: float = Estado.perfil("lejos") if Estado.movil else 300.0
	for s in seres:
		if s.nodo != null or absf(s.pos.x - j.x) > lejos or absf(s.pos.z - j.z) > lejos:
			continue
		if not _mm.has(s.tipo):
			var l: Array = Modelo.lejos(s.t)
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.use_custom_data = true
			mm.mesh = l[0]
			mm.instance_count = 80
			mm.custom_aabb = AABB(Vector3(-600, -30, -600), Vector3(1200, 200, 1200))
			var n := MultiMeshInstance3D.new()
			n.multimesh = mm
			n.material_override = l[1]
			n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(n)
			_mm[s.tipo] = {"mm": mm, "n": 0}
		var q: Dictionary = _mm[s.tipo]
		if q.n >= 80:
			continue
		var f: Array = FILAS[s.clip]
		q.mm.set_instance_transform(q.n, Transform3D(Basis(Vector3.UP, s.rumbo + PI).scaled(Vector3.ONE * s.escala), s.pos))
		q.mm.set_instance_custom_data(q.n, Color(f[0], f[1], f[2], s.fase))
		q.n += 1
	for k in _mm:
		_mm[k].mm.visible_instance_count = _mm[k].n
