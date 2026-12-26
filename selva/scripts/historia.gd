extends Node
# La historia, los campamentos, las notas, los nidos y el final

const PASOS := [
	["CAPÍTULO 1 · LA ORILLA", "Revisa lo que quedó del bote", 1],
	["CAPÍTULO 1 · LA ORILLA", "Junta madera y fibra para el refugio", 6],
	["CAPÍTULO 1 · LA ORILLA", "Enciende la fogata del campamento", 1],
	["CAPÍTULO 1 · LA ORILLA", "Fabrica una venda y cúrate las heridas", 1],
	["CAPÍTULO 1 · LA ORILLA", "Caza un venado o un carpincho y despójalo", 1],
	["CAPÍTULO 1 · LA ORILLA", "Usa tu instinto y sigue las huellas", 1],
	["CAPÍTULO 2 · EL AGUA MORADA", "Caza dos mutantes donde el agua cambia de color", 2],
	["CAPÍTULO 2 · EL AGUA MORADA", "Encuentra la estación abandonada", 1],
	["CAPÍTULO 2 · EL AGUA MORADA", "Busca respuestas dentro de la estación", 1],
	["CAPÍTULO 2 · EL AGUA MORADA", "Algo suena en la radio. Contesta", 1],
	["CAPÍTULO 3 · LOS NIDOS", "Destruye los nidos de cristal", 3],
	["CAPÍTULO 3 · LOS NIDOS", "Fabrica el antídoto en el inventario", 1],
	["CAPÍTULO 4 · EL PRIMERO", "Ve al claro del este y espera", 1],
	["CAPÍTULO 4 · EL PRIMERO", "Sobrevive al Primero", 1],
	["CAPÍTULO 4 · EL PRIMERO", "Decide para quién es el antídoto", 1],
	["EL VALLE", "El valle es tuyo. Explora, caza y mejora", 1],
]
const NOTAS := {
	"bote": ["Lo que le prometí a Nela", "Primero enfermó el río. Luego los peces, los venados y mi hermana: fiebre, y una luz morada bajo la piel.\n\nLo único nuevo eran unas huellas junto al agua. Cuatro dedos, demasiado grandes. Le prometí a Nela cazar a ese animal y volver con la cura.\n\nTres semanas río arriba. Anoche partió mi bote en dos. Tragué agua. Sabe a metal."],
	"campamento": ["Marcas en un tronco", "Alguien acampó aquí antes que yo. Dejó una fecha de hace once años y una sola frase:\n\n\"No tomes del agua que brilla\"."],
	"mirador": ["Libreta de Tomás, guía", "La doctora paga bien, pero ya no duerme. Dice que la medicina que tiró al lago iba a curar a los animales enfermos.\n\nLos curó. Y no se detuvo.\n\nMañana la dejo en la estación y me voy al oeste, siguiendo el río. Dejaré marcas, por si alguien viene a buscarme."],
	"estacion": ["Bitácora de la doctora Lea Montiel", "Día 212. El compuesto se hace cristal dentro de ellos y los nidos lo devuelven al agua. Río abajo la gente ya tiene fiebre. Fui yo.\n\nEl primero que tratamos era un cachorro herido. Todavía viene por las noches y mira la ventana. No ataca. Creo que me recuerda.\n\nEl antídoto funciona, pero solo pude juntar para uno: tres muestras y hierba azul. Si se lo diera a él, su sangre limpiaría el agua."],
	"rio": ["Papel mojado", "Los venados ya no bajan al lago grande. Ellos saben."],
	"oeste": ["Carta sin enviar", "Inés: el valle es hermoso. Quise que lo vieras y no supe cuidarlo.\n\nTu cachorro creció. Ya no cabe en la puerta. Cuando canto lo que te cantaba a ti, se acuesta y cierra los ojos.\n\nNo vengas. Pero si un día vienes, no le tengas miedo.\n\nMamá"],
	"norte": ["Dibujo de una niña", "Un cachorro negro con luces en el lomo. Al lado, una mujer con bata y una niña de trenzas. Los tres están sonriendo.\n\nAbajo, con letras chuecas: \"Primero, mamá y yo\"."],
	"nido": ["Última página", "Quise salvar a uno y enfermé a todos. Si alguien llega hasta aquí con un arco, que antes de disparar lo mire a los ojos."],
	"tomas1": ["Cuerda cortada", "Un nudo de guía, bien hecho, cortado con prisa. Hay sangre seca en la corteza y una flecha tallada que señala al suroeste."],
	"tomas2": ["Fogata vieja", "Alguien durmió aquí varias noches. En una piedra grabó: \"Me siguen dos. No los mato: hace un mes comían de mi mano\"."],
	"tomas3": ["Marca de Tomás", "Una T y tres rayas. Debajo: \"El río del oeste sigue limpio. Los venados cruzan de noche y yo les cuido el paso\"."],
	"tomas4": ["El último guía", "Se quedó sentado mirando el río. A su lado, un arco envuelto en cuero, sin una sola grieta.\n\n\"Ya no puedo tensarlo. Si lo encuentras, es tuyo. Aquí no hace falta gente que mate mejor. Hace falta gente que sepa cuándo no\"."],
}
# encargos: se descubren explorando y se pueden hacer en cualquier orden
const ENCARGOS := {
	"trampas": ["Trampas ajenas", "wolf-trap", "Libera a los animales atrapados", 4, "Los animales te reconocen: te notan más tarde.", "Trampas de hierro, nuevas. Alguien más sabe de este valle y no viene a curarlo."],
	"tomas": ["El último guía", "footprint", "Sigue las marcas de Tomás", 4, "El arco de Tomás: 25% más daño.", "La libreta habla de un guía que se fue al oeste. Prometió dejar marcas."],
	"leyendas": ["Tres leyendas", "tiger-head", "Caza a Corona, a Sombra y al Abuelo", 3, "Manto de leyenda: 12% menos daño.", "En el pueblo contaban de tres animales que nadie ha podido cazar. Los tres viven aquí."],
	"radio": ["La voz de la antena", "spyglass", "Enciende las antenas repetidoras", 3, "Inés te marca las manadas en el mapa.", "Inés puede ver el valle si alguien enciende las antenas de su mamá."],
	"agua": ["Agua limpia", "drop", "Cierra los barriles que gotean", 4, "Raíz del valle: 25 puntos más de vida.", "Quedaron barriles abiertos junto al agua. Cada gota llega hasta donde vive Nela."],
	"carta": ["Carta para Inés", "notebook", "Léele la carta por la radio de la estación", 1, "150 de experiencia.", "La carta que nunca se envió es para Inés. Tiene que escucharla."],
}

