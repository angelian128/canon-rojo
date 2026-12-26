extends RefCounted
# Reduce una malla con los niveles de detalle que Godot ya calculó y tira los vértices que sobran

static func bloque(a: Array, m: Mesh, caras: int, sup := 0) -> Array:
	# usa el nivel de detalle que Godot ya calculó y tira los vértices que sobran
	var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	if caras > 0 and idx.size() / 3 > caras:
		var s := RenderingServer.mesh_get_surface(m.get_rid(), sup)
		var ancho := 2 if a[Mesh.ARRAY_VERTEX].size() <= 65536 else 4
		for l in s.get("lods", []):
			var b: PackedByteArray = l.index_data
			if b.size() / ancho < 60: continue
			var q := PackedInt32Array(); q.resize(b.size() / ancho)
			for i in q.size(): q[i] = b.decode_u16(i * 2) if ancho == 2 else b.decode_u32(i * 4)
			idx = q
			if idx.size() / 3 <= caras: break
	var mapa := {}; var orden := PackedInt32Array(); var nuevo := PackedInt32Array(); nuevo.resize(idx.size())
	for i in idx.size():
		var v := idx[i]
		if not mapa.has(v): mapa[v] = orden.size(); orden.append(v)
		nuevo[i] = mapa[v]
	var r := []; r.resize(Mesh.ARRAY_MAX)
	var total: int = a[Mesh.ARRAY_VERTEX].size()
	for k in Mesh.ARRAY_MAX:
		if a[k] == null or k == Mesh.ARRAY_INDEX or k in range(Mesh.ARRAY_CUSTOM0, Mesh.ARRAY_CUSTOM3 + 1): continue
		var paso: int = a[k].size() / total
		var x = a[k].duplicate(); x.resize(orden.size() * paso)
		for i in orden.size():
			for j in paso: x[i * paso + j] = a[k][orden[i] * paso + j]
		r[k] = x
	r[Mesh.ARRAY_INDEX] = nuevo
	return r
