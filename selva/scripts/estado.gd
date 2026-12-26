extends Node
# Lo que se guarda entre sesiones, las habilidades, la configuración y el sonido.

signal cambio

const HABILIDADES := {
	# id: [camino, posición en la rama 1..6, costo, icono, nombre, descripción]
	"ojo": ["rastreador", 1, 1, "footprint", "Ojo de cazador", "Tu instinto dura el doble."],
	"silencio": ["rastreador", 2, 1, "hidden", "Paso silencioso", "Los animales tardan más en notarte."],
	"vista": ["rastreador", 3, 1, "semi-closed-eye", "Vista aguda", "El instinto marca presas mucho más lejos."],
	"corredor": ["rastreador", 4, 2, "sprint", "Corredor", "Correr cansa un 40% menos."],
	"manos": ["rastreador", 5, 2, "high-grass", "Manos rápidas", "Recoges el doble de recursos."],
	"presa": ["rastreador", 6, 3, "spyglass", "Presa marcada", "Lo que marcas con el instinto recibe 35% más daño."],
	"pulso": ["arquero", 1, 1, "bow-arrow", "Pulso firme", "Tus flechas hacen 20% más daño."],
	"recupera": ["arquero", 2, 1, "arrow-cluster", "Recuperar flechas", "Al despojar un animal recuperas todas tus flechas, no solo la mitad."],
	"doble": ["arquero", 3, 2, "high-shot", "Doble flecha", "Disparas dos flechas al mismo tiempo. La segunda hace la mitad del daño."],
	"fuego": ["arquero", 4, 2, "flaming-arrow", "Flecha de fuego", "Tus flechas queman durante cuatro segundos."],
	"tensado": ["arquero", 5, 2, "target-arrows", "Tensado rápido", "Disparas un 40% más rápido."],
	"tiempo": ["arquero", 6, 3, "hourglass", "Concentración", "Al apuntar, el mundo va más lento mientras tengas energía."],
	"vida": ["superviviente", 1, 1, "health-normal", "Resistencia", "Tienes 30 puntos más de vida."],
	"filo": ["superviviente", 2, 1, "stone-spear", "Filo pesado", "El machete hace 40% más daño."],
	"trampero": ["superviviente", 3, 1, "wolf-trap", "Trampero", "Tus trampas hacen el doble de daño y atrapan más tiempo."],
	"cocinero": ["superviviente", 4, 2, "campfire", "Cocinero", "La carne cura el doble."],
	"vendaje": ["superviviente", 5, 2, "bandage-roll", "Vendaje experto", "Las vendas curan toda la vida."],
	"oso": ["superviviente", 6, 3, "bear-face", "Segunda oportunidad", "Una vez por descanso, sobrevives a un golpe mortal."],
	"sangre": ["mutacion", 1, 2, "drop", "Sangre verde", "Te curas solo muy rápido, pero tienes 20 puntos menos de vida."],
	"rugido": ["mutacion", 2, 3, "sensuousness", "Rugido", "Aturdes a todos los animales cercanos."],
}
const REQUIERE := {1: [], 2: [1], 3: [1], 4: [2], 5: [2, 3], 6: [4, 5]}
const RECETAS := [
	["flechas", 8, "Flechas", "arrow-cluster", {"madera": 2, "piedra": 1}, "Para el arco."],
	["vendas", 1, "Venda", "bandage-roll", {"fibra": 3}, "Cura 45 de vida."],
	["trampas", 1, "Trampa", "wolf-trap", {"madera": 3, "piedra": 3, "fibra": 1}, "Atrapa al primero que la pise."],
	["antidoto", 1, "Antídoto", "test-tubes", {"muestra": 3, "hierba": 4}, "Alcanza para una persona."],
	# cantidad 0 = equipo que se hace una sola vez y se lleva siempre
	["arco", 0, "Arco reforzado", "bow-arrow", {"madera": 8, "cuero": 3}, "Tus flechas hacen 20% más daño."],
	["peto", 0, "Peto de cuero", "animal-hide", {"cuero": 6, "fibra": 5}, "Recibes 20% menos daño."],
	["botas", 0, "Botas suaves", "sprint", {"cuero": 3, "fibra": 4}, "Haces 20% menos ruido."],
	["filo", 0, "Filo de cristal", "machete", {"muestra": 3, "piedra": 6}, "El machete hace 30% más daño."],
]
const REGALOS := {"arco_guia": ["Arco de Tomás", "high-shot", "25% más daño con el arco."], "manto": ["Manto de leyenda", "tiger-head", "12% menos daño."], "raiz": ["Raíz del valle", "health-normal", "25 puntos más de vida."]}
const RECURSOS := {
	"madera": ["Madera", "wood-pile"], "piedra": ["Piedra", "stone-pile"], "fibra": ["Fibra", "high-grass"], "hierba": ["Hierba curativa", "herbs-bundle"],
	"carne": ["Carne", "meat"], "cuero": ["Cuero", "animal-hide"], "muestra": ["Muestra mutante", "test-tubes"],
	"flechas": ["Flechas", "arrow-cluster"], "vendas": ["Vendas", "bandage-roll"], "trampas": ["Trampas", "wolf-trap"], "antidoto": ["Antídoto", "test-tubes"],
}

