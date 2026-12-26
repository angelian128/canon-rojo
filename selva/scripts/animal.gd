extends Node3D
# Animales normales y mutantes. Caminan sobre el terreno sin usar el motor de física.

const TIPOS := {
	"venado": {"modelo": "venado", "nombre": "Venado", "vida": 40.0, "color": Color(0.30, 0.155, 0.07), "color2": Color(0.52, 0.40, 0.27), "patron": 2, "anda": 1.0, "corre": 9.5, "vel_c": [0.66, 2.0], "alto": 1.0, "largo": 0.75, "radio": 0.5, "ve": 26.0, "xp": 18, "suelta": {"carne": 2, "cuero": 1}},
	"carpincho": {"modelo": "carpincho", "nombre": "Carpincho", "vida": 30.0, "color": Color(0.23, 0.125, 0.06), "color2": Color(0.34, 0.22, 0.12), "patron": 3, "anda": 0.8, "corre": 6.0, "vel_c": [0.33, 1.0], "alto": 0.45, "largo": 0.5, "radio": 0.45, "ve": 17.0, "xp": 12, "suelta": {"carne": 2}},
	"jaguar": {"modelo": "jaguar", "nombre": "Jaguar", "vida": 80.0, "color": Color(0.58, 0.30, 0.085), "color2": Color(0.72, 0.60, 0.42), "patron": 1, "anda": 1.2, "corre": 8.2, "vel_c": [0.48, 1.44], "alto": 0.62, "largo": 0.8, "radio": 0.5, "ve": 20.0, "xp": 35, "dano": 14.0, "alcance": 2.0, "suelta": {"cuero": 2, "carne": 1}, "caza": true},
	"caiman": {"modelo": "caiman", "nombre": "Caimán", "vida": 90.0, "color": Color(0.10, 0.12, 0.055), "color2": Color(0.36, 0.34, 0.2), "patron": 4, "anda": 0.8, "corre": 5.2, "vel_c": [0.6, 2.0], "alto": 0.3, "largo": 1.2, "radio": 0.6, "ve": 13.0, "xp": 35, "dano": 20.0, "alcance": 2.6, "suelta": {"cuero": 3, "carne": 1}, "caza": true, "agua": true},
	"jaguar_mutante": {"modelo": "jaguar_mutante", "nombre": "Jaguar mutante", "vida": 120.0, "color": Color(0.13, 0.075, 0.10), "color2": Color(0.28, 0.15, 0.24), "patron": 1, "brillo": Color(0.55, 0.12, 1.0), "fuerza": 1.7, "anda": 1.4, "corre": 9.0, "vel_c": [0.57, 1.72], "alto": 0.74, "largo": 0.9, "radio": 0.6, "ve": 27.0, "xp": 60, "dano": 19.0, "alcance": 2.3, "suelta": {"muestra": 1, "cuero": 1}, "caza": true, "mutante": true, "ojos": Color(1.0, 0.55, 0.05)},
	"caiman_mutante": {"modelo": "caiman_mutante", "nombre": "Caimán mutante", "vida": 170.0, "color": Color(0.07, 0.075, 0.075), "color2": Color(0.24, 0.17, 0.27), "patron": 4, "brillo": Color(0.5, 0.1, 1.0), "fuerza": 1.7, "anda": 1.0, "corre": 6.0, "vel_c": [0.8, 2.4], "alto": 0.45, "largo": 1.6, "radio": 0.85, "ve": 18.0, "xp": 75, "dano": 27.0, "alcance": 3.2, "suelta": {"muestra": 2, "cuero": 2}, "caza": true, "agua": true, "mutante": true},
	"alfa": {"modelo": "alfa", "nombre": "El Primero", "vida": 900.0, "color": Color(0.05, 0.038, 0.05), "color2": Color(0.14, 0.08, 0.13), "patron": 5, "brillo": Color(0.6, 0.1, 1.0), "fuerza": 2.4, "anda": 1.8, "corre": 10.0, "vel_c": [1.03, 3.09], "alto": 1.45, "largo": 1.7, "radio": 1.2, "ve": 90.0, "xp": 400, "dano": 30.0, "alcance": 4.0, "suelta": {}, "caza": true, "mutante": true, "ojos": Color(1.0, 0.45, 0.02)},
}

