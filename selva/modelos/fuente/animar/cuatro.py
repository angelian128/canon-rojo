# Animaciones de los animales de cuatro patas (felinos, venado, carpincho y sus parientes).
# uso: python3 cuatro.py <entrada.glb> <salida.glb> felino|venado|robusto
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from huesos import *
from piel import suaviza
FPS=30; pi2=2*np.pi
PATAS={'al':('arm_l','forearm_l','hand_l'),'ar':('arm_r','forearm_r','hand_r'),'tl':('thigh_l','shin_l','foot_l'),'tr':('thigh_r','shin_r','foot_r')}
class Bicho:
    def __init__(s,ruta,clase):
        s.g=g=Glb(ruta); s.c=clase; s.H=g.P0[g.id['thigh_l']][1]; p={k:g.pies(v[2]) for k,v in PATAS.items()}; s.p0=p; s.n={}
        for a,b in(('al','ar'),('tl','tr')):
            x=(abs(p[a][0])+abs(p[b][0]))/2; z=(p[a][2]+p[b][2])/2
            if clase!='felino' and a=='tl': z+=.0
            s.n[a]=np.array([x,0,z]); s.n[b]=np.array([-x,0,z])
        ids=[g.id[q] for q in('spine','spine_half','hips','hips_half')]; w=(g.W*np.isin(g.J,ids)).sum(1)>.6; s.ancho=np.percentile(np.abs(g.V[w][:,0]),97)
        s.medio=.055 if clase=='felino' else .03
    def pose(s,f):
        g,H=s.g,s.H; P=Pose(g); v=lambda k:f.get(k,0.)
        P.pon('hips',giro(v('rp'),v('ry'),v('rr')),(v('x')*H,v('y')*H,v('z')*H))
        P.pon('spine',giro(v('sp'),v('sy'),v('sr'))); P.pon('chest',giro(v('cp'),v('cy'),v('cr')))
        P.pon('neck',giro(v('np'),v('ny'),v('nr'))); P.pon('head',giro(v('kp'),v('ky'),v('kr'))); P.pon('tail',giro(v('tp'),v('ty'))); P.pon('tail2',giro(v('up'),v('uy')))
        rh=P.dir('hips'); ph=P.donde('hips'); h0=g.P0[g.id['hips']]
        for k,(a,b,c) in PATAS.items():
            of=np.array(f.get(k,(0,0,0)),float)*H; gi=f.get(k+'_g',0.); suelto=f.get(k+'_s',v('suelto')); piso=s.n[k]+of; piso[1]+=s.medio*abs(np.sin(np.radians(gi)))
            D=giro(gi,f.get(k+'_y',0.),f.get(k+'_r',0.))
            muneca=g.P0[g.id[c]]-s.p0[k]; meta=piso+D@muneca
            if suelto>0:
                base='chest' if k[0]=='a' else 'hips'; Dc=P.dir(base); so=np.array(f.get(k+'_c',(0,0,0)),float)*H
                m2=P.donde(base)+Dc@(s.n[k]+so-g.P0[g.id[base]]+giro(gi)@muneca); meta=meta*(1-suelto)+m2*suelto; q=slerp(q_de(D),q_de(Dc@giro(gi)),suelto); D=m_de(q)
            om=(0,0,0)
            if k[0]=='a':
                # el omóplato acompaña a la mano: le da alcance y se nota en el lomo
                e=.16 if s.c=='felino' else .09; om=(0,np.clip(-.05*abs(of[2]),-.03,0),np.clip(of[2]*e,-.06*H/.57,.06*H/.57)) if suelto<.5 else (0,0,0)
            P.dos(a,b,c,meta,D,om)
        s.err=P.err; return P
    def clip(s,nom,dur,fn,ciclo=False,cola=(1.7,.32)):
        n=int(round(dur*FPS)); T=[i/FPS for i in range(n+1)]; F=[fn(t if not(ciclo and i==n) else 0.) for i,t in enumerate(T)]
        for k,fr,am in(('tp',cola[0],cola[1]),('ty',cola[0]*.9,cola[1]),('up',cola[0]*.75,cola[1]),('uy',cola[0]*.7,cola[1]),('kp',4.5,.6),('ky',4.5,.6),('np',6,.75)):
            r=resorte([f.get(k,0.) for f in F],FPS,fr,am,ciclo)
            for f,x in zip(F,r): f[k]=float(x)
        if ciclo: F[-1]=dict(F[0])
        cu=[]; er=0
        for f in F: P=s.pose(f); er=max(er,s.err); cu.append(P.fin())
        s.g.anims[nom]=(FPS,cu); print('%-9s %.2fs  falta de alcance %.3f'%(nom,dur,er))
