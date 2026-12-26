extends Node3D
# Celular: dibuja una vez, detrás de la pantalla de carga, todo lo que saldrá después (animales, flechas, fuego,
# cristales, lluvia...). Así el teléfono prepara sus efectos ahí y no a media partida, que es cuando se siente el tirón.

var juego
var _luz: OmniLight3D
var _lista := []
var _k := 0

func _pon(n: Node3D, tam := 0.05) -> void:
	# en filas chiquitas frente a la cámara: basta con que entre en cuadro
	if n.get_parent() == null:
		add_child(n)
	elif n.get_parent() != self:
		n.reparent(self, false)
	n.position = Vector3((_k % 14 - 6.5) * 0.22, (_k / 14 % 8 - 3.5) * 0.18, -4.0)
	n.scale = Vector3.ONE * tam
	_k += 1

func _malla(m: Mesh, mat: Material = null) -> void:
	var n := MeshInstance3D.new()
	n.mesh = m
	n.material_override = mat
	_pon(n)

func _varios(m: Mesh, mat: Material = null) -> void:
	# lo mismo, dibujado como conjunto: para el teléfono es otro efecto
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = m
	mm.instance_count = 1
	mm.set_instance_transform(0, Transform3D())
	var n := MultiMeshInstance3D.new()
	n.multimesh = mm
	n.material_override = mat
	mm.custom_aabb = AABB(Vector3.ONE * -9, Vector3.ONE * 18)
	_pon(n)

func _letreros() -> void:
	# una pieza de cada tipo de dibujo de los letreros, tapada por la pantalla de carga
	var c := Control.new()
	c.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	juego.hud.get_parent().add_child(c)
	juego.hud.get_parent().move_child(c, 0)
	c.draw.connect(func():
		var p := PackedVector2Array([Vector2(50, 50), Vector2(80, 50), Vector2(80, 80), Vector2(50, 80)])
		var t := Lienzo.tex("fila.png")
		for f in [false, true]:
			c.draw_line(p[0], p[1], Color.WHITE, 2.0, f)
			c.draw_arc(p[0], 9, 0, 3, 9, Color.WHITE, 2.0, f)
			c.draw_polyline(p, Color.WHITE, 2.0, f)
		c.draw_line(p[0], p[1], Color.WHITE)
		c.draw_circle(p[0], 5, Color.WHITE)
		c.draw_colored_polygon(p, Color.WHITE)
		c.draw_polygon(p, PackedColorArray([Color.WHITE, Color.RED, Color.RED, Color.WHITE]))
		c.draw_primitive(p, PackedColorArray([Color.WHITE, Color.WHITE, Color.WHITE, Color.WHITE]), PackedVector2Array())
		c.draw_primitive(p.slice(0, 3), PackedColorArray([Color.WHITE, Color.WHITE, Color.WHITE]), PackedVector2Array())
		c.draw_texture_rect(t, Rect2(50, 50, 40, 40), false)
		c.draw_rect(Rect2(50, 50, 40, 40), Color.WHITE)
		for n in ["rajdhani-700", "barlow-500", "barlow-400", "cinzel-700"]:
			c.draw_string(Lienzo.fuente(n), p[0], "Aa0", 0, -1, 24))
	tree_exiting.connect(c.queue_free)

func preparar(avance: Callable) -> void:
	_letreros()
	var cam: Camera3D = juego.jugador.cam
	_luz = OmniLight3D.new()
	_luz.omni_range = 60.0
	_luz.light_energy = 0.3
	add_child(_luz)
	global_transform = cam.global_transform
	# animales: el cuerpo entero y el que se ve de lejos
	var hechos := {}
	for que in juego.Animal.TIPOS:
		var t: Dictionary = juego.Animal.TIPOS[que]
		var clave := "%s %s" % [t.modelo, t.get("piel", "")]
		if hechos.has(clave):
			continue
		hechos[clave] = true
		var d := Modelo.animal(t.modelo, t)
		_pon(d.raiz)
		if que != "alfa":
			var l: Array = Modelo.lejos(t)
			_varios(l[0], l[1])
		if hechos.size() % 4 == 0:
			await avance.call(0.88)
	for e in juego.fauna.get_children():
		if e is MultiMeshInstance3D:
			_varios(e.multimesh.mesh, e.material_override)
	# objetos, flechas, golpes, fuego y lluvia
	Modelo.malla("nota")
	for n in Modelo._props:
		_malla(Modelo._props[n])
	for c in juego._mallas_cosa:
		_malla(juego._mallas_cosa[c][0])
	for fuego in [false, true]:
		_malla(juego.malla_flecha(fuego))
		_pon(juego.gotitas(fuego))
	var f: Node3D = juego.fogata(Vector3.ZERO)
	juego._fuegos.pop_back().free()  # su luz alcanzaría a todo y faltaría preparar lo que no tiene luz cerca
	_pon(f)
	for p in f.find_children("*", "CPUParticles3D", true, false):
		p.preprocess = 0.4
	var llueve: CPUParticles3D = juego._gotas.duplicate()
	llueve.emitting = true
	llueve.preprocess = 0.5
	_pon(llueve)
	await avance.call(0.92)
	# cada vuelta mira hacia un lado, con una luz cerca y sin ella: son efectos distintos
	var giro: float = cam.rotation.y
	for v in 8:
		_luz.visible = v % 2 == 0
		if v % 2 == 0:
			cam.rotation.y = giro + (v / 2) * PI / 2
			force_update_transform()
			global_transform = cam.global_transform
		await avance.call(0.92 + v * 0.008)
	cam.rotation.y = giro
	# sonidos: descomprimirlos ahora para que no frenen la primera vez que suenan
	var l := Estado.sonidos_por_preparar()
	for i in l.size():
		Estado.preparar_sonido(l[i])
		if i % 12 == 11:
			await avance.call(0.985)
	queue_free()
