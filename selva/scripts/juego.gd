extends Node3D
# Une todo: mundo, cazador, animales, clima, combate y objetos

const Animal := preload("res://scripts/animal.gd")

var mundo
var jugador
var hud
var panel
var historia
var manadas
var fauna
var tactil
var animales := []
var cosas := []          # recursos en el suelo
var interactivos := []   # {pos, radio, texto, usar, activo}
var hora := 0.29
var lluvia := 0.0
var listo := false
var instinto := 0.0
var instinto_max := 1.0
var cerca = null
var jefe = null

var _sol: DirectionalLight3D
var _amb: Environment
var _cielo: ShaderMaterial
var _flechas := []
var _trampas := []
var _fuegos := []
var contador
var _celdas := {}
var _mostradas := {}
var _mallas_cosa := {}
var _t_cosas := 0.0
var _t_guardar := 0.0
var _llueve_meta := 0.0
var _t_clima := 200.0

var _gotas  # partículas de GPU en PC, de CPU en el celular
var _bichos
var _mat_bichos: StandardMaterial3D
var _mojado := 0.0
var _acabado: CanvasLayer
var _mallas_flecha := {}
var _mallas_gota := {}
var _luces := []          # celular: focos que solo se encienden cerca
var _res_antes := 0.0     # cuadros por segundo antes de bajar la resolución
var _res_espera := 6.0    # segundos sin tocar la resolución
var _t_res := 0.0
var _cuadros := 0
var _res := 1.0
var _congela := 0      # hasta cuándo se detiene la imagen al acertar (milisegundos reales)
var _lenta := 0
var _peleando := 0.0
var _rng := RandomNumberGenerator.new()
var _enf_instinto := 0.0
var _enf_rugido := 0.0

func _ready() -> void:
	Entrada.preparar()
	_rng.seed = 4242
	var capa := CanvasLayer.new()
	add_child(capa)
	hud = load("res://scripts/hud.gd").new()
	hud.juego = self
	capa.add_child(hud)
	tactil = load("res://scripts/tactil.gd").new()
	tactil.juego = self
	capa.add_child(tactil)
	panel = load("res://scripts/panel.gd").new()
	panel.juego = self
	panel.visible = false
	capa.add_child(panel)
	contador = load("res://scripts/contador.gd").new()
	capa.add_child(contador)
	await _avance(0.02)
	_ambiente()
	if not Estado.movil:
		_hacer_acabado()
	mundo = load("res://scripts/mundo.gd").new()
	add_child(mundo)
	await mundo.construir(_avance)
	hora = Estado.partida.hora
	jugador = load("res://scripts/jugador.gd").new()
	jugador.juego = self
	jugador.mundo = mundo
	jugador.murio.connect(_murio)
	add_child(jugador)
	jugador.global_position = mundo.sitios.inicio
	jugador.vida = minf(Estado.partida.vida, Estado.vida_max())
	_poner_cosas()
	manadas = load("res://scripts/manadas.gd").new()
	manadas.juego = self
	add_child(manadas)
	manadas.poblar(4242)
	_clima_nodos()
	fauna = load("res://scripts/fauna.gd").new()
	fauna.juego = self
	add_child(fauna)
	fauna.montar()
	historia = load("res://scripts/historia.gd").new()
	historia.juego = self
	add_child(historia)
	historia.montar()
	if Estado.partida.pos.size() == 3:
		var p: Array = Estado.partida.pos
		jugador.global_position = Vector3(p[0], maxf(p[1], mundo.altura(p[0], p[2])) + 0.3, p[2])
	jugador.cuerpo.rotation.y = jugador.giro
	Estado.cambio.connect(_config)
	_config()
	if not Estado.movil:
		panel.hacer_mapa()
	if Estado.movil:
		_luces = Array(find_children("*", "OmniLight3D", true, false))
		var ca = load("res://scripts/calentar.gd").new()
		ca.juego = self
		add_child(ca)
		await ca.preparar(_avance)
	await _avance(1.0)
	listo = true
	hud.cargando = -1.0
	atrapar_raton()
	historia.empezar()

func atrapar_raton() -> void:
	if not Estado.tactil:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _avance(p: float) -> void:
	hud.cargando = p
	await get_tree().process_frame

# ---------- luz y clima ----------
func _ambiente() -> void:
	_sol = DirectionalLight3D.new()
	_sol.shadow_enabled = true
	_sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	_sol.directional_shadow_blend_splits = true
	_sol.directional_shadow_fade_start = 0.85
	_sol.light_angular_distance = 0.6
	_sol.shadow_blur = 1.2
	add_child(_sol)
	_amb = Environment.new()
	_amb.background_mode = Environment.BG_SKY
	var c := Sky.new()
	_cielo = ShaderMaterial.new()
	_cielo.shader = load("res://shaders/cielo.gdshader")
	c.sky_material = _cielo
	c.radiance_size = Sky.RADIANCE_SIZE_128
	c.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	_amb.sky = c
	_amb.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	_amb.ambient_light_sky_contribution = 0.62
	# AgX: el mismo tipo de curva que usa el cine; las luces fuertes se aclaran en vez de quemarse
	_amb.tonemap_mode = Environment.TONE_MAPPER_AGX
	_amb.tonemap_exposure = 1.32
	_amb.ssil_radius = 5.0
	_amb.ssil_intensity = 1.1
	_amb.sdfgi_cascades = 4
	_amb.sdfgi_min_cell_size = 0.4
	_amb.sdfgi_y_scale = Environment.SDFGI_Y_SCALE_75_PERCENT
	_amb.sdfgi_use_occlusion = true
	_amb.sdfgi_bounce_feedback = 0.4
	_amb.fog_height = 1.0
	_amb.fog_height_density = 0.012
	_amb.glow_enabled = true
	_amb.glow_intensity = 0.55
	_amb.glow_bloom = 0.04
	_amb.glow_hdr_threshold = 1.1
	_amb.fog_enabled = true
	_amb.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	_amb.fog_aerial_perspective = 0.55
	_amb.fog_sky_affect = 0.0
	_amb.fog_density = 0.0008
	_amb.volumetric_fog_length = 110.0
	_amb.volumetric_fog_anisotropy = 0.5
	_amb.volumetric_fog_ambient_inject = 0.08
	_amb.ssao_radius = 1.4
	_amb.ssao_intensity = 2.4
	_amb.adjustment_enabled = true
	_amb.adjustment_saturation = 1.10
	_amb.adjustment_contrast = 1.10
	if Estado.movil:
		# el celular no puede con el reflejo del cielo ni con cuatro niveles de sombra
		_sol.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
		_sol.directional_shadow_blend_splits = false
		c.radiance_size = Sky.RADIANCE_SIZE_32
		_amb.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		_amb.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
		_amb.glow_enabled = false
		_amb.adjustment_saturation = 1.0
	var w := WorldEnvironment.new()
	w.environment = _amb
	add_child(w)

