extends CharacterBody3D
# El cazador

signal murio

var juego
var mundo
var vida := 100.0
var energia := 100.0
var arma := 1  # 0 machete, 1 arco
var nadando := false
var _nadaba := false
var _izq := false
var agachado := false
var apuntando := false
var muerto := false
var libre := true  # false en escenas
var giro := 0.0
var alza := -0.12
var cam: Camera3D
var cuerpo: Node3D
var temblor := 0.0

var _m: Dictionary
var _pivote: Node3D
var _brazo: SpringArm3D
var _enfria := 0.0
var _accion := 0.0  # mientras > 0 manda un clip de acción
var _clip := ""
var _pega := -1.0
var _esquiva := 0.0
var _dir_esq := Vector3.ZERO
var _sin_dano := 0.0
var _paso := 0.0
var _aire := 0.0
var _combo := 0
var _lado := 0.55
var _dist := 2.9
var _alto := 1.55
var _cansado := false
var tension := 0.0     # qué tan tensado está el arco, 0 a 1
var remate := false    # el tercer golpe seguido del machete pega más
var _furia := 0.0      # tras una esquiva perfecta
var _t_combo := 0.0
var _mirada
var _pies
var _arquero
var _posa := 0.0      # sigue en postura un momento después de soltar la flecha

func _ready() -> void:
	floor_max_angle = deg_to_rad(50)
	floor_snap_length = 0.5
	var cs := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.33
	cap.height = 1.78
	cs.shape = cap
	cs.position.y = 0.89
	add_child(cs)
	cuerpo = Node3D.new()
	add_child(cuerpo)
	_m = Modelo.cazador()
	cuerpo.add_child(_m.raiz)
	_m.raiz.rotation.y = PI
	var sk: Skeleton3D = _m.raiz.find_children("*", "Skeleton3D", true, false)[0]
	if not Estado.movil:
		_pies = load("res://scripts/pies.gd").new()
		_pies.mundo = mundo
		sk.add_child(_pies)
	_arquero = load("res://scripts/arquero.gd").new()
	_arquero.juego = juego
	sk.add_child(_arquero)
	_mirada = load("res://scripts/mirada.gd").new()
	_mirada.tope = 0.95
	sk.add_child(_mirada)
	_mirada.preparar(["neck", "head"])
	_pivote = Node3D.new()
	_pivote.top_level = true
	add_child(_pivote)
	_brazo = SpringArm3D.new()
	var e := SphereShape3D.new()
	e.radius = 0.22
	_brazo.shape = e
	_brazo.margin = 0.05
	_brazo.add_excluded_object(get_rid())
	_pivote.add_child(_brazo)
	cam = Camera3D.new()
	cam.far = 1500
	cam.near = 0.08
	_brazo.add_child(cam)
	cam.make_current()
	poner_arma(1)
	_anima("idle")

func poner_arma(a: int) -> void:
	arma = a
	for n in ["machete", "mango"]:
		_m.mallas[n].visible = a == 0 and not nadando
	_m.mallas.arco.visible = a == 1 and not nadando
	_m.mallas.cuerda.visible = false  # la cuerda que se tensa la pone arquero.gd
	_arquero.con_arco = a == 1 and not nadando

func ruido() -> float:
	# qué tan fácil es que lo noten
	var r := 1.0
	if agachado:
		r = 0.42
	elif Vector2(velocity.x, velocity.z).length() > 5.0:
		r = 1.35
	elif velocity.length() < 0.3:
		r = 0.75
	if juego.noche():
		r *= 0.8
	if Estado.tiene("silencio"):
		r *= 0.65
	if Estado.lleva("botas"):
		r *= 0.8
	if "trampas" in Estado.partida.encargos_hechos:
		r *= 0.88
	r *= 1.0 - 0.3 * juego.lluvia
	return r

func _anima(c: String, vel := 1.0, mezcla := 0.18) -> void:
	if _clip != c:
		_clip = c
		_m.anim.play(c, mezcla)
	_m.anim.speed_scale = vel

