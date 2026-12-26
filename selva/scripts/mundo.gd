extends Node3D
# El valle: terreno, ríos, lagos y selva. El agua está a la altura 0.

const TAM := 1024.0
const PASO := 2.0
const N := 513
const TROZO := 32
const CELDA := 64.0

var alturas := PackedFloat32Array()
var lagos := [Vector3(-190, -140, 85), Vector3(230, 170, 110), Vector3(120, -290, 60), Vector3(-300, 250, 70)]
var claros := []  # [x, z, radio, altura] zonas planas
var mancha := Vector3(230, 170, 250)
var mat_agua: ShaderMaterial
var mat_pasto: ShaderMaterial
var troncos := {}  # celda -> [Vector3(x, z, radio)]
var ruido_tex: NoiseTexture2D
var sitios := {}

var _n := FastNoiseLite.new()
var _d := FastNoiseLite.new()
var _r := FastNoiseLite.new()
var _plantas := []  # [instancia, total]
var _pasto: MultiMeshInstance3D
var _r_pasto := 0.0
var _cuerpos := []

func _init() -> void:
	_n.seed = 2027
	_n.frequency = 0.0042
	_n.fractal_octaves = 4
	_d.seed = 77
	_d.frequency = 0.03
	_r.seed = 11
	_r.frequency = 0.006
	_r.fractal_type = FastNoiseLite.FRACTAL_RIDGED
	_r.fractal_octaves = 3

func construir_altura() -> void:
	# lugares de la historia
	sitios.bote = _orilla(lagos[2], Vector2(-1, -0.25))
	var tierra: Vector2 = (Vector2(sitios.bote.x, sitios.bote.z) - Vector2(lagos[2].x, lagos[2].y)).normalized()
	var c := Vector2(sitios.bote.x, sitios.bote.z) + tierra * 26.0
	claros.append([c.x, c.y, 11.0, maxf(_alto(c.x, c.y), 2.2)])
	claros.append([230.0, 22.0, 17.0, 3.0])
	claros.append([-20.0, 40.0, 9.0, maxf(_alto(-20, 40), 2.5)])
	claros.append([330.0, 330.0, 26.0, maxf(_alto(330, 330), 3.0)])
	alturas.resize(N * N)
	for j in N:
		for i in N:
			alturas[j * N + i] = _alto(i * PASO - TAM / 2, j * PASO - TAM / 2)
	sitios.campamento = suelo(c.x, c.y)
	sitios.estacion = suelo(230, 22)
	sitios.mirador = suelo(-20, 40)
	sitios.arena = suelo(330, 330)
	sitios.nidos = [seco(345, 45), seco(45, 215), seco(215, 330)]
	sitios.inicio = Vector3(sitios.bote.x, 0, sitios.bote.z) + Vector3(tierra.x, 0, tierra.y) * 5.0
	sitios.inicio.y = altura(sitios.inicio.x, sitios.inicio.z) + 0.3

func construir(avance := Callable()) -> void:
	construir_altura()
	ruido_tex = NoiseTexture2D.new()
	ruido_tex.width = 512
	ruido_tex.height = 512
	ruido_tex.seamless = true
	ruido_tex.generate_mipmaps = true
	var tn := FastNoiseLite.new()
	tn.frequency = 0.012
	tn.fractal_octaves = 5
	ruido_tex.noise = tn
	_terreno()
	_agua()
	if avance.is_valid():
		await avance.call(0.35)
	await _selva(avance)
	_hacer_pasto()
	aplicar_calidad()

func _orilla(l: Vector3, dir: Vector2) -> Vector3:
	dir = dir.normalized()
	for k in 260:
		var p := Vector2(l.x, l.y) + dir * k
		if _alto(p.x, p.y) > 0.35:
			return Vector3(p.x, _alto(p.x, p.y), p.y)
	return Vector3(l.x, 0, l.y)

