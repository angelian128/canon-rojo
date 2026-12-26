extends Node3D
# Animales normales y mutantes. Caminan sobre el terreno sin usar el motor de física.

const TIPOS := {
	"venado": {"modelo": "venado", "pelo": 1.0, "nombre": "Venado", "vida": 90.0, "anda": 1.0, "corre": 9.5, "alto": 0.85, "largo": 0.75, "radio": 0.5, "ve": 26.0, "xp": 18, "suelta": {"carne": 2, "cuero": 1}},
	"carpincho": {"modelo": "carpincho", "pelo": 1.0, "nombre": "Carpincho", "vida": 65.0, "anda": 0.8, "corre": 6.0, "alto": 0.42, "largo": 0.5, "radio": 0.45, "ve": 17.0, "xp": 12, "suelta": {"carne": 2}},
	"jaguar": {"modelo": "jaguar", "pelo": 1.0, "nombre": "Jaguar", "vida": 190.0, "anda": 1.2, "corre": 8.2, "alto": 0.62, "largo": 0.8, "radio": 0.5, "ve": 20.0, "xp": 35, "dano": 14.0, "alcance": 2.0, "suelta": {"cuero": 2, "carne": 1}, "caza": true},
	"caiman": {"modelo": "caiman", "nombre": "Caimán", "vida": 220.0, "anda": 0.8, "corre": 5.2, "alto": 0.3, "largo": 1.2, "radio": 0.6, "ve": 13.0, "xp": 35, "dano": 20.0, "alcance": 2.6, "suelta": {"cuero": 3, "carne": 1}, "caza": true, "agua": true},
	"jaguar_mutante": {"modelo": "jaguar_mutante", "nombre": "Jaguar mutante", "vida": 200.0, "fuerza": 1.7, "anda": 1.4, "corre": 9.0, "alto": 0.74, "largo": 0.9, "radio": 0.6, "ve": 27.0, "xp": 60, "dano": 19.0, "alcance": 2.3, "suelta": {"muestra": 1, "cuero": 1}, "caza": true, "mutante": true, "luz": 1.05},
	"cierva": {"modelo": "cierva", "pelo": 1.0, "nombre": "Cierva", "vida": 80.0, "anda": 1.0, "corre": 9.6, "alto": 0.82, "largo": 0.72, "radio": 0.5, "ve": 28.0, "xp": 16, "suelta": {"carne": 2, "cuero": 1}, "familia": "venado"},
	"cria": {"modelo": "cierva", "pelo": 1.0, "nombre": "Cervatillo", "vida": 30.0, "anda": 0.9, "corre": 8.6, "alto": 0.5, "largo": 0.42, "radio": 0.36, "ve": 24.0, "xp": 3, "suelta": {"carne": 1}, "esc": 0.6, "familia": "venado"},
	"cria_carpincho": {"modelo": "carpincho", "pelo": 1.0, "nombre": "Cría de carpincho", "vida": 22.0, "anda": 0.8, "corre": 5.6, "alto": 0.22, "largo": 0.26, "radio": 0.3, "ve": 15.0, "xp": 3, "suelta": {"carne": 1}, "esc": 0.5, "familia": "carpincho"},
	"pecari": {"modelo": "pecari", "pelo": 1.0, "nombre": "Pecarí", "vida": 85.0, "anda": 1.0, "corre": 7.2, "alto": 0.42, "largo": 0.5, "radio": 0.42, "ve": 16.0, "xp": 16, "suelta": {"carne": 2, "cuero": 1}, "esc": 0.9},
	"tapir": {"modelo": "tapir", "pelo": 0.6, "nombre": "Tapir", "vida": 240.0, "anda": 0.9, "corre": 6.8, "alto": 0.78, "largo": 0.85, "radio": 0.72, "ve": 18.0, "xp": 34, "suelta": {"carne": 4, "cuero": 3}, "esc": 1.62},
	"pantera": {"modelo": "jaguar", "piel": "pantera", "pelo": 1.0, "nombre": "Pantera", "vida": 215.0, "anda": 1.2, "corre": 8.6, "alto": 0.65, "largo": 0.84, "radio": 0.5, "ve": 23.0, "xp": 45, "dano": 16.0, "alcance": 2.1, "suelta": {"cuero": 3, "carne": 1}, "caza": true, "esc": 1.05},
	"ocelote": {"modelo": "jaguar", "piel": "ocelote", "pelo": 1.0, "nombre": "Ocelote", "vida": 60.0, "anda": 1.0, "corre": 8.8, "alto": 0.36, "largo": 0.48, "radio": 0.34, "ve": 25.0, "xp": 20, "suelta": {"cuero": 1}, "esc": 0.6},
	"ciervo_mutante": {"modelo": "venado", "piel": "ciervo_mutante", "nombre": "Ciervo de cristal", "vida": 150.0, "fuerza": 1.5, "anda": 1.2, "corre": 9.8, "alto": 0.98, "largo": 0.85, "radio": 0.55, "ve": 25.0, "xp": 48, "dano": 15.0, "alcance": 2.2, "suelta": {"muestra": 1, "cuero": 1}, "mutante": true, "embiste": true, "esc": 1.15},
	"tapir_mutante": {"modelo": "tapir", "piel": "tapir_mutante", "nombre": "Tapir coloso", "vida": 480.0, "fuerza": 1.6, "anda": 0.9, "corre": 6.4, "alto": 1.08, "largo": 1.2, "radio": 1.0, "ve": 17.0, "xp": 110, "dano": 30.0, "alcance": 3.0, "suelta": {"muestra": 2, "cuero": 4}, "mutante": true, "embiste": true, "esc": 2.2},
	"corona": {"modelo": "venado", "piel": "corona", "pelo": 1.0, "nombre": "Corona, el venado blanco", "vida": 240.0, "anda": 1.1, "corre": 11.0, "alto": 1.1, "largo": 1.0, "radio": 0.6, "ve": 36.0, "xp": 150, "suelta": {"carne": 4, "cuero": 4}, "esc": 1.3, "leyenda": true, "familia": "venado"},
	"sombra": {"modelo": "jaguar", "piel": "pantera", "pelo": 1.0, "nombre": "Sombra, la pantera", "vida": 420.0, "anda": 1.3, "corre": 9.6, "alto": 0.84, "largo": 1.05, "radio": 0.65, "ve": 26.0, "xp": 200, "dano": 24.0, "alcance": 2.6, "suelta": {"cuero": 5}, "caza": true, "esc": 1.36, "leyenda": true, "ojos": Color(1.0, 0.8, 0.2)},
	"abuelo": {"modelo": "caiman", "nombre": "El Abuelo", "vida": 600.0, "anda": 1.0, "corre": 6.4, "alto": 0.5, "largo": 1.9, "radio": 0.95, "ve": 17.0, "xp": 220, "dano": 32.0, "alcance": 3.8, "suelta": {"cuero": 7}, "caza": true, "agua": true, "esc": 1.6, "leyenda": true},
	"caiman_mutante": {"modelo": "caiman_mutante", "nombre": "Caimán mutante", "vida": 290.0, "fuerza": 1.7, "anda": 1.0, "corre": 6.0, "alto": 0.45, "largo": 1.6, "radio": 0.85, "ve": 18.0, "xp": 75, "dano": 27.0, "alcance": 3.2, "suelta": {"muestra": 2, "cuero": 2}, "caza": true, "agua": true, "mutante": true, "luz": 1.05},
	"alfa": {"modelo": "alfa", "nombre": "El Primero", "vida": 1000.0, "fuerza": 2.4, "anda": 1.8, "corre": 10.0, "alto": 1.35, "largo": 1.7, "radio": 1.2, "ve": 90.0, "xp": 400, "dano": 30.0, "alcance": 4.0, "suelta": {}, "caza": true, "mutante": true, "ojos": Color(0.6, 0.2, 1.0), "luz": 1.05},
}