func _accionar(c: String, seg: float, vel: float) -> void:
	_clip = ""
	_m.anim.stop(true)
	_anima(c, vel, 0.08)
	_accion = seg

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var s: float = 0.0006 + 0.000040 * Estado.config.sensibilidad
		girar(e.relative, s)

func temblar(x: float) -> void:
	if Estado.config.temblor:
		temblor = maxf(temblor, x)

func usar_furia() -> float:
	var x := 1.5 if _furia > 0 else 1.0
	_furia = 0.0
	return x

func tocar_camara(rel: Vector2) -> void:
	girar(rel, 0.0026 + 0.00007 * Estado.config.sensibilidad)

func girar(rel: Vector2, s: float) -> void:
	if apuntando:
		s *= 0.6
	giro -= rel.x * s
	alza = clampf(alza - rel.y * s * (-1.0 if Estado.config.invertir else 1.0), -1.25, 0.85)

func mirar_a(p: Vector3) -> void:
	var d := p - (global_position + Vector3(0, 1.5, 0))
	giro = atan2(-d.x, -d.z)
	alza = clampf(atan2(d.y, Vector2(d.x, d.z).length()), -0.6, 0.6)

func _physics_process(d: float) -> void:
	_enfria -= d
	_accion -= d
	_sin_dano -= d
	_furia -= d
	_t_combo -= d
	if muerto:
		velocity.y -= 19.0 * d
		velocity.x = 0
		velocity.z = 0
		move_and_slide()
		_camara(d)
		return
	var mira := Input.get_vector("ver_izq", "ver_der", "ver_arr", "ver_aba")
	giro -= mira.x * (1.2 + 0.03 * Estado.config.sensibilidad) * d * (0.55 if apuntando else 1.0)
	alza = clampf(alza - mira.y * (0.9 + 0.02 * Estado.config.sensibilidad) * d * (-1.0 if Estado.config.invertir else 1.0), -1.25, 0.85)
	var ent := Input.get_vector("izquierda", "derecha", "adelante", "atras") if libre else Vector2.ZERO
	var dir := Basis(Vector3.UP, giro) * Vector3(ent.x, 0, ent.y)
	nadando = mundo.altura(global_position.x, global_position.z) < -1.15 and global_position.y < -0.75
	# sin flechas no hay nada que tensar: el arco se queda abajo y se avisa qué falta
	var quiere := libre and Input.is_action_pressed("apuntar") and arma == 1 and not nadando and _esquiva <= 0
	apuntando = quiere and (Estado.partida.inv.flechas > 0 or (apuntando and _enfria > 0))
	if quiere and Input.is_action_just_pressed("apuntar") and Estado.partida.inv.flechas <= 0:
		sin_flechas()
	if libre and Input.is_action_just_pressed("agacharse"):
		agachado = not agachado
	if nadando:
		agachado = false
	if energia <= 0:
		_cansado = true
	elif energia > 25:
		_cansado = false
	var corre := libre and Input.is_action_pressed("correr") and not _cansado and dir.length() > 0.2 and not apuntando
	if corre:
		agachado = false
	var vel := 3.5
	if corre:
		vel = 6.6
	if agachado:
		vel = 1.7
	if nadando:
		vel = 3.4 if corre else 2.2
	if apuntando:
		vel = 1.5
	if _accion > 0 and _clip == "attack":
		vel *= 0.45
	var gasto := 0.0
	if corre:
		gasto = 13.0 * (0.6 if Estado.tiene("corredor") else 1.0)
	if Engine.time_scale < 0.9:
		gasto = 45.0
	energia = clampf(energia + (-gasto if gasto > 0 else 17.0) * d, 0, 100)
	var firme := is_on_floor()
	var ace := 11.0 if (firme or nadando) else 2.0
	_esquiva -= d
	if _esquiva > 0:
		velocity.x = _dir_esq.x * 9.5
		velocity.z = _dir_esq.z * 9.5
	else:
		velocity.x = lerpf(velocity.x, dir.x * vel, minf(ace * d, 1))
		velocity.z = lerpf(velocity.z, dir.z * vel, minf(ace * d, 1))
	if nadando:
		velocity.y = lerpf(velocity.y, (-1.18 - global_position.y) * 3.0, minf(5 * d, 1))
		if libre and Input.is_action_just_pressed("saltar"):
			velocity.y = 3.6
	elif not firme:
		velocity.y -= 19.0 * d
	elif libre and Input.is_action_just_pressed("saltar") and _esquiva <= 0:
		velocity.y = 6.9
		agachado = false
		_accionar("jump", 0.75, 1.5)
	if libre and Input.is_action_just_pressed("esquivar") and firme and _esquiva <= 0 and energia > 15:
		_dir_esq = dir.normalized() if dir.length() > 0.2 else Basis(Vector3.UP, cuerpo.rotation.y) * Vector3(0, 0, 1)
		_esquiva = 0.34
		_sin_dano = 0.4
		energia -= 15
		Estado.son("esquiva", -8)
	var caia := velocity.y
	move_and_slide()
	if is_on_floor() and caia < -15.0:
		danar((-caia - 15.0) * 6.0, global_position)
	_aire = 0.0 if is_on_floor() else _aire + d
	var suelo: float = mundo.altura(global_position.x, global_position.z)
	if global_position.y < suelo - 0.8:
		global_position.y = suelo + 0.1
	global_position.x = clampf(global_position.x, -495, 495)
	global_position.z = clampf(global_position.z, -495, 495)
	var tensa: bool = apuntando and _enfria <= 0 and Estado.partida.inv.flechas > 0
	if tensa and tension == 0.0:
		Estado.son("tensa", -12)
	tension = minf(tension + d / (0.42 if Estado.tiene("tensado") else 0.7) / Engine.time_scale, 1.0) if tensa else 0.0
	if Estado.tiene("sangre"):
		vida = minf(vida + 2.2 * d, Estado.vida_max())
	if libre:
		_armas(d)
	if _pega > 0:
		_pega -= d
		if _pega <= 0:
			juego.golpe_machete()
	_posa -= d
	var plano := Vector2(velocity.x, velocity.z).length()
	if apuntando or _posa > 0:
		cuerpo.rotation.y = lerp_angle(cuerpo.rotation.y, giro, minf(16 * d, 1))
	elif plano > 0.4:
		cuerpo.rotation.y = lerp_angle(cuerpo.rotation.y, atan2(-velocity.x, -velocity.z), minf(10 * d, 1))
	_poner_clip(plano)
	if _pies:
		_pies.activo = firme and plano < 1.0 and not nadando and _accion <= 0
	_arquero.apunta = (apuntando or (_posa > 0 and arma == 1)) and not nadando
	_arquero.tension = tension
	_arquero.alza = clampf(alza + 0.03, -0.95, 0.75)
	_arquero.con_flecha = Estado.partida.inv.flechas > 0
	_arquero.fuego = Estado.tiene("fuego")
	_mirar(d)
	_pasos(d, plano)
	_brazadas(d, plano)
	_camara(d)

