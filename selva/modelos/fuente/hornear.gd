extends SceneTree
# Calcula el valle con la versión de PC y lo guarda para el celular: mundo_movil.dat y plantas/ligero/
const PLANTAS := {"fern_02": [2, 420], "anthurium_botany_01": [2, 660], "calathea_orbifolia_01": [2, 380], "shrub_04": [1, 930], "rock_moss_set_01": [3, 230], "dead_tree_trunk_02": [1, 420], "nettle_plant": [1, 330]}
func _initialize(): _va.call_deferred()
func _va():
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://plantas/ligero")); var M = load("res://scripts/modelo.gd"); var T = load(get_script().resource_path.get_base_dir() + "/taller_malla.gd")
	for n in PLANTAS:
		var r = load("res://plantas/%s.glb" % n).instantiate(); var l := []; M._mallas(r, l)
		for k in PLANTAS[n][0]:
			var m := ArrayMesh.new()
			for i in l[k].mesh.get_surface_count(): m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, T.bloque(l[k].mesh.surface_get_arrays(i), l[k].mesh, PLANTAS[n][1], i))
			print(n, k, " ", m.surface_get_array_index_len(0) / 3, " ", ResourceSaver.save(m, "res://plantas/ligero/%s_%d.res" % [n, k], ResourceSaver.FLAG_COMPRESS))
		r.free()
	var w = load("res://scripts/mundo.gd").new(); w._anotar_choques = true; root.add_child(w); await w.construir(); w.hornear()
	print("arboles ", w.arboles.size(), " bajas ", w._bajas_movil.map(func(b): return [b.nombre, b.malla, b.celdas.values().reduce(func(a, x): return a + x.size() / 12, 0)])); quit()