var juego
var _nidos := []   # {pos, nodo, vida, luz}
var _huellas := []
var _mat_huella: ShaderMaterial
var _alfa = null
var _refugio: Node3D
var _camp := {}
var _escena := false
var _lugares := []  # {encargo, i, pos, hecho, ...}

func paso() -> int:
	return Estado.partida.paso

func dato() -> Array:
	return PASOS[mini(paso(), PASOS.size() - 1)]

var _busca = null
var _busca_t := -9999
var _busca_que := ""

func tarea() -> Array:
	# [qué hacer, consejo] según lo que ya traes: la misión nunca pide algo sin decir con qué y dónde
	var inv: Dictionary = Estado.partida.inv
	var t: bool = Estado.tactil
	var p: Array = dato()
	var s: String = p[1]
	if p[2] > 1:
		s += "   %d / %d" % [Estado.partida.cuenta, p[2]]
	var c := ""
	match paso():
		0: c = "Izquierda: caminar. Derecha: mirar. Toca el letrero para usar" if t else "W A S D para moverte, ratón para mirar, E para usar"
		1:
			s = "Junta madera y fibra para el refugio"
			c = "Madera %d de 4. Fibra %d de 2. El rombo marca la más cercana" % [mini(inv.madera, 4), mini(inv.fibra, 2)]
		2: c = "El fuego guarda la partida y te deja descansar"
		3:
			if inv.vendas > 0:
				s = "Usa la venda para curarte"
				c = "Toca el botón de la cruz, abajo a la derecha" if t else "Presiona H"
			elif inv.fibra < 3:
				s = "Junta fibra para una venda   %d / 3" % inv.fibra
				c = "Son las plantas amarillentas. El rombo marca la más cercana"
			else:
				s = "Fabrica una venda"
				c = "Toca la mochila de arriba y luego toca Venda" if t else "Tab abre el inventario. Elige Venda"
		4:
			if _hay_despojo():
				s = "Despoja al animal que cazaste"
				c = "Acércate y toca el letrero. También recuperas flechas" if t else "Acércate y presiona E. También recuperas flechas"
			elif inv.flechas <= 0:
				c = "Sin flechas. Ocho más cuestan 2 de madera y 1 de piedra"
			elif t:
				c = "Agáchate. Mantén el arco para tensar y suéltalo. La cabeza duele el doble"
			else:
				c = "C para agacharte. Clic derecho tensa, clic izquierdo suelta. La cabeza duele el doble"
		5: c = "El ojo enciende tu instinto y las huellas brillan" if t else "V enciende tu instinto y las huellas brillan"
		6: c = "Cuando brillen en rojo, esquiva%s. La cabeza rompe su cristal más rápido" % ("" if t else " con Alt")
		9: c = "La radio está junto a la mesa de la estación"
		10: c = "Dispárales o golpéalos con el machete. No están solos"
		11:
			s = "Fabrica el antídoto"
			c = "Muestras %d de 3. Hierba curativa %d de 4" % [mini(inv.muestra, 3), mini(inv.hierba, 4)]
			if inv.muestra >= 3 and inv.hierba >= 4:
				c = "Ya tienes todo. Toca la mochila y luego Antídoto" if t else "Ya tienes todo. Tab abre el inventario"
		12: c = "Lleva flechas, vendas y trampas"
	return [s, c]

