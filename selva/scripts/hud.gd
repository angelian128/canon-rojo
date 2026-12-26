extends CanvasLayer
# Barras, objetivo, mira, mensajes y menú de pausa.

signal resume
signal quality
signal quit

var _health: ProgressBar
var _stamina: ProgressBar
var _info: Label
var _goal: Label
var _msg: Label
var _cross: Label
var _red: ColorRect
var _pause: Control
var _quality_button: Button
var _msg_time := 0.0

func _label(parent: Node, size: int) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	l.add_theme_constant_override("outline_size", 8)
	parent.add_child(l)
	return l

func _bar(parent: Node, color: Color, width: float) -> ProgressBar:
	var b := ProgressBar.new()
	b.custom_minimum_size = Vector2(width, 18)
	b.show_percentage = false
	var fill := StyleBoxFlat.new()
	fill.bg_color = color
	fill.set_corner_radius_all(6)
	var back := StyleBoxFlat.new()
	back.bg_color = Color(0, 0, 0, 0.45)
	back.set_corner_radius_all(6)
	b.add_theme_stylebox_override("fill", fill)
	b.add_theme_stylebox_override("background", back)
	parent.add_child(b)
	return b

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	_red = ColorRect.new()
	_red.set_anchors_preset(Control.PRESET_FULL_RECT)
	_red.color = Color(0.8, 0, 0, 0)
	_red.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(_red)
	var box := VBoxContainer.new()
	box.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT, Control.PRESET_MODE_MINSIZE, 32)
	box.grow_vertical = Control.GROW_DIRECTION_BEGIN
	root.add_child(box)
	_info = _label(box, 26)
	_health = _bar(box, Color(0.82, 0.2, 0.16), 340)
	_stamina = _bar(box, Color(0.93, 0.75, 0.2), 340)
	_goal = _label(root, 26)
	_goal.position = Vector2(32, 24)
	_cross = _label(root, 30)
	_cross.text = "+"
	_cross.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_cross.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_cross.grow_vertical = Control.GROW_DIRECTION_BOTH
	_msg = _label(root, 32)
	_msg.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	_msg.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_msg.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_msg.offset_top = 130
	_build_pause(root)

func _build_pause(root: Control) -> void:
	_pause = ColorRect.new()
	_pause.color = Color(0, 0.05, 0.02, 0.82)
	_pause.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_child(_pause)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	_pause.add_child(center)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 18)
	center.add_child(v)
	var title := _label(v, 56)
	title.text = "SELVA MUTANTE"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var help := _label(v, 24)
	help.text = "Moverse: W A S D          Mirar: ratón\nCorrer: Shift          Saltar / nadar: Espacio\nMachete: 1          Arco: 2\nAtacar: clic izquierdo          Apuntar: clic derecho\nPausa: Esc          Pantalla completa: F11\n\nTambién funciona con control de Xbox o PlayStation."
	help.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var play := Button.new()
	play.text = "Jugar"
	play.pressed.connect(func(): resume.emit())
	_quality_button = Button.new()
	_quality_button.pressed.connect(func(): quality.emit())
	var out := Button.new()
	out.text = "Salir"
	out.pressed.connect(func(): quit.emit())
	for b in [play, _quality_button, out]:
		b.add_theme_font_size_override("font_size", 28)
		b.custom_minimum_size = Vector2(0, 56)
		v.add_child(b)

func set_paused(value: bool) -> void:
	_pause.visible = value
	if value:
		_pause.find_children("*", "Button", true, false)[0].grab_focus()

func set_quality_text(text: String) -> void:
	_quality_button.text = "Gráficos: " + text

func update_status(player, samples: int, needed: int, extra: String) -> void:
	_health.value = player.health
	_stamina.value = player.stamina
	_info.text = ("Arco  ·  %d flechas" % player.arrows) if player.weapon == 1 else "Machete"
	_goal.text = ("Muestras mutantes: %d / %d" % [samples, needed]) + "\n" + extra
	_cross.visible = player.weapon == 1 and not _pause.visible

func message(text: String, seconds := 4.0) -> void:
	_msg.text = text
	_msg_time = seconds

func flash() -> void:
	_red.color.a = 0.45

func _process(delta: float) -> void:
	_red.color.a = maxf(_red.color.a - delta, 0)
	_msg_time -= delta
	_msg.modulate.a = clampf(_msg_time, 0, 1)