func _config() -> void:
	var c: Dictionary = Estado.config
	_amb.ssao_enabled = c.ssao and not Estado.movil
	_amb.volumetric_fog_enabled = c.niebla and not Estado.movil
	_amb.ssil_enabled = int(c.luz) >= 1 and not Estado.movil
	_amb.sdfgi_enabled = int(c.luz) == 2 and not Estado.movil
	if _acabado:
		_acabado.visible = c.acabado and not Estado.movil
	if Estado.movil:
		_sol.shadow_enabled = int(c.sombras) > 0
		_sol.directional_shadow_max_distance = Estado.perfil("sombra") * [0.8, 1.0, 1.3][int(c.sombras)]
		RenderingServer.directional_shadow_atlas_set_size([1024, 1024, 2048][int(c.sombras)], true)
		RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_HARD if int(c.sombras) < 2 else RenderingServer.SHADOW_QUALITY_SOFT_LOW)
		mundo.aplicar_calidad()
		return
	get_viewport().use_occlusion_culling = true
	_sol.directional_shadow_max_distance = [60.0, 85.0, 110.0][int(c.sombras)]
	_sol.light_angular_distance = 0.6 if int(c.sombras) == 2 else 0.0 # el borde suave cuesta más: solo en Altas
	RenderingServer.directional_shadow_atlas_set_size([2048, 3072, 4096][int(c.sombras)], true)
	RenderingServer.directional_soft_shadow_filter_set_quality([RenderingServer.SHADOW_QUALITY_SOFT_VERY_LOW, RenderingServer.SHADOW_QUALITY_SOFT_LOW, RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM][int(c.sombras)])
	if mundo:
		mundo.aplicar_calidad()
	if jugador:
		jugador.vida = minf(jugador.vida, Estado.vida_max())

func _resolucion(d: float) -> void:
	# resolución automática: si el juego no llega a los cuadros que debe, dibuja con menos puntos; si le sobra, sube
	if not Estado.config.auto or Estado.probando or get_tree().paused:
		_t_res = 0.0
		_cuadros = 0
		return
	d = minf(d / maxf(Engine.time_scale, 0.05), 1.0)
	if _res_espera > 0:
		# recién cargado, o ya se vio que bajar no ayuda
		_res_espera -= d
		return
	_t_res += d
	_cuadros += 1
	if _t_res < 2.0:
		return
	var fps := _cuadros / _t_res
	_t_res = 0.0
	_cuadros = 0
	var tope := DisplayServer.screen_get_refresh_rate()
	var meta: float = 30.0 if Estado.movil else clampf(tope if tope > 0 else 60.0, 30.0, 60.0)
	if Engine.max_fps > 0:
		meta = minf(meta, Engine.max_fps)
	var antes := _res
	if Estado.movil and _res_antes > 0 and fps < _res_antes * 1.05:
		# el freno no es la imagen: se devuelve la nitidez y no se insiste por un rato
		_res = minf(_res + 0.1, 1.0)
		_res_espera = 45.0
		_res_antes = 0.0
	elif fps < meta * 0.9:
		_res = maxf(_res - 0.1, 0.7 if Estado.movil else 0.55)
		_res_antes = fps if _res != antes else 0.0
	elif fps > meta * (1.3 if Estado.movil else 0.985):
		_res = minf(_res + 0.05, 1.0)
		_res_antes = 0.0
	else:
		_res_antes = 0.0
	if _res != antes:
		get_viewport().scaling_3d_scale = Estado.escala_3d() * _res

func _hacer_acabado() -> void:
	# último paso: enfoca, oscurece un poco las orillas y pone grano fino, como una cámara
	_acabado = CanvasLayer.new()
	_acabado.layer = 0
	var r := ColorRect.new()
	r.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/acabado.gdshader")
	r.material = m
	_acabado.add_child(r)
	add_child(_acabado)

func noche() -> bool:
	return hora < 0.23 or hora > 0.78