func _mirar(_d: float) -> void:
	# la cabeza va hacia lo que importa: el animal que lo nota, el objeto a la mano o hacia donde apunta la cámara
	var m = null
	if not apuntando and _posa <= 0 and _accion <= 0 and not nadando:
		var mejor := 16.0
		for a in juego.animales:
			if a.vivo() and a.estado in ["alerta", "persigue", "ataca", "caza"]:
				var x: float = a.global_position.distance_to(global_position)
				if x < mejor:
					mejor = x
					m = a.centro()
		if m == null and juego.cerca != null:
			m = juego.cerca.pos + Vector3(0, 0.3, 0)
		if m == null:
			m = cam.global_position - cam.global_basis.z * 14.0
	_mirada.meta = m

func _poner_clip(plano: float) -> void:
	if _accion > 0:
		return
	if nadando:
		# avanza de crol; quieto se mantiene a flote
		if plano > 0.7:
			_anima("swim", clampf(plano / 2.1, 0.8, 1.5), 0.35)
		else:
			_anima("swim_idle", 1.0, 0.45)
	elif _aire > 0.25:
		_anima("jump", 0.7)
	elif agachado:
		if plano > 0.3:
			_anima("crouch_walk", plano / 0.95)
		else:
			_anima("crouch")
	elif apuntando:
		# las piernas; los brazos los pone arquero.gd
		_anima("aim_walk" if plano > 0.3 else "aim", 1.0)
	elif plano > 2.3:
		_anima("run", clampf(plano / 4.43, 0.72, 1.6))
	elif plano > 0.3:
		_anima("walk", clampf(plano / 1.41, 0.6, 1.7))
	else:
		_anima("idle")