func seco(x: float, z: float) -> Vector3:
	for k in 240:
		var a := k * 2.4
		var r := sqrt(k) * 5.0
		var p := suelo(x + cos(a) * r, z + sin(a) * r)
		if p.y > 1.6 and p.y < 22.0 and pendiente(p.x, p.z) < 0.3:
			return p
	return suelo(x, z)

func suelo(x: float, z: float) -> Vector3:
	return Vector3(x, altura(x, z), z)

func distancia_rio(x: float, z: float) -> float:
	var r1 := absf(x - (sin(z * 0.011) * 90.0 + sin(z * 0.027) * 30.0 + 60.0))
	var r2 := absf(z - (sin(x * 0.009 + 1.7) * 110.0 - 40.0 + sin(x * 0.031) * 18.0))
	return minf(r1, r2)

func _alto(x: float, z: float) -> float:
	var h := 8.0 + _n.get_noise_2d(x, z) * 19.0 + _d.get_noise_2d(x, z) * 1.1 + _d.get_noise_2d(x * 4.0, z * 4.0) * 0.22
	h = maxf(h, 1.4 + _d.get_noise_2d(x, z) * 0.4)
	# riscos
	h += smoothstep(0.55, 0.85, _r.get_noise_2d(x, z)) * 15.0
	var borde := maxf(absf(x), absf(z)) / (TAM / 2)
	h += smoothstep(0.76, 1.0, borde) * (62.0 + _n.get_noise_2d(x * 3, z * 3) * 34.0 + _r.get_noise_2d(x * 1.6, z * 1.6) * 22.0)
	h = lerpf(-2.6, h, smoothstep(5.0, 38.0, distancia_rio(x, z) + _d.get_noise_2d(x, z) * 5.0))
	for l in lagos:
		var ld := Vector2(x - l.x, z - l.y).length() + _d.get_noise_2d(x, z) * 14.0
		h = lerpf(-5.5, h, smoothstep(l.z * 0.55, l.z * 1.3, ld))
	for c in claros:
		h = lerpf(c[3], h, smoothstep(c[2], c[2] * 2.1, Vector2(x - c[0], z - c[1]).length()))
	return h

func altura(x: float, z: float) -> float:
	var fx := clampf((x + TAM / 2) / PASO, 0.0, N - 1.001)
	var fz := clampf((z + TAM / 2) / PASO, 0.0, N - 1.001)
	var i := int(fx)
	var j := int(fz)
	var u := fx - i
	var v := fz - j
	var a := alturas[j * N + i]
	var b := alturas[j * N + i + 1]
	var c := alturas[(j + 1) * N + i]
	var d := alturas[(j + 1) * N + i + 1]
	if u + v <= 1.0:
		return a + (b - a) * u + (c - a) * v
	return d + (c - d) * (1.0 - u) + (b - d) * (1.0 - v)

func normal(x: float, z: float) -> Vector3:
	return Vector3(altura(x - 1.5, z) - altura(x + 1.5, z), 3.0, altura(x, z - 1.5) - altura(x, z + 1.5)).normalized()

func pendiente(x: float, z: float) -> float:
	return 1.0 - normal(x, z).y

func contaminado(p: Vector3) -> bool:
	return Vector2(p.x - mancha.x, p.z - mancha.y).length() < mancha.z * 0.85

func en_claro(x: float, z: float, extra := 1.0) -> bool:
	for c in claros:
		if Vector2(x - c[0], z - c[1]).length() < c[2] * 1.15 + extra:
			return true
	return false

func empujar(p: Vector3, radio: float) -> Vector3:
	# saca a los animales de los troncos
	for t in troncos.get(Vector2i(floori(p.x / 16.0), floori(p.z / 16.0)), []):
		var d := Vector2(p.x - t.x, p.z - t.y)
		var l := d.length()
		if l < t.z + radio and l > 0.01:
			d *= (t.z + radio) / l
			p.x = t.x + d.x
			p.z = t.y + d.y
	return p