func _luz(d: float) -> void:
	hora = fmod(hora + d / 1300.0, 1.0)
	var a := (hora - 0.25) * TAU
	var alt := sin(a)
	var dia := smoothstep(-0.06, 0.28, alt)
	var dir := Vector3(cos(a), alt * 0.95, 0.42).normalized()
	var tarde := 1.0 - smoothstep(0.08, 0.45, alt)
	var luna := dia < 0.04
	if luna:
		dir = Vector3(0.35, 0.8, 0.42).normalized()
	if dir.y < 0.05:
		dir.y = 0.05
	_sol.basis = Basis.looking_at(-dir.normalized())
	var sc := Color(1.0, 0.90, 0.75).lerp(Color(1.0, 0.55, 0.24), tarde)
	if luna:
		sc = Color(0.45, 0.58, 0.95)
	var nub := 1.0 - lluvia * 0.72
	_sol.light_color = sc
	_sol.light_volumetric_fog_energy = 0.3 if luna else 1.0
	_sol.light_energy = ((0.95 if Estado.movil else 0.42) if luna else lerpf(0.0, 1.75, dia)) * nub
	var arr := Color(0.02, 0.035, 0.08).lerp(Color(0.19, 0.33, 0.58).lerp(Color(0.16, 0.22, 0.45), tarde), dia).lerp(Color(0.22, 0.25, 0.28) * dia, lluvia * 0.85)
	var hor := Color(0.03, 0.045, 0.085).lerp(Color(0.68, 0.74, 0.76).lerp(Color(0.95, 0.58, 0.32), tarde), dia).lerp(Color(0.36, 0.4, 0.42) * dia, lluvia * 0.85)
	_cielo.set_shader_parameter("arriba", arr)
	_cielo.set_shader_parameter("horizonte", hor)
	_cielo.set_shader_parameter("sol_color", sc)
	_cielo.set_shader_parameter("sol_dir", dir.normalized())
	_cielo.set_shader_parameter("dia", dia * nub)
	_cielo.set_shader_parameter("nubes", 0.60 + lluvia * 0.40)
	_cielo.set_shader_parameter("ruido", mundo.ruido_tex)
	mundo.mat_agua.set_shader_parameter("dia", maxf(dia * nub, 0.05))
	if Estado.movil:
		mundo.mat_agua.set_shader_parameter("cielo", hor.lerp(arr, 0.35))
	_amb.ambient_light_energy = lerpf(1.5, 1.95, dia) + tarde * dia * 0.6
	# de noche queda un azul de luna suficiente para jugar; en el celular no hay luz rebotada, así que lleva más
	var azul := Color(0.23, 0.31, 0.47) if Estado.movil else Color(0.11, 0.155, 0.25)
	_amb.ambient_light_color = azul.lerp(Color(0.44, 0.50, 0.46), sqrt(dia) * nub)
	if Estado.movil:
		_amb.ambient_light_energy *= 1.45
		_amb.tonemap_exposure = lerpf(2.3, 1.32, sqrt(dia))
		_amb.adjustment_contrast = lerpf(1.0, 1.1, dia)
	else:
		_amb.tonemap_exposure = lerpf(1.7, 1.32, sqrt(dia))
	var cont: bool = jugador != null and mundo.contaminado(jugador.global_position)
	var fc := hor.lerp(Color(0.30, 0.16, 0.42) * maxf(dia, 0.12), 0.38 if cont else 0.0)
	_amb.fog_light_color = _amb.fog_light_color.lerp(fc, minf(d * 0.8, 1.0) if d < 1 else 1.0)
	_amb.fog_density = lerpf(_amb.fog_density, 0.0011 + lluvia * 0.004 + (0.002 if cont else 0.0) + tarde * 0.0007, minf(d * 0.6, 1.0))
	_amb.volumetric_fog_density = lerpf(0.0034, 0.012, maxf(lluvia, tarde * 0.6)) + (0.006 if cont else 0.0)
	_amb.volumetric_fog_albedo = Color(0.9, 0.95, 1.0).lerp(Color(0.75, 0.5, 1.0), 0.4 if cont else 0.0)
	_t_clima -= d
	if _t_clima < 0:
		_llueve_meta = 0.0 if _llueve_meta > 0 else (1.0 if randf() < 0.55 else 0.0)
		_t_clima = randf_range(70, 140) if _llueve_meta > 0 else randf_range(180, 420)
	lluvia = move_toward(lluvia, _llueve_meta, d * 0.05)
	_mojado = move_toward(_mojado, lluvia, d * (0.05 if lluvia > _mojado else 0.012))  # el suelo tarda en secarse
	RenderingServer.global_shader_parameter_set("lluvia", _mojado)
	if _gotas:
		_gotas.emitting = lluvia > 0.25
		if _gotas is GPUParticles3D:
			_gotas.amount_ratio = clampf(lluvia, 0.05, 1)
		_gotas.global_position = jugador.cam.global_position + Vector3(0, 9, 0)
		_bichos.global_position = jugador.global_position + Vector3(0, 1.8, 0)
		_mat_bichos.albedo_color = Color(1.6, 0.5, 2.4) if cont else (Color(1.6, 2.4, 0.6) if noche() else Color(0.5, 0.43, 0.28))
	var rio := clampf(1.0 - absf(jugador.global_position.y) / 9.0, 0.0, 1.0) * 0.4
	Estado.ambiente({"selva_dia": 0.55 * dia * (1.0 - lluvia * 0.7) * (0.45 if cont else 1.0), "selva_noche": 0.6 * (1.0 - dia) * (1.0 - lluvia * 0.6), "agua": rio, "lluvia": lluvia * 0.7})

func _clima_nodos() -> void:
	_gotas = GPUParticles3D.new()
	_gotas.amount = 420 if Estado.movil else 3500
	_gotas.lifetime = 0.8
	_gotas.visibility_aabb = AABB(Vector3(-20, -25, -20), Vector3(40, 40, 40))
	var p := ParticleProcessMaterial.new()
	p.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	p.emission_box_extents = Vector3(16, 1, 16)
	p.direction = Vector3(0.06, -1, 0)
	p.spread = 1.5
	p.initial_velocity_min = 20
	p.initial_velocity_max = 25
	p.gravity = Vector3.ZERO
	_gotas.process_material = p
	var q := QuadMesh.new()
	q.size = Vector2(0.012, 0.55)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = Color(0.75, 0.85, 0.95, 0.28)
	m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	q.material = m
	_gotas.draw_pass_1 = q
	_gotas = _particulas(_gotas)
	_gotas.emitting = false
	add_child(_gotas)
	_bichos = GPUParticles3D.new()
	_bichos.amount = 30 if Estado.movil else 90
	_bichos.lifetime = 7.0
	_bichos.preprocess = 5.0
	_bichos.visibility_aabb = AABB(Vector3(-20, -6, -20), Vector3(40, 12, 40))
	var b := ParticleProcessMaterial.new()
	b.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	b.emission_box_extents = Vector3(15, 2.4, 15)
	b.gravity = Vector3.ZERO
	b.initial_velocity_min = 0.1
	b.initial_velocity_max = 0.45
	b.spread = 180
	b.turbulence_enabled = true
	b.turbulence_noise_strength = 0.7
	b.turbulence_noise_scale = 3.0
	b.scale_min = 0.5
	b.scale_max = 1.4
	_bichos.process_material = b
	var s := QuadMesh.new()
	s.size = Vector2(0.03, 0.03)
	var bm := StandardMaterial3D.new()
	_mat_bichos = bm
	bm.albedo_texture = load("res://ui/brillo.png")
	bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	s.material = bm
	_bichos.draw_pass_1 = s
	_bichos = _particulas(_bichos)
	add_child(_bichos)

