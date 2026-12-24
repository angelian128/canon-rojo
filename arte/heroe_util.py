"""Cinematica de dos huesos: rodillas y codos."""
import math
def knee(h, f, L1, L2, fwd):
    d = f-h; L = min(d.length, (L1+L2)*.999); a = (L1*L1-L2*L2+L*L)/(2*L); o = math.sqrt(max(0, L1*L1-a*a)); u = d.normalized()
    n = (fwd-u*fwd.dot(u)).normalized(); return h+u*a+n*o, h+u*L

