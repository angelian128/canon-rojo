extends Node3D
# El mapa: terreno, ríos, lagos y selva. El agua está a la altura 0.

const SIZE := 1024.0
const STEP := 2.0
const N := 513
const CHUNK := 32  # celdas por lado

var heights := PackedFloat32Array()
var lakes := [Vector3(-190, -140, 85), Vector3(230, 170, 110), Vector3(120, -290, 60), Vector3(-300, 250, 70)]
var spawn := Vector3.ZERO
var _noise := FastNoiseLite.new()
var _detail := FastNoiseLite.new()

func build() -> void:
	_noise.seed = 2027
	_noise.frequency = 0.0042
	_noise.fractal_octaves = 4
	_detail.seed = 77
	_detail.frequency = 0.03
	heights.resize(N * N)
	for j in N:
		for i in N:
			heights[j * N + i] = _raw_height(i * STEP - SIZE / 2, j * STEP - SIZE / 2)
	_build_terrain()
	_build_water()
	_build_plants()
	spawn = Vector3(0, height_at(0, 40) + 1.0, 40)

func river_distance(x: float, z: float) -> float:
	var r1 := absf(x - (sin(z * 0.011) * 90.0 + sin(z * 0.027) * 30.0 + 60.0))
	var r2 := absf(z - (sin(x * 0.009 + 1.7) * 110.0 - 40.0 + sin(x * 0.031) * 18.0))
	return minf(r1, r2)

func _raw_height(x: float, z: float) -> float:
	var h := 7.0 + _noise.get_noise_2d(x, z) * 18.0 + _detail.get_noise_2d(x, z) * 1.2
	h = maxf(h, 1.2)
	# montañas en los bordes, que cierran el mapa
	var edge := maxf(absf(x), absf(z)) / (SIZE / 2)
	h += smoothstep(0.78, 1.0, edge) * (55.0 + _noise.get_noise_2d(x * 3, z * 3) * 25.0)
	# ríos
	var d := river_distance(x, z)
	h = lerpf(-2.6, h, smoothstep(5.0, 34.0, d))
	# lagos
	for l in lakes:
		var ld := Vector2(x - l.x, z - l.y).length() + _detail.get_noise_2d(x, z) * 14.0
		h = lerpf(-5.5, h, smoothstep(l.z * 0.55, l.z * 1.25, ld))
	return h

func height_at(x: float, z: float) -> float:
	var fx := clampf((x + SIZE / 2) / STEP, 0.0, N - 1.001)
	var fz := clampf((z + SIZE / 2) / STEP, 0.0, N - 1.001)
	var i := int(fx)
	var j := int(fz)
	var u := fx - i
	var v := fz - j
	var a := heights[j * N + i]
	var b := heights[j * N + i + 1]
	var c := heights[(j + 1) * N + i]
	var d := heights[(j + 1) * N + i + 1]
	# mismos triángulos que la malla
	if u + v <= 1.0:
		return a + (b - a) * u + (c - a) * v
	return d + (c - d) * (1.0 - u) + (b - d) * (1.0 - v)

func _vertex(i: int, j: int) -> Vector3:
	return Vector3(i * STEP - SIZE / 2, heights[j * N + i], j * STEP - SIZE / 2)

func _normal(i: int, j: int) -> Vector3:
	var hl := heights[j * N + maxi(i - 1, 0)]
	var hr := heights[j * N + mini(i + 1, N - 1)]
	var hd := heights[maxi(j - 1, 0) * N + i]
	var hu := heights[mini(j + 1, N - 1) * N + i]
	return Vector3(hl - hr, 2.0 * STEP, hd - hu).normalized()

func _color(i: int, j: int) -> Color:
	var h := heights[j * N + i]
	var n := _normal(i, j)
	var x := i * STEP - SIZE / 2
	var z := j * STEP - SIZE / 2
	var col := Color(0.09, 0.22, 0.05).lerp(Color(0.19, 0.29, 0.07), clampf(_detail.get_noise_2d(x * 0.6, z * 0.6) + 0.5, 0, 1))
	col = col.lerp(Color(0.24, 0.17, 0.09), smoothstep(0.1, 0.45, _noise.get_noise_2d(x * 4 + 300, z * 4)))
	col = col.lerp(Color(0.55, 0.45, 0.26), 1.0 - smoothstep(0.3, 1.6, h))
	col = col.lerp(Color(0.13, 0.12, 0.08), 1.0 - smoothstep(-2.5, -0.2, h))
	col = col.lerp(Color(0.27, 0.27, 0.24), smoothstep(0.22, 0.42, 1.0 - n.y))
	col = col.lerp(Color(0.33, 0.34, 0.31), smoothstep(38.0, 55.0, h))
	return col.srgb_to_linear()

