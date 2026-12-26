extends Node3D
# El valle: terreno, ríos, lagos y selva. El agua está a la altura 0.

const TAM := 1024.0
const PASO := 2.0
const N := 513
const TROZO := 32
const CELDA := 64.0
const ALTOS := [17.0, 21.0, 14.0, 25.0, 12.0, 19.0]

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
var _pasto: Node3D
var _pasto_l: ShaderMaterial        # pasto lejano: pocas hojas, más anchas
var _pasto_mm := []                 # [de cerca, de lejos]
var _cuadros := [{}, {}]            # por malla: cuadro del valle -> nodo
var _cuadros_libres := [[], []]
var _caja_pasto := {}               # malla y cuadro -> caja con la altura real del suelo; null si ahí no crece
var _densidad := PackedByteArray()
var _ojo_pasto := Vector3(9999, 0, 0)
var _r_pasto := 0.0
const LADO_PASTO := [8, 16]  # metros por lado de los cuadros de pasto de cerca y de lejos
const PASTO_LEJOS := 20.0  # desde aquí ya solo se usa la malla ligera
var _cuerpos := []
var arboles := {}  # celda de 32 m -> [[clave, Transform3D]]
var _anotar_choques := false  # solo al hornear
var _bajas_movil := []
var _choques := {}
var _lejanos: ShaderMaterial
var _losas := []        # versión móvil: [posición, caja, centro] de cada pieza de suelo
var _losas_mm := []
var _mira_losas := Vector3.ZERO
var _c_losas := Vector3(9999, 0, 0)
var _pasto_bri := 0
var _receta := {}   # versión móvil: el valle ya calculado
var _cerca := []    # versión móvil: conjuntos que siguen al jugador
var _centro := Vector3(9999, 0, 0)

const RECETA := "res://mundo_movil.dat"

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
	if _receta.is_empty():
		alturas.resize(N * N)
		for j in N:
			for i in N:
				alturas[j * N + i] = _alto(i * PASO - TAM / 2, j * PASO - TAM / 2)
	else:
		alturas = _receta.alturas
	sitios.campamento = suelo(c.x, c.y)
	sitios.estacion = suelo(230, 22)
	sitios.mirador = suelo(-20, 40)
	sitios.arena = suelo(330, 330)
	sitios.nidos = [seco(345, 45), seco(45, 215), seco(215, 330)]
	sitios.inicio = Vector3(sitios.bote.x, 0, sitios.bote.z) + Vector3(tierra.x, 0, tierra.y) * 5.0
	sitios.inicio.y = altura(sitios.inicio.x, sitios.inicio.z) + 0.3

func construir(avance := Callable()) -> void:
	if Estado.movil:
		var f := FileAccess.open_compressed(RECETA, FileAccess.READ, FileAccess.COMPRESSION_ZSTD)
		_receta = f.get_var()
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
	if Estado.movil:
		_terreno_movil()
	else:
		_terreno()
	_agua()
	if avance.is_valid():
		await avance.call(0.35)
	if Estado.movil:
		await _selva_movil(avance)
	else:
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

func _pintar_suelo() -> Array:
	# [normales, colores, densidad del pasto]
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
	return [norms, cols, dens]

func _mapa_alturas() -> void:
	# media precisión: es la que cualquier celular sabe suavizar
	var img := Image.create_from_data(N, N, false, Image.FORMAT_RF, alturas.to_byte_array())
	img.convert(Image.FORMAT_RH)
	sitios.tex_alturas = ImageTexture.create_from_image(img)

func _terreno() -> void:
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/terreno.gdshader")
	for t in ["hojas", "hojas_n", "pasto", "arena", "arena_n", "barro", "roca", "roca_n"]:
		mat.set_shader_parameter(t, load("res://texturas/%s.webp" % t))
	mat.set_shader_parameter("ruido", ruido_tex)
	var r := _pintar_suelo()
	var norms: PackedVector3Array = r[0]
	var cols: PackedColorArray = r[1]
	_mapa_alturas()
	sitios.tex_densidad = ImageTexture.create_from_image(r[2])
	_densidad = r[2].get_data()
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
			mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
			add_child(mi)
	_choque_suelo()
	_tapar()