var partida := {}
var config := {"calidad": 2, "vegetacion": 2, "sombras": 2, "ssao": true, "niebla": true, "vsync": true, "limite": 0, "escala": 100, "fov": 70, "completa": true,
	"general": 80, "musica": 55, "efectos": 85, "sensibilidad": 50, "invertir": false, "ayuda_punteria": true, "subtitulos": true, "dificultad": 1, "temblor": true, "luz": 1, "acabado": true, "auto": true, "perfil": 0, "contador": false}
# perfil del celular: lo que cambia entre Fluido y Detallado
const PERFIL := [
	{"lineas": 830.0, "pasto": 9.0, "briznas": 26, "ancho": 1.45, "arbol": 26.0, "arbol_medio": 52.0, "bajas": 0.8, "sombra": 15.0, "suelo": 118.0, "animales": 12, "lejos": 85.0, "aves": 0.34, "vida": 38.0},
	{"lineas": 1050.0, "pasto": 12.0, "briznas": 34, "ancho": 1.15, "arbol": 44.0, "arbol_medio": 92.0, "bajas": 1.0, "sombra": 26.0, "suelo": 118.0, "animales": 15, "lejos": 125.0, "aves": 0.5, "vida": 52.0}]
var probando := false
var movil := OS.has_feature("web") or "--movil" in OS.get_cmdline_user_args()  # versión de navegador: todo más ligero
var tactil := "--tactil" in OS.get_cmdline_user_args()

