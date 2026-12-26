extends Node3D
# Animales normales (huyen) y mutantes (persiguen y atacan).

const KINDS := {
	"venado": {"health": 40.0, "speed": 8.0, "damage": 0.0, "water": false},
	"carpincho": {"health": 30.0, "speed": 5.0, "damage": 0.0, "water": false},
	"jaguar_mutante": {"health": 90.0, "speed": 7.2, "damage": 16.0, "water": false},
	"caiman_mutante": {"health": 130.0, "speed": 4.2, "damage": 24.0, "water": true},
	"alfa": {"health": 500.0, "speed": 7.8, "damage": 34.0, "water": false},
}

var kind := "venado"
var world
var player
var health := 40.0
var dead := false
var home := Vector3.ZERO

var _data: Dictionary
var _legs := []
var _body: Node3D
var _goal := Vector3.ZERO
var _think := 0.0
var _walk := 0.0
var _bite := 0.0
var _scared := 0.0
var _dead_time := 0.0

func _ready() -> void:
	_data = KINDS[kind]
	health = _data.health
	home = position
	_goal = position
	_body = Node3D.new()
	add_child(_body)
	match kind:
		"venado":
			_quadruped(Color(0.55, 0.33, 0.14), 0.95, 1.2, 0.3, 0.85)
			for sx in [-1, 1]:
				Shapes.box(_body, Vector3(0.04, 0.45, 0.04), Vector3(0.12 * sx, 1.95, -0.8), Color(0.8, 0.72, 0.55), Vector3(0, 0, -0.45 * sx))
				Shapes.box(_body, Vector3(0.04, 0.22, 0.04), Vector3(0.26 * sx, 2.0, -0.8), Color(0.8, 0.72, 0.55), Vector3(0, 0, 0.5 * sx))
		"carpincho":
			_quadruped(Color(0.36, 0.23, 0.12), 0.42, 0.85, 0.32, 0.15)
		"jaguar_mutante":
			_quadruped(Color(0.75, 0.5, 0.12), 0.75, 1.3, 0.34, 0.25)
			_mutations(Color(0.3, 1.0, 0.45), 1.05)
		"caiman_mutante":
			_caiman()
			_mutations(Color(0.8, 0.3, 1.0), 0.55)
		"alfa":
			_quadruped(Color(0.14, 0.09, 0.14), 0.75, 1.3, 0.38, 0.3)
			_mutations(Color(1.0, 0.2, 0.15), 1.1)
			scale = Vector3.ONE * 2.2

func _quadruped(col: Color, leg: float, length: float, radius: float, neck: float) -> void:
	var y := leg + radius * 0.6
	Shapes.capsule(_body, radius, length + radius, Vector3(0, y, 0), col, Vector3(PI / 2, 0, 0))
	var head := Vector3(0, y + neck * 0.75 + 0.15, -length * 0.62 - 0.1)
	Shapes.capsule(_body, radius * 0.45, neck + 0.4, (head + Vector3(0, y, -length * 0.4)) / 2, col, Vector3(-0.75, 0, 0))
	Shapes.ball(_body, radius * 0.7, head, col)
	Shapes.box(_body, Vector3(radius * 0.6, radius * 0.5, radius * 0.8), head + Vector3(0, -0.05, -radius * 0.75), col.darkened(0.35))
	var eye := Color(0.05, 0.05, 0.05)
	for sx in [-1, 1]:
		Shapes.ball(_body, 0.045, head + Vector3(radius * 0.45 * sx, 0.07, -radius * 0.5), eye)
		Shapes.box(_body, Vector3(0.09, 0.18, 0.05), head + Vector3(radius * 0.45 * sx, radius * 0.7, 0), col.darkened(0.2))
	Shapes.capsule(_body, 0.06, length * 0.7, Vector3(0, y + 0.05, length * 0.75), col, Vector3(1.0, 0, 0))
	for sz in [-1, 1]:
		for sx in [-1, 1]:
			var p := Shapes.pivot(_body, Vector3(radius * 0.7 * sx, leg, length * 0.38 * sz))
			Shapes.capsule(p, radius * 0.27, leg + 0.1, Vector3(0, -leg / 2, 0), col.darkened(0.15))
			_legs.append(p)