# metros por segundo a los que cada animación pisa sin resbalar: anda, corre, acecha (los da modelos/fuente/animar)
const PASO := {"jaguar": [0.75, 4.64, 0.56], "jaguar_mutante": [0.94, 5.76, 0.69], "alfa": [1.56, 9.63, 1.16], "venado": [0.82, 5.76, 0.6], "carpincho": [0.39, 2.69, 0.3], "caiman": [0.55, 1.67, 0.5], "caiman_mutante": [0.71, 2.18, 0.6]}

var tipo := ""
var t: Dictionary
var juego
var vida := 1.0
var estado := "calma"  # calma, huye, alerta, persigue, ataca, muerto, atrapado, caza (persigue a otro animal), come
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
var ser = null          # su ficha en manadas.gd
var coraza := 0.0       # cristal que protege a los mutantes; al romperse quedan aturdidos
var aviso := 0.0        # > 0: está a punto de golpear
var presa = null
var _hambre := randf_range(15.0, 80.0)
var _susto_de = null    # de quién huye; null es el cazador
var _mira
var _come := 0.0
var _rapido := 1.0
var clavadas := 0       # flechas que trae encima: al despojarlo se recuperan
var sangra := 0.0       # segundos que le quedan sangrando
var _gota := 0.0
var _iner               # inercia.gd
var _esc := 1.0
var _ruge := 0.0        # segundos de rugido antes de lanzarse
var _brinco := 0.0      # velocidad del salto final
var _rumbo_a := 0.0