var _musica: AudioStreamPlayer
var _musica_b: AudioStreamPlayer
var _pista := ""
var _ambiente := {}
var _cache := {}
var _guardados := []

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if OS.has_feature("web") and DisplayServer.is_touchscreen_available():
		tactil = true
	if movil:
		config.merge({"calidad": 0, "vegetacion": 1, "sombras": 1, "ssao": false, "niebla": false, "escala": 80, "completa": false, "luz": 0, "acabado": false}, true)
		Engine.max_physics_steps_per_frame = 4
	for b in ["Musica", "Efectos"]:
		AudioServer.add_bus()
		AudioServer.set_bus_name(AudioServer.bus_count - 1, b)
	_musica = _reproductor("Musica")
	_musica_b = _reproductor("Musica")
	var f := FileAccess.open("user://config.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			for k in d:
				if config.has(k):
					config[k] = d[k]
	nueva()
	aplicar_config()

func _reproductor(bus: String) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.bus = bus
	add_child(p)
	return p

# ---------- partida ----------
func nueva() -> void:
	partida = {"nivel": 1, "xp": 0, "puntos": 0, "habilidades": [], "paso": 0, "cuenta": 0, "hora": 0.29, "campamentos": [], "pos": [], "vida": 62.0, "notas": [],
		"bestiario": {}, "nidos": [], "final": "", "mutacion": false, "oso_usado": false,
		"version": 4, "vistos": [], "equipo": [], "encargos": {}, "encargos_hechos": [], "sigue": "", "descubierto": [],
		"inv": {"madera": 0, "piedra": 0, "fibra": 0, "hierba": 0, "carne": 0, "cuero": 0, "muestra": 0, "flechas": 12, "vendas": 0, "trampas": 0, "antidoto": 0}}

func hay_partida() -> bool:
	return FileAccess.file_exists("user://partida.json")

func guardar() -> void:
	if probando:
		return
	var f := FileAccess.open("user://partida.json", FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(partida))

func cargar() -> bool:
	var f := FileAccess.open("user://partida.json", FileAccess.READ)
	if not f:
		return false
	var d = JSON.parse_string(f.get_as_text())
	if not d is Dictionary:
		return false
	nueva()
	if not d.has("version"):
		# partidas de la versión 0.3: la historia tiene dos pasos más
		d.paso = [0, 1, 2, 4, 5, 6, 7, 8, 10, 11, 12, 12, 12, 15][clampi(int(d.get("paso", 0)), 0, 13)]
	for k in d:
		if k == "inv":
			for r in d.inv:
				partida.inv[r] = int(d.inv[r])
		else:
			partida[k] = d[k]
	for k in ["nivel", "xp", "puntos", "paso", "cuenta"]:
		partida[k] = int(partida[k])
	return true

func tiene(id: String) -> bool:
	return id in partida.habilidades

func lleva(id: String) -> bool:
	return id in partida.equipo

func vida_max() -> float:
	return 100.0 + (25.0 if lleva("raiz") else 0.0) + (partida.nivel - 1) * 4.0 + (30.0 if tiene("vida") else 0.0) - (20.0 if tiene("sangre") else 0.0)

func id_de(camino: String, pos: int) -> String:
	for id in HABILIDADES:
		if HABILIDADES[id][0] == camino and HABILIDADES[id][1] == pos:
			return id
	return ""

func puede_aprender(id: String) -> bool:
	var h: Array = HABILIDADES[id]
	if tiene(id) or partida.puntos < h[2]:
		return false
	return desbloqueada(id)

func desbloqueada(id: String) -> bool:
	var h: Array = HABILIDADES[id]
	if h[0] == "mutacion":
		return partida.mutacion and (h[1] == 1 or tiene("sangre"))
	var req: Array = REQUIERE[h[1]]
	if req.is_empty():
		return true
	for p in req:
		if tiene(id_de(h[0], p)):
			return true
	return false

func aprender(id: String) -> bool:
	if not puede_aprender(id):
		son("no")
		return false
	partida.puntos -= HABILIDADES[id][2]
	partida.habilidades.append(id)
	son("f_habil", -4)
	cambio.emit()
	return true

func reasignar() -> void:
	for id in partida.habilidades:
		partida.puntos += HABILIDADES[id][2]
	partida.habilidades = []
	son("equipa")
	cambio.emit()

func xp_para(nivel: int) -> int:
	return 60 + nivel * 45

func ganar_xp(n: int) -> bool:
	partida.xp += n
	var subio := false
	while partida.xp >= xp_para(partida.nivel):
		partida.xp -= xp_para(partida.nivel)
		partida.nivel += 1
		partida.puntos += 1
		subio = true
	if subio:
		son("f_nivel", -4)
	cambio.emit()
	return subio

func dar(que: String, n: int) -> void:
	partida.inv[que] = maxi(0, partida.inv.get(que, 0) + n)
	cambio.emit()

func puede_fabricar(r: Array) -> bool:
	if r[1] == 0 and lleva(r[0]):
		return false
	for k in r[4]:
		if partida.inv.get(k, 0) < r[4][k]:
			return false
	return true

func fabricar(r: Array) -> bool:
	if not puede_fabricar(r):
		son("no")
		return false
	for k in r[4]:
		partida.inv[k] -= r[4][k]
	if r[1] == 0:
		partida.equipo.append(r[0])
	else:
		partida.inv[r[0]] += r[1]
	son("fabrica")
	cambio.emit()
	return true

# ---------- configuración ----------
func perfil(que: String) -> Variant:
	return PERFIL[clampi(int(config.perfil), 0, 1)][que]

func guardar_config() -> void:
	if not probando:
		var f := FileAccess.open("user://config.json", FileAccess.WRITE)
		if f:
			f.store_string(JSON.stringify(config))
	aplicar_config()

func escala_3d() -> float:
	var e: float = config.escala / 100.0
	if movil:
		# los celulares tienen pantallas de muchísimos puntos: con unas líneas menos ya se ve nítido
		var alto := float(DisplayServer.window_get_size().y)
		e *= minf(1.0, perfil("lineas") / maxf(alto, 1.0))
	return e

func aplicar_config() -> void:
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(config.general / 100.0, 0.0001)))
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Musica"), linear_to_db(maxf(config.musica / 100.0, 0.0001)) - 4.0)
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Efectos"), linear_to_db(maxf(config.efectos / 100.0, 0.0001)))
	if not probando and not movil and DisplayServer.get_name() != "headless":
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if config.vsync else DisplayServer.VSYNC_DISABLED)
		var modo := DisplayServer.WINDOW_MODE_FULLSCREEN if config.completa else DisplayServer.WINDOW_MODE_WINDOWED
		if DisplayServer.window_get_mode() != modo:
			DisplayServer.window_set_mode(modo)
	Engine.max_fps = [0, 30, 60, 120, 144][int(config.limite)]
	var v := get_viewport()
	if v:
		var temporal: bool = int(config.calidad) == 1 and not movil
		v.scaling_3d_scale = escala_3d()
		v.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR if movil else (Viewport.SCALING_3D_MODE_FSR2 if temporal else Viewport.SCALING_3D_MODE_FSR)
		v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][int(config.calidad)]
	cambio.emit()