func _particulas(g: GPUParticles3D):
	if not Estado.movil:
		return g
	var c := CPUParticles3D.new()
	c.convert_from_particles(g)
	g.free()
	return c

# ---------- población ----------
func crear_animal(que: String, p: Vector3, escala := 0.0):
	var a = Animal.new()
	add_child(a)
	a.preparar(self, que, p, escala)
	animales.append(a)
	return a

func quitar_animal(a) -> void:
	animales.erase(a)
	a.queue_free()

func _familia(t: String) -> String:
	return Animal.TIPOS[t].get("familia", t)

func avisar_grupo(a, quien = null) -> void:
	for b in animales:
		if b != a and b.vivo() and _familia(b.tipo) == _familia(a.tipo) and b.global_position.distance_to(a.global_position) < 18.0:
			if quien != null:
				b.huir_de(quien)
			else:
				b.despertar()

func animal_muerto(a, mio := true) -> void:
	if a.ser != null:
		a.ser.nodo = null
		manadas.murio(a.ser)
	if mio:
		var r := Estado.ganar_xp(a.t.xp)
		hud.xp(a.t.xp, r)
		Estado.partida.bestiario[a.tipo] = int(Estado.partida.bestiario.get(a.tipo, 0)) + 1
		historia.evento("muerte", a)
	fauna.carrona(a.global_position)
	var uso := {"pos": a.global_position, "radio": 2.6 + a.t.radio * 0.5, "texto": "Despojar", "activo": true, "animal": a}
	uso["usar"] = func():
		uso.activo = false
		interactivos.erase(uso)
		_agacha_y_recoge()
		var s := []
		if a.clavadas > 0:
			# las que no se rompieron
			var f: int = a.clavadas if Estado.tiene("recupera") else ceili(a.clavadas / 2.0)
			Estado.dar("flechas", f)
			s.append(["flechas", f])
		for k in a.t.suelta:
			var n: int = a.t.suelta[k] * (2 if Estado.tiene("manos") else 1)
			Estado.dar(k, n)
			s.append([k, n])
		hud.recogido(s)
		historia.evento("despojo", a)
		_retirar(a, 6.0)
	interactivos.append(uso)
	_retirar(a, 150.0)

func _retirar(a, seg: float) -> void:
	await get_tree().create_timer(seg, false).timeout
	if not is_instance_valid(a) or not a in animales:
		return
	for u in interactivos.duplicate():
		if u.get("animal") == a:
			interactivos.erase(u)
	animales.erase(a)
	var tw := create_tween()
	tw.tween_property(a, "position:y", a.position.y - 1.6, 3.0)
	tw.tween_callback(a.queue_free)

func primera(id: String, frase: String) -> void:
	# lo que el cazador piensa la primera vez que ve algo
	if not id in Estado.partida.vistos and hud.callado():
		Estado.partida.vistos.append(id)
		hud.decir(frase, 5)

func romper_cristal(a) -> void:
	for k in 4:
		salpicar(a.centro() + Vector3(randf_range(-0.5, 0.5), randf_range(-0.2, 0.5), randf_range(-0.5, 0.5)), true)
	congelar(110)
	jugador.temblar(0.9)
	hud.aviso_corto("Coraza rota")
	Estado.dar("muestra", 1)
	hud.recogido([["muestra", 1]])

func congelar(ms: int) -> void:
	# la imagen se detiene un instante al acertar: es lo que hace que el golpe se sienta
	if Estado.config.temblor and not Estado.probando:
		_congela = Time.get_ticks_msec() + ms

func camara_lenta(ms: int) -> void:
	if not Estado.probando:
		_lenta = Time.get_ticks_msec() + ms

# ---------- recursos ----------
func _poner_cosas() -> void:
	var piedras := Plantas.de_archivo("rock_moss_set_01", {"": Plantas.solido("rock_moss_set_01")})
	var fibra := Plantas.de_archivo("nettle_plant", {"": Plantas.hojas("plantas/nettle_plant.webp", 0.0, 1.0, Color(1.35, 1.3, 0.75))})
	var hierba := Plantas.de_archivo("shrub_04", {"": Plantas.hojas("plantas/shrub_04.webp", 0.0, 1.0, Color(0.55, 1.5, 1.35), 0.5)})
	_mallas_cosa = {"madera": [Modelo.malla("rama"), 1.25, 0.03], "piedra": [piedras[0], 0.32, 0.0], "fibra": [fibra[0], 1.7, 0.0], "hierba": [hierba[0], 1.0, 0.0]}
	for par in [["madera", 520], ["piedra", 460], ["fibra", 460], ["hierba", 240]]:
		var i := 0
		while i < par[1]:
			var x := _rng.randf_range(-430, 430)
			var z := _rng.randf_range(-430, 430)
			var h: float = mundo.altura(x, z)
			if h < 0.7 or h > 40 or mundo.pendiente(x, z) > 0.3:
				continue
			agregar_cosa(par[0], Vector3(x, h, z))
			i += 1
	# cerca del bote siempre hay con qué empezar
	var ini: Vector3 = mundo.sitios.inicio
	var c: Vector3 = mundo.sitios.campamento
	for k in 16:
		var p := ini.lerp(c, _rng.randf()) + Vector3(_rng.randf_range(-11, 11), 0, _rng.randf_range(-11, 11))
		p.y = mundo.altura(p.x, p.z)
		if p.y > 0.5:
			agregar_cosa(["madera", "fibra", "madera", "piedra"][k % 4], p)

func agregar_cosa(que: String, p: Vector3) -> void:
	var c := {"que": que, "pos": p, "t": -1.0, "nodo": null}
	cosas.append(c)
	_celdas.get_or_add(Vector2i(floori(p.x / 32.0), floori(p.z / 32.0)), []).append(c)

