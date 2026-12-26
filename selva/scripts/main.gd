extends Node3D
# Une el mundo, el jugador, los animales, el ciclo de día y noche y la misión.

const NEEDED := 5
const DAY_SECONDS := 600.0

var world
var player
var hud
var animals := []
var samples_taken := 0
var time_of_day := 0.36  # 0 = medianoche, 0.5 = mediodía

var _sun: DirectionalLight3D
var _env: Environment
var _sky: ProceduralSkyMaterial
var _arrows := []
var _samples := []
var _respawn := 0.0
var _population := 0.0
var _alpha
var _won := false
var _high := true

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_setup_input()
	_setup_sky()
	world = load("res://scripts/world.gd").new()
	world.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(world)
	world.build()
	player = load("res://scripts/player.gd").new()
	player.process_mode = Node.PROCESS_MODE_PAUSABLE
	player.world = world
	player.game = self
	player.position = world.spawn
	add_child(player)
	player.died.connect(_on_died)
	hud = load("res://scripts/hud.gd").new()
	add_child(hud)
	hud.resume.connect(_set_paused.bind(false))
	hud.quality.connect(_toggle_quality)
	hud.quit.connect(func(): get_tree().quit())
	hud.set_quality_text("Altos")
	_apply_quality()
	_populate(true)
	_set_paused(true)

func _setup_input() -> void:
	var keys := {"left": [KEY_A], "right": [KEY_D], "forward": [KEY_W], "back": [KEY_S], "jump": [KEY_SPACE],
		"run": [KEY_SHIFT], "machete": [KEY_1], "bow": [KEY_2], "switch": [KEY_Q], "pause": [KEY_ESCAPE], "full": [KEY_F11],
		"attack": [], "aim": [], "look_left": [], "look_right": [], "look_up": [], "look_down": []}
	for action in keys:
		InputMap.add_action(action, 0.2)
		for k in keys[action]:
			var e := InputEventKey.new()
			e.physical_keycode = k
			InputMap.action_add_event(action, e)
	for pair in [["attack", MOUSE_BUTTON_LEFT], ["aim", MOUSE_BUTTON_RIGHT]]:
		var e := InputEventMouseButton.new()
		e.button_index = pair[1]
		InputMap.action_add_event(pair[0], e)
	for pair in [["jump", JOY_BUTTON_A], ["run", JOY_BUTTON_LEFT_STICK], ["switch", JOY_BUTTON_Y], ["pause", JOY_BUTTON_START]]:
		var e := InputEventJoypadButton.new()
		e.button_index = pair[1]
		InputMap.action_add_event(pair[0], e)
	for axis in [["left", JOY_AXIS_LEFT_X, -1], ["right", JOY_AXIS_LEFT_X, 1], ["forward", JOY_AXIS_LEFT_Y, -1], ["back", JOY_AXIS_LEFT_Y, 1],
			["look_left", JOY_AXIS_RIGHT_X, -1], ["look_right", JOY_AXIS_RIGHT_X, 1], ["look_up", JOY_AXIS_RIGHT_Y, -1], ["look_down", JOY_AXIS_RIGHT_Y, 1],
			["aim", JOY_AXIS_TRIGGER_LEFT, 1], ["attack", JOY_AXIS_TRIGGER_RIGHT, 1]]:
		var e := InputEventJoypadMotion.new()
		e.axis = axis[1]
		e.axis_value = axis[2]
		InputMap.action_add_event(axis[0], e)

func _setup_sky() -> void:
	_sun = DirectionalLight3D.new()
	_sun.shadow_enabled = true
	_sun.directional_shadow_max_distance = 160
	add_child(_sun)
	_sky = ProceduralSkyMaterial.new()
	var sky := Sky.new()
	sky.sky_material = _sky
	_env = Environment.new()
	_env.background_mode = Environment.BG_SKY
	_env.sky = sky
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	_env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	_env.glow_enabled = true
	_env.fog_enabled = true
	_env.fog_density = 0.0022
	_env.fog_sky_affect = 0.25
	var we := WorldEnvironment.new()
	we.environment = _env
	add_child(we)
	_update_sky()