func pide() -> String:
	# botón que toca usar ahora, para resaltarlo
	var inv: Dictionary = Estado.partida.inv
	if paso() == 3:
		return "curar" if inv.vendas > 0 else ("vendas" if inv.fibra >= 3 else "")
	return "antidoto" if paso() == 11 and inv.muestra >= 3 and inv.hierba >= 4 else ""

func _hay_despojo() -> bool:
	return juego.interactivos.any(func(u): return is_instance_valid(u.get("animal")) and juego._familia(u.animal.tipo) in ["venado", "carpincho"])

func _cerca_de(que: String, f: Callable):
	# buscar entre cientos de cosas dos veces por segundo basta
	var ya := Time.get_ticks_msec()
	if que != _busca_que or ya - _busca_t > 500:
		_busca_que = que
		_busca_t = ya
		_busca = f.call()
	return _busca

func _recurso(l: Array):
	var j: Vector3 = juego.jugador.global_position
	var ya := Time.get_ticks_msec() / 1000.0
	var md := 1e9
	var m = null
	for c in juego.cosas:
		if c.que in l and ya > c.t:
			var x: float = c.pos.distance_squared_to(j)
			if x < md:
				md = x
				m = c.pos
	return m

func _animal(l: Array):
	var x = juego.manadas.cerca(juego.jugador.global_position, l)
	return x.pos if x != null else null

func _fibra_junto_al_fuego() -> void:
	# la fogata gasta la fibra que traías y la venda pide tres: que nunca falte cerca
	var c: Vector3 = juego.mundo.sitios.campamento
	var n := 0
	for k in 40:
		var a := k * 2.4 + 0.7
		var p: Vector3 = juego.mundo.suelo(c.x + cos(a) * (6.0 + k * 0.25), c.z + sin(a) * (6.0 + k * 0.25))
		if n < 5 and p.y > 0.6 and juego.mundo.pendiente(p.x, p.z) < 0.4:
			juego.agregar_cosa("fibra", p)
			n += 1

func marca():
	# lugar al que apunta la brújula, o null
	var s: Dictionary = juego.mundo.sitios
	var inv: Dictionary = Estado.partida.inv
	match paso():
		1:
			var l := (["madera"] if inv.madera < 4 else []) + (["fibra"] if inv.fibra < 2 else [])
			return _cerca_de("recursos%d" % l.size(), _recurso.bind(l))
		3: return _cerca_de("fibra", _recurso.bind(["fibra"])) if inv.fibra < 3 and inv.vendas <= 0 else null
		4:
			for u in juego.interactivos:
				if is_instance_valid(u.get("animal")) and juego._familia(u.animal.tipo) in ["venado", "carpincho"]:
					return u.pos
			return _cerca_de("presa", _animal.bind(["venado", "cierva", "carpincho"]))
		11:
			if inv.hierba < 4:
				return _cerca_de("hierba", _recurso.bind(["hierba"]))
			return _cerca_de("muestra", _animal.bind(["jaguar_mutante", "ciervo_mutante"])) if inv.muestra < 3 else null
		0: return s.bote
		2: return s.campamento
		5: return s.mirador
		6: return _cerca_de("mutante", _animal.bind(["jaguar_mutante", "ciervo_mutante"])) if juego.jugador.global_position.distance_to(Vector3(125, 0, 95)) < 60.0 or juego.mundo.contaminado(juego.jugador.global_position) else Vector3(125, 0, 95)
		7, 8, 9: return s.estacion
		10:
			var m = null
			var md := 1e9
			for n in _nidos:
				var d: float = n.pos.distance_to(juego.jugador.global_position)
				if d < md:
					md = d
					m = n.pos
			return m
		12: return s.arena
	return null

