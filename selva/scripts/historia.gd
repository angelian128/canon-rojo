extends Node
# La historia, los campamentos, las notas, los nidos y el final

const PASOS := [
	["CAPÍTULO 1 · LA ORILLA", "Revisa lo que quedó del bote", 1],
	["CAPÍTULO 1 · LA ORILLA", "Junta madera y fibra para el refugio", 6],
	["CAPÍTULO 1 · LA ORILLA", "Enciende la fogata del campamento", 1],
	["CAPÍTULO 1 · LA ORILLA", "Caza un venado o un carpincho y despójalo", 1],
	["CAPÍTULO 1 · LA ORILLA", "Usa tu instinto (V) y sigue las huellas", 1],
	["CAPÍTULO 2 · EL AGUA MORADA", "Caza dos mutantes donde el agua cambia de color", 2],
	["CAPÍTULO 2 · EL AGUA MORADA", "Encuentra la estación abandonada", 1],
	["CAPÍTULO 2 · EL AGUA MORADA", "Busca respuestas dentro de la estación", 1],
	["CAPÍTULO 3 · LOS NIDOS", "Destruye los nidos de cristal", 3],
	["CAPÍTULO 3 · LOS NIDOS", "Fabrica el antídoto en el inventario (Tab)", 1],
	["CAPÍTULO 4 · EL PRIMERO", "Ve al claro del este y espera", 1],
	["CAPÍTULO 4 · EL PRIMERO", "Sobrevive al Primero", 1],
	["CAPÍTULO 4 · EL PRIMERO", "Decide qué hacer con él", 1],
	["EL VALLE", "El valle es tuyo. Explora, caza y mejora", 1],
]
const NOTAS := {
	"bote": ["Mi propia nota", "Tres semanas siguiendo las mismas huellas. Cuatro dedos, demasiado grandes para un jaguar, y siempre junto al agua.\n\nEn el pueblo dicen que no existe. Anoche partió mi bote en dos. Existe."],
	"campamento": ["Marcas en un tronco", "Alguien acampó aquí antes que yo. Dejó una fecha de hace once años y una sola frase:\n\n\"No tomes del agua que brilla\"."],
	"mirador": ["Libreta de un guía", "La doctora paga bien, pero ya no duerme. Dice que la medicina que tiró al lago iba a curar a los animales enfermos.\n\nLos curó. Y no se detuvo."],
	"estacion": ["Bitácora de la doctora Lea Montiel", "Día 212. El compuesto cristaliza dentro de ellos y los nidos lo devuelven al agua. Mientras haya nidos, no se va a acabar.\n\nEl primero que tratamos era un cachorro herido. Todavía viene por las noches y se queda mirando la ventana. No ataca. Creo que me recuerda.\n\nEl antídoto funciona: tres muestras de tejido y hierba azul. Solo haría falta dárselo a él. Su sangre haría el resto."],
	"rio": ["Papel mojado", "Los venados ya no bajan al lago grande. Ellos saben."],
	"oeste": ["Carta sin enviar", "Si encuentras esto, dile a mi hija que el valle es hermoso. Que valió la pena verlo, aunque sea una vez."],
	"norte": ["Dibujo de un niño", "Un animal negro con luces en el lomo. Al lado, una mujer con bata le da de comer. Los dos están sonriendo."],
	"nido": ["Última página", "Fui yo. Quise salvar uno y enfermé a todos. Si alguien llega hasta aquí con un arco, que antes de disparar lo mire a los ojos."],
}

var juego
var _nidos := []   # {pos, nodo, vida, luz}
var _huellas := []
var _mat_huella: ShaderMaterial
var _alfa = null
var _refugio: Node3D
var _camp := {}
var _escena := false

func paso() -> int:
	return Estado.partida.paso

func dato() -> Array:
	return PASOS[mini(paso(), PASOS.size() - 1)]

func marca():
	# lugar al que apunta la brújula, o null
	var s: Dictionary = juego.mundo.sitios
	match paso():
		0: return s.bote
		2: return s.campamento
		4: return s.mirador
		5: return Vector3(125, 0, 95)
		6, 7: return s.estacion
		8:
			var m = null
			var md := 1e9
			for n in _nidos:
				var d: float = n.pos.distance_to(juego.jugador.global_position)
				if d < md:
					md = d
					m = n.pos
			return m
		10: return s.arena
	return null