func _update_sky() -> void:
	var angle := (time_of_day - 0.25) * TAU
	var elevation := sin(angle)
	var day := smoothstep(-0.08, 0.25, elevation)
	var dusk := 1.0 - smoothstep(0.0, 0.4, absf(elevation))
	var up := elevation > -0.05
	# de noche la misma luz hace de luna
	var dir := Vector3(cos(angle), absf(elevation) + 0.12, 0.45).normalized()
	_sun.look_at_from_position(Vector3.ZERO, -dir, Vector3.UP)
	_sun.light_color = Color(1.0, 0.95, 0.85).lerp(Color(1.0, 0.55, 0.25), dusk) if up else Color(0.45, 0.6, 1.0)
	_sun.light_energy = lerpf(0.25, 1.5, day)
	_sky.sky_top_color = Color(0.015, 0.025, 0.07).lerp(Color(0.18, 0.42, 0.75), day)
	var horizon := Color(0.05, 0.08, 0.15).lerp(Color(0.62, 0.76, 0.8), day).lerp(Color(0.95, 0.5, 0.25), dusk * 0.7)
	_sky.sky_horizon_color = horizon
	_sky.ground_horizon_color = horizon
	_sky.ground_bottom_color = horizon.darkened(0.6)
	_env.fog_light_color = horizon
	_env.ambient_light_energy = lerpf(1.6, 1.0, day)

func _apply_quality() -> void:
	_env.ssao_enabled = _high
	_env.ssil_enabled = false
	_env.volumetric_fog_enabled = _high
	_env.volumetric_fog_density = 0.006
	_env.volumetric_fog_length = 90.0
	get_viewport().msaa_3d = Viewport.MSAA_2X if _high else Viewport.MSAA_DISABLED
	_sun.directional_shadow_max_distance = 160.0 if _high else 80.0
	for n in get_tree().get_nodes_in_group("detalle"):
		n.visible = true if _high else n.visibility_range_end > 80.0

func _toggle_quality() -> void:
	_high = not _high
	hud.set_quality_text("Altos" if _high else "Bajos")
	_apply_quality()

func _set_paused(value: bool) -> void:
	get_tree().paused = value
	hud.set_paused(value)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if value else Input.MOUSE_MODE_CAPTURED

func add_animal(kind: String, pos: Vector3) -> Node3D:
	var a: Node3D = load("res://scripts/animal.gd").new()
	a.kind = kind
	a.world = world
	a.player = player
	a.position = pos
	a.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(a)
	animals.append(a)
	return a

func _random_spot(min_h: float, max_h: float, away: float) -> Variant:
	for i in 60:
		var p := Vector3(randf_range(-430, 430), 0, randf_range(-430, 430))
		p.y = world.height_at(p.x, p.z)
		if p.y >= min_h and p.y <= max_h and Vector2(p.x - player.position.x, p.z - player.position.z).length() > away:
			return p
	return null

func _populate(first := false) -> void:
	var wanted := {"venado": 40, "carpincho": 35, "jaguar_mutante": 30, "caiman_mutante": 24}
	for kind in wanted:
		var have := animals.filter(func(a): return a.kind == kind and not a.dead).size()
		var water: bool = kind in ["carpincho", "caiman_mutante"]
		for i in (wanted[kind] - have if first else mini(wanted[kind] - have, 2)):
			var spot = _random_spot(-0.4 if water else 1.0, 2.0 if water else 30.0, 45.0 if first else 110.0)
			if spot != null:
				add_animal(kind, spot)
	if first:
		# algunos cerca del inicio, para verlos enseguida
		for data in [["venado", 14, 14], ["venado", 20, 8], ["carpincho", -18, 22], ["jaguar_mutante", -45, -15]]:
			var p := Vector3(data[1], 0, data[2])
			p.y = world.height_at(p.x, p.z)
			add_animal(data[0], p)

func shoot(from: Vector3, dir: Vector3) -> void:
	var a := Node3D.new()
	Shapes.box(a, Vector3(0.03, 0.03, 0.8), Vector3.ZERO, Color(0.45, 0.3, 0.12))
	Shapes.box(a, Vector3(0.14, 0.02, 0.14), Vector3(0, 0, 0.38), Color(0.9, 0.2, 0.15))
	a.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(a)
	a.position = from
	_arrows.append({"node": a, "vel": dir * 70.0, "life": 4.0, "stuck": false})

func aim_assist(from: Vector3, fwd: Vector3, fallback: Vector3) -> Vector3:
	# si la mira está casi sobre un animal, la flecha va hacia él
	var best := fallback
	var best_dot := 0.9985
	for a in animals:
		if a.dead:
			continue
		var to: Vector3 = a.center() - from
		var d := to.normalized().dot(fwd)
		if d > best_dot and to.length() < 90.0:
			best_dot = d
			best = a.center()
	return best