def paso(ph,largo,apoyo,alto,dobla,tierra=30):
    # recorrido de una pata: pisa y empuja recto a velocidad constante; en el aire se dobla y busca adelante
    ph%=1
    if ph<apoyo:
        u=ph/apoyo; return (0,0,largo*(.5-u)),(-7*(1-u*4) if u<.25 else tierra*max(0,(u-.7)/.3)**1.4)
    u=(ph-apoyo)/(1-apoyo); m=-(1-apoyo)/apoyo; z=(2*u**3-3*u*u+1)*-.5+(u**3-2*u*u+u)*m+(-2*u**3+3*u*u)*.5+(u**3-u*u)*m
    return (0,alto*np.sin(np.pi*u**.85)**1.2,largo*z),curva(u,(0,tierra),(.28,dobla),(.62,dobla*.45),(.88,-10),(1,-7))
def anda(s,e):
    dur=32/30; fel=s.c=='felino'; rob=s.c=='robusto'; L=e.get('largo',1.42 if fel else (1.15 if rob else 1.18)); ap=.64; bajo=e.get('bajo',0.)
    def f(t):
        p=t/dur; o={}
        for k,q in(('tl',0),('al',.25),('tr',.5),('ar',.75)):
            r,g=paso(p-q,L*ap,ap,(.17 if fel else .2)*(1-.25*bajo),(62 if k[0]=='a' else 40) if fel else (75 if k[0]=='a' else 35),26); o[k]=r; o[k+'_g']=g
        a=pi2*p; o.update(y=-.02-.17*bajo+.014*np.cos(2*a+.6),x=.022*np.sin(a-.3),rr=2.6*np.sin(a-.3),ry=4.0*np.sin(a+.4)*(1 if fel else .6),rp=.9*np.cos(2*a)+4*bajo,sy=-3.4*np.sin(a+.4),sr=-1.6*np.sin(a-.3),cy=-3.0*np.sin(a-.2),cr=2.8*np.sin(a+1.3),cp=1.1*np.sin(2*a)-2*bajo,
            np=2.6*np.cos(2*a+1.2)+(5 if fel else 0)+7*bajo,ny=2.5*np.sin(a),kp=-1.8*np.cos(2*a+1.0)-(4 if fel else 0)-9*bajo,ky=1.5*np.sin(a+.4),ty=(15 if fel else 7)*np.sin(a-.9),uy=(22 if fel else 6)*np.sin(a-2.0),tp=4*np.cos(2*a),up=(-10 if fel else 0)+5*np.cos(2*a-1))
        return o
    s.clip(e.get('n','walk'),dur,f,True); print('   velocidad natural %.2f m/s'%(L*s.H/dur))