func preparar(j, que: String, p: Vector3, escala := 0.0) -> void:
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
	var e: float = escala if escala > 0.0 else (randf_range(0.92, 1.1) * t.get("esc", 1.0) if que != "alfa" else 1.0)
	_m.raiz.scale = Vector3.ONE * e
	_esc = e
	if t.get("mutante", false) and que != "alfa":
		coraza = coraza_total()
	var sk: Skeleton3D = _m.raiz.find_children("*", "Skeleton3D", true, false)[0]
	_iner = load("res://scripts/inercia.gd").new()
	sk.add_child(_iner)
	_iner.preparar()
	_rumbo_a = _rumbo
	_mira = load("res://scripts/mirada.gd").new()
	sk.add_child(_mira)
	_mira.preparar(["neck", "head"])
	_anima("idle")
	_m.anim.seek(randf() * 2.0)
	if juego.mundo != null and is_inside_tree():
		_pegar_suelo(1.0)

func vivo() -> bool:
	return estado != "muerto"

func centro() -> Vector3:
	return global_position + Vector3(0, t.alto, 0)

func vida_total() -> float:
	return t.vida * ([0.75, 1.0, 1.35][int(Estado.config.dificultad)] if t.has("dano") else 1.0)

func coraza_total() -> float:
	return t.vida * 0.32 if t.get("mutante", false) and tipo != "alfa" else 0.0

func herido() -> float:
	# mientras menos vida le queda, más despacio corre
	return lerpf(0.6, 1.0, clampf(vida / vida_total() * 1.25, 0.0, 1.0))

func flechazo() -> void:
	clavadas += 1
	if vivo() and not jefe and coraza <= 0:
		sangra = 14.0
		juego.primera("herido", "Va herido. Si lo sigo, caerá.")

func es_presa() -> bool:
	return vivo() and not fijo and not t.has("dano") and not t.get("leyenda", false)

func _en_agua() -> bool:
	return t.get("agua", false) and global_position.y < -0.25

func _anima(c: String, vel := 1.0) -> void:
	if c in ["walk", "run", "idle", "eat", "stalk"] and _en_agua():
		c = "swim"
		vel = clampf(_vel * 0.7 / _esc, 0.35, 2.4)
	if not _m.anim.has_animation(c):
		c = "idle"
	if _clip != c:
		_clip = c
		_m.anim.play(c)
	_m.anim.speed_scale = vel