func marca_encargo():
	# lugar del encargo que se está siguiendo, o null
	var id: String = Estado.partida.sigue
	if id == "" or not Estado.partida.encargos.has(id):
		return null
	if id == "carta":
		return juego.mundo.sitios.estacion
	var j: Vector3 = juego.jugador.global_position
	var m = null
	var md := 1e9
	for q in _lugares:
		if q.encargo != id or q.hecho:
			continue
		var p: Vector3 = q.ser.pos if q.get("ser") != null else q.pos
		if id == "tomas":
			return p  # estas van en orden
		if p.distance_to(j) < md:
			md = p.distance_to(j)
			m = p
	return m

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
	_radio(s.estacion + Vector3(-1.2, 0.95, -2.4))
	_poner_encargos()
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
	if paso() == 3:
		_fibra_junto_al_fuego()
	if Estado.partida.final == "antidoto":
		m.poner_mancha(Vector3(m.mancha.x, m.mancha.y, 1.0))
		get_tree().call_group("cristales", "hide")

func _nota(id: String, p: Vector3, texto: String, radio := 2.2) -> void:
	if p.y == 0 or id in ["bote", "campamento", "mirador", "nido"] or id.begins_with("tomas"):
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
		if id == "estacion" and paso() in [7, 8]:
			if paso() == 7:
				_avanzar(true)
			_avanzar()
			Estado.son("radio", -4)
			juego.hud.decir("Eso... ¿es la radio?", 5)
		if id == "mirador":
			empezar_encargo("tomas")
		if id == "oeste" and paso() > 9:
			empezar_encargo("carta")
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
				_fibra_junto_al_fuego()
				juego.hud.decir("Techo y fuego. Ahora, esta herida.", 5)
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
		juego.hud.escena(["Primero enfermó el río. Después, mi hermana.", "Junto al agua siempre aparecían las mismas huellas.\nUn animal que nadie ha podido nombrar.", "Le prometí a Nela volver con la cura.\nLo seguí tres semanas, río arriba, hasta donde se acaban los mapas.", "Esta noche, él me encontró primero."], func():
			juego.jugador.libre = true
			juego.hud.aviso("CAPÍTULO 1", "La Orilla", "paw-print")
			juego.hud.decir("Sin bote no hay regreso. Veamos qué quedó.", 5))
	elif paso() in [13, 14]:
		Estado.partida.paso = 12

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
			if paso() == 4 and juego._familia(x.tipo) in ["venado", "carpincho"]:
				_avanzar()
				juego.hud.decir("Algo grande pasó por aquí mientras cazaba. Son sus huellas.", 6)
		"cura":
			if paso() == 3 and Estado.partida.cuenta >= 1:
				_avanzar()
				juego.hud.decir("Mejor. Con algo de comer aguanto otro día.", 5)
		"muerte":
			if x.t.get("leyenda", false):
				_leyenda(x)
			if paso() == 6 and x.t.get("mutante", false):
				Estado.partida.cuenta += 1
				if Estado.partida.cuenta >= 2:
					_avanzar()
					juego.hud.decir("Es la misma luz que Nela tiene bajo la piel. Hay una antena al norte del lago.", 7)
		"jefe":
			_alfa = x
			_avanzar()
			juego.hud.platica([["", "Está cansado. No aparta la mirada."], ["Inés", "Solo hay uno. Nadie te va a culpar si es para ella."], ["Inés", "Pero si es para él, el agua se limpia. Para Nela y para todos. Solo que tarda."]])
			var u := {"pos": x.global_position, "radio": 5.5, "texto": "Cazarlo y llevarle el antídoto a Nela", "texto2": "Darle el antídoto a él", "activo": true}
			u["usar"] = func(): _final("caza", u)
			u["usar2"] = func(): _final("antidoto", u)
			juego.interactivos.append(u)
		"revive":
			if paso() == 13:
				Estado.partida.paso = 12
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
		h.visible = paso() == 5
	if paso() == 3:
		if Estado.partida.cuenta == 0 and Estado.partida.inv.vendas > 0:
			Estado.partida.cuenta = 1
			juego.hud.mision_nueva = 1.0
		elif juego.jugador.vida >= Estado.vida_max() - 1 and juego.jugador.libre:
			# también vale haber descansado junto al fuego
			Estado.partida.cuenta = 1
			evento("cura", null)
	if paso() == 10 and _nidos.is_empty():
		_avanzar()
	if paso() == 11 and Estado.partida.inv.antidoto > 0:
		_avanzar()
		juego.hud.platica([["", "Un frasco. Una dosis."], ["Inés", "Él vuelve siempre al claro del este. Ahí le enseñé a traer la pelota."]])
	if paso() == 7 and j.distance_to(s.estacion) < 24.0:
		_avanzar()
		juego.hud.decir("Paredes, en medio de la nada. Alguien trabajaba aquí.", 5)
	if paso() == 5 and not _escena and j.distance_to(s.mirador) < 13.0:
		_encuentro()
	if paso() == 12 and not _escena and j.distance_to(s.arena) < 17.0:
		_pelea_final()
	_ver_encargos(j)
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
	jug.temblar(2.0)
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
	get_tree().create_timer(9.0, false).timeout.connect(func(): empezar_encargo("leyendas"))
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
	juego.jugador.temblar(2.0)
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
	Estado.dar("antidoto", -1)
	var carta: bool = "carta" in Estado.partida.encargos_hechos
	if como == "caza":
		Estado.son("critico", 0)
		_alfa.estado = "muerto"
		var l := ["No se defendió.", "Nela abrió los ojos a los dos días.\nMe preguntó cuánto me había costado.", "No supe qué contestarle.", "El río sigue brillando. Cada semana llega alguien nuevo con fiebre,\ny ya no queda nada que darle."]
		l.append("Inés no volvió a llamar." if carta else "La radio sigue encendida. No me atrevo a contestar.")
		juego.hud.escena(l + ["FIN"], _despues)
	else:
		Estado.son("instinto", 0)
		var m = juego.mundo
		var t := create_tween()
		t.tween_method(func(r): m.poner_mancha(Vector3(m.mancha.x, m.mancha.y, r)), m.mancha.z, 1.0, 9.0)
		var l := ["Bajé el arco.", "La luz de su lomo se fue apagando, despacio,\ncomo una brasa bajo la lluvia.", "Al amanecer se levantó, me miró una última vez y se fue hacia los árboles.", "Cuando llegué a casa, el río ya bajaba claro.\nNela tardó todo el invierno en sanar. Pero sanó."]
		l.append("Inés vino en primavera, con la carta de su mamá en el bolsillo.\nTrajo una manta vieja, por si él quería volver a dormir en ella." if carta else "En el pueblo todavía preguntan si lo encontré.\nLes digo que no existe.")
		juego.hud.escena(l + ["FIN"], _despues)