func _tapar() -> void:
	# las montañas tapan lo que está detrás: la tarjeta ni siquiera lo dibuja
	var c := 8
	var n := (N - 1) / c + 1
	var v := PackedVector3Array()
	var ix := PackedInt32Array()
	for j in n:
		for i in n:
			var h := 1e9
			for q in range(-c, c + 1, 2):
				for p in range(-c, c + 1, 2):
					h = minf(h, alturas[clampi(j * c + q, 0, N - 1) * N + clampi(i * c + p, 0, N - 1)])
			v.append(Vector3(i * c * PASO - TAM / 2, h - 0.6, j * c * PASO - TAM / 2))
			if i < n - 1 and j < n - 1:
				var a := j * n + i
				ix.append_array([a, a + 1, a + n, a + 1, a + n + 1, a + n])
	var o := ArrayOccluder3D.new()
	o.set_arrays(v, ix)
	var t := OccluderInstance3D.new()
	t.occluder = o
	add_child(t)

func _choque_suelo() -> void:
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
	mat_agua.shader = load("res://shaders/agua_movil.gdshader" if Estado.movil else "res://shaders/agua.gdshader")
	if Estado.movil:
		mat_agua.set_shader_parameter("alturas", sitios.tex_alturas)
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
	var mallas := []
	for k in 6:
		mallas.append([Plantas.arbol(k * 31 + 5, ALTOS[k], k % 3, 0), Plantas.arbol(k * 31 + 5, ALTOS[k], k % 3, 1)])
	_lejanos = Plantas.mat_lejano()
	_lejanos.set_shader_parameter("cerca", 0.0)
	var foto := _malla_foto()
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
	# [malla, visible hasta, tamaño mín y máx] para los grupos de plantas bajas; son las mallas ligeras, aquí van muchas y juntas
	var mata := []
	for q in [["fern_02", 0, 48.0, 2.2, 3.9], ["fern_02", 1, 48.0, 1.7, 2.9], ["calathea_orbifolia_01", 0, 42.0, 0.8, 1.5], ["anthurium_botany_01", 1, 42.0, 1.0, 1.9]]:
		var ml: Mesh = Plantas.ligera(q[0], q[1]).duplicate()
		for i in ml.get_surface_count():
			ml.surface_set_material(i, H.call(q[0]))
		mata.append([ml, q[2], q[3], q[4]])
	mata.append([Modelo.malla("rama"), 38.0, 1.0, 2.6])
	var lado := int(TAM / CELDA)
	var cilindros := {}
	# qué parte de cada planta llega al celular: [nombre, mallas distintas, fracción, visible hasta]
	var movil := [["fern_02", 2, 0.62, 32.0], ["pachira_aquatica_01", 0, 0.0, 0.0], ["anthurium_botany_01", 2, 0.8, 30.0], ["calathea_orbifolia_01", 2, 0.8, 30.0], ["shrub_04", 1, 0.8, 38.0], [], [], ["rock_moss_set_01", 3, 0.6, 60.0], ["dead_tree_trunk_02", 1, 1.0, 60.0]]
	var guardadas := {}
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
				_anotar_arbol(clave, Transform3D(tr.basis, Vector3(x, h, z)))
				var rt := (0.24 if palma else 0.62) * esc
				_choque(cuerpo, cilindros, rt, 7.0, Vector3(x, h + 3.0, z), x, z)
			var lejos_ := []
			for clave in grupos:
				var i := int(clave.substr(1))
				if clave[0] == "p":
					_multi(palmas[i][0], grupos[clave], o, 0, 80, true)
					_multi(palmas[i][1], grupos[clave], o, 80, 150, false)
				else:
					_multi(mallas[i][0], grupos[clave], o, 0, 72, true)
					_multi(mallas[i][1], grupos[clave], o, 72, 150, false)
				for tr in grupos[clave]:
					lejos_.append(Plantas.lejano(clave, tr))
			if not lejos_.is_empty():
				_multi_foto(foto, lejos_, o, 150.0)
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
					var mo: Array = movil[bajas.find(b)] if _anotar_choques else []
					if not mo.is_empty() and mo[1] > 0 and (fposmod(x * 7.31 + z * 3.17, 1.0) < mo[2] or (b[7] > 0 and esc > 1.3)):
						var gu: Dictionary = guardadas.get_or_add("%s %d" % [mo[0], m % mo[1]], {"nombre": mo[0], "malla": m % mo[1], "hasta": mo[3], "celdas": {}})
						var tg := Transform3D(bas.scaled(Vector3.ONE * esc * (1.0 if b[7] > 0 else 1.25)), Vector3(x, h - 0.04 * esc - (0.15 * esc if b[7] > 0 else 0.0), z))
						var vc := Vector2i(floori(x / 16.0), floori(z / 16.0))
						if not gu.celdas.has(vc):
							gu.celdas[vc] = PackedFloat32Array()
						gu.celdas[vc].append_array(_doce(tg))
					if b[7] > 0 and esc > 1.3:
						_choque(cuerpo, cilindros, b[7] * esc * 0.75, 0.9 * esc, Vector3(x, h + 0.2 * esc, z), x, z)
				for m in porm:
					var mi := _multi(b[0][m], porm[m], o, 0, b[2], b[4] > 2.3)
					if b[7] == 0.0:
						_plantas.append([mi, porm[m].size(), b[2]])
			_matas(mata, o, puestos, cx + cz * 64)
		if avance.is_valid() and cz % 4 == 3:
			await avance.call(0.35 + 0.6 * (cz + 1) / lado)
	_bajas_movil = guardadas.values()

