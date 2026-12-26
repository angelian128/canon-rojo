class_name Modelo
# Carga los modelos y les pone materiales

static var _mats := {}
static var _props := {}
static var _fauna := {}
static var _escenas := {}  # celular: los cuerpos ya leídos se quedan, así un animal nuevo no frena el juego
static var _ligeras := {}
# especies que comparten cuerpo y mapas con otra
const BASE := {"cierva": "venado", "tapir": "carpincho", "pecari": "carpincho"}

const ROPA := {
	"pelo": [0x1b120c, 0.6, 160.0], "cuero2": [0x4a2c19, 0.55, 50.0], "panuelo": [0x8e2f1c, 0.9, 110.0], "cobre": [0x9a5a30, 0.4, 60.0],
	"madera": [0x5f4227, 0.8, 60.0], "plumas": [0xd8d0bd, 0.9, 90.0], "arco": [0x54331b, 0.45, 60.0], "cuerda": [0xcfc3a4, 0.8, 90.0], "acero": [0xa8adb0, 0.28, 60.0]}

static func _superficie(p: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/superficie.gdshader")
	for k in p:
		m.set_shader_parameter(k, p[k])
	return m

const SUFIJO := {"color": "", "normal": "_n", "dato": "_o"}

static func _pintado(n: String, p := {}, piel := "") -> ShaderMaterial:
	# piel: otra pintura para el mismo cuerpo (pantera sobre jaguar); lo que no trae lo toma del original
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/criatura.gdshader")
	for k in SUFIJO:
		var ruta := "res://modelos/tex/%s%s.webp" % [piel if piel else n, SUFIJO[k]]
		m.set_shader_parameter(k, load(ruta if ResourceLoader.exists(ruta) else "res://modelos/tex/%s%s.webp" % [n, SUFIJO[k]]))
	for k in p:
		m.set_shader_parameter(k, p[k])
	return m

static func _mallas(n: Node, salida: Array) -> void:
	if n is MeshInstance3D:
		salida.append(n)
	for h in n.get_children():
		_mallas(h, salida)

static func _limpiar(n: Node) -> void:
	for h in n.get_children():
		if h is Light3D or h is Camera3D or String(h.name).begins_with("light_") or String(h.name) == "camera":
			n.remove_child(h)
			h.free()
		else:
			_limpiar(h)

static func crear(nombre: String, completo := false) -> Dictionary:
	# devuelve {raiz, mallas: {nombre: nodo}, anim, lista}
	var ruta := "res://modelos/ligero/%s.scn" % nombre
	if completo or not Estado.movil:
		ruta = "res://modelos/%s.glb" % nombre
		if not ResourceLoader.exists(ruta):
			ruta = "res://modelos/%s.scn" % nombre
	var esc: PackedScene = _escenas.get(ruta, null)
	if esc == null:
		esc = load(ruta)
		if Estado.movil:
			_escenas[ruta] = esc
	var raiz: Node3D = esc.instantiate()
	_limpiar(raiz)
	var lista := []
	_mallas(raiz, lista)
	var por := {}
	for m in lista:
		por[String(m.name)] = m
	var ap: AnimationPlayer = raiz.find_children("*", "AnimationPlayer", true, false)[0]
	for c in ap.get_animation_list():
		ap.get_animation(c).loop_mode = Animation.LOOP_NONE if c in ["jump", "attack", "attack2", "attack3", "roar", "shoot", "fall", "die"] else Animation.LOOP_LINEAR
	ap.playback_default_blend_time = 0.18
	return {"raiz": raiz, "mallas": por, "anim": ap, "lista": lista}

static func cazador() -> Dictionary:
	var d := crear("cazador")
	for m in d.lista:
		for i in m.mesh.get_surface_count():
			var n: String = m.mesh.surface_get_material(i).resource_name.get_slice(".", 0)
			if n in ["cuerpo_cz", "cabeza_cz"] and not _mats.has("c_" + n):
				_mats["c_" + n] = _pintado("cazador" if n == "cuerpo_cz" else "cabeza", {"luz": 0.8 if Estado.movil else 0.95})
				if n == "cabeza_cz":
					# sin las caras de adentro: en el celular se asomaban como motas negras
					var sh := Shader.new()
					sh.code = _mats["c_" + n].shader.code.replace("cull_disabled", "cull_back")
					_mats["c_" + n].shader = sh
			if not _mats.has("c_" + n):
				var r: Array = ROPA.get(n, [0x777777, 0.8, 60.0])
				var c := Color.hex(r[0] * 256 + 255)
				_mats["c_" + n] = _superficie({"color": c, "aspereza": r[1], "grano": r[2], "patron": 6 if n in ["cobre", "acero", "cuero2", "pelo"] else 0, "metal": 0.85 if n in ["cobre", "acero"] else 0.0, "relieve": 0.5})
			m.set_surface_override_material(i, _mats["c_" + n])
	return d

static func animal(nombre: String, k: Dictionary) -> Dictionary:
	var d := crear(nombre)
	var pinta: String = BASE.get(nombre, nombre)
	d["mats"] = []
	for m in d.lista:
		for i in m.mesh.get_surface_count():
			var n: String = m.mesh.surface_get_material(i).resource_name.get_slice(".", 0)
			var p := {"color": Color(0.05, 0.035, 0.03), "aspereza": 0.35, "patron": 6}
			match n:
				"ojo_brilla":
					p = {"color": k.get("ojos", Color(1, 0.7, 0.1)), "brillo": k.get("ojos", Color(1, 0.6, 0.1)), "fuerza": 3.0, "patron": 6, "aspereza": 0.2}
				"mutacion":
					p = {"color": Color(0.45, 0.12, 0.8), "brillo": Color(0.5, 0.1, 1.0), "fuerza": 0.55, "patron": 6, "aspereza": 0.15}
			var s := _pintado(pinta, {"fuerza": k.get("fuerza", 0.0), "luz": k.get("luz", 1.0), "pelo": k.get("pelo", 0.0)}, k.get("piel", nombre)) if n == "criatura" else _superficie(p)
			m.set_surface_override_material(i, s)
			d.mats.append(s)
	return d

static func tri(textura: String, c: Color, escala := 0.5, metal := 0.0, rug := 0.95) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.albedo_texture = load("res://texturas/%s.webp" % textura)
	m.uv1_triplanar = true
	m.uv1_world_triplanar = true
	m.uv1_scale = Vector3.ONE * escala
	if ResourceLoader.exists("res://texturas/%s_n.webp" % textura):
		m.normal_enabled = true
		m.normal_texture = load("res://texturas/%s_n.webp" % textura)
	m.metallic = metal
	m.roughness = rug
	return m

static func _mat_objeto(n: String) -> Material:
	if not _mats.has("o_" + n):
		var m: StandardMaterial3D
		match n:
			"madera": m = tri("corteza", Color(1.0, 0.82, 0.62), 0.6)
			"madera_vieja": m = tri("corteza", Color(0.8, 0.68, 0.55), 0.45)
			"lona": m = tri("arena", Color(0.55, 0.55, 0.36), 1.4)
			"piedra": m = tri("roca", Color(0.85, 0.85, 0.82), 0.8)
			"concreto": m = tri("arena", Color(0.62, 0.63, 0.60), 0.35)
			"carbon": m = tri("corteza", Color(0.2, 0.16, 0.14), 0.9)
			"oxido": m = tri("barro", Color(1.1, 0.55, 0.3), 0.6, 0.35, 0.75)
			"oxido2": m = tri("barro", Color(1.3, 0.85, 0.55), 0.4, 0.4, 0.7)
			"metal": m = tri("arena", Color(0.4, 0.45, 0.47), 0.8, 0.6, 0.5)
			"papel": m = tri("arena", Color(1.4, 1.35, 1.15), 0.7)
			"carne": m = tri("roca", Color(0.75, 0.28, 0.5), 0.5, 0.0, 0.3)
			_:
				m = StandardMaterial3D.new()
				m.albedo_color = Color(0.42, 0.1, 0.75)
				m.emission_enabled = true
				m.emission = Color(0.5, 0.1, 1.0)
				m.emission_energy_multiplier = 0.55
				m.roughness = 0.15
		_mats["o_" + n] = m
	return _mats["o_" + n]

static func malla(n: String) -> Mesh:
	if _props.is_empty():
		var r: Node = load("res://modelos/props.glb").instantiate()
		var l := []
		_mallas(r, l)
		for m in l:
			for i in m.mesh.get_surface_count():
				m.mesh.surface_set_material(i, _mat_objeto(m.mesh.surface_get_material(i).resource_name))
			_props[String(m.name)] = m.mesh
		r.free()
	return _props[n]

static func objeto(padre: Node, nombres: Array, choque := false) -> Node3D:
	var n := Node3D.new()
	padre.add_child(n)
	for x in nombres:
		var m := MeshInstance3D.new()
		m.mesh = malla(x)
		n.add_child(m)
		if Estado.movil:
			# lo chico no se dibuja cuando ya mide unos cuantos puntos
			m.visibility_range_end = {"nota": 34.0, "trampa": 40.0, "barril": 55.0, "mesas": 60.0, "fogata_piedras": 60.0, "fogata_lenos": 60.0, "cristal": 95.0}.get(x, 0.0)
		if choque:
			m.create_trimesh_collision()
	return n

static func fauna(n: String, ligera := false) -> Mesh:
	# animales chicos: una malla con color por vértice, el movimiento lo hace el shader
	var a := "fauna_l" if ligera or Estado.movil else "fauna"
	if not _fauna.has(a):
		_fauna[a] = {}
		var r: Node = load("res://modelos/%s.glb" % a).instantiate()
		var l := []
		_mallas(r, l)
		for m in l:
			_fauna[a][String(m.name)] = aligerar(m.mesh, 260) if Estado.movil else m.mesh
		r.free()
	return _fauna[a][n]

static func lejos(t: Dictionary) -> Array:
	# [malla, material] de un animal visto de lejos, con su animación guardada en una imagen
	var n: String = t.modelo
	var malla: Mesh = load("res://modelos/lejos/%s.res" % n)
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/lejos.gdshader")
	var pinta: String = t.get("piel", n)
	m.set_shader_parameter("anim", malla.get_meta("textura"))
	m.set_shader_parameter("color", load("res://modelos/tex/%s.webp" % (pinta if ResourceLoader.exists("res://modelos/tex/%s.webp" % pinta) else BASE.get(n, n))))
	if t.get("mutante", false):
		m.set_shader_parameter("dato", load("res://modelos/tex/%s_o.webp" % pinta))
		m.set_shader_parameter("fuerza", t.get("fuerza", 0.0))
	if Estado.movil:
		if not _ligeras.has(n):
			_ligeras[n] = aligerar(malla, 460)
		malla = _ligeras[n]
	return [malla, m]

static func aligerar(m: Mesh, meta: int) -> Mesh:
	# la misma malla con menos triángulos; los vértices no cambian, así la animación sigue sirviendo
	var sal := ArrayMesh.new()
	for s in m.get_surface_count():
		var a := m.surface_get_arrays(s)
		var im := ImporterMesh.new()
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, a)
		im.generate_lods(60, 25, [])
		var mejor: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		for i in im.get_surface_lod_count(0):
			var l := im.get_surface_lod_indices(0, i)
			if absi(l.size() / 3 - meta) < absi(mejor.size() / 3 - meta):
				mejor = l
		a[Mesh.ARRAY_INDEX] = mejor
		sal.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
		sal.surface_set_material(s, m.surface_get_material(s))
	return sal