# ---------- sonido ----------
func _sonido(n: String) -> AudioStream:
	if not _cache.has(n):
		var lista := []
		for s in ["", "1", "2"]:
			var ruta := "res://sonidos/%s%s.mp3" % [n, s]
			if ResourceLoader.exists(ruta):
				lista.append(load(ruta))
		_cache[n] = lista
	var l: Array = _cache[n]
	return l[randi() % l.size()] if l.size() > 0 else null

func sonidos_por_preparar() -> Array:
	# solo el navegador descomprime el sonido entero la primera vez que se oye
	if not OS.has_feature("web"):
		return []
	var l := []
	for f in ResourceLoader.list_directory("res://sonidos"):
		if f.ends_with(".mp3") and not f in ["musica_tema.mp3", "musica_jefe.mp3"]:
			l.append(f)
	return l

func preparar_sonido(f: String) -> void:
	var s: AudioStream = load("res://sonidos/" + f)
	_guardados.append(s)
	if s is AudioStreamMP3 and (f.begins_with("musica_") or f in ["selva_dia.mp3", "selva_noche.mp3", "agua.mp3", "lluvia.mp3"]):
		s.loop = true
	if not AudioServer.is_stream_registered_as_sample(s):
		AudioServer.register_stream_as_sample(s)

func son(n: String, db := 0.0, tono := 1.0) -> void:
	var s := _sonido(n)
	if s == null:
		return
	var p := _reproductor("Efectos")
	p.stream = s
	p.volume_db = db
	p.pitch_scale = tono * randf_range(0.95, 1.05)
	p.finished.connect(p.queue_free)
	p.play()

func son3d(n: String, pos: Vector3, db := 0.0, tono := 1.0) -> void:
	var s := _sonido(n)
	var esc := get_tree().current_scene
	if s == null or esc == null:
		return
	var p := AudioStreamPlayer3D.new()
	p.bus = "Efectos"
	p.stream = s
	p.volume_db = db + 4.0
	p.unit_size = 9.0
	p.max_distance = 130.0
	p.pitch_scale = tono * randf_range(0.93, 1.07)
	esc.add_child(p)
	p.global_position = pos
	p.finished.connect(p.queue_free)
	p.play()

func musica(n: String) -> void:
	if n == _pista:
		return
	_pista = n
	var t := create_tween().set_parallel()
	t.tween_property(_musica, "volume_db", -60.0, 2.5)
	var otra := _musica
	_musica = _musica_b
	_musica_b = otra
	if n != "":
		var s: AudioStreamMP3 = load("res://sonidos/musica_%s.mp3" % n)
		s.loop = true
		_musica.stream = s
		_musica.volume_db = -40.0
		_musica.play()
		t.tween_property(_musica, "volume_db", 0.0, 2.0)

func ambiente(volumenes: Dictionary) -> void:
	for n in volumenes:
		if not _ambiente.has(n):
			var p := _reproductor("Efectos")
			var s: AudioStreamMP3 = load("res://sonidos/%s.mp3" % n)
			s.loop = true
			p.stream = s
			p.play()
			_ambiente[n] = p
		_ambiente[n].volume_db = linear_to_db(maxf(volumenes[n], 0.0001))