func _despues() -> void:
	if _alfa and is_instance_valid(_alfa):
		juego.animales.erase(_alfa)
		_alfa.queue_free()
	_alfa = null
	if Estado.partida.final == "antidoto":
		get_tree().call_group("cristales", "hide")
		for a in juego.animales.duplicate():
			if a.t.get("mutante", false) and a.ser == null:
				juego.quitar_animal(a)
		juego.manadas.sanar()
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
		juego.hud.aviso("MUTACIÓN", "El agua que tragaste despertó. Hay un nuevo camino de habilidades", "dna2")
	if paso() == 10:
		Estado.partida.cuenta = Estado.partida.nidos.size()
		if _nidos.is_empty():
			_avanzar()
			juego.hud.platica([["Inés", "La lectura del agua está bajando. ¡Lo lograste!"], ["Inés", "Ahora el antídoto. Tres muestras y cuatro hierbas azules. Tú decides para quién."]])
		else:
			juego.hud.decir(["Dos más, y el río deja de recibir veneno.", "Uno más."][clampi(Estado.partida.nidos.size() - 1, 0, 1)], 5)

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

# ---------- la radio ----------
func _radio(p: Vector3) -> void:
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.45, 0.2)
	l.light_energy = 0.7
	l.omni_range = 2.4
	juego.add_child(l)
	l.global_position = p + Vector3(0, 0.4, 0)
	var u := {"pos": p, "radio": 2.4, "texto": "Usar la radio", "activo": true}
	u["usar"] = func(): _hablar()
	juego.interactivos.append(u)