def corre(s,e):
    dur=.6; fel=s.c=='felino'; rob=s.c=='robusto'; ap=.24 if not rob else .27; bar=1.18 if fel else (1.2 if rob else 1.12); fl=16 if fel else (7 if rob else 9)
    def f(t):
        p=t/dur; o={}
        for k,q in(('tl',0),('tr',.09),('ar',.45),('al',.57)):
            r,g=paso(p-q,bar,ap,(.34 if k[0]=='a' else .27),(105 if k[0]=='a' else 58),44); o[k]=r; o[k+'_g']=g
        a=pi2*p; en=np.cos(a-pi2*.9)  # 1 = encogido, -1 = estirado
        o.update(y=-.10+.06*np.cos(2*a-pi2*.76)+(.03 if not fel else 0),z=.03*np.sin(a),rp=-4+(9 if fel else 7)*np.sin(a-pi2*.42)-fl*.55*en,sp=fl*.85*en,cp=fl*.45*en,np=-fl*.42*en-5*np.sin(a-pi2*.42)+(6 if fel else 8),kp=-fl*.3*en-4*np.sin(a-pi2*.42)-(3 if fel else 5),
            ry=2.5*np.sin(a),sy=-2.2*np.sin(a),rr=2*np.sin(a+.5),cr=-2*np.sin(a),ny=1.5*np.sin(a),
            tp=(42 if fel else 62 if not rob else 5)+14*np.sin(a-1.2),up=(38 if fel else 12)+18*np.sin(a-2.4),ty=6*np.sin(a),uy=9*np.sin(a-1.2))
        return o
    s.clip('run',dur,f,True,(3.2,.45)); print('   velocidad natural %.2f m/s'%(bar*s.H/(ap*dur)))
def quieto(s):
    fel=s.c=='felino'
    def f(t):
        a=pi2*t/4; re=np.sin(2*a); return dict(y=-.012+.006*re,x=.016*np.sin(a),rr=1.1*np.sin(a),cr=.9*re,cp=-.7*re,sp=.5*re,np=1.6*np.sin(2*a-.7)+curva(t,(0,0),(1.2,-3),(2.3,-3),(3.2,2),(4,0)),ny=curva(t,(0,0),(.5,0),(1.1,14),(2.0,14),(2.6,-10),(3.4,-10),(4,0)),ky=curva(t,(0,0),(.4,0),(.9,10),(2.0,7),(2.45,-9),(3.4,-6),(4,0)),kr=curva(t,(0,0),(1,-4),(2,-4),(2.7,4),(3.4,3),(4,0)),kp=-1.2*np.sin(2*a-1.2),
            ty=(20 if fel else 5)*np.sin(a-.5)+(0 if fel else 9*np.exp(-((t-3)/.18)**2)*np.sin(t*38)),uy=(34 if fel else 5)*np.sin(a-1.6),up=(-12 if fel else 0)+6*np.sin(2*a),tp=3*np.sin(2*a))
    s.clip('idle',4,f,True,(2.2,.6))
def come(s):
    c=s.c
    def f(t):
        a=pi2*t/4; m=np.sin(pi2*t*2.5); baja=curva(t,(0,1),(1.5,1),(1.9,.93),(2.4,1),(4,1)); q=dict(felino=(-.02,9,14,34,-10,.0),venado=(.0,8,12,62,8,.0),robusto=(-.02,9,11,24,-6,.0))[c]
        o=dict(y=-.03,rp=q[1]*.5,sp=q[1]*.5+.5*np.sin(2*a),cp=q[2],np=q[3]*baja+1.5*m,kp=q[4]*baja+3.5*m,ky=4*np.sin(a)+2*m,ny=5*np.sin(a),kr=3*np.sin(2*a),ty=(12 if c=='felino' else 4)*np.sin(a),uy=18*np.sin(a-1) if c=='felino' else 0.,x=.012*np.sin(a))
        o['al']=(.05,0,.16); o['ar']=(-.05,0,-.04); return o
    s.clip('eat',4,f,True,(2.2,.6))