func _caiman() -> void:
	var col := Color(0.12, 0.22, 0.09)
	Shapes.capsule(_body, 0.38, 2.0, Vector3(0, 0.45, 0), col, Vector3(PI / 2, 0, 0))
	Shapes.box(_body, Vector3(0.42, 0.18, 1.0), Vector3(0, 0.52, -1.35), col)
	Shapes.box(_body, Vector3(0.36, 0.1, 0.9), Vector3(0, 0.33, -1.3), Color(0.5, 0.45, 0.25), Vector3(-0.12, 0, 0))
	for i in 5:
		Shapes.box(_body, Vector3(0.4 - i * 0.07, 0.3 - i * 0.04, 0.34), Vector3(0, 0.4 - i * 0.04, 1.1 + i * 0.3), col.darkened(0.1))
	for sx in [-1, 1]:
		Shapes.ball(_body, 0.08, Vector3(0.17 * sx, 0.66, -1.0), Color(1.0, 0.8, 0.0), Vector3.ONE, 1.5)
		for sz in [-1, 1]:
			var p := Shapes.pivot(_body, Vector3(0.36 * sx, 0.38, 0.6 * sz))
			Shapes.capsule(p, 0.11, 0.5, Vector3(0.14 * sx, -0.18, 0), col, Vector3(0, 0, 0.7 * sx))
			_legs.append(p)

func _mutations(col: Color, y: float) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(kind)
	for i in 6:
		var spike := PrismMesh.new()
		spike.size = Vector3(0.14, rng.randf_range(0.3, 0.6), 0.14)
		Shapes.part(_body, spike, Vector3(rng.randf_range(-0.15, 0.15), y + 0.25, -0.55 + i * 0.22), col, Vector3(rng.randf_range(-0.3, 0.3), 0, rng.randf_range(-0.5, 0.5)), 2.0)
	for i in 4:
		Shapes.ball(_body, rng.randf_range(0.09, 0.17), Vector3(rng.randf_range(-0.3, 0.3), y - rng.randf_range(0.0, 0.3), rng.randf_range(-0.5, 0.5)), col, Vector3.ONE, 1.2)

func is_mutant() -> bool:
	return _data.damage > 0.0

func center() -> Vector3:
	return global_position + Vector3(0, (0.45 if kind == "caiman_mutante" else 0.95) * scale.y, 0)

func radius() -> float:
	return 0.85 * scale.y

func hit(amount: float) -> void:
	if dead:
		return
	health -= amount
	_scared = 12.0
	if health <= 0:
		dead = true
		for l in _legs:
			l.rotation.x = 0

func _process(delta: float) -> void:
	if dead:
		_dead_time += delta
		_body.rotation.z = lerpf(_body.rotation.z, PI / 2, minf(6 * delta, 1))
		if _dead_time > 8.0:
			queue_free()
		return
	var to_player: Vector3 = player.global_position - global_position
	var dist := Vector2(to_player.x, to_player.z).length()
	if dist > 180.0:
		visible = false
		return
	visible = true
	_think -= delta
	_bite -= delta
	_scared -= delta
	var speed: float = _data.speed * 0.3
	var reach := 1.4 * scale.x + 0.3
	var hunting := false
	if is_mutant():
		var sight := 14.0 if _data.water else 26.0
		if kind == "alfa":
			sight = 80.0
		# en el agua sólo te persiguen los caimanes
		if (dist < sight or _scared > 0.0) and (_data.water or not player.swimming) and player.health > 0:
			hunting = true
			_goal = player.global_position
			speed = _data.speed
			if dist < reach and absf(to_player.y) < 2.5 and _bite <= 0.0:
				_bite = 1.3
				player.hurt(_data.damage)
	elif dist < 14.0 or _scared > 0.0:
		_goal = global_position - Vector3(to_player.x, 0, to_player.z).normalized() * 12.0
		speed = _data.speed
	if not hunting and speed < _data.speed and _think <= 0.0:
		_think = randf_range(3.0, 8.0)
		_goal = home + Vector3(randf_range(-20, 20), 0, randf_range(-20, 20))

	var move := Vector3(_goal.x - position.x, 0, _goal.z - position.z)
	var moving := move.length() > (reach * 0.8 if hunting else 0.6)
	if moving:
		var step := move.normalized() * speed * delta
		var next_h: float = world.height_at(position.x + step.x, position.z + step.z)
		var allowed := next_h < 2.5 and next_h > -4.0 if _data.water and not hunting else next_h > (-4.0 if _data.water else -0.5)
		if allowed and next_h < 45.0:
			position.x += step.x
			position.z += step.z
		else:
			_think = 0.0
	if move.length() > 0.3:
		rotation.y = lerp_angle(rotation.y, atan2(-move.x, -move.z), minf(8 * delta, 1))
	var ground: float = world.height_at(position.x, position.z)
	position.y = maxf(ground, -0.45) if _data.water else maxf(ground, -0.9)
	_walk += delta * (speed * 2.2 if moving else 0.0)
	var s := sin(_walk) * (0.7 if moving else 0.0)
	for i in _legs.size():
		_legs[i].rotation.x = s if i in [0, 3] else -s
	_body.position.z = -sin(_bite / 1.3 * PI) * 0.4 if _bite > 0.9 else 0.0