func _hablar() -> void:
	Estado.son("radio", -4)
	var hud = juego.hud
	if paso() < 9:
		hud.decir("Solo estática. Tal vez la bitácora diga algo.", 4)
		return
	if paso() == 9:
		_avanzar()
		hud.platica([["Radio", "...aquí Inés Montiel, en la frecuencia de siempre. Once años llamando. Si alguien me escucha..."], ["Tú", "Te escucho."], ["Inés", "¿Quién habla? ¿Dónde está mi mamá?"], ["Tú", "Aquí no hay nadie desde hace mucho. Dejó su bitácora."],
			["Inés", "...El cachorro que menciona dormía a los pies de mi cama. Yo le puse Primero."], ["Tú", "Mi hermana tiene la fiebre. ¿El antídoto la cura?"], ["Inés", "Sí. Pero alcanza para uno. Y mientras haya nidos, el agua va a seguir enfermando gente."], ["Inés", "Son tres. Rómpelos y luego hablamos de para quién es."]], func():
				empezar_encargo("radio")
				empezar_encargo("agua")
				if "oeste" in Estado.partida.notas:
					empezar_encargo("carta"))
		return
	if Estado.partida.encargos.has("carta"):
		hud.platica([["Tú", "Encontré una carta de tu mamá. Dice: \"Inés: el valle es hermoso. Quise que lo vieras y no supe cuidarlo\"."], ["Tú", "\"Tu cachorro creció. Cuando canto lo que te cantaba a ti, se acuesta y cierra los ojos\"."], ["Inés", "..."], ["Inés", "Gracias. Llevaba once años preguntándome si se acordaba de mí."]])
		cumplir("carta", 0)
		return
	if hud.callado():
		var l := ["Si ves zopilotes dando vueltas, hay carne abajo. O problemas.", "Los animales bajan a beber al amanecer y al atardecer. Mi mamá los contaba desde la ventana.", "Cuando un mutante brille en rojo, quítate de enfrente. Eso me lo enseñó Tomás."]
		if paso() == 15 and Estado.partida.final == "antidoto":
			l = ["Ayer lo escuché por la radio. Estaba ronroneando.", "El agua sale limpia. Voy a ir. Esta vez sí voy a ir."]
		hud.platica([["Inés", l[randi() % l.size()]]])

# ---------- encargos ----------
func empezar_encargo(id: String) -> void:
	if Estado.partida.encargos.has(id) or id in Estado.partida.encargos_hechos:
		return
	Estado.partida.encargos[id] = []
	if Estado.partida.sigue == "":
		Estado.partida.sigue = id
	var e: Array = ENCARGOS[id]
	juego.hud.aviso("NUEVO ENCARGO", e[0], e[1])
	if id != "carta":
		juego.hud.platica([["", e[5]]])

func hechos(id: String) -> int:
	return ENCARGOS[id][3] if id in Estado.partida.encargos_hechos else Estado.partida.encargos.get(id, []).size()

func cumplir(id: String, i: int) -> void:
	# marca la parte i de un encargo; al completar todas da el premio
	empezar_encargo(id)
	var l: Array = Estado.partida.encargos.get(id, [])
	if i in l.map(func(x): return int(x)):
		return
	l.append(i)
	for q in _lugares:
		if q.encargo == id and q.i == i:
			q.hecho = true
	var e: Array = ENCARGOS[id]
	juego.hud.xp(45, Estado.ganar_xp(45))
	Estado.son("f_hallazgo", -5)
	if l.size() < e[3]:
		juego.hud.aviso_corto("%s   %d / %d" % [e[0], l.size(), e[3]])
		juego.guardar()
		return
	Estado.partida.encargos.erase(id)
	Estado.partida.encargos_hechos.append(id)
	match id:
		"tomas": Estado.partida.equipo.append("arco_guia")
		"leyendas": Estado.partida.equipo.append("manto")
		"agua": Estado.partida.equipo.append("raiz")
		"carta": Estado.ganar_xp(105)
	Estado.partida.puntos += 1
	juego.hud.aviso("ENCARGO CUMPLIDO", e[0], e[1])
	juego.hud.aviso("RECOMPENSA", e[4], "upgrade")
	if id == "radio":
		juego.hud.platica([["Inés", "Puedo ver el valle entero. Es... es como en las fotos de mi mamá."], ["Inés", "Te voy marcando las manadas en el mapa."]])
	if Estado.partida.sigue == id:
		Estado.partida.sigue = ""
		for k in Estado.partida.encargos:
			Estado.partida.sigue = k
			break
	Estado.cambio.emit()
	juego.guardar()

