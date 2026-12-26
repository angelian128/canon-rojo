class_name Entrada
# Teclado, ratón y control

static func preparar() -> void:
	if InputMap.has_action("adelante"):
		return
	var teclas := {"izquierda": [KEY_A], "derecha": [KEY_D], "adelante": [KEY_W], "atras": [KEY_S], "saltar": [KEY_SPACE], "correr": [KEY_SHIFT], "agacharse": [KEY_C, KEY_CTRL],
		"esquivar": [KEY_ALT], "machete": [KEY_1], "arco": [KEY_2], "cambiar": [KEY_Q], "usar": [KEY_E], "usar2": [KEY_F], "instinto": [KEY_V], "curar": [KEY_H], "trampa": [KEY_T], "rugir": [KEY_R],
		"pausa": [KEY_ESCAPE], "inventario": [KEY_TAB, KEY_I], "mapa": [KEY_M], "habilidades": [KEY_K], "completa": [KEY_F11], "cuadros": [KEY_F3],
		"atacar": [], "apuntar": [], "ver_izq": [], "ver_der": [], "ver_arr": [], "ver_aba": [], "pag_izq": [KEY_Q], "pag_der": [KEY_E]}
	for a in teclas:
		InputMap.add_action(a, 0.2)
		for k in teclas[a]:
			var e := InputEventKey.new()
			e.physical_keycode = k
			InputMap.action_add_event(a, e)
	for par in [["atacar", MOUSE_BUTTON_LEFT], ["apuntar", MOUSE_BUTTON_RIGHT]]:
		var e := InputEventMouseButton.new()
		e.button_index = par[1]
		InputMap.action_add_event(par[0], e)
	for par in [["saltar", JOY_BUTTON_A], ["agacharse", JOY_BUTTON_RIGHT_STICK], ["correr", JOY_BUTTON_LEFT_STICK], ["esquivar", JOY_BUTTON_B], ["usar", JOY_BUTTON_X], ["cambiar", JOY_BUTTON_Y],
			["instinto", JOY_BUTTON_LEFT_SHOULDER], ["usar2", JOY_BUTTON_RIGHT_SHOULDER], ["curar", JOY_BUTTON_DPAD_UP], ["trampa", JOY_BUTTON_DPAD_DOWN], ["rugir", JOY_BUTTON_DPAD_RIGHT], ["pausa", JOY_BUTTON_START], ["inventario", JOY_BUTTON_BACK],
			["pag_izq", JOY_BUTTON_LEFT_SHOULDER], ["pag_der", JOY_BUTTON_RIGHT_SHOULDER]]:
		var e := InputEventJoypadButton.new()
		e.button_index = par[1]
		InputMap.action_add_event(par[0], e)
	for x in [["izquierda", JOY_AXIS_LEFT_X, -1], ["derecha", JOY_AXIS_LEFT_X, 1], ["adelante", JOY_AXIS_LEFT_Y, -1], ["atras", JOY_AXIS_LEFT_Y, 1],
			["ver_izq", JOY_AXIS_RIGHT_X, -1], ["ver_der", JOY_AXIS_RIGHT_X, 1], ["ver_arr", JOY_AXIS_RIGHT_Y, -1], ["ver_aba", JOY_AXIS_RIGHT_Y, 1],
			["apuntar", JOY_AXIS_TRIGGER_LEFT, 1], ["atacar", JOY_AXIS_TRIGGER_RIGHT, 1]]:
		var e := InputEventJoypadMotion.new()
		e.axis = x[1]
		e.axis_value = x[2]
		InputMap.action_add_event(x[0], e)