func montar() -> void:
	var m = juego.mundo
	var s: Dictionary = m.sitios
	# bote roto
	var b := Modelo.objeto(juego, ["bote"], true)
	b.global_position = m.suelo(s.bote.x, s.bote.z) + Vector3(0, 0.1, 0)
	b.rotation = Vector3(0.05, atan2(s.inicio.x - s.bote.x, s.inicio.z - s.bote.z) + 0.5, 0.22)
	_nota("bote", s.inicio + Vector3(1.6, 0, 0.6), "Leer tu nota")
	# campamentos: el primero se construye, los otros se encuentran
	for par in [["orilla", s.campamento, "La Orilla"], ["mirador", s.mirador, "El Mirador"], ["oeste", m.seco(-300, 120), "Lago del Oeste"], ["norte", m.seco(-60, -330), "Cumbre Norte"], ["sur", m.seco(-60, 320), "Orilla Sur"], ["claro", m.seco(285, 300), "Borde del Claro"]]:
		_campamento(par[0], par[1], par[2])
	# estación
	var e := Modelo.objeto(juego, ["muros", "marcos", "tanques", "antena", "mesas"], true)
	e.global_position = s.estacion
	for p in [Vector3(-5.5, 0, 5.6), Vector3(-6.2, 0, 5.0), Vector3(6.0, 0, 5.8), Vector3(11.4, 0, 0.2)]:
		var ba := Modelo.objeto(juego, ["barril"], true)
		ba.global_position = m.suelo(s.estacion.x + p.x, s.estacion.z + p.z)
	var luz := OmniLight3D.new()
	luz.light_color = Color(0.6, 0.3, 1.0)
	luz.light_energy = 2.0
	luz.omni_range = 9.0
	juego.add_child(luz)
	luz.global_position = s.estacion + Vector3(2, 2.2, -1)
	_nota("estacion", s.estacion + Vector3(3.0, 0.94, -2.4), "Leer la bitácora", 2.6)
	_nota("campamento", s.campamento + Vector3(-3.4, 0, 1.0), "Leer las marcas")
	_nota("mirador", s.mirador + Vector3(-2.6, 0, 1.6), "Leer la libreta")
	_nota("rio", m.seco(60, -110), "Leer")
	_nota("oeste", m.seco(-330, 160), "Leer")
	_nota("norte", m.seco(-90, -350), "Leer")
	_nota("nido", s.nidos[2] + Vector3(4, 0, 2), "Leer")
	for i in 3:
		if not i in Estado.partida.nidos.map(func(x): return int(x)):
			_nido(i, s.nidos[i])
	# cristales alrededor del agua contaminada
	for k in 70:
		var a := k * 2.4
		var r := 95.0 + fmod(k * 37.0, 120.0)
		var p: Vector3 = m.suelo(m.mancha.x + cos(a) * r, m.mancha.y + sin(a) * r)
		if p.y > -0.5 and p.y < 6.0:
			var c := Modelo.objeto(juego, ["cristal"])
			c.global_position = p
			c.scale = Vector3.ONE * (0.7 + fmod(k * 0.37, 1.3))
			c.rotation.y = k
			c.add_to_group("cristales")
	# huesos del claro: columnas de cristal grandes
	for k in 9:
		var a := k * TAU / 9.0
		var p: Vector3 = m.suelo(s.arena.x + cos(a) * 30.0, s.arena.z + sin(a) * 30.0)
		var c := Modelo.objeto(juego, ["cristal"], true)
		c.global_position = p
		c.scale = Vector3.ONE * 3.6
		c.rotation.y = k * 1.7
		c.add_to_group("cristales")
	_hacer_huellas()
	if Estado.partida.final == "antidoto":
		m.poner_mancha(Vector3(m.mancha.x, m.mancha.y, 1.0))
		get_tree().call_group("cristales", "hide")

