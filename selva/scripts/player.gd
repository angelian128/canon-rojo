extends CharacterBody3D
# Explorador en tercera persona: caminar, correr, saltar, nadar, machete y arco.

signal changed
signal died

var world
var game
var health := 100.0
var stamina := 100.0
var arrows := 24
var weapon := 1  # 0 machete, 1 arco
var swimming := false
var yaw := 0.0
var pitch := -0.18
var cam: Camera3D
var model: Node3D

var _arm: SpringArm3D
var _pivot: Node3D
var _legs := []
var _arms := []
var _machete: Node3D
var _bow: Node3D
var _walk := 0.0
var _cooldown := 0.0
var _swing := 0.0
var _hurt_time := 0.0

func _ready() -> void:
	floor_max_angle = deg_to_rad(52)
	floor_snap_length = 0.5
	var cs := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.35
	cap.height = 1.75
	cs.shape = cap
	cs.position.y = 0.875
	add_child(cs)
	_build_model()
	_pivot = Node3D.new()
	_pivot.top_level = true
	add_child(_pivot)
	_arm = SpringArm3D.new()
	_arm.spring_length = 4.6
	var sph := SphereShape3D.new()
	sph.radius = 0.25
	_arm.shape = sph
	_arm.add_excluded_object(get_rid())
	_pivot.add_child(_arm)
	cam = Camera3D.new()
	cam.fov = 70
	cam.far = 1400
	_arm.add_child(cam)
	cam.make_current()

func _build_model() -> void:
	model = Node3D.new()
	add_child(model)
	var skin := Color(0.68, 0.46, 0.31)
	var shirt := Color(0.62, 0.34, 0.12)
	var pants := Color(0.22, 0.2, 0.14)
	Shapes.capsule(model, 0.25, 0.75, Vector3(0, 1.17, 0), shirt)
	Shapes.ball(model, 0.17, Vector3(0, 1.69, 0), skin)
	Shapes.ball(model, 0.18, Vector3(0, 1.75, 0.02), Color(0.1, 0.07, 0.04), Vector3(1, 0.75, 1))
	Shapes.box(model, Vector3(0.36, 0.42, 0.18), Vector3(0, 1.22, 0.3), Color(0.2, 0.26, 0.15))
	for sx in [-1, 1]:
		var leg := Shapes.pivot(model, Vector3(0.14 * sx, 0.86, 0))
		Shapes.capsule(leg, 0.11, 0.8, Vector3(0, -0.38, 0), pants)
		Shapes.box(leg, Vector3(0.18, 0.14, 0.3), Vector3(0, -0.8, -0.05), Color(0.16, 0.1, 0.06))
		_legs.append(leg)
		var arm := Shapes.pivot(model, Vector3(0.33 * sx, 1.42, 0))
		Shapes.capsule(arm, 0.085, 0.66, Vector3(0, -0.28, 0), skin)
		_arms.append(arm)
	_machete = Shapes.pivot(_arms[1], Vector3(0, -0.6, 0))
	Shapes.box(_machete, Vector3(0.03, 0.09, 0.7), Vector3(0, 0, -0.38), Color(0.75, 0.78, 0.8))
	Shapes.box(_machete, Vector3(0.05, 0.07, 0.16), Vector3(0, 0, 0.05), Color(0.2, 0.12, 0.05))
	_bow = Shapes.pivot(_arms[0], Vector3(0, -0.6, 0))
	for sy in [-1, 1]:
		Shapes.box(_bow, Vector3(0.05, 0.05, 0.62), Vector3(0, 0.0, 0.29 * sy), Color(0.35, 0.2, 0.08), Vector3(0.25 * sy, 0, 0))
	_update_weapon()

func _update_weapon() -> void:
	_machete.visible = weapon == 0
	_bow.visible = weapon == 1

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		yaw -= event.relative.x * 0.0025
		pitch = clampf(pitch - event.relative.y * 0.0022, -1.2, 0.7)