def cae(s):
    dur=1.5; h=s.ancho/s.H; piso=h*.98-s.g.P0[s.g.id['hips']][1]/s.H
    def f(t):
        r=curva(t,(0,0),(.28,-5),(.45,8),(.82,86),(.94,82),(1.06,88),(1.5,88)); w=curva(t,(0,0),(.35,0),(.72,1),(1.5,1)); b=.55
        o=dict(rr=r,y=curva(t,(0,0),(.22,-.10),(.45,-.30),(.84,piso),(.94,piso+.035),(1.06,piso),(1.5,piso)),x=-.1*w,z=curva(t,(0,0),(.45,.12),(1.5,.14)),rp=curva(t,(0,0),(.12,-6),(.38,15),(.8,2),(1.5,0)),ry=curva(t,(0,0),(.8,9),(1.5,10)),sp=curva(t,(0,0),(.12,-5),(.4,9),(1.0,5),(1.5,6)),cp=curva(t,(0,0),(.4,8),(1.5,3)),
            np=curva(t,(0,0),(.12,-24),(.42,14),(.8,-14),(1.0,-4),(1.5,-6)),ny=curva(t,(0,0),(.5,8),(.84,-26),(1.0,-14),(1.5,-18)),kp=curva(t,(0,0),(.12,-16),(.5,20),(1.5,8)),kr=curva(t,(0,0),(.2,12),(.9,-6),(1.5,-4)),
            tp=curva(t,(0,0),(.3,30),(.9,20),(1.5,14)),ty=curva(t,(0,0),(.55,-26),(.95,16),(1.5,9)),uy=curva(t,(0,0),(.55,-34),(1.0,30),(1.5,20)),up=curva(t,(0,0),(1.0,24),(1.5,30)),suelto=w)
        for k,(cx,cz,cy,g0) in dict(al=(-.10,-.10,.20,50),ar=(.03,.16,.08,30),tl=(-.10,.10,.12,24),tr=(.03,-.14,.06,34)).items():
            o[k]=(0,0,curva(t,(0,0),(.4,-.12 if k[0]=='a' else .05),(1.5,0))); o[k+'_g']=curva(t,(0,0),(.35,(60 if k[0]=='a' else 15)),(.8,g0*.4),(1.0,g0*1.15),(1.5,g0)); q=curva(t,(0,0),(.7,.5),(.95,1.12),(1.12,.95),(1.5,1)); o[k+'_c']=(cx*q,cy*q,cz*q)
        return o
    s.clip('die',dur,f,False,(1.6,.4))