func _process(d: float) -> void:
	var j: Vector3 = juego.jugador.global_position
	var dist := global_position.distance_to(j)
	aviso = maxf(0.0, aviso - d)
	if dist > (45.0 if Estado.movil else 80.0) and estado in ["calma", "muerto", "come"]:
		_m.anim.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		_acum += d
		if _acum < 0.12:
			return
		d = _acum
		_acum = 0.0
		_m.anim.advance(d)
	else:
		_m.anim.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_IDLE
	_mira.active = dist < 32.0 and vivo()
	_iner.active = dist < 32.0
	_iner.giro = lerpf(_iner.giro, angle_difference(_rumbo_a, _rumbo) / maxf(d, 0.001) if vivo() else 0.0, minf(d * 10.0, 1.0))
	_rumbo_a = _rumbo
	_mira.meta = null
	if presa != null and is_instance_valid(presa):
		_mira.meta = presa.centro()
	elif not fijo and vivo() and (estado in ["alerta", "persigue"] or (estado == "calma" and dist < 9.0 and _clip == "idle")):
		_mira.meta = j + Vector3(0, 1.4, 0)
	_golpe = maxf(0, _golpe - d * 4.0)
	marcado = maxf(0, marcado - d)
	for m in _m.mats:
		m.set_shader_parameter("golpe", _golpe)
		m.set_shader_parameter("marcado", clampf(marcado, 0, 1) if vivo() else 0.0)
		m.set_shader_parameter("aviso", clampf(aviso * 4.0, 0, 1))
	if estado == "muerto" or fijo:
		return
	_enfria -= d
	if fuego > 0:
		fuego -= d
		recibir(7.0 * d, j, false)
		if estado == "muerto":
			return
	if sangra > 0:
		# una flecha no lo tumba, pero lo va venciendo: hay que seguir el rastro
		sangra -= d
		_gota -= d
		if _gota <= 0:
			_gota = 0.9
			juego.salpicar(centro() - Vector3(0, t.alto * 0.4, 0), false)
		recibir(1.6 * d, j, false)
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
	_cazar(d, dist)
	if jug.muerto:
		if estado in ["persigue", "ataca", "alerta"]:
			estado = "calma"
	elif estado in ["calma", "alerta", "come", "caza"]:
		var fr := hacia.normalized().dot(Vector3(-sin(_rumbo), 0, -cos(_rumbo)))
		var cerca: float = ve * (1.0 if fr > 0.1 else 0.5)
		if dist < cerca:
			alerta += d * (0.35 + 2.2 * (1.0 - dist / cerca))
			if estado in ["calma", "come"] and alerta > 0.25:
				estado = "alerta"
		else:
			alerta = maxf(0, alerta - d * 0.35)
			if alerta <= 0 and estado == "alerta":
				estado = "calma"
		if alerta >= 1.0:
			despertar()
	match estado:
		"calma":
			_espera -= d
			if _espera <= 0:
				_espera = randf_range(4, 12)
				_meta = casa + Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * 15.0
				if not _se_puede(_meta):
					_meta = global_position
			_ir(_meta, t.anda * (2.0 if global_position.distance_to(_meta) > 40.0 else 1.0), d, 1.2)
		"alerta":
			if t.get("caza", false) and not _en_agua() and _m.anim.has_animation("stalk") and dist > 7.0:
				# el felino no se queda parado: se agacha y se va acercando
				_ir(j, 0.9 * _esc, d, 6.0, "stalk")
			else:
				_vel = 0
				_girar(hacia, d, 3.0)
				_anima("idle", 1.5)
		"huye":
			_espera -= d
			if _susto_de != null and is_instance_valid(_susto_de) and _susto_de.vivo() and dist > 14.0:
				hacia = _susto_de.global_position - global_position
				dist = hacia.length()
				hacia.y = 0
				dist = maxf(dist, 61.0) if dist > 34.0 else dist
			else:
				_susto_de = null
			var a := atan2(-hacia.x, -hacia.z) + sin(Time.get_ticks_msec() * 0.001 + casa.x) * 0.5
			var m := global_position + Vector3(sin(a), 0, cos(a)) * 12.0
			if not _se_puede(m):
				m = global_position + Vector3(sin(a + 1.3), 0, cos(a + 1.3)) * 12.0
			_ir(m, t.corre * herido(), d, 0.5)
			if dist > 60 and _espera < 0:
				estado = "calma"
				alerta = 0
				_susto_de = null
				_meta = global_position
		"persigue":
			if not jefe and (dist > maxf(t.ve * 2.2, 45.0) or (t.get("agua", false) and global_position.distance_to(casa) > 34.0)):
				estado = "calma"
				alerta = 0
				return
			if _ruge > 0:
				# avisa que ya te vio: es tu momento de prepararte
				_ruge -= d
				_vel = 0
				_girar(hacia, d, 5.0)
				_anima("roar", 1.6)
				return
			_embiste -= d
			var vel: float = t.corre * (1.0 if jefe else lerpf(1.0, herido(), 0.5))
			if jefe and vida < vida_total() * 0.5:
				vel *= 1.18
			if (jefe or t.get("embiste", false)) and _embiste < -6.0 and dist > (9.0 if jefe else 6.0):
				_embiste = 1.1
				aviso = 0.35
				Estado.son3d("rugido", global_position, 4.0, 1.0 if jefe else 1.3)
			if _embiste > 0:
				vel *= 1.45 if jefe else 1.6
			var brinca: bool = t.modelo in ["jaguar", "jaguar_mutante", "alfa"] and _embiste < -1.0 and dist > t.alcance and dist < t.alcance * 1.9
			if (dist < t.alcance or brinca) and _enfria <= 0:
				estado = "ataca"
				# primero avisa: ese medio segundo es para esquivar
				_pega = 0.52 if not jefe else 0.62
				_saco = 1.1 if not jefe else 1.31
				aviso = _pega
				if brinca and not jefe:
					_embiste = 0.0
				_brinco = clampf((dist - t.alcance * 0.55) / 0.22, 3.0, 13.0)
				Estado.son3d("aviso", global_position, -3.0)
				_vel = 0
				_clip = ""
				_anima(_golpe_de(brinca), 1.0 if not jefe else 0.84)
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
				if _pega < 0.22:
					_vel = _brinco if dist > t.alcance * 0.5 else 0.0  # el salto final
				if _pega <= 0:
					_vel = 0.0
					var fr := hacia.normalized().dot(Vector3(-sin(_rumbo), 0, -cos(_rumbo)))
					if dist < t.alcance * 1.25 and fr > 0.3 and absf(j.y - global_position.y) < 2.6:
						jug.golpe_de(self, t.dano * [0.6, 1.0, 1.4][int(Estado.config.dificultad)])
			if _saco <= 0:
				estado = "persigue"
				_enfria = randf_range(0.5, 1.2) if not jefe else randf_range(0.25, 0.8)
		"caza":
			if presa == null or not is_instance_valid(presa) or not presa.vivo() or _come <= 0:
				presa = null
				estado = "calma"
				return
			_come -= d
			var lp: float = presa.global_position.distance_to(global_position)
			if lp < 10.0:
				presa.huir_de(self)
			if lp < t.alcance + 0.3:
				presa.cazado_por(self)
				presa = null
				estado = "come"
				_come = randf_range(18, 34)
				_saco = 1.0
				_clip = ""
				_anima("attack3" if _m.anim.has_animation("attack3") else "attack")
				_vel = 0
			else:
				if lp > 15.0 and presa.estado != "huye":
					_ir(presa.global_position, t.anda * 1.4, d, 0.6, "stalk" if lp < 32.0 else "walk")
				else:
					_ir(presa.global_position, t.corre * _rapido, d, 0.6)
		"come":
			_come -= d
			_saco -= d
			_vel = 0
			if _saco <= 0:
				_anima("eat")
			if _come <= 0:
				estado = "calma"
				_hambre = randf_range(90, 200)
		"atrapado":
			_espera -= d
			_vel = 0
			if not _m.anim.is_playing():
				_clip = ""
			_anima("attack3" if _m.anim.has_animation("attack3") else "attack", 0.85)  # forcejea con la trampa
			if _espera <= 0:
				estado = "calma"
				despertar()