func _ver_luces() -> void:
	# un foco lejano no se nota, pero obliga al teléfono a calcularlo en cada planta
	var j: Vector3 = jugador.global_position
	_luces = _luces.filter(func(l): return is_instance_valid(l))
	for l in _luces:
		l.visible = l.global_position.distance_to(j) < l.omni_range + 26.0

func _ver_cosas() -> void:
	var j: Vector3 = jugador.global_position
	var ce := Vector2i(floori(j.x / 32.0), floori(j.z / 32.0))
	var ahora := Time.get_ticks_msec() / 1000.0
	for k in _mostradas.keys():
		if absi(k.x - ce.x) > 2 or absi(k.y - ce.y) > 2:
			for c in _celdas[k]:
				if c.nodo:
					c.nodo.queue_free()
					c.nodo = null
			_mostradas.erase(k)
	for dx in range(-1, 2):
		for dz in range(-1, 2):
			var k := ce + Vector2i(dx, dz)
			if not _celdas.has(k):
				continue
			_mostradas[k] = true
			for c in _celdas[k]:
				if c.nodo == null and ahora > c.t:
					var m := MeshInstance3D.new()
					var d: Array = _mallas_cosa[c.que]
					m.mesh = d[0]
					m.scale = Vector3.ONE * d[1]
					if Estado.movil:
						m.visibility_range_end = 30.0
					m.rotation.y = c.pos.x * 7.0
					add_child(m)
					m.global_position = c.pos + Vector3(0, d[2], 0)
					c.nodo = m

func _recoger(c: Dictionary) -> void:
	var n := (2 if Estado.tiene("manos") else 1) * (randi_range(1, 2) if c.que in ["madera", "fibra"] else 1)
	Estado.dar(c.que, n)
	c.t = Time.get_ticks_msec() / 1000.0 + 420.0
	c.nodo.queue_free()
	c.nodo = null
	_agacha_y_recoge()
	hud.recogido([[c.que, n]])
	historia.evento("recurso", c.que)

func _agacha_y_recoge() -> void:
	Estado.son("item_piedra", -6)
	jugador._accionar("crouch", 0.35, 1.5)

# ---------- cada cuadro ----------
func _process(d: float) -> void:
	if not listo:
		return
	_luz(d)
	mundo.seguir(jugador.cam.global_position, jugador.global_position, -jugador.cam.global_basis.z)
	instinto = maxf(0, instinto - d)
	_enf_instinto -= d
	_enf_rugido -= d
	_t_cosas -= d
	if _t_cosas < 0:
		_t_cosas = 0.4
		_ver_cosas()
		if Estado.movil:
			_ver_luces()
	_t_guardar += d
	if _t_guardar > 45.0 and _peleando <= 0 and jugador.libre and not jugador.muerto and jefe == null:
		_t_guardar = 0
		guardar()
	_musica(d)
	for f in _fuegos:
		f.light_energy = 2.2 + sin(Time.get_ticks_msec() * 0.011) * 0.35 + sin(Time.get_ticks_msec() * 0.027) * 0.25
	# concentración
	var lento: bool = jugador.apuntando and Estado.tiene("tiempo") and jugador.energia > 1.0 and not jugador._cansado
	var ms := Time.get_ticks_msec()
	if ms < _congela:
		Engine.time_scale = 0.05
	elif Engine.time_scale < 0.1:
		Engine.time_scale = 1.0
	else:
		Engine.time_scale = lerpf(Engine.time_scale, 0.35 if lento or ms < _lenta else 1.0, minf(10.0 * d / Engine.time_scale, 1.0))
	_primeras()
	_resolucion(d / maxf(Engine.time_scale, 0.05))

func _primeras() -> void:
	if not jugador.libre or Engine.get_process_frames() % 30 != 0:
		return
	if noche():
		primera("noche", "De noche el valle cambia de dueño.")
	elif lluvia > 0.6:
		primera("lluvia", "Con la lluvia no me oyen llegar. A ellos tampoco.")
	for a in animales:
		if a.vivo() and a.global_position.distance_to(jugador.global_position) < 24.0:
			match a.tipo:
				"tapir": primera("tapir", "Un tapir. Enorme, tranquilo y casi ciego.")
				"pantera": primera("pantera", "Una pantera. Si la vi, es porque quiso.")
				"ciervo_mutante": primera("ciervo_mutante", "Un venado no ataca. Ese sí. Se prepara antes de embestir.")
				"tapir_mutante": primera("tapir_mutante", "El cristal lo cubre entero. Primero hay que romperlo.")
				"jaguar_mutante": primera("jaguar_mutante", "El cristal le hace de coraza. La cabeza es lo que más le duele.")

func _musica(d: float) -> void:
	var pelea := false
	for a in animales:
		if a.estado in ["persigue", "ataca"]:
			pelea = true
			break
	_peleando = 6.0 if pelea else _peleando - d
	if jefe:
		Estado.musica("jefe")
	elif _peleando > 0:
		Estado.musica("pelea")
	else:
		Estado.musica("noche" if noche() else "dia")

func _physics_process(d: float) -> void:
	if not listo:
		return
	_mover_flechas(d)
	_revisar_trampas()
	_buscar_cerca()
	if not jugador.libre or jugador.muerto:
		return
	if jugador.nadando and mundo.contaminado(jugador.global_position):
		# el agua morada enferma a todo el valle: a ti también
		jugador.vida = maxf(jugador.vida - 2.5 * d, 5.0)
		primera("agua_mala", "El agua morada quema. Tengo que salir de aquí.")
	if Input.is_action_just_pressed("usar") and cerca != null:
		if cerca.has("que"):
			_recoger(cerca)
		else:
			cerca.usar.call()
		cerca = null
	elif Input.is_action_just_pressed("usar2") and cerca != null and cerca.has("usar2"):
		cerca.usar2.call()
		cerca = null
	if Input.is_action_just_pressed("instinto"):
		usar_instinto()
	if Input.is_action_just_pressed("curar"):
		curar()
	if Input.is_action_just_pressed("trampa"):
		poner_trampa()
	if Input.is_action_just_pressed("rugir") and Estado.tiene("rugido") and _enf_rugido <= 0:
		_enf_rugido = 25.0
		Estado.son3d("rugido", jugador.global_position, 6.0)
		jugador.temblar(1.5)
		for a in animales:
			if a.vivo() and a.global_position.distance_to(jugador.global_position) < 16.0:
				a.aturdido = 3.5 if not a.jefe else 1.2
		fauna.asustar(jugador.global_position, 60.0)