var tipo := ""
var t: Dictionary
var juego
var vida := 1.0
var estado := "calma"  # calma, huye, alerta, persigue, ataca, muerto, atrapado, observa
var alerta := 0.0
var marcado := 0.0
var fuego := 0.0
var aturdido := 0.0
var casa := Vector3.ZERO
var jefe := false
var fijo := false  # no actúa por su cuenta (escenas)

var _m: Dictionary
var _meta := Vector3.ZERO
var _espera := 0.0
var _rumbo := 0.0
var _vel := 0.0
var _golpe := 0.0
var _enfria := 0.0
var _pega := -1.0
var _saco := 0.0
var _clip := ""
var _acum := 0.0
var _embiste := 0.0

func preparar(j, que: String, p: Vector3) -> void:
	juego = j
	tipo = que
	t = TIPOS[que]
	vida = t.vida * [0.75, 1.0, 1.35][int(Estado.config.dificultad)] if t.has("dano") else t.vida
	casa = p
	position = p
	_meta = p
	_rumbo = randf() * TAU
	_espera = randf() * 6.0
	_m = Modelo.animal(t.modelo, t)
	add_child(_m.raiz)
	_m.raiz.rotation.y = PI
	var e := randf_range(0.92, 1.1) if que != "alfa" else 1.0
	_m.raiz.scale = Vector3.ONE * e
	for x in _m.lista:
		x.visibility_range_end = 230.0
	_anima("idle")
	_m.anim.seek(randf() * 2.0)

func vivo() -> bool:
	return estado != "muerto"

func centro() -> Vector3:
	return global_position + Vector3(0, t.alto, 0)

func vida_total() -> float:
	return t.vida * ([0.75, 1.0, 1.35][int(Estado.config.dificultad)] if t.has("dano") else 1.0)

func _anima(c: String, vel := 1.0) -> void:
	if not _m.anim.has_animation(c):
		c = "idle"
	if _clip != c:
		_clip = c
		_m.anim.play(c)
	_m.anim.speed_scale = vel

func _process(d: float) -> void:
	var j: Vector3 = juego.jugador.global_position
	var dist := global_position.distance_to(j)
	if dist > 130.0 and estado in ["calma", "muerto"]:
		_m.anim.active = false
		_acum += d
		if _acum < 0.4:
			return
		d = _acum
		_acum = 0.0
	else:
		_m.anim.active = true
	_golpe = maxf(0, _golpe - d * 4.0)
	marcado = maxf(0, marcado - d)
	for m in _m.mats:
		m.set_shader_parameter("golpe", _golpe)
		m.set_shader_parameter("marcado", clampf(marcado, 0, 1) if vivo() else 0.0)
	if estado == "muerto" or fijo:
		return
	_enfria -= d
	if fuego > 0:
		fuego -= d
		recibir(7.0 * d, j, false)
		if estado == "muerto":
			return
	if aturdido > 0:
		aturdido -= d
		_vel = 0
		_anima("idle", 0.4)
		_pegar_suelo(d)
		return
	_pensar(d, dist, j)
	_mover(d)