func _nor(i: int, j: int) -> Vector3:
	return Vector3(alturas[j * N + maxi(i - 1, 0)] - alturas[j * N + mini(i + 1, N - 1)], 2.0 * PASO, alturas[maxi(j - 1, 0) * N + i] - alturas[mini(j + 1, N - 1) * N + i]).normalized()

func _terreno() -> void:
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/terreno.gdshader")
	for t in ["hojas", "hojas_n", "pasto", "arena", "arena_n", "barro", "roca", "roca_n"]:
		mat.set_shader_parameter(t, load("res://texturas/%s.webp" % t))
	mat.set_shader_parameter("ruido", ruido_tex)
	var dens := Image.create(N, N, false, Image.FORMAT_L8)
	var norms := PackedVector3Array()
	var cols := PackedColorArray()
	norms.resize(N * N)
	cols.resize(N * N)
	for j in N:
		for i in N:
			var k := j * N + i
			var h := alturas[k]
			var n := _nor(i, j)
			var x := i * PASO - TAM / 2
			var z := j * PASO - TAM / 2
			var arena := 1.0 - smoothstep(0.5, 1.5, h)
			var roca := maxf(smoothstep(0.16, 0.34, 1.0 - n.y), smoothstep(62.0, 85.0, h))
			var barro := smoothstep(0.12, 0.42, _n.get_noise_2d(x * 4 + 300, z * 4))
			for c in claros:
				barro = maxf(barro, 1.0 - smoothstep(c[2] * 0.7, c[2] * 1.15, Vector2(x - c[0], z - c[1]).length()))
			var cont := 1.0 - smoothstep(mancha.z * 0.55, mancha.z * 0.95, Vector2(x - mancha.x, z - mancha.y).length())
			norms[k] = n
			cols[k] = Color(arena, barro, roca, cont)
			dens.set_pixel(i, j, Color.WHITE * (smoothstep(0.7, 1.5, h) * (1.0 - roca) * (1.0 - barro * 0.85)))
	var img := Image.create_from_data(N, N, false, Image.FORMAT_RF, alturas.to_byte_array())
	sitios.tex_alturas = ImageTexture.create_from_image(img)
	sitios.tex_densidad = ImageTexture.create_from_image(dens)
	var cuenta := (N - 1) / TROZO
	var idx := PackedInt32Array()
	for j in TROZO:
		for i in TROZO:
			var a := j * (TROZO + 1) + i
			idx.append_array([a, a + 1, a + TROZO + 1, a + 1, a + TROZO + 2, a + TROZO + 1])
	for cz in cuenta:
		for cx in cuenta:
			var v := PackedVector3Array()
			var nn := PackedVector3Array()
			var cc := PackedColorArray()
			for j in TROZO + 1:
				for i in TROZO + 1:
					var gi: int = cx * TROZO + i
					var gj: int = cz * TROZO + j
					v.append(Vector3(gi * PASO - TAM / 2, alturas[gj * N + gi], gj * PASO - TAM / 2))
					nn.append(norms[gj * N + gi])
					cc.append(cols[gj * N + gi])
			var arr := []
			arr.resize(Mesh.ARRAY_MAX)
			arr[Mesh.ARRAY_VERTEX] = v
			arr[Mesh.ARRAY_NORMAL] = nn
			arr[Mesh.ARRAY_COLOR] = cc
			arr[Mesh.ARRAY_INDEX] = idx
			var m := ArrayMesh.new()
			m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
			var mi := MeshInstance3D.new()
			mi.mesh = m
			mi.material_override = mat
			add_child(mi)
	var cuerpo := StaticBody3D.new()
	var f := HeightMapShape3D.new()
	f.map_width = N
	f.map_depth = N
	var esc := PackedFloat32Array()
	esc.resize(N * N)
	for k in N * N:
		esc[k] = alturas[k] / PASO
	f.map_data = esc
	var cs := CollisionShape3D.new()
	cs.shape = f
	cs.scale = Vector3.ONE * PASO
	cuerpo.add_child(cs)
	add_child(cuerpo)