func _cazar(d: float, dist: float) -> void:
	# los depredadores también comen: buscan una presa cercana y la persiguen
	if not t.get("caza", false) or jefe or estado != "calma":
		return
	_hambre -= d
	if _hambre > 0 or dist < 9.0:
		return
	_hambre = randf_range(10, 22)
	var mejor := 15.0 if t.get("agua", false) else 80.0
	for a in juego.animales:
		if a != self and a.es_presa():
			var x: float = a.global_position.distance_to(global_position)
			if x < mejor and (not t.get("agua", false) or a.global_position.y < 1.3):
				mejor = x
				presa = a
	if presa != null:
		estado = "caza"
		_come = 16.0
		_rapido = 1.45 if randf() < 0.6 else 1.0  # no siempre lo logra

func _golpe_de(brinca: bool) -> String:
	# de lejos se avienta; de cerca muerde o tira el zarpazo
	if brinca:
		return "attack"
	var l := []
	for c in ["attack", "attack2", "attack3"]:
		if _m.anim.has_animation(c):
			l.append(c)
	return l.pick_random()

func huir_de(quien) -> void:
	if not vivo() or fijo or estado == "atrapado":
		return
	_susto_de = quien
	if estado != "huye":
		estado = "huye"
		_espera = 3.0
		juego.avisar_grupo(self, quien)