func _hecho(id: String, i: int) -> bool:
	return id in Estado.partida.encargos_hechos or i in Estado.partida.encargos.get(id, []).map(func(x): return int(x))

func _lugar(id: String, i: int, p: Vector3, texto: String, usar: Callable, radio := 2.6) -> Dictionary:
	var q := {"encargo": id, "i": i, "pos": p, "hecho": _hecho(id, i), "ser": null, "animal": null}
	if not q.hecho and texto != "":
		var u := {"pos": p, "radio": radio, "texto": texto, "activo": true}
		u["usar"] = func():
			juego.interactivos.erase(u)
			usar.call(q)
		juego.interactivos.append(u)
	_lugares.append(q)
	return q

func _luz(p: Vector3, c: Color, e: float, r: float) -> OmniLight3D:
	var l := OmniLight3D.new()
	l.light_color = c
	l.light_energy = e
	l.omni_range = r
	juego.add_child(l)
	l.global_position = p
	return l

func _poner_encargos() -> void:
	var m = juego.mundo
	# el camino de Tomás, hacia el oeste
	var ct := [m.seco(-95, 70), m.seco(-165, 40), m.seco(-235, 85), m.seco(-255, 15)]
	for i in 4:
		var p: Vector3 = ct[i]
		var o: Node3D = Modelo.objeto(juego, [["rama"], ["fogata_piedras"], ["tronco"], ["lona", "palos"]][i])
		o.global_position = p + Vector3(0, 0.02, 0) + (Vector3(1.4, 0, -1.0) if i == 3 else Vector3.ZERO)
		var luz := _luz(p + Vector3(0, 0.7, 0), Color(1, 0.8, 0.45), 0.8 if not _hecho("tomas", i) else 0.0, 3.0)
		_lugar("tomas", i, p, ["Examinar la cuerda", "Examinar la fogata", "Leer la marca", "Acercarte"][i], func(_q):
			luz.light_energy = 0.0
			Estado.partida.notas.append("tomas%d" % (i + 1))
			juego.hud.leer(NOTAS["tomas%d" % (i + 1)][0], NOTAS["tomas%d" % (i + 1)][1])
			cumplir("tomas", i))
	# antenas repetidoras
	var ca := [m.seco(-330, -240), m.seco(370, -170), m.seco(-190, 330)]
	for i in 3:
		var p: Vector3 = ca[i]
		var a := Modelo.objeto(juego, ["antena"], true)
		a.global_position = p + Vector3(1.6, -0.2, 0)
		var on := _hecho("radio", i)
		var luz := _luz(p + Vector3(1.6, 8.6, 0), Color(1, 0.25, 0.15) if not on else Color(0.4, 1, 0.6), 3.0, 14.0)
		_lugar("radio", i, p, "Encender la antena", func(_q):
			luz.light_color = Color(0.4, 1, 0.6)
			Estado.son("radio", -2)
			revelar(p, 250.0)
			juego.hud.platica([["Inés", ["¡Te veo! Bueno, veo un puntito verde. Hola, puntito.", "Mi mamá subió esa antena sola. Tenía miedo a las alturas.", "Desde ahí se escucha el río. Déjame oírlo un momento."][i]]])
			cumplir("radio", i), 3.4)
	# barriles que gotean
	var cb := [Vector2(125, 110), Vector2(190, 330), Vector2(330, 120), Vector2(70, 250)]
	for i in 4:
		var p: Vector3 = _orilla_cerca(cb[i])
		var ba := Modelo.objeto(juego, ["barril"], true)
		ba.global_position = p + Vector3(0, 0.25, 0)
		ba.rotation = Vector3(PI / 2, i * 1.3, 0)
		var luz := _luz(p + Vector3(0, 0.8, 0), Color(0.6, 0.2, 1.0), 2.5 if not _hecho("agua", i) else 0.0, 7.0)
		_lugar("agua", i, p, "Cerrar el barril", func(_q):
			luz.light_energy = 0.0
			ba.rotation = Vector3(0, i * 1.3, 0)
			ba.global_position = p
			Estado.son("clava1", -2)
			cumplir("agua", i))
	# animales atrapados
	var cj := [["cria", m.seco(40, -215)], ["ocelote", m.seco(-120, -190)], ["cria_carpincho", m.seco(-70, 170)], ["jaguar", m.seco(-280, -90)]]
	for i in 4:
		var p: Vector3 = cj[i][1]
		if not _hecho("trampas", i):
			Modelo.objeto(juego, ["trampa"]).global_position = p + Vector3(0, 0.03, 0)
		var q := _lugar("trampas", i, p, "Liberar", func(q):
			if q.animal:
				q.animal.fijo = false
				q.animal.t = q.animal.t.duplicate()
				q.animal.t.erase("dano")
				q.animal.estado = "huye"
				q.animal._espera = 4.0
				var a = q.animal
				get_tree().create_timer(14.0, false).timeout.connect(func():
					if is_instance_valid(a) and a in juego.animales and a.estado != "muerto":
						juego.quitar_animal(a))
			Estado.son("clava", -2)
			if i == 3:
				juego.hud.decir("Me miró. No atacó. Creo que entendió.", 5)
			cumplir("trampas", i))
		q.que = cj[i][0]
	# leyendas
	var cl := [["corona", m.seco(-375, -40)], ["sombra", m.seco(-110, 385)], ["abuelo", _orilla_cerca(Vector2(-300, 165))]]
	for i in 3:
		var q := _lugar("leyendas", i, cl[i][1], "", Callable())
		if not q.hecho:
			q.ser = juego.manadas.agregar(cl[i][0], cl[i][1])
			q.ser.unico = true