func _agua() -> void:
	mat_agua = ShaderMaterial.new()
	mat_agua.shader = load("res://shaders/agua.gdshader")
	var t := NoiseTexture2D.new()
	t.seamless = true
	t.as_normal_map = true
	t.bump_strength = 5.0
	t.generate_mipmaps = true
	var tn := FastNoiseLite.new()
	tn.frequency = 0.018
	t.noise = tn
	mat_agua.set_shader_parameter("olas", t)
	mat_agua.set_shader_parameter("ruido", ruido_tex)
	mat_agua.set_shader_parameter("mancha", mancha)
	var p := PlaneMesh.new()
	p.size = Vector2(TAM, TAM)
	var mi := MeshInstance3D.new()
	mi.mesh = p
	mi.material_override = mat_agua
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _selva(avance: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	var arboles := []
	for k in 6:
		var alto: float = [17.0, 21.0, 14.0, 25.0, 12.0, 19.0][k]
		arboles.append([Plantas.arbol(k * 31 + 5, alto, k % 3, 0), Plantas.arbol(k * 31 + 5, alto, k % 3, 1), Plantas.arbol(k * 31 + 5, alto, k % 3, 2)])
	var palmas := []
	for k in 3:
		palmas.append([Plantas.palma(k * 7 + 2, [6.5, 8.5, 10.5][k], 0), Plantas.palma(k * 7 + 2, [6.5, 8.5, 10.5][k], 1)])
	var H := func(n: String, v := 1.0, c := Color.WHITE): return Plantas.hojas("plantas/%s.webp" % n, 0.0, v, c)
	var bajas := []
	# [mallas, cuántas por celda, visible hasta, escala mín, escala máx, altura mín, altura máx, radio de choque]
	bajas.append([Plantas.de_archivo("fern_02", {"": H.call("fern_02")}), 150, 85.0, 1.1, 2.3, 1.2, 60.0, 0.0])
	bajas.append([Plantas.de_archivo("pachira_aquatica_01", {"bark": Plantas.solido("pachira_aquatica_01_bark"), "": H.call("pachira_aquatica_01_leaves")}), 32, 110.0, 1.6, 3.4, 1.4, 50.0, 0.0])
	bajas.append([Plantas.de_archivo("anthurium_botany_01", {"": H.call("anthurium_botany_01")}), 48, 80.0, 1.8, 3.4, 1.2, 40.0, 0.0])
	bajas.append([Plantas.de_archivo("calathea_orbifolia_01", {"": H.call("calathea_orbifolia_01")}), 54, 70.0, 1.6, 3.0, 1.2, 40.0, 0.0])
	bajas.append([Plantas.de_archivo("shrub_04", {"": H.call("shrub_04")}), 22, 95.0, 1.2, 2.4, 1.4, 55.0, 0.0])
	bajas.append([Plantas.de_archivo("weed_plant_02", {"": H.call("weed_plant_02")}), 40, 55.0, 1.4, 2.6, 0.9, 40.0, 0.0])
	bajas.append([Plantas.de_archivo("nettle_plant", {"": H.call("nettle_plant")}), 14, 60.0, 1.2, 2.2, 0.8, 30.0, 0.0])
	bajas.append([Plantas.de_archivo("rock_moss_set_01", {"": Plantas.solido("rock_moss_set_01")}) + Plantas.de_archivo("rock_moss_set_02", {"": Plantas.solido("rock_moss_set_02")}), 9, 160.0, 0.7, 2.6, -1.5, 90.0, 0.55])
	bajas.append([Plantas.de_archivo("dead_tree_trunk_02", {"": Plantas.solido("dead_tree_trunk_02")}), 1, 130.0, 0.9, 1.4, 1.2, 40.0, 0.7])
	var lado := int(TAM / CELDA)
	var cilindros := {}
	for cz in lado:
		for cx in lado:
			var o := Vector3(-TAM / 2 + (cx + 0.5) * CELDA, 0, -TAM / 2 + (cz + 0.5) * CELDA)
			o.y = maxf(altura(o.x, o.z), 0.0)
			var cuerpo := PhysicsServer3D.body_create()
			PhysicsServer3D.body_set_mode(cuerpo, PhysicsServer3D.BODY_MODE_STATIC)
			PhysicsServer3D.body_set_space(cuerpo, get_world_3d().space)
			_cuerpos.append(cuerpo)
			var grupos := {}
			var puestos := []
			for t in 64:
				var x := o.x + rng.randf_range(-0.5, 0.5) * CELDA
				var z := o.z + rng.randf_range(-0.5, 0.5) * CELDA
				var h := altura(x, z)
				var bosque := _n.get_noise_2d(x * 2.2 + 900, z * 2.2)
				if h < 0.9 or en_claro(x, z, 2.0) or pendiente(x, z) > 0.30 or (bosque < -0.16 and rng.randf() < 0.85) or rng.randf() < smoothstep(45.0, 100.0, h):
					continue
				var palma := rng.randf() < (0.75 if h < 3.0 else 0.16)
				var hueco := 3.6 if palma else 6.0
				var cabe := true
				for q in puestos:
					if Vector2(x - q.x, z - q.y).length() < maxf(hueco, q.z):
						cabe = false
						break
				if not cabe:
					continue
				puestos.append(Vector3(x, z, hueco))
				var esc := rng.randf_range(0.78, 1.28)
				var clave := "p%d" % (rng.randi() % 3) if palma else "a%d" % (rng.randi() % 6)
				var tr := Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(esc, esc * rng.randf_range(0.92, 1.12), esc)), Vector3(x, h, z) - o)
				grupos.get_or_add(clave, []).append(tr)
				var rt := (0.24 if palma else 0.62) * esc
				_choque(cuerpo, cilindros, rt, 7.0, Vector3(x, h + 3.0, z), x, z)
			for clave in grupos:
				var i := int(clave.substr(1))
				if clave[0] == "p":
					_multi(palmas[i][0], grupos[clave], o, 0, 80, true)
					_multi(palmas[i][1], grupos[clave], o, 80, 0, false)
				else:
					_multi(arboles[i][0], grupos[clave], o, 0, 72, true)
					_multi(arboles[i][1], grupos[clave], o, 72, 190, true)
					_multi(arboles[i][2], grupos[clave], o, 190, 0, false)
			for b in bajas:
				var porm := {}
				for t in b[1]:
					var x := o.x + rng.randf_range(-0.5, 0.5) * CELDA
					var z := o.z + rng.randf_range(-0.5, 0.5) * CELDA
					var h := altura(x, z)
					var pe := pendiente(x, z)
					if h < b[5] or h > b[6] or en_claro(x, z, 0.0) or (pe > 0.25 and b[7] == 0.0) or (b[7] == 0.0 and _d.get_noise_2d(x * 1.4 + 50 * b[1], z * 1.4) < -0.22):
						continue
					var esc: float = lerpf(b[3], b[4], pow(rng.randf(), 1.6))
					var bas := Basis(Vector3.UP, rng.randf() * TAU)
					if pe > 0.02:
						var nn := normal(x, z)
						bas = Basis(Quaternion(Vector3.UP, nn.lerp(Vector3.UP, 0.4).normalized())) * bas
					var m: int = rng.randi() % b[0].size()
					porm.get_or_add(m, []).append(Transform3D(bas.scaled(Vector3.ONE * esc), Vector3(x, h - 0.04 * esc - (0.15 * esc if b[7] > 0 else 0.0), z) - o))
					if b[7] > 0 and esc > 1.3:
						_choque(cuerpo, cilindros, b[7] * esc * 0.75, 0.9 * esc, Vector3(x, h + 0.2 * esc, z), x, z)
				for m in porm:
					var mi := _multi(b[0][m], porm[m], o, 0, b[2], b[4] > 2.3)
					if b[7] == 0.0:
						_plantas.append([mi, porm[m].size(), b[2]])
		if avance.is_valid() and cz % 4 == 3:
			await avance.call(0.35 + 0.6 * (cz + 1) / lado)