func _nota(id: String, p: Vector3, texto: String, radio := 2.2) -> void:
	if p.y == 0 or id in ["bote", "campamento", "mirador", "nido"]:
		p.y = juego.mundo.altura(p.x, p.z)
	var n := Modelo.objeto(juego, ["nota"])
	n.global_position = p + Vector3(0, 0.03, 0)
	n.rotation.y = p.x
	n.scale = Vector3.ONE * 1.3
	var l := OmniLight3D.new()
	l.light_color = Color(1, 0.85, 0.5)
	l.light_energy = 0.5
	l.omni_range = 1.8
	l.position.y = 0.5
	n.add_child(l)
	var u := {"pos": p, "radio": radio, "texto": texto, "activo": true}
	u["usar"] = func():
		var nueva: bool = not id in Estado.partida.notas
		if nueva:
			Estado.partida.notas.append(id)
			juego.hud.xp(25, Estado.ganar_xp(25))
		l.visible = false
		juego.hud.leer(NOTAS[id][0], NOTAS[id][1])
		if id == "bote" and paso() == 0:
			_avanzar()
		if id == "estacion" and paso() in [6, 7]:
			if paso() == 6:
				_avanzar(true)
			_avanzar()
			juego.hud.decir("Los nidos devuelven el veneno al agua. Hay tres.", 6)
	juego.interactivos.append(u)

func _campamento(id: String, p: Vector3, nombre: String) -> void:
	var g := Node3D.new()
	juego.add_child(g)
	var n := Modelo.objeto(g, ["lona", "palos"])
	n.position = Vector3(3.6, 0, -1.2)
	n.rotation.y = 0.9
	var t := Modelo.objeto(g, ["tronco"], true)
	t.position = Vector3(-1.9, 0, 0.3)
	t.rotation.y = 1.3
	g.global_position = p
	_camp[id] = {"pos": p, "nombre": nombre, "nodo": g, "fuego": null}
	var abierto: bool = id in Estado.partida.campamentos
	if abierto:
		_camp[id].fuego = juego.fogata(p)
	else:
		var f := Modelo.objeto(g, ["fogata_piedras"])
		f.name = "Apagada"
	if id == "orilla" and not abierto:
		n.visible = false
		_refugio = n
	var u := {"pos": p, "radio": 2.8, "texto": "Descansar" if abierto else "Encender la fogata", "activo": true}
	u["usar"] = func():
		if not id in Estado.partida.campamentos:
			if id == "orilla" and paso() < 2:
				juego.hud.aviso_corto("Primero junta madera y fibra")
				return
			Estado.partida.campamentos.append(id)
			g.get_node("Apagada").queue_free()
			_camp[id].fuego = juego.fogata(p)
			n.visible = true
			u.texto = "Descansar"
			Estado.son("fuego_prende", -2)
			juego.hud.aviso("CAMPAMENTO", nombre, "campfire")
			juego.hud.xp(30, Estado.ganar_xp(30))
			if id == "orilla" and paso() == 2:
				Estado.dar("madera", -4)
				Estado.dar("fibra", -2)
				_avanzar()
				juego.hud.decir("Techo y fuego. Ahora, comida.", 5)
			juego.guardar()
		else:
			juego.descansar(p)
	juego.interactivos.append(u)

func campamentos_abiertos() -> Array:
	var r := []
	for id in _camp:
		if id in Estado.partida.campamentos:
			r.append(_camp[id].pos)
	return r

func campamentos() -> Dictionary:
	return _camp

func nidos() -> Array:
	return _nidos

func _nido(i: int, p: Vector3) -> void:
	var n := Modelo.objeto(juego, ["nido_base", "nido_cristales"], true)
	n.global_position = p + Vector3(0, -0.1, 0)
	n.scale = Vector3.ONE * 1.7
	var l := OmniLight3D.new()
	l.light_color = Color(0.6, 0.2, 1.0)
	l.light_energy = 4.0
	l.omni_range = 13.0
	juego.add_child(l)
	l.global_position = p + Vector3(0, 2.6, 0)
	_nidos.append({"i": i, "pos": p, "nodo": n, "vida": 220.0, "luz": l, "aviso": false})

func _hacer_huellas() -> void:
	_mat_huella = ShaderMaterial.new()
	_mat_huella.shader = load("res://shaders/huella.gdshader")
	_mat_huella.set_shader_parameter("tex", load("res://ui/iconos/paw-print.svg"))
	var a: Vector3 = juego.mundo.sitios.campamento
	var b: Vector3 = juego.mundo.sitios.mirador
	var dir := (b - a)
	dir.y = 0
	var pasos := int(dir.length() / 1.9)
	var q := QuadMesh.new()
	q.size = Vector2(0.62, 0.62)
	q.orientation = PlaneMesh.FACE_Y
	q.material = _mat_huella
	var lado := dir.normalized().cross(Vector3.UP)
	var ant := a
	for k in range(4, pasos - 3):
		var t := float(k) / pasos
		var p := a + dir * t + lado * (sin(t * 9.0) * 14.0 * sin(t * PI) + (0.3 if k % 2 == 0 else -0.3))
		p.y = maxf(juego.mundo.altura(p.x, p.z), 0.0) + 0.07
		var m := MeshInstance3D.new()
		m.mesh = q
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.visibility_range_end = 55.0
		juego.add_child(m)
		m.global_position = p
		m.rotation.y = atan2(-(p.x - ant.x), -(p.z - ant.z)) if k > 4 else 0.0
		m.visible = false
		ant = p
		_huellas.append(m)