func _matas(mata: Array, o: Vector3, troncos_: Array, semilla: int) -> void:
	# grupos al pie de los árboles y en claros del bosque, con ramas caídas. Azar aparte: no mueve nada de lo demás
	var r := RandomNumberGenerator.new()
	r.seed = 7000 + semilla
	var por := {}
	var centros := []
	for q in troncos_:
		if r.randf() < 0.75:
			centros.append([q.x, q.y, 0.9, 2.4])
	for k in 38:
		centros.append([o.x + r.randf_range(-0.5, 0.5) * CELDA, o.z + r.randf_range(-0.5, 0.5) * CELDA, 0.0, 2.8])
	for c in centros:
		var que: int = [0, 0, 0, 1, 1, 1, 2, 3][r.randi() % 8]
		for k in r.randi_range(4, 8):
			var a := r.randf() * TAU
			var l := lerpf(c[2], c[3], sqrt(r.randf()))
			var m: int = 4 if r.randf() < 0.13 else (que if r.randf() < 0.75 else r.randi() % 4)
			var x: float = c[0] + cos(a) * l * (1.6 if m == 4 else 1.0)
			var z: float = c[1] + sin(a) * l * (1.6 if m == 4 else 1.0)
			var h := altura(x, z)
			if h < 0.7 or h > 60.0 or en_claro(x, z, -1.0) or pendiente(x, z) > 0.46:
				continue
			var e := lerpf(mata[m][2], mata[m][3], r.randf()) * (1.15 - 0.35 * l / maxf(c[3], 0.1))
			var b := Basis(Quaternion(Vector3.UP, normal(x, z).lerp(Vector3.UP, 0.2).normalized())) * Basis(Vector3.UP, r.randf() * TAU)
			# bloques de 32 m: la distancia de corte se mide al centro del bloque
			var q := Vector3(o.x + (16.0 if x > o.x else -16.0), o.y, o.z + (16.0 if z > o.z else -16.0))
			por.get_or_add([m, q], []).append(Transform3D(b.scaled(Vector3.ONE * e), Vector3(x, h + (0.02 if m == 4 else -0.03), z) - q))
	for c in por:
		var m: int = c[0]
		var mi := _multi(mata[m][0], por[c], c[1], 0, mata[m][1], false)
		if m < 4:
			_plantas.append([mi, por[c].size(), mata[m][1]])

