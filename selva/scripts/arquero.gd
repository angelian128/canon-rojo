extends SkeletonModifier3D
# Postura de tiro con arco, encima de la animación de las piernas: brazo del arco estirado hacia la mira,
# codo derecho atrás, cuerda que se dobla y flecha puesta. La mano solo va al carcaj si quedan flechas.
# En el esqueleto el frente es +Z y la izquierda del cazador es +X.

const GIRO := deg_to_rad(-52.0)     # cuánto se pone de lado
const CUERDA := 0.70                # medio largo de la cuerda
const RECARGA := 0.85

var peso := 0.0        # 0 postura normal, 1 apuntando
var apunta := false
var tension := 0.0
var alza := 0.0
var con_flecha := true
var con_arco := true
var fuego := false
var juego
var _t := 9.0          # segundos desde el último tiro
var _dur := RECARGA
var _i := {}
var _r := {}
var _cu := []
var _fl: MeshInstance3D
var _vis := 0.0

func soltar(dur: float) -> void:
	_t = 0.0
	_dur = dur

func _montar(sk: Skeleton3D) -> void:
	for n in ["spine", "chest", "neck", "head", "shoulder_l", "arm_l", "forearm_l", "hand_l", "fingers_l", "shoulder_r", "arm_r", "forearm_r", "hand_r", "fingers_r"]:
		_i[n] = sk.find_bone(n)
		_i[n + "_half"] = sk.find_bone(n + "_half")
		_r[n] = sk.get_bone_global_rest(_i[n])
	var m := CylinderMesh.new()
	m.top_radius = 0.0028
	m.bottom_radius = 0.0028
	m.height = 1.0
	m.radial_segments = 5
	m.rings = 0
	var c := StandardMaterial3D.new()
	c.albedo_color = Color(0.85, 0.8, 0.68)
	m.material = c
	for k in 2:
		var n := MeshInstance3D.new()
		n.mesh = m
		n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		sk.add_child(n)
		_cu.append(n)
	_fl = MeshInstance3D.new()
	sk.add_child(_fl)

func _tubo(n: Node3D, a: Vector3, b: Vector3) -> void:
	var y := b - a
	var x := y.cross(Vector3.RIGHT if absf(y.normalized().x) < 0.9 else Vector3.UP).normalized()
	n.transform = Transform3D(Basis(x, y, x.cross(y).normalized()), (a + b) / 2.0)

func _brazo(sk: Skeleton3D, l: String, meta: Vector3, polo: Vector3, mano: Basis, dedos: float) -> void:
	var a: Vector3 = sk.get_bone_global_pose(_i["arm_" + l]).origin
	var ra: Vector3 = _r["forearm_" + l].origin - _r["arm_" + l].origin
	var rb: Vector3 = _r["hand_" + l].origin - _r["forearm_" + l].origin
	var v := meta - a
	var d := clampf(v.length(), 0.12, ra.length() + rb.length() - 0.003)
	v = v.normalized()
	var p := (polo - v * polo.dot(v)).normalized()
	var co := clampf((ra.length_squared() + d * d - rb.length_squared()) / (2.0 * ra.length() * d), -1.0, 1.0)
	var codo := a + v * ra.length() * co + p * ra.length() * sqrt(1.0 - co * co)
	var u := (codo - a).normalized()
	var f := (a + v * d - codo).normalized()
	var n := u.cross(f).normalized()
	for q in [["arm_", ra, u, a], ["forearm_", rb, f, codo]]:
		var r0: Vector3 = q[1].normalized()
		var n0 := Vector3.LEFT
		n0 = (n0 - r0 * n0.dot(r0)).normalized()
		var b := Basis(q[2], n, q[2].cross(n)) * Basis(r0, n0, r0.cross(n0)).inverse()
		sk.set_bone_global_pose(_i[q[0] + l], Transform3D(b * _r[q[0] + l].basis, q[3]))
	var pm := sk.get_bone_global_pose(_i["hand_" + l])
	pm.basis = mano * _r["hand_" + l].basis
	sk.set_bone_global_pose(_i["hand_" + l], pm)
	var pd := sk.get_bone_global_pose(_i["fingers_" + l])
	pd.basis = mano * Basis(Vector3.BACK, dedos) * _r["fingers_" + l].basis
	sk.set_bone_global_pose(_i["fingers_" + l], pd)