func empezar() -> void:
	if paso() == 0 and Estado.partida.pos.is_empty():
		juego.jugador.libre = false
		juego.jugador.mirar_a(juego.mundo.sitios.campamento + Vector3(0, 2, 0))
		juego.hud.escena(["En mi tierra dicen que es un cuento para asustar niños.", "Un animal que nadie ha podido nombrar.", "Seguí sus huellas durante tres semanas, río abajo,\nhasta donde se acaban los mapas.", "Esta noche, él me encontró primero."], func():
			juego.jugador.libre = true
			juego.hud.aviso("CAPÍTULO 1", "La Orilla", "paw-print")
			juego.hud.decir("Sin bote no hay regreso. Veamos qué quedó.", 5))
	elif paso() == 11:
		Estado.partida.paso = 10
	elif paso() == 12:
		Estado.partida.paso = 10

func _avanzar(callado := false) -> void:
	var antes: Array = dato()
	Estado.partida.paso = paso() + 1
	Estado.partida.cuenta = 0
	if callado:
		return
	juego.hud.xp(40, Estado.ganar_xp(40))
	Estado.son("f_mision", -5)
	var nuevo: Array = dato()
	if nuevo[0] != antes[0]:
		var s: PackedStringArray = nuevo[0].split(" · ")
		juego.hud.aviso(s[0], s[1] if s.size() > 1 else "", "paw-print")
	juego.hud.mision_nueva = 1.0
	juego.guardar()

func evento(que: String, x) -> void:
	match que:
		"recurso":
			if paso() == 1 and x in ["madera", "fibra"]:
				Estado.partida.cuenta = mini(4, Estado.partida.inv.madera) + mini(2, Estado.partida.inv.fibra)
				if Estado.partida.cuenta >= 6:
					_avanzar()
					juego.hud.decir("Con esto alcanza. Ese claro de arriba sirve.", 5)
				elif Estado.partida.inv.madera >= 4 and Estado.partida.inv.fibra < 2:
					juego.hud.aviso_corto("Falta fibra")
		"despojo":
			if paso() == 3 and x.tipo in ["venado", "carpincho"]:
				_avanzar()
				juego.hud.decir("Algo grande pasó por aquí mientras cazaba. Son sus huellas.", 6)
		"muerte":
			if paso() == 5 and x.t.get("mutante", false):
				Estado.partida.cuenta += 1
				if Estado.partida.cuenta >= 2:
					_avanzar()
					juego.hud.decir("Cristal dentro de la carne. Esto no nació así. Hay una antena al norte del lago.", 7)
		"jefe":
			_alfa = x
			_avanzar()
			juego.hud.decir("Está cansado. No aparta la mirada.", 6)
			var u := {"pos": x.global_position, "radio": 5.5, "texto": "Terminar la cacería", "texto2": "Darle el antídoto", "activo": true}
			u["usar"] = func(): _final("caza", u)
			u["usar2"] = func(): _final("antidoto", u)
			juego.interactivos.append(u)
		"revive":
			if paso() == 11:
				Estado.partida.paso = 10
				if _alfa and is_instance_valid(_alfa):
					juego.animales.erase(_alfa)
					_alfa.queue_free()
				_alfa = null
				juego.jefe = null
				juego.hud.jefe = null