func _orilla_cerca(c: Vector2) -> Vector3:
	var m = juego.mundo
	for k in 900:
		var a := k * 2.4
		var r := sqrt(k) * 4.0
		var h: float = m.altura(c.x + cos(a) * r, c.y + sin(a) * r)
		if h > 0.3 and h < 0.8:
			return Vector3(c.x + cos(a) * r, h, c.y + sin(a) * r)
	return m.suelo(c.x, c.y)

func _leyenda(a) -> void:
	cumplir("leyendas", ["corona", "sombra", "abuelo"].find(a.tipo))
	juego.hud.aviso("LEYENDA", a.t.nombre, "tiger-head")

func _ver_encargos(j: Vector3) -> void:
	for q in _lugares:
		if q.hecho or q.encargo != "trampas":
			continue
		var d: float = q.pos.distance_to(j)
		if q.animal == null and d < 46.0:
			q.animal = juego.crear_animal(q.que, q.pos)
			q.animal.fijo = true
			q.animal.casa = q.pos
			q.animal.animar("attack", 0.45)
		elif q.animal != null and d > 70.0:
			juego.quitar_animal(q.animal)
			q.animal = null
		if d < 15.0 and not Estado.partida.encargos.has("trampas") and paso() > 2:
			empezar_encargo("trampas")
	if Engine.get_process_frames() % 40 == 0:
		revelar(j, 62.0)

# ---------- mapa que se va descubriendo ----------
const LADO_MAPA := 32
var _desc := {}
var tex_niebla: ImageTexture

func revelar(p: Vector3, radio: float) -> void:
	if _desc.is_empty():
		for k in Estado.partida.descubierto:
			_desc[int(k)] = true
	var nuevo := tex_niebla == null
	var c := TAM_MAPA / LADO_MAPA
	for j in LADO_MAPA:
		for i in LADO_MAPA:
			var k := j * LADO_MAPA + i
			if not _desc.has(k) and Vector2((i + 0.5) * c - 512 - p.x, (j + 0.5) * c - 512 - p.z).length() < radio:
				_desc[k] = true
				Estado.partida.descubierto.append(k)
				nuevo = true
	if nuevo:
		var im := Image.create(LADO_MAPA, LADO_MAPA, false, Image.FORMAT_RGBA8)
		for k in LADO_MAPA * LADO_MAPA:
			im.set_pixel(k % LADO_MAPA, k / LADO_MAPA, Color(0.05, 0.045, 0.035, 0.0 if _desc.has(k) else 0.94))
		tex_niebla = ImageTexture.create_from_image(im)
const TAM_MAPA := 1024.0
