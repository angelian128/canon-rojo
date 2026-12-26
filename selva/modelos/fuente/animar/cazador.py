# Nado del cazador: "swim" (crol) y "swim_idle" (mantenerse a flote). uso: python3 cazador.py <entrada.glb> <salida.glb>
# El juego pone los pies del modelo 1.18 m bajo la superficie: aquí el agua está en y = 1.18.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from huesos import *
FPS=30; pi2=2*np.pi; AGUA=1.18; K=curva
def brazo(P,l,meta,polo,mano):
    a,b,c=('arm_'+l,'forearm_'+l,'hand_'+l); P.pon('shoulder_'+l,giro(0,0,0)); h=P.donde('chest')+P.dir('chest')@(P.g.P0[P.g.id[a]]-P.g.P0[P.g.id['chest']]); P.dos(a,b,c,h+np.array(meta),None,polo=polo); P.pon(c,P.dir(b)@mano,abs_=True)
def crol(g):
    def pose(t):
        P=Pose(g); a=pi2*t/1.6; r=24*np.sin(a+.5); H0=g.P0[g.id['hips']]; P.pon('root')
        P.pon('hips',rx(np.radians(79+1.5*np.sin(2*a)))@ry(np.radians(r*.45)),np.array([.015*np.sin(a),AGUA-.17+.015*np.sin(2*a+1),-.42])-H0)
        P.pon('spine',giro(-3,r*.3)); P.pon('chest',giro(-7,r*.45,4*np.sin(a+.3))); P.pon('neck',giro(-26,-r*.55)); P.pon('head',giro(-30,-r*.5))
        for l,m,f in(('l',1,0.),('r',-1,.5)):
            # mano: entra al frente, jala por debajo hasta la cadera, sale y vuelve por arriba con el codo alto
            q=(t/1.6+f)%1; k=[(0,(.03,-.02,.58)),(.12,(.05,-.16,.55)),(.26,(.12,-.42,.34)),(.40,(.06,-.50,.02)),(.53,(.10,-.33,-.36)),(.62,(.20,-.04,-.46)),(.74,(.36,.17,-.20)),(.86,(.26,.20,.24)),(1,(.03,-.02,.58))]
            i=K(q,*k); po=K(q,(0,(.7,.7,0)),(.26,(1,.45,.1)),(.45,(.9,.4,-.4)),(.62,(.5,1,-.2)),(.80,(.6,1,.1)),(1,(.7,.7,0))); brazo(P,l,(i[0]*m,i[1],i[2]),(po[0]*m,po[1],po[2]),giro(K(q,(0,-4),(.2,-22),(.5,12),(.65,28),(.9,-8),(1,-4))))
        for l,s in(('l',1),('r',-1)):
            w=np.sin(3*a+(0 if s>0 else np.pi)); w2=np.sin(3*a-.9+(0 if s>0 else np.pi)); P.pon('thigh_'+l,giro(3-15*w,0,2*s)); P.pon('shin_'+l,giro(13+13*w2)); P.pon('foot_'+l,giro(48+12*np.sin(3*a-1.7+(0 if s>0 else np.pi))))
        return P
    return 1.6,pose
def flota(g):
    def pose(t):
        P=Pose(g); a=pi2*t/2; H0=g.P0[g.id['hips']]; P.pon('root'); y=.028*np.sin(2*a)
        P.pon('hips',giro(13+2*np.sin(a),4*np.sin(a),2.5*np.sin(a+1)),np.array([.02*np.sin(a),.63+y,-.10])-H0); P.pon('spine',giro(3,-3*np.sin(a))); P.pon('chest',giro(-2+1.5*np.sin(2*a),-4*np.sin(a),-2*np.sin(a+1))); P.pon('neck',giro(-8-1.5*np.sin(2*a),3*np.sin(a))); P.pon('head',giro(-7,7*np.sin(a*1+.4)))
        for l,m in(('l',1),('r',-1)):
            # las manos barren el agua hacia afuera y hacia adentro
            q=a+(0 if m>0 else .5); brazo(P,l,(m*(.33+.15*np.sin(q)),-.25+.045*np.sin(2*q),.33-.06*np.cos(q)),(m*1.,-.5,-.55),giro(-14*np.cos(q),0,m*20*np.cos(q)))
            # pedaleo: una pierna sube mientras la otra empuja
            w=a+(0 if m>0 else np.pi); P.pon('thigh_'+l,giro(-42-22*np.sin(w),0,m*(15+6*np.cos(w)))); P.pon('shin_'+l,giro(62+30*np.sin(w-1.1))); P.pon('foot_'+l,giro(22+16*np.sin(w-2)))
        return P
    return 2.,pose
if __name__=='__main__':
    g=Glb(sys.argv[1])
    for n,h in(('swim',crol),('swim_idle',flota)):
        d,p=h(g); k=int(round(d*FPS)); Ps=[p(i%k/FPS) for i in range(k+1)]; g.anims[n]=(FPS,[x.fin() for x in Ps]); print(n,d,'falta de alcance %.3f'%max(x.err for x in Ps),'cabeza sobre el agua %.2f a %.2f'%(min(x.donde('head')[1] for x in Ps)-AGUA,max(x.donde('head')[1] for x in Ps)-AGUA))
    g.guardar(sys.argv[2])