func _physics_process(delta: float) -> void:
	var look := Input.get_vector("look_left", "look_right", "look_up", "look_down")
	yaw -= look.x * 2.6 * delta
	pitch = clampf(pitch - look.y * 1.9 * delta, -1.2, 0.7)
	var input := Input.get_vector("left", "right", "forward", "back")
	var aiming := Input.is_action_pressed("aim") and weapon == 1
	var dir := Basis(Vector3.UP, yaw) * Vector3(input.x, 0, input.y)
	swimming = global_position.y < -0.85
	var running := Input.is_action_pressed("run") and stamina > 1.0 and dir.length() > 0.1 and not aiming
	var speed := 8.5 if running else 4.6
	if swimming:
		speed = 4.2 if running else 2.8
	if aiming:
		speed = 2.4
	stamina = clampf(stamina + (-14.0 if running else 20.0) * delta, 0, 100)
	var accel := 12.0 if (is_on_floor() or swimming) else 2.5
	velocity.x = lerpf(velocity.x, dir.x * speed, minf(accel * delta, 1))
	velocity.z = lerpf(velocity.z, dir.z * speed, minf(accel * delta, 1))
	if swimming:
		velocity.y = lerpf(velocity.y, (-1.15 - global_position.y) * 3.0, minf(5 * delta, 1))
		if Input.is_action_just_pressed("jump"):
			velocity.y = 4.5
	elif not is_on_floor():
		velocity.y -= 19.0 * delta
	elif Input.is_action_just_pressed("jump"):
		velocity.y = 7.2
	move_and_slide()
	var ground: float = world.height_at(global_position.x, global_position.z)
	if global_position.y < ground - 1.0:
		global_position.y = ground + 0.1
		velocity.y = 0

	var flat := Vector2(velocity.x, velocity.z).length()
	if aiming or _swing > 0.0 or _cooldown > 0.2:
		model.rotation.y = lerp_angle(model.rotation.y, yaw, minf(18 * delta, 1))
	elif dir.length() > 0.1:
		model.rotation.y = lerp_angle(model.rotation.y, atan2(-dir.x, -dir.z), minf(12 * delta, 1))
	_animate(delta, flat, aiming)

	_cooldown -= delta
	if Input.is_action_just_pressed("machete"):
		weapon = 0
		_update_weapon()
		changed.emit()
	if Input.is_action_just_pressed("bow"):
		weapon = 1
		_update_weapon()
		changed.emit()
	if Input.is_action_just_pressed("switch"):
		weapon = 1 - weapon
		_update_weapon()
		changed.emit()
	if Input.is_action_pressed("attack") and _cooldown <= 0 and not swimming and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		_attack()

	_hurt_time -= delta
	if _hurt_time < -6.0 and health < 100:
		health = minf(health + 3.0 * delta, 100)

	var side := 0.85 if aiming else 0.45
	var target := global_position + Vector3(0, 1.65, 0) + Basis(Vector3.UP, yaw) * Vector3(side, 0, 0)
	target.y = maxf(target.y, 0.7)
	_pivot.global_position = target
	_pivot.rotation = Vector3(pitch, yaw, 0)
	_arm.spring_length = lerpf(_arm.spring_length, 2.2 if aiming else 4.6, minf(10 * delta, 1))
	cam.fov = lerpf(cam.fov, 52.0 if aiming else (76.0 if running else 70.0), minf(8 * delta, 1))

func _animate(delta: float, flat: float, aiming: bool) -> void:
	_walk += delta * flat * 1.7
	var amp := clampf(flat / 6.0, 0, 1)
	var s := sin(_walk) * amp
	_legs[0].rotation.x = s * 0.9
	_legs[1].rotation.x = -s * 0.9
	_arms[0].rotation.x = -s * 0.7
	_arms[1].rotation.x = s * 0.7
	_swing -= delta
	if aiming or (weapon == 1 and _cooldown > 0.2):
		_arms[0].rotation.x = PI / 2 + pitch
		_arms[1].rotation.x = PI / 2 + pitch - 0.3
	elif _swing > 0.0:
		_arms[1].rotation.x = lerpf(0.2, 2.6, _swing / 0.35)
	model.position.y = absf(cos(_walk)) * 0.06 * amp
	model.rotation.x = -1.1 if swimming and flat > 0.5 else 0.0

func _attack() -> void:
	if weapon == 0:
		_cooldown = 0.45
		_swing = 0.35
		game.melee(global_position, Basis(Vector3.UP, yaw) * Vector3.FORWARD)
	elif arrows > 0:
		_cooldown = 0.55
		arrows -= 1
		var from := cam.global_position
		var fwd := -cam.global_transform.basis.z
		var query := PhysicsRayQueryParameters3D.create(from, from + fwd * 150.0, 0xFFFFFFFF, [get_rid()])
		var hit := get_world_3d().direct_space_state.intersect_ray(query)
		var aim: Vector3 = hit.position if hit else from + fwd * 150.0
		var target: Vector3 = game.aim_assist(from, fwd, aim)
		var start := global_position + Vector3(0, 1.45, 0)
		game.shoot(start, (target - start).normalized())
		changed.emit()

func hurt(amount: float) -> void:
	if health <= 0:
		return
	health -= amount
	_hurt_time = 0.0
	game.flash()
	if health <= 0:
		died.emit()

func respawn(pos: Vector3) -> void:
	global_position = pos
	velocity = Vector3.ZERO
	health = 100
	stamina = 100
	arrows = maxi(arrows, 24)
	changed.emit()