func _anotar_arbol(clave: String, tr: Transform3D) -> void:
	arboles.get_or_add(Vector2i(floori(tr.origin.x / 32.0), floori(tr.origin.z / 32.0)), []).append([clave, tr])

func _malla_foto() -> QuadMesh:
	var q := QuadMesh.new()
	q.center_offset = Vector3(0, 0.5, 0)
	q.material = Plantas.mat_lejano()
	return q

func _multi_foto(malla: Mesh, l: Array, o: Vector3, desde: float) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = malla
	mm.instance_count = l.size()
	var caja := AABB(l[0][0].origin, Vector3.ZERO)
	for i in l.size():
		mm.set_instance_transform(i, l[i][0])
		mm.set_instance_custom_data(i, Color(l[i][1], 0, 0))
		caja = caja.expand(l[i][0].origin)
	mm.custom_aabb = caja.grow(14.0).expand(caja.end + Vector3(0, 30, 0))
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	mi.position = o
	mi.visibility_range_begin = desde
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi

# ---------- versión para celular ----------
# El valle se calcula una vez en la PC (modelos/fuente/hornear.gd) y se guarda en RECETA.
# Árboles y plantas cercanos viven en pocos conjuntos que se rellenan al caminar; lo demás son fotos.
func _terreno_movil() -> void:
	_mapa_alturas()
	sitios.tex_densidad = ImageTexture.create_from_image(Image.create_from_data(N, N, false, Image.FORMAT_L8, _receta.densidad))
	_densidad = _receta.densidad
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/terreno_movil.gdshader")
	for t in ["hojas", "pasto", "arena", "roca"]:
		mat.set_shader_parameter(t, load("res://texturas/%s.webp" % t))
	mat.set_shader_parameter("ruido", ruido_tex)
	mat.set_shader_parameter("alturas", sitios.tex_alturas)
	mat.set_shader_parameter("tinta", ImageTexture.create_from_image(Image.create_from_data(N, N, false, Image.FORMAT_RGBA8, _receta.colores)))
	var finas := [_rejilla(2), _rejilla(8)]
	var cuenta := (N - 1) / TROZO
	for cz in cuenta:
		for cx in cuenta:
			var bajo := 1e9
			var alto := -1e9
			for j in range(0, TROZO + 1, 4):
				for i in range(0, TROZO + 1, 4):
					var h := alturas[(cz * TROZO + j) * N + cx * TROZO + i]
					bajo = minf(bajo, h)
					alto = maxf(alto, h)
			var pos := Vector3(cx * CELDA - TAM / 2, 0, cz * CELDA - TAM / 2)
			_losas.append([pos, AABB(pos + Vector3(0, bajo - 6, 0), Vector3(CELDA, alto - bajo + 9, CELDA)), Vector2(pos.x + CELDA / 2.0, pos.z + CELDA / 2.0)])
	for l in 2:
		# dos conjuntos en lugar de cientos de piezas: cada pieza suelta es una orden más para el teléfono
		_losas_mm.append(_conjunto(finas[l], {}, CELDA, 0.0, 0.0, false))
		_losas_mm[l].nodo.material_override = mat
		_losas_mm[l].mm.instance_count = _losas.size()
	_choque_suelo()

func _poner_losas(c: Vector3, mira: Vector3) -> void:
	# el suelo cercano va fino y el lejano grueso; lo que queda atrás de la cámara no se manda
	var de_cerca: float = Estado.perfil("suelo")
	var b := [PackedFloat32Array(), PackedFloat32Array()]
	var f := Vector2(mira.x, mira.z).normalized()
	var o := Vector2(c.x, c.z)
	for q in _losas:
		var v: Vector2 = q[2] - o
		if v.dot(f) < -CELDA * 1.5:
			continue
		b[0 if v.length() < de_cerca else 1].append_array([1.0, 0.0, 0.0, q[0].x, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, q[0].z])
	for l in 2:
		var n: int = b[l].size() / 12
		b[l].resize(_losas.size() * 12)
		_losas_mm[l].mm.buffer = b[l]
		_losas_mm[l].mm.visible_instance_count = n

