extends SkeletonModifier3D
# Los pies del cazador se apoyan en el terreno inclinado: baja la cadera y dobla cada rodilla lo necesario

var mundo
var activo := false
var _baja := [0.0, 0.0]
var _cadera := 0.0
var _peso := 0.0
var _h := []

func _process_modification_with_delta(d: float) -> void:
	var sk := get_skeleton()
	if _h.is_empty():
		for l in ["l", "r"]:
			_h.append([sk.find_bone("thigh_" + l), sk.find_bone("shin_" + l), sk.find_bone("foot_" + l)])
	_peso = move_toward(_peso, 1.0 if activo else 0.0, d * 5.0)
	if _peso <= 0.01:
		return
	var g := sk.global_transform
	var inv := g.affine_inverse()
	var piso: float = mundo.altura(g.origin.x, g.origin.z)
	if absf(g.origin.y - piso) > 0.22:
		return
	var metas := []
	var pies := []
	for k in 2:
		var p := sk.get_bone_global_pose(_h[k][2])
		var w := g * p.origin
		_baja[k] = lerpf(_baja[k], clampf(mundo.altura(w.x, w.z) - g.origin.y, -0.34, 0.34), minf(d * 14.0, 1.0))
		metas.append(p.origin)
		pies.append(p.basis)
	_cadera = lerpf(_cadera, minf(0.0, minf(_baja[0], _baja[1])), minf(d * 10.0, 1.0))
	var c := sk.find_bone("hips")
	var pc := sk.get_bone_global_pose(c)
	pc.origin.y += _cadera * _peso
	sk.set_bone_global_pose(c, pc)
	var n: Vector3 = (inv.basis * mundo.normal(g.origin.x, g.origin.z)).normalized()
	var incl := Basis(Quaternion(Vector3.UP, n.lerp(Vector3.UP, 1.0 - _peso).normalized()))
	for k in 2:
		_pierna(sk, _h[k], metas[k] + Vector3(0, _baja[k] * _peso, 0))
		var p := sk.get_bone_global_pose(_h[k][2])
		p.basis = incl * pies[k]
		sk.set_bone_global_pose(_h[k][2], p)

func _pierna(sk: Skeleton3D, h: Array, t: Vector3) -> void:
	var pa := sk.get_bone_global_pose(h[0])
	var pb := sk.get_bone_global_pose(h[1])
	var a := pa.origin
	var b := pb.origin
	var c := sk.get_bone_global_pose(h[2]).origin
	var ab := (b - a).length()
	var bc := (c - b).length()
	var at := clampf((t - a).length(), 0.1, ab + bc - 0.004)
	var eje := (c - a).cross(b - a)
	if eje.length() < 0.0005:
		return
	eje = eje.normalized()
	var a0 := (c - a).angle_to(b - a)
	var a1 := acos(clampf((ab * ab + at * at - bc * bc) / (2.0 * ab * at), -1, 1))
	var r := Basis(eje, a1 - a0)
	var gira := Basis(Quaternion((c - a).normalized(), (t - a).normalized()))
	pa.basis = gira * r * pa.basis
	sk.set_bone_global_pose(h[0], pa)
	pb = sk.get_bone_global_pose(h[1])
	var c2 := sk.get_bone_global_pose(h[2]).origin
	pb.basis = Basis(Quaternion((c2 - pb.origin).normalized(), (t - pb.origin).normalized())) * pb.basis
	sk.set_bone_global_pose(h[1], pb)