func _brazadas(d: float, plano: float) -> void:
	# cada brazada suena y salpica; las armas van guardadas mientras nada
	if nadando != _nadaba:
		_nadaba = nadando
		poner_arma(arma)
		juego.chapoteo(global_position + Vector3(0, 1.2, 0), 1.0 if nadando else 0.5)
	if not nadando:
		return
	_paso += d * (clampf(plano / 2.1, 0.8, 1.5) if plano > 0.7 else 0.45)
	if _paso > 0.8:
		_paso = 0.0
		var lado := Basis(Vector3.UP, cuerpo.rotation.y) * Vector3(0.3 if _izq else -0.3, 0, -0.75)
		_izq = not _izq
		juego.chapoteo(Vector3(global_position.x, 0.02, global_position.z) + (lado if plano > 0.7 else Vector3.ZERO), 0.35 if plano > 0.7 else 0.12)

func _pasos(d: float, plano: float) -> void:
	if is_on_floor() and plano > 0.6:
		_paso += plano * d
		if _paso > (0.85 if agachado else 1.5):
			_paso = 0
			var agua := global_position.y < 0.05
			Estado.son("paso" if not agua else "planta", -20 if agachado else -12 + plano * 0.6, 0.9)

func _armas(_d: float) -> void:
	if nadando:
		return
	if Input.is_action_just_pressed("machete"):
		poner_arma(0)
		Estado.son("equipa", -12)
	elif Input.is_action_just_pressed("arco"):
		poner_arma(1)
		Estado.son("equipa", -12)
	elif Input.is_action_just_pressed("cambiar"):
		poner_arma(1 - arma)
		Estado.son("equipa", -12)
	if Input.is_action_pressed("atacar") and _enfria <= 0 and _esquiva <= 0:
		if arma == 0 and Input.is_action_just_pressed("atacar"):
			if energia < 8:
				return
			_combo = _combo + 1 if _t_combo > 0 else 1
			remate = _combo == 3
			_enfria = 0.72 if remate else 0.5
			_t_combo = 1.1
			energia -= 8
			_pega = 0.3 if remate else 0.2
			_accionar("attack", 0.66 if remate else 0.5, 1.45 if remate else 1.9)
			if remate:
				_combo = 0
			agachado = false
			Estado.son("tajo", -6)
			if plano_dir() < 0.4:
				cuerpo.rotation.y = giro
		elif arma == 1:
			if Estado.partida.inv.flechas <= 0:
				if Input.is_action_just_pressed("atacar"):
					sin_flechas()
				return
			_enfria = 0.85 * (0.6 if Estado.tiene("tensado") else 1.0)
			cuerpo.rotation.y = giro
			juego.disparar()
			_arquero.con_flecha = Estado.partida.inv.flechas > 0
			_arquero.soltar(_enfria)
			_posa = 0.55
			tension = 0.0