func cazado_por(quien) -> void:
	estado = "muerto"
	_vel = 0
	marcado = 0
	_anima("die")
	Estado.son3d("critico", global_position, -4.0)
	if quien.global_position.distance_to(juego.jugador.global_position) < 40.0:
		juego.primera("caceria", "Aquí todos comen. Yo solo soy uno más.")
	juego.animal_muerto(self, false)

func despertar() -> void:
	if estado in ["muerto", "huye", "persigue", "ataca", "atrapado"] or fijo:
		return
	_susto_de = null
	alerta = 1.0
	presa = null
	if t.has("dano"):
		estado = "persigue"
		if t.get("caza", false) and not jefe and not _en_agua() and global_position.distance_to(juego.jugador.global_position) > t.alcance * 2.5:
			_ruge = 0.95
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

func _ir(meta: Vector3, vel: float, d: float, cerca: float, paso := "walk") -> void:
	var h := meta - global_position
	h.y = 0
	if h.length() < cerca:
		_vel = lerpf(_vel, 0, minf(6 * d, 1))
		_anima("eat" if estado == "calma" and fmod(casa.x + Time.get_ticks_msec() * 0.0001, 1.0) > 0.45 else "idle")
		return
	_girar(h, d, 5.5 if vel > 3 else 1.8)
	_vel = lerpf(_vel, vel, minf(4 * d, 1))
	var vc: Array = PASO[Modelo.BASE.get(t.modelo, t.modelo)]
	if vel > 2.6:
		_anima("run", clampf(_vel / (vc[1] * _esc), 0.6, 2.9))
	elif paso == "stalk" and _m.anim.has_animation("stalk"):
		_anima("stalk", clampf(_vel / (vc[2] * _esc), 0.5, 2.4))
	else:
		_anima("walk", clampf(_vel / (vc[0] * _esc), 0.5, 2.6))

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
	_pegar_suelo(1.0)  # también los que no actúan se acomodan a la ladera

func animar(c: String, v := 1.0) -> void:
	_anima(c, v)

func atrapar(seg: float) -> void:
	if vivo() and not jefe:
		estado = "atrapado"
		_espera = seg

func recibir(cuanto: float, desde: Vector3, golpe := true, critico := false) -> void:
	if estado == "muerto" or fijo:
		return
	if marcado > 0 and Estado.tiene("presa"):
		cuanto *= 1.35
	if golpe and estado in ["calma", "alerta", "come", "caza"] and not jefe:
		cuanto *= 1.4  # ataque sorpresa
		critico = true
		juego.hud.aviso_corto("Ataque sorpresa")
	if coraza > 0 and golpe:
		# el cristal absorbe casi la mitad; la cabeza lo rompe el doble de rápido
		coraza -= cuanto * (2.0 if critico else 1.0)
		cuanto *= 0.6
		Estado.son3d("cristal", global_position, 0.0)
		if coraza <= 0:
			coraza = 0.0
			aturdido = 2.6
			aviso = 0.0
			for m in _m.mats:
				m.set_shader_parameter("fuerza", 0.25)
			Estado.son3d("rompe_cristal", global_position, 5.0)
			juego.romper_cristal(self)
	vida -= cuanto
	if golpe:
		_golpe = 1.0
		_ruge = 0.0
		_iner.sacudir(desde, clampf(cuanto / vida_total() * 3.0, 0.35, 1.5))
		juego.salpicar(centro(), t.get("mutante", false))
		juego.hud.numero(centro() + Vector3(0, t.alto * 0.5, 0), cuanto, critico)
	if vida <= 0:
		if jefe:
			vida = 1.0
			juego.jefe_vencido(self)
			return
		_morir()
		return
	if golpe:
		despertar()
		if t.has("dano") and estado in ["caza", "come"]:
			estado = "persigue"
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
