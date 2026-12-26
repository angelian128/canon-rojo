extends SceneTree
# mide el combate y la selva viva sin pantalla: avisos, esquiva, coraza, depredadores, costo por cuadro
var E
var g
func espera(s: float): await create_timer(s, false).timeout
func _initialize():
	E = root.get_node("Estado"); E.probando = true; E.nueva(); E.partida.paso = 6; change_scene_to_file("res://juego.tscn"); await process_frame; await process_frame; g = current_scene
	while not g.listo: await process_frame
	g.hud._linea = -1; g.jugador.libre = true; var j = g.jugador
	var s = g.manadas.cerca(j.global_position, ["jaguar_mutante"]); j.global_position = s.pos + Vector3(9, 0.4, 0); j.vida = 100; await espera(1.0)
	var a = s.nodo; a.despertar(); a.estado = "persigue"; var t := 0.0; var avisos := 0; var antes := 0.0; var danos := []; var v0 = j.vida; var esq := 0
	while t < 14.0:
		await physics_frame; t += 1.0 / 30
		if a.aviso > antes + 0.1: avisos += 1
		antes = a.aviso
		if j.vida < v0 - 0.5: danos.append([snappedf(t, .1), int(v0 - j.vida)]); 
		v0 = j.vida
		if t > 7 and a._pega > 0 and a._pega < 0.12: j._sin_dano = 0.35; j._esquiva = 0.3; 
		if j._furia > 0: esq += 1; j._furia = 0
	print("avisos ", avisos, " daños ", danos, " esquivas ", esq); var c0 = a.coraza; a.recibir(60, j.global_position, true, true); print("coraza ", c0, " -> ", a.coraza, " aturdido ", a.aturdido, " vida ", a.vida, " muestras ", E.partida.inv.muestra)
	# depredadores durante 4 minutos de juego, sin molestar
	var cont := {}; j.libre = false; var jag = g.manadas.cerca(g.mundo.sitios.campamento, ["jaguar"]); j.global_position = jag.pos + Vector3(35, 0.3, 0)
	for k in 120:
		await espera(0.5)
		for x in g.animales: if x.estado in ["caza", "come"] : cont[x.tipo + " " + x.estado] = cont.get(x.tipo + " " + x.estado, 0) + 1
	print("caza ", cont, " zopilotes ", g.fauna._zopilotes.size(), " vivos cerca ", g.animales.size(), " fauna chica ", g.fauna.contar(), " total ", g.manadas.seres.size())
	print("proceso ms ", snappedf(Performance.get_monitor(Performance.TIME_PROCESS) * 1000, .01), " fisica ms ", snappedf(Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000, .01)); quit()