func _unhandled_input(e: InputEvent) -> void:
	if not listo or not jugador.libre or panel.visible or e.is_echo():
		return
	for par in [["pausa", "MISIONES"], ["inventario", "INVENTARIO"], ["mapa", "MAPA"], ["habilidades", "HABILIDADES"]]:
		if e.is_action_pressed(par[0]):
			panel.abrir(par[1])
			get_viewport().set_input_as_handled()
			return

func _buscar_cerca() -> void:
	cerca = null
	if jugador.muerto or not jugador.libre:
		return
	var j: Vector3 = jugador.global_position
	var mejor := 99.0
	for u in interactivos:
		if u.activo:
			var x: float = u.pos.distance_to(j)
			if x < u.radio and x - 1.0 < mejor:
				mejor = x - 1.0
				cerca = u
	for k in _mostradas:
		for c in _celdas[k]:
			if c.nodo:
				var x: float = c.pos.distance_to(j)
				if x < 1.9 and x < mejor:
					mejor = x
					cerca = c

func usar_instinto() -> void:
	if _enf_instinto > 0:
		return
	instinto_max = 16.0 if Estado.tiene("ojo") else 8.0
	instinto = instinto_max
	_enf_instinto = 4.0
	Estado.son("instinto", -5)
	var r := 85.0 if Estado.tiene("vista") else 42.0
	for a in animales:
		if a.vivo() and a.global_position.distance_to(jugador.global_position) < r:
			a.marcado = instinto_max
	historia.evento("instinto", null)

func curar() -> void:
	var inv: Dictionary = Estado.partida.inv
	var max: float = Estado.vida_max()
	if jugador.vida >= max - 1:
		hud.aviso_corto("Ya tienes la vida completa")
		return
	if inv.vendas > 0:
		Estado.dar("vendas", -1)
		jugador.vida = minf(max, jugador.vida + (max if Estado.tiene("vendaje") else 45.0))
	elif inv.carne > 0:
		Estado.dar("carne", -1)
		jugador.vida = minf(max, jugador.vida + (36.0 if Estado.tiene("cocinero") else 18.0))
	elif inv.hierba > (4 if historia.paso() in [10, 11] else 0):
		Estado.dar("hierba", -1)
		jugador.vida = minf(max, jugador.vida + 12.0)
	else:
		if inv.fibra >= 3:
			hud.aviso_corto("Tienes fibra para una venda. " + ("Toca la mochila y fabrícala" if Estado.tactil else "Fabrícala con Tab"))
		elif inv.hierba > 0:
			hud.aviso_corto("Guarda la hierba: es para el antídoto")
		else:
			hud.aviso_corto("Nada con qué curarte. Una venda necesita 3 de fibra (tienes %d)" % inv.fibra)
		Estado.son("no", -8)
		return
	Estado.son("come", -4)
	hud.curado = 1.0
	historia.evento("cura", null)

# ---------- trampas ----------
func poner_trampa() -> void:
	if Estado.partida.inv.trampas <= 0:
		hud.aviso_corto("No tienes trampas. Se fabrican en el inventario")
		return
	Estado.dar("trampas", -1)
	var p: Vector3 = jugador.global_position + Basis(Vector3.UP, jugador.cuerpo.rotation.y) * Vector3(0, 0, -1.2)
	var n := Modelo.objeto(self, ["trampa"])
	n.global_position = mundo.suelo(p.x, p.z) + Vector3(0, 0.03, 0)
	_trampas.append(n)
	Estado.son("item_piedra1", -4)

func _revisar_trampas() -> void:
	for n in _trampas.duplicate():
		for a in animales:
			if a.vivo() and a.t.has("dano") and a.global_position.distance_to(n.global_position) < 1.1 + a.t.radio:
				var x := 2.0 if Estado.tiene("trampero") else 1.0
				a.recibir(80.0 * x, n.global_position)
				if a.vivo():
					a.atrapar(4.0 * x)
				Estado.son3d("clava", n.global_position, 6.0)
				_trampas.erase(n)
				n.queue_free()
				break

# ---------- combate ----------
func _choca_animal(a: Vector3, b: Vector3, margen := 0.0) -> Dictionary:
	var mejor := {}
	var md := 1e9
	for an in animales:
		if not an.vivo() or an.fijo:
			continue
		var c: Vector3 = an.centro()
		if c.distance_to(a) > a.distance_to(b) + 5.0:
			continue
		var f: Vector3 = -an.global_basis.z * an.t.largo
		var ps := Geometry3D.get_closest_points_between_segments(a, b, c - f, c + f)
		var r: float = an.t.radio * 0.62 + margen
		if ps[0].distance_to(ps[1]) < r:
			var x := a.distance_to(ps[0])
			if x < md:
				md = x
				mejor = {"animal": an, "pos": ps[0], "cabeza": ps[1].distance_to(c + f) < an.t.largo * 0.45}
	return mejor

func _rayo(a: Vector3, b: Vector3) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(a, b)
	q.exclude = [jugador.get_rid()]
	return get_world_3d().direct_space_state.intersect_ray(q)