def golpes(s):
    c=s.c; D=1.1; K=lambda t,*k:curva(t,*k)
    if c=='felino':
        def salto(t):
            # se encoge, brinca y cae con las dos garras (toca a los .52 s)
            o=dict(y=K(t,(0,0),(.26,-.30),(.34,-.24),(.48,.12),(.60,-.10),(.70,-.22),(.86,-.05),(1.1,0)),z=K(t,(0,0),(.26,-.20),(.48,.16),(.62,.16),(.85,.05),(1.1,0)),
                rp=K(t,(0,0),(.26,5),(.34,-8),(.47,-32),(.60,2),(.70,11),(.88,2),(1.1,0)),sp=K(t,(0,0),(.26,12),(.45,-10),(.58,9),(.72,7),(1.1,0)),cp=K(t,(0,0),(.26,7),(.44,-8),(.58,12),(.74,3),(1.1,0)),np=K(t,(0,0),(.26,-16),(.44,10),(.56,20),(.72,-9),(1.1,0)),kp=K(t,(0,0),(.26,-10),(.44,10),(.56,9),(.74,-8),(1.1,0)),
                tp=K(t,(0,0),(.26,26),(.48,-10),(.7,62),(1.1,0)),up=K(t,(0,0),(.26,14),(.5,30),(.75,24),(1.1,0)),ty=K(t,(0,0),(.16,14),(.3,-14),(.5,0),(.75,16),(1.1,0)),uy=K(t,(0,0),(.16,24),(.3,-24),(.75,24),(1.1,0)))
            for k,m in(('al',1),('ar',-1)):
                r=.02*(m<0); o[k]=K(t,(0,(0,0,0)),(.26,(.05*m,0,.06)),(.33,(.05*m,.10,.10)),(.43,(.16*m,1.02,.52)),(.52+r,(.02*m,.80,.95)),(.63+r,(.04*m,0,.52)),(.78,(.04*m,0,.42)),(.93+r*3,(0,.10,.22)),(1.06,(0,0,0)),(1.1,(0,0,0))); o[k+'_g']=K(t,(0,0),(.26,0),(.33,45),(.42,-62),(.52,18),(.63,-6),(.80,0),(.92,45),(1.06,0),(1.1,0)); o[k+'_y']=K(t,(0,0),(.42,18*m),(.55,-8*m),(.7,0),(1.1,0))
            for k,m in(('tl',1),('tr',-1)):
                r=.025*(m>0); o[k]=K(t,(0,(0,0,0)),(.20,(.03*m,0,.10)),(.36,(.03*m,0,.10)),(.50+r,(0,.16,-.34)),(.62+r,(0,.16,.10)),(.72+r,(0,0,.24)),(.86,(0,0,.20)),(.96+r,(0,.07,.08)),(1.08,(0,0,0)),(1.1,(0,0,0))); o[k+'_g']=K(t,(0,0),(.26,8),(.38,40),(.50,64),(.64,20),(.72,-5),(.86,0),(.96,22),(1.08,0),(1.1,0))
            return o
        def zarpa(t):
            # levanta una mano, gira el pecho y barre de lado a lado
            o=dict(y=K(t,(0,0),(.28,-.08),(.52,-.05),(.7,-.10),(1.1,0)),x=K(t,(0,0),(.28,.10),(.55,.06),(1.1,0)),z=K(t,(0,0),(.28,-.10),(.52,.16),(.75,.10),(1.1,0)),rp=K(t,(0,0),(.30,-13),(.50,-9),(.68,6),(1.1,0)),rr=K(t,(0,0),(.3,6),(.55,-6),(1.1,0)),ry=K(t,(0,0),(.3,-9),(.56,9),(1.1,0)),sp=K(t,(0,0),(.3,-5),(.62,6),(1.1,0)),
                cy=K(t,(0,0),(.32,-24),(.56,24),(.75,14),(1.1,0)),sy=K(t,(0,0),(.32,-10),(.56,11),(1.1,0)),cr=K(t,(0,0),(.32,17),(.54,-14),(1.1,0)),cp=K(t,(0,0),(.32,-7),(.58,8),(1.1,0)),ny=K(t,(0,0),(.32,26),(.56,-20),(.8,-8),(1.1,0)),np=K(t,(0,0),(.32,-10),(.52,10),(1.1,0)),kp=K(t,(0,0),(.32,-6),(.52,6),(1.1,0)),kr=K(t,(0,0),(.32,-10),(.55,12),(1.1,0)),ty=K(t,(0,0),(.3,32),(.58,-36),(1.1,0)),uy=K(t,(0,0),(.3,30),(.62,-40),(1.1,0)),tp=K(t,(0,0),(.4,34),(1.1,0)))
            o['ar']=K(t,(0,(0,0,0)),(.10,(0,0,0)),(.24,(-.12,.55,.10)),(.36,(-.42,1.05,.34)),(.46,(-.18,.98,.84)),(.54,(.30,.74,.88)),(.64,(.50,.32,.58)),(.76,(.18,0,.34)),(.92,(.10,.06,.16)),(1.05,(0,0,0)),(1.1,(0,0,0))); o['ar_g']=K(t,(0,0),(.10,20),(.24,80),(.36,-35),(.46,-30),(.54,10),(.66,40),(.76,0),(.92,30),(1.05,0)); o['ar_y']=K(t,(0,0),(.36,-30),(.54,50),(.66,50),(.8,0),(1.1,0))
            o['al']=K(t,(0,(0,0,0)),(.12,(0,0,0)),(.24,(.06,.07,.10)),(.34,(.10,0,.20)),(.8,(.10,0,.20)),(.95,(.04,.06,.08)),(1.06,(0,0,0)),(1.1,(0,0,0)))
            o['tl']=K(t,(0,(0,0,0)),(.30,(.03,0,-.02)),(1.1,(0,0,0))); o['tr']=K(t,(0,(0,0,0)),(.34,(0,0,0)),(.46,(0,.08,.14)),(.56,(0,0,.24)),(.84,(0,0,.24)),(.96,(0,.06,.1)),(1.07,(0,0,0)),(1.1,(0,0,0))); o['tr_g']=K(t,(0,0),(.34,16),(.46,30),(.56,0),(.86,8),(.96,24),(1.07,0),(1.1,0))
            return o
        def muerde(t):
            sac=np.sin((t-.56)*pi2*4.6)*np.exp(-((t-.72)/.15)**2)
            o=dict(y=K(t,(0,0),(.28,-.20),(.52,-.10),(.8,-.14),(1.1,0)),z=K(t,(0,0),(.28,-.30),(.52,.50),(.70,.40),(.90,.04),(1.1,0)),rp=K(t,(0,0),(.28,-2),(.42,-9),(.54,6),(.8,4),(1.1,0)),sp=K(t,(0,0),(.28,14),(.50,-9),(.7,3),(1.1,0)),cp=K(t,(0,0),(.28,6),(.52,5),(.8,6),(1.1,0)),np=K(t,(0,0),(.28,-42),(.50,22),(.62,18),(.85,4),(1.1,0)),kp=K(t,(0,0),(.28,6),(.44,-34),(.54,26),(.85,8),(1.1,0)),
                ny=26*sac,ky=16*sac,kr=22*sac+K(t,(0,0),(.4,14),(.55,-8),(1.1,0)),cy=9*sac,ty=K(t,(0,0),(.3,20),(.55,-10),(1.1,0))-16*sac,uy=-22*sac,tp=K(t,(0,0),(.28,24),(.52,40),(1.1,0)))
            for k,m,r in(('al',1,0),('ar',-1,.05)): o[k]=K(t,(0,(0,0,0)),(.30+r,(0,0,0)),(.40+r,(.04*m,.12,.24)),(.50+r,(.06*m,0,.42)),(.84,(.06*m,0,.42)),(.95+r,(0,.09,.16)),(1.05+r,(0,0,0)),(1.12,(0,0,0))); o[k+'_g']=K(t,(0,0),(.30+r,15),(.40+r,50),(.50+r,-4),(.84,6),(.95+r,40),(1.05+r,0))
            for k,m in(('tl',1),('tr',-1)): o[k]=(.03*m*np.sin(np.pi*min(t/1.1,1)),0,0); o[k+'_g']=K(t,(0,0),(.30,0),(.52,26),(.75,14),(1.1,0))
            return o
        s.clip('attack',D,salto,False,(2.4,.4)); s.clip('attack2',D,zarpa,False,(2.4,.4)); s.clip('attack3',D,muerde,False,(2.4,.4))
        def ruge(t):
            v=np.exp(-((t-.85)/.38)**4)*np.sin(t*62); e=K(t,(0,0),(.35,-.4),(.6,1),(1.15,1),(1.6,0))
            o=dict(y=-.10*e,z=.05*e,rp=3*e,sp=K(t,(0,0),(.35,6),(.6,-3),(1.6,0)),cp=5*e,np=K(t,(0,0),(.35,14),(.62,-26),(1.1,-20),(1.6,0))+v*1.2,kp=K(t,(0,0),(.35,10),(.62,-18),(1.1,-12),(1.6,0))+v*1.2,ny=K(t,(0,0),(.6,-10),(1.1,12),(1.6,0)),kr=v*2.2,ty=18*np.sin(t*7),uy=26*np.sin(t*7-1),tp=26*max(e,0))
            for k,m in(('al',1),('ar',-1)): o[k]=(.07*m*max(e,0),0,.05*max(e,0))
            return o
        s.clip('roar',1.6,ruge,False,(2.4,.5))
    else:
        cu=1. if c=='venado' else .72
        def corna(t):
            # baja la cabeza, se echa atrás y levanta de golpe
            o=dict(y=K(t,(0,0),(.30,-.13),(.52,-.02),(.62,.03),(.8,-.07),(1.1,0)),z=K(t,(0,0),(.30,-.22),(.52,.30),(.70,.22),(.9,.04),(1.1,0)),rp=K(t,(0,0),(.30,8),(.46,4),(.60,-12),(.8,3),(1.1,0)),sp=K(t,(0,0),(.30,8),(.58,-6),(1.1,0)),cp=K(t,(0,0),(.30,10),(.46,6),(.60,-9),(.8,3),(1.1,0)),np=K(t,(0,0),(.30,46*cu),(.45,44*cu),(.60,-26*cu),(.75,-12*cu),(1.1,0)),kp=K(t,(0,0),(.30,34*cu),(.45,34*cu),(.60,-22*cu),(.78,-6),(1.1,0)),kr=K(t,(0,0),(.3,-8),(.60,16),(1.1,0)),ny=K(t,(0,0),(.3,-8),(.6,10),(1.1,0)),tp=K(t,(0,0),(.3,20),(.6,65),(1.1,0)),ty=K(t,(0,0),(.3,10),(.6,-10),(1.1,0)))
            for k,m,r in(('al',1,0),('ar',-1,.05)): o[k]=K(t,(0,(0,0,0)),(.10+r,(.03*m,0,.0)),(.32+r,(.05*m,0,.04)),(.42+r,(.05*m,.20,.26)),(.52+r,(.05*m,0,.44)),(.82,(.05*m,0,.40)),(.94+r,(0,.12,.15)),(1.04+r,(0,0,0)),(1.12,(0,0,0))); o[k+'_g']=K(t,(0,0),(.32+r,14),(.42+r,60),(.52+r,-4),(.82,8),(.94+r,48),(1.04+r,0))
            for k,m,r in(('tl',1,0),('tr',-1,.04)): o[k]=K(t,(0,(0,0,0)),(.55+r,(0,0,0)),(.64+r,(0,.09,.12)),(.74+r,(0,0,.18)),(.86,(0,0,.18)),(.96+r,(0,.07,.08)),(1.05+r,(0,0,0)),(1.12,(0,0,0))); o[k+'_g']=K(t,(0,0),(.3,0),(.54+r,34),(.64+r,30),(.74+r,0),(.86,6),(.96+r,24),(1.05+r,0))
            return o
        def patea(t):
            # se para en las patas de atrás y cae con las dos de adelante
            A=34 if c=='venado' else 24
            o=dict(y=K(t,(0,0),(.12,-.12),(.36,-.04),(.52,-.09),(.64,-.12),(1.1,0)),z=K(t,(0,0),(.14,-.06),(.36,-.10),(.56,.12),(.8,.06),(1.1,0)),rp=K(t,(0,0),(.12,5),(.36,-A),(.42,-A),(.54,-4),(.64,7),(.85,1),(1.1,0)),sp=K(t,(0,0),(.12,5),(.36,-8),(.56,8),(1.1,0)),cp=K(t,(0,0),(.12,4),(.36,-7),(.56,9),(1.1,0)),np=K(t,(0,0),(.12,10),(.36,8),(.56,22*cu),(.8,-6),(1.1,0)),kp=K(t,(0,0),(.36,18),(.56,8),(.8,-6),(1.1,0)),tp=K(t,(0,0),(.36,-10),(.6,60),(1.1,0)))
            for k,m,r in(('al',1,.0),('ar',-1,.03)): o[k]=K(t,(0,(0,0,0)),(.12,(0,0,0)),(.26,(.02*m,.62,.26)),(.38,(.03*m,1.0*A/34,.42)),(.46+r,(.02*m,.82*A/34,.66)),(.54+r,(.03*m,0,.40)),(.82,(.03*m,0,.36)),(.94+r,(0,.12,.14)),(1.05,(0,0,0)),(1.1,(0,0,0))); o[k+'_g']=K(t,(0,0),(.12,25),(.26,110),(.38,95),(.46+r,20),(.54+r,-5),(.82,8),(.94+r,50),(1.05,0),(1.1,0))
            for k,m in(('tl',1),('tr',-1)): o[k]=K(t,(0,(0,0,0)),(.1,(.03*m,0,.0)),(1.1,(0,0,0)))
            return o
        s.clip('attack',D,corna,False,(3,.4)); s.clip('attack2',D,patea,False,(3,.4))
if __name__=='__main__':
    s=Bicho(sys.argv[1],sys.argv[3]); print(sys.argv[1],'alto de cadera %.2f, medio ancho %.2f'%(s.H,s.ancho)); anda(s,{}); anda(s,{'n':'stalk','bajo':1.,'largo':1.05}) if s.c=='felino' else None; corre(s,{}); quieto(s); come(s); cae(s); golpes(s); suaviza(s.g,None); apoya(s.g,['die']); s.g.guardar(sys.argv[2])