func _process_modification_with_delta(d: float) -> void:
	var sk := get_skeleton()
	if _i.is_empty():
		_montar(sk)
	_t += d
	peso = move_toward(peso, 1.0 if apunta else 0.0, d * (6.5 if apunta else 4.0))
	_vis = lerpf(_vis, tension, minf(d * 22.0, 1.0)) if _t > 0.12 else 0.0
	var w := smoothstep(0.0, 1.0, peso)
	var carga := _t < _dur and _t >= 0.0
	var nock := Vector3.INF
	var dir := Vector3(0, sin(alza), cos(alza))
	if w > 0.001:
		var antes := {}
		for n in _r:
			antes[n] = sk.get_bone_pose_rotation(_i[n])
		var mira := Basis(Vector3.RIGHT, -alza)
		for q in [["spine", 0.4, 0.2], ["chest", 1.0, 0.45]]:
			var p := sk.get_bone_global_pose(_i[q[0]])
			# conserva parte de la inclinación de la animación, pero endereza el pecho
			var b: Basis = Basis(p.basis.get_rotation_quaternion().slerp(_r[q[0]].basis.get_rotation_quaternion(), 0.55))
			p.basis = Basis(Vector3.RIGHT, -alza * q[2]) * Basis(Vector3.UP, GIRO * q[1]) * b
			sk.set_bone_global_pose(_i[q[0]], p)
		for q in [["neck", 0.35], ["head", 0.06]]:
			var p := sk.get_bone_global_pose(_i[q[0]])
			p.basis = Basis(Vector3.RIGHT, -alza * 0.9) * Basis(Vector3.UP, GIRO * q[1]) * Basis(Vector3.BACK, 0.10) * _r[q[0]].basis
			sk.set_bone_global_pose(_i[q[0]], p)
		for n in ["shoulder_l", "shoulder_r"]:
			var p := sk.get_bone_global_pose(_i[n])
			p.basis = sk.get_bone_global_pose(_i.chest).basis * _r.chest.basis.inverse() * _r[n].basis
			sk.set_bone_global_pose(_i[n], p)
		# la flecha pasa por la comisura de la boca
		var ancla: Vector3 = sk.get_bone_global_pose(_i.head).origin + mira * Vector3(-0.062, 0.022, 0.105)
		var ml := mira * Basis(Vector3.BACK, 0.12) * Basis(Vector3.RIGHT, -PI / 2)
		var hl: Vector3 = sk.get_bone_global_pose(_i.arm_l).origin
		var o := ancla - mira * Vector3(0.022, 0.058, 0.0)
		var alc := 0.587
		var x := (hl - o).dot(dir)
		var s := x + sqrt(maxf(alc * alc - (o + dir * x - hl).length_squared(), 0.0))
		_brazo(sk, "l", o + dir * s, Vector3(0.75, -1.0, 0.0), ml, -2.55)
		var quieta := _en_mano(sk, Vector3.ZERO)
		var pide := ancla if _t < 0.12 else quieta.lerp(ancla, maxf(_vis, 0.10))
		nock = pide
		var mano := pide - dir * 0.085 + mira * Vector3(-0.012, -0.012, 0)
		var polo := Vector3(-1.0, 0.12, -0.55)
		var mr := mira * Basis(Vector3.RIGHT, -PI / 2)
		var cur := 2.1
		if carga or not con_flecha:
			# suelta, va por otra flecha al carcaj y la pone; sin flechas la mano baja y ya
			var k := _t / _dur
			var libre := ancla - dir * 0.17 + mira * Vector3(-0.05, 0.0, 0.0)
			var carcaj: Vector3 = sk.get_bone_global_pose(_i.chest) * (_r.chest.affine_inverse() * Vector3(-0.27, 1.80, -0.20))
			var baja: Vector3 = sk.get_bone_global_pose(_i.arm_r).origin + Vector3(-0.10, -0.46, 0.16)
			nock = quieta
			if not con_flecha:
				var z := smoothstep(0.1, 0.6, k)
				mano = libre.lerp(baja, z)
				polo = polo.lerp(Vector3(-0.6, -0.4, -1.0), z)
				mr = Basis(mr.get_rotation_quaternion().slerp(Quaternion.IDENTITY, z))
				cur = 2.1 - z * 1.75
			elif k < 0.5:
				var z := smoothstep(0.08, 0.45, k)
				mano = libre.lerp(carcaj, z) + Vector3(-0.10, 0.03, 0) * sin(z * PI)
				polo = polo.lerp(Vector3(-0.7, 0.8, 0.5), z)
				mr = Basis(mr.get_rotation_quaternion().slerp(Quaternion(Vector3.RIGHT, -PI * 0.88), z))
				cur = 2.1 - sin(z * PI) * 0.9
			else:
				var z := smoothstep(0.5, 0.98, k)
				mano = carcaj.lerp(quieta - dir * 0.085, z) + Vector3(-0.16, 0.0, 0.10) * sin(z * PI)
				polo = Vector3(-0.7, 0.8, 0.5).lerp(polo, z)
				mr = Basis(Quaternion(Vector3.RIGHT, -PI * 0.88).slerp(mr.get_rotation_quaternion(), z))
		_brazo(sk, "r", mano, polo, mr, cur)
		for n in _r:
			var fin := sk.get_bone_pose_rotation(_i[n])
			var q: Quaternion = antes[n].slerp(fin, w)
			sk.set_bone_pose_rotation(_i[n], q)
			if _i[n + "_half"] >= 0:
				# los huesos de media vuelta suavizan la piel de cada articulación
				sk.set_bone_pose_rotation(_i[n + "_half"], sk.get_bone_rest(_i[n]).basis.get_rotation_quaternion().slerp(q, 0.5))
		for l in ["l", "r"]:
			# al doblar, el hueso del codo asoma hacia afuera
			var a: Vector3 = sk.get_bone_global_pose(_i["arm_" + l]).origin
			var c: Vector3 = sk.get_bone_global_pose(_i["forearm_" + l]).origin
			var h: Vector3 = sk.get_bone_global_pose(_i["hand_" + l]).origin
			var dobla := 1.0 - (c - a).normalized().dot((h - c).normalized())
			var m: int = _i["forearm_" + l + "_half"]
			var fuera := (c - (a + h) / 2.0).normalized() * 0.007 * dobla * w
			sk.set_bone_pose_position(m, sk.get_bone_rest(m).origin + sk.get_bone_global_pose(_i["arm_" + l]).basis.inverse() * fuera)
	# cuerda y flecha
	for c in _cu:
		c.visible = con_arco
	_fl.visible = con_arco and con_flecha and w > 0.6 and (not carga or _t > _dur * 0.55)
	if not con_arco:
		return
	var medio := _en_mano(sk, Vector3.ZERO)
	var no := medio if nock == Vector3.INF else medio.lerp(nock, w)
	_tubo(_cu[0], _en_mano(sk, Vector3(0, 0, CUERDA)), no)
	_tubo(_cu[1], no, _en_mano(sk, Vector3(0, 0, -CUERDA)))
	if _fl.visible:
		if juego:
			_fl.mesh = juego.malla_flecha(fuego)
		var y := dir
		if carga:
			no = sk.get_bone_global_pose(_i.hand_r).origin + dir * 0.085
			y = (_en_mano(sk, Vector3(0, -0.17, 0.04)) - no).normalized()
		var x2 := y.cross(Vector3.RIGHT).normalized()
		_fl.transform = Transform3D(Basis(x2, -y, x2.cross(-y)), no + y * 0.36)

func _en_mano(sk: Skeleton3D, p: Vector3) -> Vector3:
	# punto pegado al arco: el centro de la cuerda en reposo más p
	return sk.get_bone_global_pose(_i.hand_l) * (_r.hand_l.affine_inverse() * (Vector3(0.4023, 1.0339, 0.0088) + p))