func _rejilla(paso: int) -> ArrayMesh:
	# un trozo plano con faldón; la altura la pone el shader
	var n := TROZO / paso
	var v := PackedVector3Array()
	var idx := PackedInt32Array()
	for j in range(-1, n + 2):
		for i in range(-1, n + 2):
			var orilla := i < 0 or j < 0 or i > n or j > n
			v.append(Vector3(clampi(i, 0, n) * paso * PASO, -3.0 if orilla else 0.0, clampi(j, 0, n) * paso * PASO))
	var w := n + 3
	for j in w - 1:
		for i in w - 1:
			var a := j * w + i
			idx.append_array([a, a + 1, a + w, a + 1, a + w + 1, a + w])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = v
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	return m

func _selva_movil(avance: Callable) -> void:
	troncos = _receta.troncos
	for q in _receta.arboles:
		_anotar_arbol(q[0], q[1])
	# choques
	var formas := {}
	for c in _receta.choques:
		var cuerpo := PhysicsServer3D.body_create()
		PhysicsServer3D.body_set_mode(cuerpo, PhysicsServer3D.BODY_MODE_STATIC)
		PhysicsServer3D.body_set_space(cuerpo, get_world_3d().space)
		_cuerpos.append(cuerpo)
		for q in c:
			var clave := Vector2(q[0], q[1])
			if not formas.has(clave):
				var f := CylinderShape3D.new()
				f.radius = q[0]
				f.height = q[1]
				formas[clave] = f
			PhysicsServer3D.body_add_shape(cuerpo, formas[clave].get_rid(), Transform3D(Basis(), q[2]))
	sitios.formas = formas.values()
	if avance.is_valid():
		await avance.call(0.55)
	# árboles: con hojas cerca, foto lejos
	for k in 6:
		for l in [[1, 0.0, 44.0, true], [2, 44.0, 92.0, false]]:
			_seguidor(Plantas.arbol(k * 31 + 5, ALTOS[k], k % 3, l[0]), "a%d" % k, l[1], l[2], l[3])
			_cerca[-1].rol = "arbol" if l[3] else "arbol2"
	for k in 3:
		_seguidor(Plantas.palma(k * 7 + 2, [6.5, 8.5, 10.5][k], 1), "p%d" % k, 0.0, 92.0, true)
		_cerca[-1].rol = "palma"
	if avance.is_valid():
		await avance.call(0.7)
	var H := func(n: String): return Plantas.hojas("plantas/%s.webp" % n)
	for b in _receta.bajas:
		var m := Plantas.ligera(b.nombre, b.malla)
		for i in m.get_surface_count():
			var n: String = b.nombre
			if n.begins_with("rock") or n.begins_with("dead"):
				m.surface_set_material(i, Plantas.solido(n))
			elif n.begins_with("pachira"):
				m.surface_set_material(i, H.call("pachira_aquatica_01_leaves") if m.surface_get_name(i) != "bark" else Plantas.solido("pachira_aquatica_01_bark"))
			else:
				m.surface_set_material(i, H.call(n))
		_cerca.append(_conjunto(m, b.celdas, 16.0, 0.0, b.hasta, false))
	var foto := _malla_foto()
	_lejanos = Plantas.mat_lejano()
	_lejanos.set_shader_parameter("cerca", 86.0)
	var zonas := {}
	for ce in arboles:
		zonas.get_or_add(Vector2i(floori(ce.x / 8.0), floori(ce.y / 8.0)), []).append_array(arboles[ce].map(func(q): return Plantas.lejano(q[0], q[1])))
	for z in zonas:
		_multi_foto(foto, zonas[z], Vector3.ZERO, 0.0)
	_receta = {}
	if avance.is_valid():
		await avance.call(0.85)