func melee(from: Vector3, fwd: Vector3) -> void:
	for a in animals:
		if a.dead:
			continue
		var to: Vector3 = a.global_position - from
		to.y = 0
		if to.length() < 1.6 + a.radius() and to.normalized().dot(fwd) > 0.3:
			_damage(a, 34.0)

func _damage(a, amount: float) -> void:
	a.hit(amount)
	if not a.dead:
		return
	if a.kind == "alfa":
		_won = true
		hud.message("¡Venciste al Alfa! La selva respira.\nPuedes seguir explorando.", 10.0)
	elif a.is_mutant():
		var s := Node3D.new()
		Shapes.ball(s, 0.28, Vector3.ZERO, Color(0.3, 1.0, 0.5), Vector3.ONE, 3.0)
		s.process_mode = Node.PROCESS_MODE_PAUSABLE
		add_child(s)
		s.position = a.global_position + Vector3(0, 0.8, 0)
		s.position.y = maxf(s.position.y, 0.4)
		_samples.append(s)
	else:
		player.health = minf(player.health + 30, 100)
		player.arrows += 4
		hud.message("Conseguiste comida (+vida) y plumas para 4 flechas", 3.0)

func flash() -> void:
	hud.flash()

func _on_died() -> void:
	_respawn = 3.0
	hud.message("Caíste en la selva...", 3.0)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause"):
		_set_paused(not get_tree().paused)
	elif event.is_action_pressed("full"):
		var full := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if full else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _process(delta: float) -> void:
	if get_tree().paused:
		return
	time_of_day = fmod(time_of_day + delta / DAY_SECONDS, 1.0)
	_update_sky()
	_update_arrows(delta)
	animals = animals.filter(func(a): return is_instance_valid(a))

	for s in _samples.duplicate():
		s.rotate_y(delta * 2.0)
		if s.position.distance_to(player.position + Vector3(0, 0.9, 0)) < 2.0:
			_samples.erase(s)
			s.queue_free()
			samples_taken += 1
			player.arrows += 6
			if samples_taken == NEEDED:
				var spot = _random_spot(2.0, 25.0, 90.0)
				_alpha = add_animal("alfa", spot if spot != null else world.spawn + Vector3(60, 0, 60))
				hud.message("Algo enorme despertó en la selva: el ALFA", 6.0)
			else:
				hud.message("Muestra recogida (+6 flechas)", 2.5)

	if _respawn > 0.0:
		_respawn -= delta
		if _respawn <= 0.0:
			player.respawn(world.spawn)

	_population -= delta
	if _population <= 0.0:
		_population = 20.0
		_populate()

	var hour := int(time_of_day * 24.0)
	var minute := int(fmod(time_of_day * 24.0, 1.0) * 60.0)
	var extra := "Caza mutantes y recoge lo que sueltan"
	if _won:
		extra = "Selva liberada. Explora a tu gusto."
	elif is_instance_valid(_alpha) and not _alpha.dead:
		var to: Vector3 = _alpha.position - player.position
		var rel := wrapf(atan2(-to.x, -to.z) - player.yaw, -PI, PI)
		var side := "adelante" if absf(rel) < PI / 4 else ("atrás" if absf(rel) > 3 * PI / 4 else ("a la izquierda" if rel > 0 else "a la derecha"))
		extra = "El Alfa está a %d m, %s" % [int(to.length()), side]
	hud.update_status(player, samples_taken, NEEDED, "%s   ·   %02d:%02d" % [extra, hour, minute])

func _update_arrows(delta: float) -> void:
	for arrow in _arrows.duplicate():
		arrow.life -= delta
		var node: Node3D = arrow.node
		if arrow.life <= 0.0:
			_arrows.erase(arrow)
			node.queue_free()
			continue
		if arrow.stuck:
			continue
		arrow.vel.y -= 6.0 * delta
		var from := node.position
		var to: Vector3 = from + arrow.vel * delta
		var hit_animal = null
		for a in animals:
			if not a.dead and Geometry3D.get_closest_point_to_segment(a.center(), from, to).distance_to(a.center()) < a.radius():
				hit_animal = a
				break
		if hit_animal != null:
			_damage(hit_animal, 45.0)
			arrow.life = 0.0
			continue
		var q := PhysicsRayQueryParameters3D.create(from, to, 0xFFFFFFFF, [player.get_rid()])
		var hit := get_world_3d().direct_space_state.intersect_ray(q)
		if hit:
			node.position = hit.position
			arrow.stuck = true
			continue
		node.position = to
		node.look_at(to + arrow.vel, Vector3.UP)
