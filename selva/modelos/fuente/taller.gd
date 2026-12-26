extends SceneTree
# Taller: a partir de los modelos completos saca
#  modelos/<variante>.scn   especies nuevas (cierva, tapir, pecarí...) con el mismo esqueleto
#  modelos/ligero/<n>.scn   la versión para celular
#  modelos/lejos/<n>.res    malla mínima y animación guardada en una textura (cada fila es un cuadro, cada pixel un vértice)
# Uso: godot --headless --path . -s res://modelos/fuente/taller.gd   (copiar antes a un sitio sin .gdignore)

const BASES := ["venado", "carpincho", "jaguar", "caiman", "jaguar_mutante", "caiman_mutante", "alfa"]
const VARIANTES := {"cierva": "venado", "tapir": "carpincho", "pecari": "carpincho"}
const CLIPS := [["idle", 6], ["walk", 14], ["run", 14], ["eat", 8]]

func _forma(que: String, a: Array) -> void:
	var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	for i in p.size():
		var v := p[i]
		match que:
			"cierva":
				if v.y > 1.128 or (v.y > 1.085 and v.z > 0.395): v = Vector3(signf(v.x) * 0.05, 1.07, 0.455)
				v.x *= 0.93
			"tapir":
				var t := clampf((v.z - 0.27) / 0.222, 0, 1)
				v.x *= 1.0 - 0.42 * t
				v.y = lerpf(v.y, 0.555 + (v.y - 0.555) * 0.62, t) - t * t * 0.085
				v.z += t * t * 0.13
				var c := exp(-pow(v.x / 0.03, 2)) * smoothstep(0.62, 0.70, v.y) * smoothstep(-0.1, 0.1, v.z) * (1.0 - smoothstep(0.2, 0.34, v.z))
				v.y += c * 0.035
			"pecari":
				var t := clampf((v.z - 0.25) / 0.24, 0, 1)
				v.x *= 0.84 * (1.0 - 0.38 * t)
				v.y = lerpf(v.y, 0.56 + (v.y - 0.56) * 0.7, t) - t * 0.02
				v.z += t * 0.085
				v.y += exp(-pow(v.x / 0.035, 2)) * smoothstep(0.55, 0.66, v.y) * (1.0 - smoothstep(0.25, 0.4, v.z)) * 0.055
		p[i] = v
	a[Mesh.ARRAY_VERTEX] = p

func _malla(a: Array, mat: Material, nombre: String) -> ArrayMesh:
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); m.surface_set_material(0, mat)
	m.resource_name = nombre
	return m

func _duenos(n: Node, r: Node) -> void:
	for h in n.get_children(): h.owner = r; h.scene_file_path = ""; _duenos(h, r)

func _guardar(d: Dictionary, ruta: String) -> void:
	d.raiz.scene_file_path = ""; _duenos(d.raiz, d.raiz)
	var e := PackedScene.new(); e.pack(d.raiz); print(ruta, " ", ResourceSaver.save(e, ruta, ResourceSaver.FLAG_COMPRESS))

func _reducir(n: String, base: String, ruta: String, caras: int) -> void:
	var d: Dictionary = _mo.crear(base, true)
	for m in d.lista:
		var l := []
		for i in m.mesh.get_surface_count(): l.append([m.mesh.surface_get_arrays(i), m.mesh.surface_get_material(i)])
		var meta := caras if String(m.name) in ["cuerpo", "cabeza"] else (caras / 5 if String(m.name) == "trenzas" else 0)
		if String(m.name) == "cabeza": meta = int(caras * 0.85)  # con menos, la textura del pelo se mete en la cara
		var nueva := ArrayMesh.new()
		for q in l:
			if q[1]: q[1] = q[1].duplicate(); q[1] = _mat(q[1].resource_name)
			var a: Array = _tm.bloque(q[0], m.mesh, meta if l.size() == 1 else 0)
			if n != base and String(m.name) == "cuerpo": _forma(n, a)
			nueva.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); nueva.surface_set_material(nueva.get_surface_count() - 1, q[1])
		m.mesh = nueva
	_guardar(d, ruta)
	d.raiz.free()