func disparar() -> void:
	var cam: Camera3D = jugador.cam
	var o := cam.global_position
	var dir := -cam.global_basis.z
	var meta := o + dir * 90.0
	var r := _rayo(o + dir * 2.0, meta)
	if r:
		meta = r.position
	var h := _choca_animal(o + dir * 2.0, meta)
	if h:
		meta = h.pos
	elif Estado.config.ayuda_punteria:
		var mejor := 0.9985 if not Estado.tactil else 0.9935
		for a in animales:
			if a.vivo() and not a.fijo:
				var v: Vector3 = a.centro() - o
				var c := v.normalized().dot(dir)
				if v.length() < 60 and c > mejor and not _rayo(o + dir * 2.0, a.centro()):
					mejor = c
					meta = a.centro()
	var fuerza: float = lerpf(0.72, 1.28, jugador.tension) if jugador.apuntando else 0.7
	var dano := 22.0 * (1.2 if Estado.tiene("pulso") else 1.0) * (1.25 if Estado.lleva("arco_guia") else 1.0) * (1.2 if Estado.lleva("arco") else 1.0) * fuerza
	fauna.asustar(jugador.global_position, 15.0)
	var sale: Vector3 = jugador.global_position + Vector3(0, 1.02 if jugador.agachado else 1.56, 0) + Basis(Vector3.UP, jugador.giro) * Vector3(0.05, 0, -0.6)
	_lanzar(sale, meta, dano)
	if Estado.tiene("doble") and Estado.partida.inv.flechas > 1:
		_lanzar(sale + Vector3(0, 0.12, 0), meta + Vector3(randf_range(-0.2, 0.2), 0.15, randf_range(-0.2, 0.2)), dano * 0.5)
	Estado.son("arco", -4)

func malla_flecha(fuego: bool) -> Mesh:
	if not _mallas_flecha.has(fuego):
		var m := CylinderMesh.new()
		m.top_radius = 0.008
		m.bottom_radius = 0.008
		m.height = 0.72
		m.radial_segments = 6
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.4, 0.27, 0.15)
		if fuego:
			mat.emission_enabled = true
			mat.emission = Color(1.0, 0.45, 0.1)
			mat.emission_energy_multiplier = 4.0
		m.material = mat
		_mallas_flecha[fuego] = m
	return _mallas_flecha[fuego]

func _lanzar(o: Vector3, meta: Vector3, dano: float) -> void:
	Estado.dar("flechas", -1)
	var n := MeshInstance3D.new()
	n.mesh = malla_flecha(Estado.tiene("fuego"))
	var g := Node3D.new()
	add_child(g)
	g.add_child(n)
	n.rotation.x = PI / 2
	var v := meta - o
	var t := v.length() / 58.0
	v = v / maxf(t, 0.01) + Vector3(0, 0.5 * 9.0 * t, 0)
	g.global_position = o
	g.look_at(o + v)
	_flechas.append({"n": g, "v": v, "t": 6.0, "dano": dano, "clavada": false})

func _mover_flechas(d: float) -> void:
	for f in _flechas.duplicate():
		f.t -= d
		if f.t < 0:
			f.n.queue_free()
			_flechas.erase(f)
			continue
		if f.clavada:
			continue
		var a: Vector3 = f.n.global_position
		f.v.y -= 9.0 * d
		var b: Vector3 = a + f.v * d
		var h := _choca_animal(a, b, 0.06)
		if h:
			var an = h.animal
			var x: float = f.dano * (2.0 if h.cabeza else 1.0)
			if h.cabeza:
				hud.aviso_corto("Punto débil")
				Estado.son("critico1", -4)
			Estado.son3d("clava", h.pos, 4.0)
			hud.acierto = 1.0
			x *= jugador.usar_furia()
			congelar(95 if h.cabeza else 55)
			an.recibir(x, jugador.global_position, true, h.cabeza)
			if Estado.tiene("fuego") and an.vivo():
				an.fuego = 4.0
			an.flechazo()
			f.n.queue_free()
			_flechas.erase(f)
			continue
		if historia.flecha(a, b, f.dano):
			f.n.queue_free()
			_flechas.erase(f)
			continue
		var r := _rayo(a, b)
		if r:
			f.n.global_position = r.position - f.v.normalized() * 0.25
			f.clavada = true
			f.t = 40.0
			Estado.son3d("clava", r.position, -4.0)
			fauna.asustar(r.position, 7.0)
			var u := {"pos": r.position, "radio": 2.0, "texto": "Recuperar flecha", "activo": true}
			u["usar"] = func():
				interactivos.erase(u)
				Estado.dar("flechas", 1)
				hud.recogido([["flechas", 1]])
				if is_instance_valid(f.n):
					f.t = 0.0
			interactivos.append(u)
			get_tree().create_timer(39.0, false).timeout.connect(func(): interactivos.erase(u))
		else:
			f.n.global_position = b
			f.n.look_at(b + f.v)

func golpe_machete() -> void:
	var o: Vector3 = jugador.global_position + Vector3(0, 0.9, 0)
	var fr: Vector3 = Basis(Vector3.UP, jugador.cuerpo.rotation.y) * Vector3(0, 0, -1)
	var dio := false
	var fu: float = 30.0 * (1.4 if Estado.tiene("filo") else 1.0) * (1.3 if Estado.lleva("filo") else 1.0) * (1.8 if jugador.remate else 1.0) * jugador.usar_furia()
	for a in animales.duplicate():
		if not a.vivo() or a.fijo:
			continue
		var v: Vector3 = a.centro() - o
		v.y = 0
		if v.length() < 2.0 + a.t.radio + a.t.largo * 0.4 and (v.normalized().dot(fr) > 0.25 or v.length() < 0.9):
			a.recibir(fu * randf_range(0.92, 1.1), jugador.global_position, true, jugador.remate)
			dio = true
	if historia.machete(o + fr * 1.4, fu):
		dio = true
	if dio:
		Estado.son("carne", -2)
		congelar(120 if jugador.remate else 70)
		jugador.temblar(1.0 if jugador.remate else 0.5)
		hud.acierto = 1.0

func salpicar(p: Vector3, mutante: bool) -> void:
	var c := gotitas(mutante)
	add_child(c)
	c.global_position = p
	c.emitting = true
	get_tree().create_timer(1.2, false).timeout.connect(c.queue_free)