func _pensar(d: float, dist: float, j: Vector3) -> void:
	var jug = juego.jugador
	var ve: float = t.ve * jug.ruido()
	if juego.noche() and t.get("mutante", false):
		ve *= 1.35
	var hacia := (j - global_position)
	hacia.y = 0
	if jug.muerto:
		if estado in ["persigue", "ataca", "alerta"]:
			estado = "calma"
	elif estado in ["calma", "alerta"]:
		var fr := hacia.normalized().dot(Vector3(-sin(_rumbo), 0, -cos(_rumbo)))
		var cerca: float = ve * (1.0 if fr > 0.1 else 0.5)
		if dist < cerca:
			alerta += d * (0.35 + 2.2 * (1.0 - dist / cerca))
			if estado == "calma" and alerta > 0.25:
				estado = "alerta"
		else:
			alerta = maxf(0, alerta - d * 0.35)
			if alerta <= 0:
				estado = "calma"
		if alerta >= 1.0:
			despertar()
	match estado:
		"calma":
			_espera -= d
			if _espera <= 0:
				_espera = randf_range(4, 12)
				_meta = casa + Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * 26.0
				if not _se_puede(_meta):
					_meta = global_position
			_ir(_meta, t.anda, d, 1.2)
		"alerta":
			_vel = 0
			_girar(hacia, d, 3.0)
			_anima("idle", 1.5)
		"huye":
			_espera -= d
			var a := atan2(-hacia.x, -hacia.z) + sin(Time.get_ticks_msec() * 0.001 + casa.x) * 0.5
			var m := global_position + Vector3(sin(a), 0, cos(a)) * 12.0
			if not _se_puede(m):
				m = global_position + Vector3(sin(a + 1.3), 0, cos(a + 1.3)) * 12.0
			_ir(m, t.corre, d, 0.5)
			if dist > 60 and _espera < 0:
				estado = "calma"
				alerta = 0
				casa = global_position
		"persigue":
			if not jefe and (dist > maxf(t.ve * 2.2, 45.0) or (t.get("agua", false) and global_position.distance_to(casa) > 34.0)):
				estado = "calma"
				alerta = 0
				return
			_embiste -= d
			var vel: float = t.corre
			if jefe and vida < vida_total() * 0.5:
				vel *= 1.18
			if jefe and _embiste < -6.0 and dist > 9.0:
				_embiste = 1.1
				Estado.son3d("rugido", global_position, 4.0)
			if _embiste > 0:
				vel *= 1.45
			if dist < t.alcance and _enfria <= 0:
				estado = "ataca"
				_pega = 0.38 if not jefe else 0.5
				_saco = 0.95
				_vel = 0
				_clip = ""
				_anima("attack", 1.25)
				Estado.son3d("caiman" if t.get("agua", false) else "grunido", global_position, 0.0)
			elif dist > t.alcance * 0.8:
				_ir(j, vel, d, t.alcance * 0.7)
			else:
				_vel = 0
				_girar(hacia, d, 5.0)
				_anima("idle", 1.4)
		"ataca":
			_saco -= d
			_girar(hacia, d, 4.0 if _pega > 0 else 1.0)
			if _pega > 0:
				_pega -= d
				if _pega <= 0:
					var fr := hacia.normalized().dot(Vector3(-sin(_rumbo), 0, -cos(_rumbo)))
					if dist < t.alcance * 1.25 and fr > 0.3 and absf(j.y - global_position.y) < 2.6:
						jug.danar(t.dano * [0.6, 1.0, 1.4][int(Estado.config.dificultad)], global_position)
			if _saco <= 0:
				estado = "persigue"
				_enfria = randf_range(0.5, 1.2) if not jefe else randf_range(0.25, 0.8)
		"atrapado":
			_espera -= d
			_vel = 0
			_anima("attack", 0.7)
			if _espera <= 0:
				estado = "calma"
				despertar()

func despertar() -> void:
	if estado in ["muerto", "huye", "persigue", "ataca", "atrapado"] or fijo:
		return
	alerta = 1.0
	if t.has("dano"):
		estado = "persigue"
		Estado.son3d("rugido" if jefe else ("caiman" if t.get("agua", false) else "grunido1"), global_position, 2.0)
	else:
		estado = "huye"
		_espera = 5.0