func _process(_d: float) -> void:
	if not juego.listo:
		return
	var j: Vector3 = juego.jugador.global_position
	var s: Dictionary = juego.mundo.sitios
	_mat_huella.set_shader_parameter("fuerza", 0.12 + 1.1 * clampf(juego.instinto / 1.5, 0, 1))
	for h in _huellas:
		h.visible = paso() == 4
	if paso() == 8 and _nidos.is_empty():
		_avanzar()
	if paso() == 9 and Estado.partida.inv.antidoto > 0:
		_avanzar()
		juego.hud.decir("Un frasco. Una sola oportunidad.", 5)
	if paso() == 6 and j.distance_to(s.estacion) < 24.0:
		_avanzar()
		juego.hud.decir("Paredes, en medio de la nada. Alguien trabajaba aquí.", 5)
	if paso() == 4 and not _escena and j.distance_to(s.mirador) < 13.0:
		_encuentro()
	if paso() == 10 and not _escena and j.distance_to(s.arena) < 17.0:
		_pelea_final()
	for n in _nidos:
		if not n.aviso and n.pos.distance_to(j) < 30.0:
			n.aviso = true
			for k in 2:
				var a: float = k * PI + n.pos.x
				var g = juego.crear_animal("jaguar_mutante", juego.mundo.suelo(n.pos.x + cos(a) * 9.0, n.pos.z + sin(a) * 9.0))
				g.casa = n.pos

func _encuentro() -> void:
	_escena = true
	var jug = juego.jugador
	jug.libre = false
	jug.velocity = Vector3.ZERO
	var dir := Vector3(0.7, 0, 0.7)
	var mejor := -99.0
	for k in 16:
		var v := Vector3(cos(k * TAU / 16), 0, sin(k * TAU / 16))
		var q: Vector3 = jug.global_position + v * 17.0
		var h: float = juego.mundo.altura(q.x, q.z)
		if h > mejor and h < 30.0 and juego.mundo.pendiente(q.x, q.z) < 0.35 and h > 1.0:
			mejor = h
			dir = v
	var p: Vector3 = jug.global_position + dir * 17.0
	var a = juego.crear_animal("alfa", juego.mundo.suelo(p.x, p.z))
	a.fijo = true
	a.mirar(jug.global_position)
	a.animar("idle", 0.8)
	Estado.son3d("grunido1", a.global_position, 6.0, 0.7)
	juego.hud.cine = true
	var t := create_tween()
	t.tween_method(func(k): jug.mirar_a(jug.global_position + Vector3(0, 1.5, 0) + (-jug.cam.global_basis.z * Vector3(1, 0, 1)).normalized().slerp((a.global_position + Vector3(0, 1.3, 0) - jug.global_position - Vector3(0, 1.5, 0)).normalized(), k) * 10.0), 0.0, 1.0, 1.6)
	juego.hud.decir("Ahí estás.", 3)
	await get_tree().create_timer(4.0, false).timeout
	a.animar("attack", 0.7)
	Estado.son3d("rugido", a.global_position, 8.0)
	jug.temblor = 2.0
	await get_tree().create_timer(2.2, false).timeout
	a.fijo = false
	a.estado = "huye"
	a._espera = 60.0
	juego.hud.decir("Pudo matarme. ¿Por qué no lo hizo?", 5)
	await get_tree().create_timer(1.6, false).timeout
	juego.hud.cine = false
	jug.libre = true
	_escena = false
	_avanzar()
	await get_tree().create_timer(7.0, false).timeout
	juego.animales.erase(a)
	a.queue_free()

func _pelea_final() -> void:
	_escena = true
	_avanzar(true)
	var s: Dictionary = juego.mundo.sitios
	_alfa = juego.crear_animal("alfa", juego.mundo.suelo(s.arena.x + 16, s.arena.z + 12))
	_alfa.fijo = true
	_alfa.mirar(juego.jugador.global_position)
	_alfa.animar("attack", 0.6)
	Estado.son3d("rugido", _alfa.global_position, 9.0)
	juego.jugador.temblor = 2.0
	juego.hud.aviso("CAPÍTULO 4", "El Primero", "tiger-head")
	juego.jefe = _alfa
	juego.hud.jefe = _alfa
	await get_tree().create_timer(1.8, false).timeout
	_escena = false
	if is_instance_valid(_alfa):
		_alfa.jefe = true
		_alfa.fijo = false
		_alfa.estado = "persigue"
		_refuerzos(_alfa)