func gotitas(mutante: bool) -> CPUParticles3D:
	var c := CPUParticles3D.new()
	c.one_shot = true
	c.amount = 14
	c.lifetime = 0.55
	c.explosiveness = 0.95
	c.direction = Vector3.UP
	c.spread = 80
	c.initial_velocity_min = 1.0
	c.initial_velocity_max = 3.4
	c.gravity = Vector3(0, -9, 0)
	c.scale_amount_min = 0.4
	if not _mallas_gota.has(mutante):
		var m := SphereMesh.new()
		m.radius = 0.028
		m.height = 0.056
		m.radial_segments = 6
		m.rings = 3
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.45, 0.1, 0.7) if mutante else Color(0.3, 0.02, 0.01)
		mat.roughness = 0.2
		if mutante:
			mat.emission_enabled = true
			mat.emission = Color(0.4, 0.05, 0.8)
		m.material = mat
		_mallas_gota[mutante] = m
	c.mesh = _mallas_gota[mutante]
	return c

func chapoteo(p: Vector3, fuerza: float) -> void:
	var c := gotitas(false)
	if not _mallas_gota.has("agua"):
		var m: SphereMesh = _mallas_gota[false].duplicate()
		m.material = m.material.duplicate()
		m.material.albedo_color = Color(0.72, 0.84, 0.86)
		_mallas_gota["agua"] = m
	c.mesh = _mallas_gota["agua"]
	c.amount = 10 if fuerza < 0.5 else 26
	c.spread = 55
	c.initial_velocity_max = 1.6 + 3.0 * fuerza
	add_child(c)
	c.global_position = p
	c.emitting = true
	get_tree().create_timer(1.0, false).timeout.connect(c.queue_free)
	Estado.son3d("chapoteo", p, -16.0 + 14.0 * fuerza)

func jefe_vencido(a) -> void:
	a.rendirse()
	jefe = null
	hud.jefe = null
	historia.evento("jefe", a)

# ---------- fuego, guardado y muerte ----------
func fogata(p: Vector3) -> Node3D:
	var n := Modelo.objeto(self, ["fogata_piedras", "fogata_lenos"])
	n.global_position = p
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.52, 0.2)
	l.omni_range = 11.0
	l.position.y = 0.9
	l.shadow_enabled = not Estado.movil
	n.add_child(l)
	_fuegos.append(l)
	for tipo in 2:
		var g := GPUParticles3D.new()
		g.amount = ([16, 7] if Estado.movil else [36, 14])[tipo]
		g.lifetime = [0.75, 2.2][tipo]
		var pm := ParticleProcessMaterial.new()
		pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		pm.emission_sphere_radius = 0.16
		pm.direction = Vector3.UP
		pm.spread = [10, 16][tipo]
		pm.gravity = Vector3(0, 1.2, 0)
		pm.initial_velocity_min = 0.6
		pm.initial_velocity_max = 1.4
		pm.scale_min = 0.6
		pm.scale_max = 1.3
		var cr := Gradient.new()
		cr.colors = PackedColorArray([Color(1, 0.75, 0.3, 0.9), Color(1, 0.35, 0.06, 0.6), Color(0.5, 0.08, 0.02, 0.0)]) if tipo == 0 else PackedColorArray([Color(1, 0.6, 0.2, 1), Color(1, 0.4, 0.1, 0.8), Color(1, 0.2, 0.0, 0.0)])
		cr.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
		var gt := GradientTexture1D.new()
		gt.gradient = cr
		pm.color_ramp = gt
		g.process_material = pm
		var q := QuadMesh.new()
		q.size = Vector2.ONE * [0.42, 0.035][tipo]
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
		m.vertex_color_use_as_albedo = true
		m.albedo_texture = load("res://ui/brillo.png")
		q.material = m
		g.draw_pass_1 = q
		g.position.y = 0.2
		n.add_child(_particulas(g))
	return n

func guardar() -> void:
	var p: Vector3 = jugador.global_position
	Estado.partida.pos = [p.x, p.y, p.z]
	Estado.partida.vida = jugador.vida
	Estado.partida.hora = hora
	Estado.guardar()
	hud.guardado = 2.0

func perseguido() -> bool:
	for a in animales:
		if a.vivo() and a.estado in ["persigue", "ataca"] and a.global_position.distance_to(jugador.global_position) < 45.0:
			hud.aviso_corto("Ahora no: algo te está cazando")
			Estado.son("no", -8)
			return true
	return false

func descansar(p: Vector3) -> void:
	if perseguido():
		return
	jugador.libre = false
	hud.telon(func():
		hora = 0.29 if noche() or hora > 0.68 else 0.80
		jugador.vida = Estado.vida_max()
		jugador.energia = 100
		Estado.partida.oso_usado = false
		_llueve_meta = 0.0
		jugador.global_position = mundo.suelo(p.x + 1.8, p.z + 1.4) + Vector3(0, 0.2, 0)
		jugador.libre = true
		guardar())

func viajar(p: Vector3) -> void:
	if perseguido():
		return
	jugador.libre = false
	hud.telon(func():
		jugador.global_position = mundo.suelo(p.x + 2.2, p.z + 1.6) + Vector3(0, 0.3, 0)
		jugador.velocity = Vector3.ZERO
		hora = fmod(hora + 0.06, 1.0)
		jugador.libre = true
		guardar())

func _murio() -> void:
	Estado.son("f_caer", -3)
	hud.caido = true
	await get_tree().create_timer(3.5, false).timeout
	hud.telon(func():
		hud.caido = false
		var p: Vector3 = mundo.sitios.inicio
		var md := 1e9
		for c in historia.campamentos_abiertos():
			var x: float = c.distance_to(jugador.global_position)
			if x < md:
				md = x
				p = c + Vector3(2, 0, 1.5)
		for a in animales:
			if a.estado in ["persigue", "ataca"]:
				a.aviso = 0.0
				a.estado = "calma"
				a.alerta = 0
		jugador.revivir(mundo.suelo(p.x, p.z) + Vector3(0, 0.3, 0))
		historia.evento("revive", null)
		guardar())

func _exit_tree() -> void:
	Engine.time_scale = 1.0