func _se_puede(p: Vector3) -> bool:
	var h: float = juego.mundo.altura(p.x, p.z)
	if absf(p.x) > 440 or absf(p.z) > 440:
		return false
	return h < 1.4 and h > -3.5 if t.get("agua", false) else h > 0.5

func _girar(hacia: Vector3, d: float, vel: float) -> void:
	if hacia.length() > 0.05:
		_rumbo = rotate_toward(_rumbo, atan2(-hacia.x, -hacia.z), vel * d)

func _ir(meta: Vector3, vel: float, d: float, cerca: float) -> void:
	var h := meta - global_position
	h.y = 0
	if h.length() < cerca:
		_vel = lerpf(_vel, 0, minf(6 * d, 1))
		_anima("eat" if estado == "calma" and fmod(casa.x + Time.get_ticks_msec() * 0.0001, 1.0) > 0.45 else "idle")
		return
	_girar(h, d, 5.5 if vel > 3 else 1.8)
	_vel = lerpf(_vel, vel, minf(4 * d, 1))
	if vel > 2.6:
		_anima("run", clampf(_vel / t.vel_c[1], 0.6, 2.6))
	else:
		_anima("walk", clampf(_vel / t.vel_c[0], 0.5, 2.0))

func _mover(d: float) -> void:
	if _vel > 0.02:
		var p := global_position + Vector3(-sin(_rumbo), 0, -cos(_rumbo)) * _vel * d
		p = juego.mundo.empujar(p, t.radio * 0.6)
		var h: float = juego.mundo.altura(p.x, p.z)
		if absf(p.x) < 470 and absf(p.z) < 470 and (h > -0.6 or t.get("agua", false) or jefe):
			global_position.x = p.x
			global_position.z = p.z
	_pegar_suelo(d)

func _pegar_suelo(d: float) -> void:
	var p := global_position
	var h: float = juego.mundo.altura(p.x, p.z)
	var n := Vector3.UP
	if t.get("agua", false) and h < -0.35:
		h = -0.35 if t.modelo == "caiman" else -0.5
	else:
		n = juego.mundo.normal(p.x, p.z)
	global_position.y = lerpf(p.y, h, minf(14 * d, 1))
	var b := Basis(Vector3.UP, _rumbo)
	var q := Quaternion(Vector3.UP, n.lerp(Vector3.UP, 0.25).normalized()) * b.get_rotation_quaternion()
	quaternion = quaternion.slerp(q, minf(10 * d, 1))

func mirar(p: Vector3) -> void:
	_rumbo = atan2(-(p.x - global_position.x), -(p.z - global_position.z))
	quaternion = Basis(Vector3.UP, _rumbo).get_rotation_quaternion()

func animar(c: String, v := 1.0) -> void:
	_anima(c, v)

func atrapar(seg: float) -> void:
	if vivo() and not jefe:
		estado = "atrapado"
		_espera = seg

func recibir(cuanto: float, desde: Vector3, golpe := true) -> void:
	if estado == "muerto" or fijo:
		return
	if marcado > 0 and Estado.tiene("presa"):
		cuanto *= 1.35
	if golpe and estado in ["calma", "alerta"] and not jefe:
		cuanto *= 1.8  # ataque sorpresa
		juego.hud.aviso_corto("Ataque sorpresa")
	vida -= cuanto
	if golpe:
		_golpe = 1.0
		juego.salpicar(centro(), t.get("mutante", false))
	if vida <= 0:
		if jefe:
			vida = 1.0
			juego.jefe_vencido(self)
			return
		_morir()
		return
	if golpe:
		despertar()
		juego.avisar_grupo(self)

func _morir() -> void:
	estado = "muerto"
	fuego = 0
	marcado = 0
	_vel = 0
	_anima("die")
	Estado.son3d("critico", global_position)
	juego.animal_muerto(self)

func rendirse() -> void:
	fijo = true
	estado = "calma"
	_anima("die", 0.7)