func _build_terrain() -> void:
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/terrain.gdshader")
	var tex := NoiseTexture2D.new()
	tex.seamless = true
	tex.generate_mipmaps = true
	var tn := FastNoiseLite.new()
	tn.frequency = 0.03
	tex.noise = tn
	mat.set_shader_parameter("detail", tex)
	var count := (N - 1) / CHUNK
	for cz in count:
		for cx in count:
			var verts := PackedVector3Array()
			var norms := PackedVector3Array()
			var cols := PackedColorArray()
			var idx := PackedInt32Array()
			for j in CHUNK + 1:
				for i in CHUNK + 1:
					var gi := cx * CHUNK + i
					var gj := cz * CHUNK + j
					verts.append(_vertex(gi, gj))
					norms.append(_normal(gi, gj))
					cols.append(_color(gi, gj))
			for j in CHUNK:
				for i in CHUNK:
					var a := j * (CHUNK + 1) + i
					var b := a + 1
					var c := a + CHUNK + 1
					var d := c + 1
					idx.append_array([a, b, c, b, d, c])
			var arr := []
			arr.resize(Mesh.ARRAY_MAX)
			arr[Mesh.ARRAY_VERTEX] = verts
			arr[Mesh.ARRAY_NORMAL] = norms
			arr[Mesh.ARRAY_COLOR] = cols
			arr[Mesh.ARRAY_INDEX] = idx
			var mesh := ArrayMesh.new()
			mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
			var mi := MeshInstance3D.new()
			mi.mesh = mesh
			mi.material_override = mat
			add_child(mi)
	var body := StaticBody3D.new()
	var shape := HeightMapShape3D.new()
	shape.map_width = N
	shape.map_depth = N
	var scaled := PackedFloat32Array()
	scaled.resize(N * N)
	for k in N * N:
		scaled[k] = heights[k] / STEP
	shape.map_data = scaled
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.scale = Vector3.ONE * STEP
	body.add_child(cs)
	add_child(body)

func _build_water() -> void:
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/water.gdshader")
	var tex := NoiseTexture2D.new()
	tex.seamless = true
	tex.as_normal_map = true
	tex.bump_strength = 4.0
	tex.generate_mipmaps = true
	var tn := FastNoiseLite.new()
	tn.frequency = 0.02
	tex.noise = tn
	mat.set_shader_parameter("waves", tex)
	var plane := PlaneMesh.new()
	plane.size = Vector2(SIZE, SIZE)
	var mi := MeshInstance3D.new()
	mi.mesh = plane
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _build_plants() -> void:
	var leaf := ShaderMaterial.new()
	leaf.shader = load("res://shaders/leaves.gdshader")
	# tipo: [malla, cuántas, altura mínima, máxima, visible hasta, sombra, radio de choque]
	var kinds := [
		[Plants.tree(leaf, 1), 2600, 1.4, 40.0, 420.0, true, 0.5],
		[Plants.tree(leaf, 2), 2600, 1.4, 40.0, 420.0, true, 0.5],
		[Plants.palm(leaf, 3), 1500, 0.4, 9.0, 340.0, true, 0.3],
		[Plants.fern(leaf), 16000, 0.3, 30.0, 110.0, false, 0.0],
		[Plants.grass(leaf), 45000, 0.4, 30.0, 70.0, false, 0.0],
		[Plants.rock(), 1400, -1.5, 60.0, 250.0, true, 0.9],
	]
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	var cell := 64.0
	var body := StaticBody3D.new()
	add_child(body)
	for kind in kinds:
		var buckets := {}
		var placed := 0
		var tries := 0
		while placed < kind[1] and tries < kind[1] * 4:
			tries += 1
			var x := rng.randf_range(-470, 470)
			var z := rng.randf_range(-470, 470)
			var h := height_at(x, z)
			if h < kind[2] or h > kind[3] or Vector2(x, z - 40).length() < 9.0:
				continue
			placed += 1
			var s := rng.randf_range(0.7, 1.35)
			var key := Vector2i(floori(x / cell), floori(z / cell))
			if not buckets.has(key):
				buckets[key] = []
			var center := Vector3((key.x + 0.5) * cell, 0, (key.y + 0.5) * cell)
			var basis := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * s)
			buckets[key].append(Transform3D(basis, Vector3(x, h, z) - center))
			if kind[6] > 0.0:
				var cs := CollisionShape3D.new()
				var cyl := CylinderShape3D.new()
				cyl.radius = kind[6] * s
				cyl.height = 4.0 if kind[6] < 0.8 else 1.4 * s
				cs.shape = cyl
				cs.position = Vector3(x, h + cyl.height / 2 - 0.2, z)
				body.add_child(cs)
		for key in buckets:
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = kind[0]
			mm.instance_count = buckets[key].size()
			for k in buckets[key].size():
				mm.set_instance_transform(k, buckets[key][k])
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.position = Vector3((key.x + 0.5) * cell, 0, (key.y + 0.5) * cell)
			mmi.visibility_range_end = kind[4]
			if not kind[5]:
				mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				mmi.add_to_group("detalle")
			add_child(mmi)