func _refuerzos(a) -> void:
	for parte in [0.62, 0.32]:
		while is_instance_valid(a) and a.jefe and not a.fijo and a.vida > a.vida_total() * parte:
			await get_tree().create_timer(0.4, false).timeout
		if not is_instance_valid(a) or a.fijo:
			return
		Estado.son3d("rugido", a.global_position, 8.0)
		juego.hud.aviso_corto("Llama a los suyos")
		for k in 2:
			var p: Vector3 = juego.mundo.suelo(a.global_position.x + cos(k * PI) * 14.0, a.global_position.z + 12.0)
			juego.crear_animal("jaguar_mutante", p).despertar()

func _final(como: String, u: Dictionary) -> void:
	juego.interactivos.erase(u)
	Estado.partida.final = como
	juego.jugador.libre = false
	if como == "caza":
		Estado.son("critico", 0)
		_alfa.estado = "muerto"
		juego.hud.escena(["No se defendió.", "La piel más buscada del mundo pesa menos de lo que imaginaba.", "En el pueblo me creyeron, por fin.", "Pero el agua del valle sigue brillando,\ny cada noche escucho a los suyos llamarlo.", "FIN"], _despues)
	else:
		Estado.dar("antidoto", -1)
		Estado.son("instinto", 0)
		var m = juego.mundo
		var t := create_tween()
		t.tween_method(func(r): m.poner_mancha(Vector3(m.mancha.x, m.mancha.y, r)), m.mancha.z, 1.0, 9.0)
		juego.hud.escena(["Bajé el arco.", "La luz de su lomo se fue apagando, despacio,\ncomo una brasa bajo la lluvia.", "Al amanecer se levantó, me miró una última vez y se fue hacia los árboles.", "El agua volvió a ser agua.", "En el pueblo todavía preguntan si lo encontré.\nLes digo que no existe.", "FIN"], _despues)

func _despues() -> void:
	if _alfa and is_instance_valid(_alfa):
		juego.animales.erase(_alfa)
		_alfa.queue_free()
	_alfa = null
	if Estado.partida.final == "antidoto":
		get_tree().call_group("cristales", "hide")
		for a in juego.animales.duplicate():
			if a.t.get("mutante", false):
				juego.animales.erase(a)
				a.queue_free()
	juego.hora = 0.28
	juego.jugador.libre = true
	juego.jugador.vida = Estado.vida_max()
	_avanzar()
	juego.hud.aviso("GRACIAS POR JUGAR", "El valle sigue abierto", "paw-print")

# ---------- nidos ----------
func _danar_nido(n: Dictionary, cuanto: float) -> void:
	n.vida -= cuanto
	juego.salpicar(n.pos + Vector3(0, 1.6, 0), true)
	Estado.son3d("cristal", n.pos, 5.0)
	juego.hud.acierto = 1.0
	var t := create_tween()
	t.tween_property(n.nodo, "scale", Vector3(1.8, 1.6, 1.8), 0.06)
	t.tween_property(n.nodo, "scale", Vector3.ONE * 1.7, 0.2)
	if n.vida > 0:
		return
	_nidos.erase(n)
	Estado.partida.nidos.append(n.i)
	Estado.son3d("rompe_cristal", n.pos, 9.0)
	for k in 5:
		juego.salpicar(n.pos + Vector3(randf_range(-1, 1), randf_range(0.5, 2.5), randf_range(-1, 1)), true)
	n.nodo.queue_free()
	n.luz.queue_free()
	Estado.dar("muestra", 2)
	juego.hud.recogido([["muestra", 2]])
	juego.hud.xp(90, Estado.ganar_xp(90))
	if not Estado.partida.mutacion:
		Estado.partida.mutacion = true
		juego.hud.aviso("MUTACIÓN", "Algo del nido se quedó en ti. Hay un nuevo camino de habilidades", "dna2")
	if paso() == 8:
		Estado.partida.cuenta = Estado.partida.nidos.size()
		if _nidos.is_empty():
			_avanzar()
			juego.hud.decir("Se acabaron los nidos. Falta él.", 5)

func flecha(a: Vector3, b: Vector3, dano: float) -> bool:
	for n in _nidos:
		var c := Geometry3D.get_closest_point_to_segment(n.pos + Vector3(0, 1.1, 0), a, b)
		if c.distance_to(n.pos + Vector3(0, 1.1, 0)) < 2.2:
			_danar_nido(n, dano)
			return true
	return false

func machete(p: Vector3, dano: float) -> bool:
	for n in _nidos:
		if Vector2(p.x - n.pos.x, p.z - n.pos.z).length() < 3.2:
			_danar_nido(n, dano * 1.5)
			return true
	return false