func _seguidor(m: Mesh, clave: String, desde: float, hasta: float, sombra: bool) -> void:
	var celdas := {}
	for ce in arboles:
		var b := PackedFloat32Array()
		for q in arboles[ce]:
			if q[0] == clave:
				b.append_array(_doce(q[1]))
		if not b.is_empty():
			celdas[ce] = b
	_cerca.append(_conjunto(m, celdas, 32.0, desde, hasta, sombra))

static func _doce(t: Transform3D) -> PackedFloat32Array:
	var b := t.basis
	return PackedFloat32Array([b.x.x, b.y.x, b.z.x, t.origin.x, b.x.y, b.y.y, b.z.y, t.origin.y, b.x.z, b.y.z, b.z.z, t.origin.z])

func _conjunto(m: Mesh, celdas: Dictionary, lado: float, desde: float, hasta: float, sombra: bool) -> Dictionary:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = m
	mm.custom_aabb = AABB(Vector3(-600, -20, -600), Vector3(1200, 200, 1200))
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if sombra else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return {"mm": mm, "nodo": mi, "celdas": celdas, "lado": lado, "desde": desde, "hasta": hasta}

func _rellenar(c: Vector3) -> void:
	# junta en cada conjunto lo que quedó a su distancia
	var k: float = [0.7, 0.85, 1.0][int(Estado.config.vegetacion)] * Estado.perfil("bajas")
	for q in _cerca:
		var hasta: float = q.hasta * (k if q.desde == 0.0 and q.lado < 20.0 else 1.0)
		var n := ceili(hasta / q.lado)
		var ce := Vector2i(floori(c.x / q.lado), floori(c.z / q.lado))
		var b := PackedFloat32Array()
		for dz in range(-n, n + 1):
			for dx in range(-n, n + 1):
				var v := ce + Vector2i(dx, dz)
				if not q.celdas.has(v):
					continue
				var l: PackedFloat32Array = q.celdas[v]
				for i in range(0, l.size(), 12):
					var ex := l[i + 3] - c.x
					var ez := l[i + 11] - c.z
					var d2 := ex * ex + ez * ez
					if d2 < hasta * hasta and d2 >= q.desde * q.desde:
						b.append_array(l.slice(i, i + 12))
		var cuantos := b.size() / 12
		if cuantos > q.mm.instance_count:
			q.mm.instance_count = cuantos + 12
		q.nodo.visible = cuantos > 0
		b.resize(q.mm.instance_count * 12)
		if q.mm.instance_count > 0:
			q.mm.buffer = b
			q.mm.visible_instance_count = cuantos

func _choque(cuerpo: RID, cache: Dictionary, radio: float, alto: float, p: Vector3, x: float, z: float) -> void:
	var k := snappedf(radio, 0.08) + 0.04
	var clave := "%.2f_%.1f" % [k, snappedf(alto, 0.5)]
	if _anotar_choques:
		_choques.get_or_add(cuerpo, []).append([k, snappedf(alto, 0.5) + 0.1, p])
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
	mi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if sombra else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi

func _hacer_pasto() -> void:
	mat_pasto = ShaderMaterial.new()
	mat_pasto.shader = load("res://shaders/pasto.gdshader")
	mat_pasto.set_shader_parameter("alturas", sitios.tex_alturas)
	mat_pasto.set_shader_parameter("densidad", sitios.tex_densidad)
	mat_pasto.set_shader_parameter("ruido", ruido_tex)
	_pasto_l = mat_pasto.duplicate()
	_pasto = Node3D.new()
	add_child(_pasto)

func _dato_pasto(n: String, v: Variant) -> void:
	mat_pasto.set_shader_parameter(n, v)
	_pasto_l.set_shader_parameter(n, v)

