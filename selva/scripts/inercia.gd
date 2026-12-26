extends SkeletonModifier3D
# El cuerpo reacciona encima de la animación: se curva al girar, la cola llega tarde y el flechazo lo sacude

var giro := 0.0          # qué tan rápido está dando la vuelta (radianes por segundo)
var _tronco := []
var _cola := []
var _curva := 0.0
var _lat := 0.0          # resorte de la cola
var _lat_v := 0.0
var _go := Vector3.ZERO  # resorte del golpe: x cabecea, y se tuerce, z se ladea
var _go_v := Vector3.ZERO

func preparar() -> void:
	var sk := get_skeleton()
	for n in ["spine", "chest", "neck"]:
		if sk.find_bone(n) >= 0:
			_tronco.append(sk.find_bone(n))
	for n in ["tail", "tail2", "tail3"]:
		if sk.find_bone(n) >= 0:
			_cola.append(sk.find_bone(n))

func sacudir(desde: Vector3, fuerza: float) -> void:
	# desde: de dónde vino el golpe, en coordenadas del mundo
	var v: Vector3 = get_skeleton().global_transform.affine_inverse() * desde
	v.y = 0
	v = v.normalized()
	_go_v += Vector3(v.z * 3.0, -v.x * 7.0, v.x * 6.0) * fuerza

func _process_modification_with_delta(d: float) -> void:
	var sk := get_skeleton()
	d = minf(d, 0.05)
	_curva = lerpf(_curva, clampf(giro * 0.13, -0.42, 0.42), minf(d * 6.0, 1.0))
	_lat_v += ((-_curva * 1.5 - _lat) * 60.0 - _lat_v * 6.0) * d
	_lat += _lat_v * d
	_go_v += (-_go * 170.0 - _go_v * 13.0) * d
	_go += _go_v * d
	if absf(_curva) + absf(_lat) + _go.length() < 0.004:
		return
	for h in _tronco:
		_gira(sk, h, Vector3(_go.x, _curva + _go.y, _go.z) / _tronco.size())
	for h in _cola:
		_gira(sk, h, Vector3(0, (_lat - _go.y * 0.8) / _cola.size() * 1.6, 0))

func _gira(sk: Skeleton3D, h: int, a: Vector3) -> void:
	var p := sk.get_bone_global_pose(h)
	p.basis = Basis.from_euler(a) * p.basis
	sk.set_bone_global_pose(h, p)