func _choque(cuerpo: RID, cache: Dictionary, radio: float, alto: float, p: Vector3, x: float, z: float) -> void:
	var k := snappedf(radio, 0.08) + 0.04
	var clave := "%.2f_%.1f" % [k, snappedf(alto, 0.5)]
	if not cache.has(clave):
		var c := CylinderShape3D.new()
		c.radius = k
		c.height = snappedf(alto, 0.5) + 0.1
		cache[clave] = c
		sitios.get_or_add("formas", []).append(c)
	PhysicsServer3D.body_add_shape(cuerpo, cache[clave].get_rid(), Transform3D(Basis(), p))
	for dx in [-1, 0, 1]:
		for dz in [-1, 0, 1]:
			var ce := Vector2i(floori((x + dx * 2.0) / 16.0), floori((z + dz * 2.0) / 16.0))
			var l: Array = troncos.get_or_add(ce, [])
			var v := Vector3(x, z, k)
			if not v in l:
				l.append(v)

func _multi(m: Mesh, trs: Array, o: Vector3, desde: float, hasta: float, sombra: bool) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = m
	mm.instance_count = trs.size()
	for i in trs.size():
		mm.set_instance_transform(i, trs[i])
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	mi.position = o
	mi.visibility_range_begin = desde
	mi.visibility_range_end = hasta
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if sombra else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi

func _hacer_pasto() -> void:
	mat_pasto = ShaderMaterial.new()
	mat_pasto.shader = load("res://shaders/pasto.gdshader")
	mat_pasto.set_shader_parameter("alturas", sitios.tex_alturas)
	mat_pasto.set_shader_parameter("densidad", sitios.tex_densidad)
	mat_pasto.set_shader_parameter("ruido", ruido_tex)
	_pasto = MultiMeshInstance3D.new()
	_pasto.material_override = mat_pasto
	_pasto.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_pasto)

func aplicar_calidad() -> void:
	var v: int = int(Estado.config.vegetacion)
	var frac: float = [0.4, 0.7, 1.0][v]
	for p in _plantas:
		p[0].multimesh.visible_instance_count = ceili(p[1] * frac)
		p[0].visibility_range_end = p[2] * [0.7, 0.85, 1.0][v]
	var radio: float = [18.0, 32.0, 46.0][v]
	if radio != _r_pasto:
		_r_pasto = radio
		var pos := []
		for z in range(-int(radio), int(radio) + 1):
			for x in range(-int(radio), int(radio) + 1):
				if x * x + z * z <= radio * radio:
					pos.append(Vector3(x, 0, z))
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = Plantas.pasto()
		mm.instance_count = pos.size()
		for i in pos.size():
			mm.set_instance_transform(i, Transform3D(Basis(), pos[i]))
		mm.custom_aabb = AABB(Vector3(-radio, -60, -radio), Vector3(radio * 2, 160, radio * 2))
		_pasto.multimesh = mm
		mat_pasto.set_shader_parameter("radio", radio)

func _exit_tree() -> void:
	for c in _cuerpos:
		PhysicsServer3D.free_rid(c)
	_cuerpos.clear()

func seguir(camara: Vector3, pie: Vector3) -> void:
	_pasto.global_position = Vector3(roundf(camara.x), 0, roundf(camara.z))
	mat_pasto.set_shader_parameter("ojo", camara)
	mat_pasto.set_shader_parameter("pie", pie)

func poner_mancha(v: Vector3) -> void:
	mancha = v
	mat_agua.set_shader_parameter("mancha", v)
	mat_pasto.set_shader_parameter("mancha", v)
	Plantas.mancha(v)