func sin_flechas() -> void:
	var inv: Dictionary = Estado.partida.inv
	if inv.madera >= 2 and inv.piedra >= 1:
		juego.hud.aviso_corto("Sin flechas. " + ("Toca la mochila para fabricar más" if Estado.tactil else "Fabrica más con Tab"))
	else:
		juego.hud.aviso_corto("Sin flechas. Para ocho necesitas 2 de madera y 1 de piedra (tienes %d y %d)" % [inv.madera, inv.piedra])
	Estado.son("no", -8)

func plano_dir() -> float:
	return Vector2(velocity.x, velocity.z).length()

func _camara(d: float) -> void:
	var real := d / maxf(Engine.time_scale, 0.05)
	_lado = lerpf(_lado, 0.62 if apuntando else 0.42, minf(9 * real, 1))
	_dist = lerpf(_dist, 1.55 if apuntando else (3.6 if velocity.length() > 5.5 else 2.9), minf(6 * real, 1))
	_alto = lerpf(_alto, 1.12 if agachado else (0.95 if nadando else 1.58), minf(7 * real, 1))
	_pivote.global_position = _pivote.global_position.lerp(global_position + Vector3(0, _alto, 0), minf(20 * real, 1)) if _pivote.global_position.distance_to(global_position) < 6 else global_position + Vector3(0, _alto, 0)
	_pivote.rotation = Vector3(0, giro, 0)
	_brazo.rotation = Vector3(alza, 0, 0)
	_brazo.position = Vector3(_lado, 0.08, 0)
	_brazo.spring_length = _dist
	temblor = maxf(0, temblor - real * 1.6)
	cam.h_offset = sin(Time.get_ticks_msec() * 0.05) * temblor * 0.07
	cam.v_offset = cos(Time.get_ticks_msec() * 0.043) * temblor * 0.07
	var fov: float = Estado.config.fov
	cam.fov = lerpf(cam.fov, fov * 0.72 if apuntando else (fov + 5.0 if plano_dir() > 5.5 else fov), minf(8 * real, 1))
	var min_y: float = maxf(mundo.altura(cam.global_position.x, cam.global_position.z), 0.0) + 0.25
	if cam.global_position.y < min_y:
		cam.global_position.y = min_y
	else:
		cam.position.y = lerpf(cam.position.y, 0.0, minf(10 * real, 1))

func golpe_de(quien, cuanto: float) -> void:
	if _sin_dano > 0.02 and _sin_dano <= 0.4 and _esquiva > -0.1 and not muerto and libre:
		# esquivó justo a tiempo
		_furia = 4.0
		energia = minf(energia + 25.0, 100.0)
		juego.camara_lenta(700)
		juego.hud.aviso_corto("¡Esquiva perfecta! Tu siguiente golpe pega más")
		Estado.son("perfecta", -3)
		return
	danar(cuanto, quien.global_position)

func danar(cuanto: float, desde: Vector3) -> void:
	if muerto or _sin_dano > 0 or not libre:
		return
	vida -= cuanto * (0.8 if Estado.lleva("peto") else 1.0) * (0.88 if Estado.lleva("manto") else 1.0)
	_sin_dano = 0.35
	temblar(1.0)
	Estado.son("carne", -2)
	juego.hud.herir(desde)
	var e := global_position - desde
	e.y = 0
	velocity += e.normalized() * 4.0
	if vida <= 0:
		if Estado.tiene("oso") and not Estado.partida.oso_usado:
			Estado.partida.oso_usado = true
			vida = Estado.vida_max() * 0.4
			_sin_dano = 2.0
			juego.hud.aviso("SEGUNDA OPORTUNIDAD", "Te levantas una vez más", "bear-face")
			return
		vida = 0
		muerto = true
		apuntando = false
		_arquero.apunta = false
		_accion = 0
		_anima("fall")
		murio.emit()

func revivir(p: Vector3) -> void:
	muerto = false
	vida = Estado.vida_max()
	energia = 100
	velocity = Vector3.ZERO
	global_position = p
	_clip = ""
	_anima("idle")