func _caja(k: int, q: Vector2i) -> Variant:
	# caja de un cuadro de pasto, para que la tarjeta descarte los que no se ven
	var c := Vector3i(k, q.x, q.y)
	if not _caja_pasto.has(c):
		var l: int = LADO_PASTO[k]
		var i0 := int((q.x * l + TAM / 2) / PASO)
		var j0 := int((q.y * l + TAM / 2) / PASO)
		var n := int(l / PASO) + 1
		var bajo := 1e9
		var alto := -1e9
		var hay := false
		for j in range(maxi(j0 - 1, 0), mini(j0 + n, N - 1) + 1):
			for i in range(maxi(i0 - 1, 0), mini(i0 + n, N - 1) + 1):
				var h := alturas[j * N + i]
				bajo = minf(bajo, h)
				alto = maxf(alto, h)
				hay = hay or _densidad[j * N + i] > 60
		_caja_pasto[c] = AABB(Vector3(-1.5, bajo - 0.3, -1.5), Vector3(l + 2, alto - bajo + 1.9, l + 2)) if hay else null
	return _caja_pasto[c]

func _poner_pasto(ojo: Vector3) -> void:
	# cuadros fijos en el valle: al avanzar solo se mueven los que quedaron atrás
	_ojo_pasto = ojo
	for k in 2:
		var l: int = LADO_PASTO[k]
		var toca := {}
		if _pasto_mm[k] != null:
			# un metro de sobra, porque se revisa cada metro
			var r := _r_pasto + 1.0
			if k == 0 and _pasto_mm[1] != null:
				r = PASTO_LEJOS + 1.0
			for z in range(floori((ojo.z - r) / l), floori((ojo.z + r) / l) + 1):
				for x in range(floori((ojo.x - r) / l), floori((ojo.x + r) / l) + 1):
					var c := Vector2(ojo.x - x * l, ojo.z - z * l)
					var lejos := Vector2(maxf(absf(c.x), absf(c.x - l)), maxf(absf(c.y), absf(c.y - l))).length()
					if c.distance_to(c.clamp(Vector2(-1, -1), Vector2(l, l))) < r and (k == 0 or lejos > PASTO_LEJOS - 6.0) and _caja(k, Vector2i(x, z)) != null:
						toca[Vector2i(x, z)] = true
		for q in _cuadros[k].keys():
			if not toca.has(q):
				_cuadros[k][q].visible = false
				_cuadros_libres[k].append(_cuadros[k][q])
				_cuadros[k].erase(q)
		for q in toca:
			if not _cuadros[k].has(q):
				var n: MultiMeshInstance3D = _hoja_pasto(k) if _cuadros_libres[k].is_empty() else _cuadros_libres[k].pop_back()
				n.multimesh = _pasto_mm[k]
				n.position = Vector3(q.x * l, 0, q.y * l)
				n.custom_aabb = _caja(k, q)
				n.visible = true
				_cuadros[k][q] = n

func _hoja_pasto(k: int) -> MultiMeshInstance3D:
	var n := MultiMeshInstance3D.new()
	n.material_override = [mat_pasto, _pasto_l][k]
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_pasto.add_child(n)
	return n

func _campo(malla: Mesh, pos: Array) -> MultiMesh:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = malla
	mm.instance_count = pos.size()
	for i in pos.size():
		mm.set_instance_transform(i, Transform3D(Basis(), pos[i]))
	return mm

func _cuadro_pasto(l: int) -> Array:
	return range(l * l).map(func(i): return Vector3(i % l, 0, i / l))