var _ms := {}
var _mo
var _tm
func _mat(n: String) -> Material:
	if not _ms.has(n): var m := StandardMaterial3D.new(); m.resource_name = n; _ms[n] = m
	return _ms[n]

func _lejos(n: String, base: String) -> void:
	var d: Dictionary = _mo.crear(base, true); root.add_child(d.raiz)
	var sk: Skeleton3D = d.raiz.find_children("*", "Skeleton3D", true, false)[0]
	var m: MeshInstance3D = d.mallas.cuerpo
	var a: Array = _tm.bloque(m.mesh.surface_get_arrays(0), m.mesh, 1500)
	if n != base: _forma(n, a)
	var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var hu: PackedInt32Array = a[Mesh.ARRAY_BONES]; var pe: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
	var por := hu.size() / v.size(); var filas := 0
	for c in CLIPS: filas += c[1]
	var im := Image.create(v.size(), filas, false, Image.FORMAT_RGBAF); var f := 0
	for c in CLIPS:
		var clip: String = c[0] if d.anim.has_animation(c[0]) else "idle"
		for k in c[1]:
			d.anim.play(clip, 0); d.anim.seek(d.anim.get_animation(clip).length * k / c[1], true); d.anim.advance(0)
			var mt := []
			for b in m.skin.get_bind_count():
				var hueso := m.skin.get_bind_bone(b)
				if hueso < 0: hueso = sk.find_bone(m.skin.get_bind_name(b))
				mt.append(sk.get_bone_global_pose(hueso) * m.skin.get_bind_pose(b))
			for i in v.size():
				var p := Vector3.ZERO
				for j in por:
					var w := pe[i * por + j]
					if w > 0: p += (mt[hu[i * por + j]] * v[i]) * w
				im.set_pixel(i, f, Color(p.x, p.y, p.z))
			f += 1
	im.convert(Image.FORMAT_RGBAH)
	# el número de vértice va en UV2 para leer su columna
	var u2 := PackedVector2Array(); u2.resize(v.size())
	for i in v.size(): u2[i] = Vector2((i + 0.5) / v.size(), 0)
	a[Mesh.ARRAY_TEX_UV2] = u2; a[Mesh.ARRAY_BONES] = null; a[Mesh.ARRAY_WEIGHTS] = null; a[Mesh.ARRAY_TANGENT] = null
	var nm := _malla(a, null, n); nm.custom_aabb = AABB(Vector3(-2.2, -0.5, -2.8), Vector3(4.4, 3.4, 5.6))
	nm.set_meta("textura", ImageTexture.create_from_image(im))
	print("lejos ", n, " ", v.size(), "x", filas, " ", ResourceSaver.save(nm, "res://modelos/lejos/%s.res" % n, ResourceSaver.FLAG_COMPRESS))
	d.raiz.free()

func _initialize():
	_mo = load("res://scripts/modelo.gd")
	_tm = load(get_script().resource_path.get_base_dir() + "/taller_malla.gd")
	var lista := {}
	for b in BASES: lista[b] = b
	lista.merge(VARIANTES)
	var solo := OS.get_environment("SOLO").split(",", false)
	if solo.is_empty() or "cazador" in solo: _reducir("cazador", "cazador", "res://modelos/ligero/cazador.scn", 9000)
	for n in lista:
		if not solo.is_empty() and not n in solo: continue
		_reducir(n, lista[n], "res://modelos/ligero/%s.scn" % n, 5500 if n != "alfa" else 9000)
		if n != lista[n]: _reducir(n, lista[n], "res://modelos/%s.scn" % n, 22000)
		_lejos(n, lista[n])
	quit()
