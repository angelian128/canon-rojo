class_name Plants
# Modelos de la vegetación, generados con código.

static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, col: Color, wa := 0.0, wb := 0.0, wc := 0.0) -> void:
	var n := (c - a).cross(b - a).normalized()
	for v in [[a, wa], [b, wb], [c, wc]]:
		st.set_color(col)
		st.set_normal(n)
		st.set_uv(Vector2(v[1], 0))
		st.add_vertex(v[0])

static func _tube(st: SurfaceTool, a: Vector3, b: Vector3, ra: float, rb: float, col: Color, sides := 6) -> void:
	for i in sides:
		var t0 := TAU * i / sides
		var t1 := TAU * (i + 1) / sides
		var d0 := Vector3(cos(t0), 0, sin(t0))
		var d1 := Vector3(cos(t1), 0, sin(t1))
		_tri(st, a + d0 * ra, b + d0 * rb, a + d1 * ra, col)
		_tri(st, a + d1 * ra, b + d0 * rb, b + d1 * rb, col)

static func _frond(st: SurfaceTool, base: Vector3, yaw: float, length: float, width: float, lift: float, col: Color, sway: float) -> void:
	var dir := Vector3(cos(yaw), 0, sin(yaw))
	var side := Vector3(-dir.z, 0, dir.x)
	var prev := base
	var pw := width * 0.2
	for i in range(1, 6):
		var t := i / 5.0
		var p := base + dir * length * t + Vector3.UP * (lift * t * 2.0 - lift * 2.2 * t * t)
		var w := width * sin(PI * minf(t, 0.95)) * (1.0 if i % 2 == 1 else 0.8)
		var shade := col.lightened(0.12 * t)
		var s0 := sway * (t - 0.2)
		var s1 := sway * t
		_tri(st, prev - side * pw, p - side * w, prev, shade, s0, s1, s0)
		_tri(st, prev, p - side * w, p, shade, s0, s1, s1)
		_tri(st, prev, p, prev + side * pw, shade, s0, s1, s0)
		_tri(st, prev + side * pw, p, p + side * w, shade, s0, s1, s1)
		prev = p
		pw = w

static func _leaf_cloud(st: SurfaceTool, center: Vector3, r: float, count: int, rng: RandomNumberGenerator, col: Color) -> void:
	for i in count:
		var d := Vector3(rng.randfn(), rng.randfn() * 0.6, rng.randfn()).normalized()
		var p := center + d * r * rng.randf_range(0.55, 1.0)
		var u := d.cross(Vector3.UP).normalized() * rng.randf_range(0.35, 0.65)
		var v := d.cross(u).normalized() * rng.randf_range(0.5, 0.9)
		var c := col.lightened(rng.randf_range(0.0, 0.18)).darkened(clampf(-d.y, 0.0, 0.4))
		_tri(st, p - u, p + v, p + u, c, 0.6, 1.0, 0.6)
		_tri(st, p - u, p + u, p - v, c, 0.6, 0.6, 0.3)

static func _finish(st: SurfaceTool, mat: Material) -> ArrayMesh:
	var mesh := st.commit()
	mesh.surface_set_material(0, mat)
	return mesh

static func _begin() -> SurfaceTool:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	return st

static func tree(mat: Material, seed_value: int) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var st := _begin()
	var bark := Color(0.23, 0.16, 0.09)
	var h := rng.randf_range(9.0, 13.0)
	var top := Vector3(rng.randf_range(-0.6, 0.6), h, rng.randf_range(-0.6, 0.6))
	_tube(st, Vector3(0, -0.5, 0), top, 0.42, 0.18, bark, 8)
	for i in 5:
		var yaw := TAU * i / 5.0
		_tube(st, Vector3(cos(yaw) * 0.9, -0.4, sin(yaw) * 0.9), Vector3(0, 1.4, 0), 0.08, 0.2, bark, 5)
	var green := Color(0.07, 0.24, 0.06)
	_leaf_cloud(st, top + Vector3.UP * 0.6, 3.2, 170, rng, green)
	for i in 3:
		var yaw := TAU * i / 3.0 + rng.randf()
		var tip := Vector3(cos(yaw) * 3.0, h * rng.randf_range(0.7, 0.95), sin(yaw) * 3.0)
		_tube(st, top * 0.65, tip, 0.16, 0.06, bark)
		_leaf_cloud(st, tip, 1.9, 80, rng, green.lightened(0.05))
	return _finish(st, mat)

static func palm(mat: Material, seed_value: int) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var st := _begin()
	var p := Vector3(0, -0.4, 0)
	var lean := Vector3(rng.randf_range(-0.35, 0.35), 0, rng.randf_range(-0.35, 0.35))
	for i in 7:
		var q := p + Vector3.UP * 1.1 + lean * (i / 6.0)
		_tube(st, p, q, 0.26 - i * 0.018, 0.22 - i * 0.018, Color(0.34, 0.25, 0.13))
		p = q
	for i in 10:
		_frond(st, p, TAU * i / 10.0 + rng.randf() * 0.4, rng.randf_range(3.4, 4.4), 0.7, rng.randf_range(0.8, 1.7), Color(0.13, 0.35, 0.07), 1.4)
	return _finish(st, mat)

static func fern(mat: Material) -> ArrayMesh:
	var st := _begin()
	for i in 9:
		_frond(st, Vector3(0, 0.05, 0), TAU * i / 9.0, 1.1 + (i % 3) * 0.3, 0.24, 0.8, Color(0.10, 0.33, 0.07), 0.5)
	return _finish(st, mat)

static func grass(mat: Material) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	var st := _begin()
	for i in 24:
		var p := Vector3(rng.randf_range(-0.9, 0.9), 0, rng.randf_range(-0.9, 0.9))
		var side := Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)).normalized() * 0.04
		var tip := p + Vector3(rng.randf_range(-0.2, 0.2), rng.randf_range(0.3, 0.75), rng.randf_range(-0.2, 0.2))
		_tri(st, p - side, tip, p + side, Color(0.17, 0.37, 0.08), 0.0, 0.5, 0.0)
	return _finish(st, mat)

static func rock() -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	var st := _begin()
	var t := (1.0 + sqrt(5.0)) / 2.0
	var v := [Vector3(-1, t, 0), Vector3(1, t, 0), Vector3(-1, -t, 0), Vector3(1, -t, 0), Vector3(0, -1, t), Vector3(0, 1, t),
		Vector3(0, -1, -t), Vector3(0, 1, -t), Vector3(t, 0, -1), Vector3(t, 0, 1), Vector3(-t, 0, -1), Vector3(-t, 0, 1)]
	for i in v.size():
		v[i] = v[i].normalized() * rng.randf_range(0.7, 1.3) * Vector3(1.2, 0.75, 1.0)
	for f in [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]:
		_tri(st, v[f[0]], v[f[2]], v[f[1]], Color(0.28, 0.29, 0.26))
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.roughness = 0.95
	return _finish(st, m)