func aplicar_calidad() -> void:
	var v: int = int(Estado.config.vegetacion)
	var frac: float = [0.4, 0.7, 1.0][v]
	for p in _plantas:
		p[0].multimesh.visible_instance_count = ceili(p[1] * frac)
		p[0].visibility_range_end = p[2] * [0.7, 0.85, 1.0][v]
	var radio: float = Estado.perfil("pasto") if Estado.movil else [18.0, 32.0, 46.0][v]
	_centro = Vector3(9999, 0, 0)
	if Estado.movil:
		_c_losas = _centro
		# árboles: hojas de verdad solo muy cerca, luego una copa sencilla y después una foto
		for q in _cerca:
			var a: float = Estado.perfil("arbol")
			var b: float = Estado.perfil("arbol_medio")
			match q.get("rol", ""):
				"arbol": q.hasta = a
				"arbol2":
					q.desde = a
					q.hasta = b
				"palma": q.hasta = b
		if _lejanos:
			_lejanos.set_shader_parameter("cerca", Estado.perfil("arbol_medio") - 6.0)
	if radio != _r_pasto:
		_r_pasto = radio
		if Estado.movil:
			# el círculo del celular es tan chico que partirlo en cuadros gasta más: ahí va entero y sigue a la cámara
			var pos := []
			for z in range(-int(radio), int(radio) + 1):
				for x in range(-int(radio), int(radio) + 1):
					if x * x + z * z <= radio * radio:
						pos.append(Vector3(x, 0, z))
			if _pasto.get_child_count() == 0:
				_hoja_pasto(0)
			_pasto.get_child(0).multimesh = _campo(Plantas.pasto(Estado.perfil("briznas"), Estado.perfil("ancho")), pos)
			_pasto.get_child(0).custom_aabb = AABB(Vector3(-radio, -60, -radio), Vector3(radio * 2, 160, radio * 2))
		else:
			if _pasto_mm.is_empty():
				_pasto_mm = [_campo(Plantas.pasto(), _cuadro_pasto(LADO_PASTO[0])), null]
			# con poca vegetación el pasto termina antes de que haga falta la malla ligera
			_pasto_mm[1] = _campo(Plantas.pasto(22, 2.8, true), _cuadro_pasto(LADO_PASTO[1])) if radio > PASTO_LEJOS else null
			mat_pasto.set_shader_parameter("nivel", 1 if radio > PASTO_LEJOS else 0)
			_pasto_l.set_shader_parameter("nivel", 2)
			_dato_pasto("cambio", PASTO_LEJOS)
			_ojo_pasto = Vector3(9999, 0, 0)
		_dato_pasto("radio", radio)
		_dato_pasto("claro", 1.25 if Estado.movil else 1.0)

func _exit_tree() -> void:
	for c in _cuerpos:
		PhysicsServer3D.free_rid(c)
	_cuerpos.clear()

func seguir(camara: Vector3, pie: Vector3, mira := Vector3.FORWARD) -> void:
	if Estado.movil:
		if camara.distance_squared_to(_c_losas) > 64.0 or mira.dot(_mira_losas) < 0.94:
			_c_losas = camara
			_mira_losas = mira
			_poner_losas(camara, mira)
		_pasto.global_position = Vector3(roundf(camara.x), 0, roundf(camara.z))
	elif Vector2(camara.x - _ojo_pasto.x, camara.z - _ojo_pasto.z).length() > 1.0:
		_poner_pasto(camara)
	_dato_pasto("ojo", camara)
	_dato_pasto("pie", pie)
	if _lejanos:
		_lejanos.set_shader_parameter("ojo", camara)
	if Estado.movil and Vector2(pie.x - _centro.x, pie.z - _centro.z).length() > 6.0:
		_centro = pie
		_rellenar(pie)

func poner_mancha(v: Vector3) -> void:
	mancha = v
	mat_agua.set_shader_parameter("mancha", v)
	_dato_pasto("mancha", v)
	Plantas.mancha(v)

func hornear() -> void:
	# guarda el valle ya calculado para el celular. Se llama con la versión de PC ya construida
	var r := {"alturas": alturas, "troncos": troncos, "arboles": [], "choques": _choques.values(), "bajas": _bajas_movil}
	for ce in arboles:
		r.arboles.append_array(arboles[ce])
	var p := _pintar_suelo()
	var c := PackedByteArray()
	c.resize(N * N * 4)
	for i in N * N:
		var q: Color = p[1][i]
		c[i * 4] = q.r8
		c[i * 4 + 1] = q.g8
		c[i * 4 + 2] = q.b8
		c[i * 4 + 3] = q.a8
	r.colores = c
	r.densidad = p[2].get_data()
	var f := FileAccess.open_compressed(RECETA, FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD)
	f.store_var(r)
	f.close()
