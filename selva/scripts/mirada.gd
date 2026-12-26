extends SkeletonModifier3D
# El cuello y la cabeza siguen lo que le interesa al animal (o al cazador), encima de la animación

var meta = null          # Vector3 o null
var tope := 1.05         # cuánto puede girar en total
var _peso := 0.0
var _ang := Vector2.ZERO
var _huesos := []

func preparar(nombres: Array) -> void:
	var sk := get_skeleton()
	for n in nombres:
		var i := sk.find_bone(n)
		if i >= 0:
			_huesos.append(i)

func _process_modification_with_delta(d: float) -> void:
	if _huesos.is_empty():
		return
	var sk := get_skeleton()
	_peso = move_toward(_peso, 1.0 if meta != null else 0.0, d * 2.2)
	if _peso <= 0.0:
		return
	if meta != null:
		var c := sk.get_bone_global_pose(_huesos[-1]).origin
		var v: Vector3 = sk.global_transform.affine_inverse() * meta - c
		var a := Vector2(clampf(atan2(v.x, v.z), -tope, tope), clampf(-atan2(v.y, Vector2(v.x, v.z).length()), -0.5, 0.5))
		if absf(atan2(v.x, v.z)) > 2.4:
			a = Vector2.ZERO
		_ang = _ang.lerp(a, minf(d * 5.0, 1.0))
	for h in _huesos:
		var p := sk.get_bone_global_pose(h)
		var q := _ang * _peso / _huesos.size()
		p.basis = Basis(Vector3.UP, q.x) * Basis(Vector3.RIGHT, q.y) * p.basis
		sk.set_bone_global_pose(h, p)
