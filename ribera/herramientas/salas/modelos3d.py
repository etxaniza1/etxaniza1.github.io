"""Modelos 3D de los exteriores HD-2D. Cada funcion construye un modelo con el frente en y=0 y centrado en x.
@modelo(atlas, pixeles por metro). Se hornean con mundo3d.py."""
import os,sys,math,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from calle import *; from zonas import edif,puesto,fuente,cartel,sombrilla
D=8.0; MOD={}; G0=3.5
def modelo(atlas,dens):
    def d(f): MOD[f.__name__]=(f,atlas,dens,0); return f
    return d
def lados(s,w,h,d,trim,seed,z0=1.2,base=None):
    """Ventanas y molduras en las fachadas laterales, para que las bocacalles tengan vida."""
    R=random.Random(seed); tr=xm('tr'+trim,(trim,motor_dark(trim,.86)),2)
    for rot in(90,270):
        i=Item(s,0,d,w,0,0,rot); i.cx=0; i.cy=-d/2; f=w/2; n=max(2,round(d/2.7)); z=z0+3.0 if z0<3 else z0
        while z+1.7<h:
            for j in range(n):
                if R.random()<.84: s.win(i,-d/2+(j+.5)*d/n,f,z,1.0,1.45,None,trim,None,False,seed+j,2,True)
            i.box(0,f+.03,z-.42,d,.08,.12,tr); z+=3.0
        i.box(0,f+.06,h-.12,d+.1,.24,.26,tr); i.box(0,f+.03,0,d,.1,.5,xm('zoc3',('#4a4a50','#3f3f45'),2))
        if R.random()<.8: i.cyl(d*.42,f+.1,.2,.05,h-.5,F.INK,n=6); s.ac(i,d*.1,f,3.0)
def alto(s,w,h,p,seed,**k):
    BR=[(('#a45a48','#924e3e','#c9b39a'),'brick'),(('#5f7488','#546879','#3f4f5e'),'siding'),(('#8f8378','#7f7469','#5f574f'),'stone'),(('#5a8076','#4f7269','#3b564f'),'siding'),(('#b98a5c','#a87b50','#d9c4a4'),'brick'),(('#7a5a78','#6b4e6a','#4e384d'),'siding'),(('#c4b49a','#b3a388','#8f8069'),'stone')]
    b=BR[p]; trim=k.pop('trim','#d8ccb8'); edif(s,-w/2,w,h,0,D,b[0],b[1],'', 'casa',None,'#ffb25c',seed=seed,trim=trim,**k); lados(s,w,h,D,trim,seed+3)
@modelo('bajos',30)
def ladrillo(s): alto(s,5.6,7.6,0,11,aw='#b5473d',bal=True); return 5.6,7.6
@modelo('bajos',30)
def azul(s): alto(s,6.2,10.6,1,12,tank=True); return 6.2,10.6
@modelo('bajos',30)
def piedra(s): alto(s,5.0,8.6,2,13,aw='#7a4b30',bal=True); return 5.0,8.6
@modelo('bajos',30)
def verde(s): alto(s,4.6,7.2,3,14,aw='#5d7a6a'); return 4.6,7.2
@modelo('bajos',30)
def ocre(s): alto(s,5.8,10.8,4,15,shop=False,bal=True); return 5.8,10.8
@modelo('bajos',30)
def malva(s): alto(s,5.2,9.2,5,16,interior='#d9a8ff'); return 5.2,9.2
@modelo('bajos',30)
def tienda(s): alto(s,6.0,7.0,1,17,aw='#3f9aa0',interior='#dff6ff',trim='#e9efec'); return 6.0,7.0
@modelo('bajos',30)
def cine(s):
    w=7.4;d=D; i=s.deco(w,d,0,0); f=d/2; tr=xm('tr#d8ccb8',('#d8ccb8','#b9ae9c'),2); i.box(0,0,0,w,d,10.4,xm('cin',('#8e3f45','#7d353c','#5f262d'),1,'brick',wall=True)); i.box(0,0,10.4,w-.4,d-.4,.05,xm('grava',('#77736d','#8a857d'),5)); i.box(0,f+.05,10.1,w+.3,.4,.6,tr); [i.box(q*(w/2-.4),f+.08,3.6,.6,.2,6.5,tr) for q in(-1,1)]; i.box(0,f+.1,4.9,4.6,.1,4.6,xm('rot2',('#262733','#30323f'),3))
    i.box(0,f+.95,3.05,w+.2,2.0,.85,xm('mq2',('#efe3c8','#d9ccb0'),2)); i.box(0,f+1.96,3.13,w-.1,.02,.7,lit('#fff2cf',.7,4,'#fff6e4'),0); [i.ball(-w/2+.2+.35*j,f+1.98,z,.05,lit('#ffd36b',.8,14,'#ffe3ae'),lvl=1) for j in range(21) for z in(3.05,3.93)]; [s.door(i,q*.75,f+.05,1.35,2.4,'#5a2630',step=False) for q in(-1,1)]; [(i.box(q*2.6,f+.06,.8,1.3,.06,1.9,F.BR),i.box(q*2.6,f+.1,.88,1.14,.02,1.74,lit(('#3f7d9a','#d98f4e')[q>0],.4,2,('#3f7d9a','#d98f4e')[q>0]),0),i.box(q*2.6,f+.12,1.0,1.0,.01,.5,'#33506f',0)) for q in(-1,1)]; s.glow(i,0,f+2.2,2.6,170,'#ffd28a',.4); lados(s,w,10.4,D,'#d8ccb8',5); return w,10.4

def planta_calle(i,w,f,dk,c='#6f8c9b',n=5,z=3.1):
    """Vestibulo acristalado con puerta doble, marquesina y maceteros."""
    fr=xm('perf',('#2b333d','#38424e'),2); i.box(0,f+.02,.1,w-.6,.05,z,lit('#ffe2ae',.08,2.4,c),0); [i.box(-w/2+.3+(w-.6)*j/n,f+.06,0,.1,.1,z+.15,fr,0) for j in range(n+1)]; i.box(0,f+.06,2.35,w-.6,.09,.08,fr,0); i.box(0,f+.07,0,w-.5,.14,.32,fr,0)
    [(i.box(q*.55,f+.09,.05,1.0,.05,2.3,lit('#fff0cf',.1,3.2,'#87a5b3'),0),i.box(q*.98,f+.13,.05,.08,.06,2.3,fr,0),i.box(q*.12,f+.14,.05,.08,.06,2.3,fr,0),i.box(q*.22,f+.2,.9,.05,.05,.7,F.BR,0)) for q in(-1,1)]; i.box(0,f+.13,2.35,2.1,.08,.1,fr,0)
def puerta_doble(i,u,f,c='#3f6b78',w=2.4,h=2.6,z=0.):
    """Entrada que se lee de lejos: marco claro, dos hojas con cristal, tiradores y felpudo."""
    fr=xm('mpu',('#efe6d4','#d8ceb9'),3); d=xm('hoja'+c,(c,motor_dark(c,.86),motor_dark(c,.6)),.9,'board',wall=True); i.box(u,f+.05,z,w+.5,.22,h+.3,fr,0)
    for q in(-1,1): i.box(u+q*w/4,f+.18,z+.04,w/2-.05,.08,h,d,0); i.box(u+q*w/4,f+.235,z+.95,w/2-.5,.03,h-1.3,lit(WARM,.05,2.2,'#7fa3b5'),0); i.box(u+q*w/4,f+.25,z+1.65,w/2-.5,.02,.06,d,0); i.box(u+q*.13,f+.27,z+.85,.06,.07,.7,F.BR,0)
    i.box(u,f+.18,z+h+.04,w,.08,.1,d,0); i.box(u,f+.7,z,w+.2,.9,.05,xm('felp',('#6b4a3a','#5a3d30'),6),0)
def rasca(s,w,h,c,gl,seed,est='cristal',luz_='#ffe2ae'):
    """Edificio alto. est: cristal | balcon | panel. Tres caras, zocalo comercial, coronacion y casetón."""
    i=s.deco(w,D,0,0); f=D/2; R=random.Random(seed); band=xm('tb',('#c9ced0','#b5bbbe'),2); dk=xm('mq',('#2b333d','#38424e'),2); m=xm('tw'+c[0],c,1.5,'slab2',wall=True); fh=3.0; z0=4.4; top=h-1.0
    i.box(0,0,0,w,D,h,m,0); GL=['#3f6079','#4e7086','#5d8296','#6f97a6']
    for rot,W,g in((0,w,f),(90,D,w/2),(270,D,w/2)):
        q=Item(s,0,W,1,0,0,rot); q.cx=0;q.cy=-D/2; n=max(3,round(W/(1.3 if est=='cristal' else 1.75))); z=z0; k=0
        while z+1.9<top:
            q.box(0,g+.03,z-.55,W,.12,.34,band,0)
            for j in range(n):
                u=-W/2+(j+.5)*W/n; ww=W/n-(.14 if est=='cristal' else .62); on=R.random()<.42; base=R.choice(GL); q.box(u,g+.012,z,ww,.05,1.95,lit(R.choice([gl,'#cfe6ff',WARM]) if on else '#1d2a44',0,R.choice([1.1,1.6,2.0]) if on else .3,base),0)
                if R.random()<.45: hh=R.choice([.5,.9,1.3]); q.box(u,g+.03,z+1.95-hh,ww-.06,.03,hh,lit('#f0d9ae',.0,.9 if on else .1,R.choice(['#d9d2c2','#c9c6be','#e4dccb'])),0)
                if est!='cristal': q.box(u,g+.05,z,.05,.06,1.95,dk,0)
                if est=='balcon' and j%2==k%2: q.box(u,g+.45,z-.3,W/n-.2,.9,.12,band,0); q.box(u,g+.88,z-.18,W/n-.24,.03,.85,lit('#cfe6ff',0,.25,'#8fb0bd'),0); q.box(u,g+.88,z+.66,W/n-.2,.06,.05,dk,0); (q.box(u+.3,g+.6,z-.18,.3,.3,.35,xm('pl',('#a77d58','#8f6847'),.8),0),q.ball(u+.3,g+.6,z+.35,.24,xm('hj',('#3d6f3b','#5d8f46'),6),lvl=1)) if R.random()<.5 else None
            z+=fh; k+=1
        if est=='cristal': [q.box(-W/2+W*j/n,g+.08,z0-.4,.07,.14,top-z0+.4,band,0) for j in range(n+1)]
        if est=='panel': [q.box(-W/2+W*j/3+(.22 if j==0 else -.22 if j==3 else 0),g+.06,z0-.6,.44,.2,top-z0+.6,band,0) for j in range(4)]
        q.box(0,g+.08,top,W+.2,.3,1.0,band,0); q.box(0,g+.1,3.3,W+.1,.24,.36,dk,0)
        if rot: # planta baja lateral con escaparates, para que las bocacalles tengan vida
            q.box(0,g+.05,0,W,.12,.45,dk,0); [q.box(-W/2+(j+.5)*W/3,g+.02,.55,W/3-.45,.05,2.5,lit(luz_,.05,1.7,'#5a7382') if j!=1 else xm('persi',('#8d959a','#7b8388','#5f666b'),1.,'siding',wall=True),0) for j in range(3)]; [q.box(-W/2+W*j/3,g+.06,.4,.2,.14,2.9,dk,0) for j in range(4)]
    i.box(0,f+.5,3.3,w+.6,1.5,.35,dk,0); planta_calle(i,w,f,dk,n=max(5,round(w/1.4))); [i.cyl(q*(w/2-.1),f+1.0,0,.14,3.3,band,n=10) for q in(-1,1)]; [i.box(q*(w/2-1.1),f+.75,0,1.1,.5,.45,band,0) for q in(-1,1)]; [i.box(q*(w/2-1.1),f+.75,.42,1.0,.4,.05,xm('tie',('#4a3527','#5d4433'),5),0) for q in(-1,1)]; s.glow(i,0,f+1.5,2.9,80)
    i.box(0,-.2,h,w-.4,D-1.2,.05,xm('grava',('#77736d','#8a857d'),5)); i.box(w*.12,-.6,h,w*.42,D*.4,2.2,m,0); i.box(w*.12,-.6,h+2.2,w*.46,D*.44,.16,band,0); [i.box(-w*.26+.9*j,.4,h+.05,.7,.7,.8,xm('ac',('#d9d6cc','#c4c1b7'),3),0) for j in range(2)]; i.cyl(-w*.32,-.4,h,.05,4.5,F.ST,n=6); i.ball(-w*.32,-.4,h+4.5,.14,lit('#ff4a3a',.6,8,'#c23a30'),lvl=1)
    return w,h
@modelo('altos',18)
def torre_a(s): return rasca(s,7.0,24,('#7d97a6','#6b8494','#4a5f6d'),'#ffd694',1,'cristal')
@modelo('altos',18)
def torre_b(s): return rasca(s,7.4,30,('#a08fa0','#8d7d8e','#6b5f70'),'#ffe2b8',2,'balcon')
@modelo('altos',18)
def bloque(s): return rasca(s,8.4,16.5,('#c2a888','#b29878','#8a7359'),'#ffc98a',3,'balcon')
@modelo('altos',18)
def oficina(s): return rasca(s,9.0,21,('#8199a3','#6f8791','#4d626c'),'#d6ecff',4,'cristal')
@modelo('altos',20)
def hotel(s):
    r=rasca(s,8.4,18,('#a8604f','#965343','#6d3a30'),'#ffd694',7,'panel'); i=s.deco(1,1,0,0); [i.box(-3.4+1.36*j,1.6,2.9,1.2,.9,.5,xm('tol',('#7d2f3a','#6b2731'),3),0) for j in range(6)]; return r
@modelo('altos',20)
def banco_ed(s):
    w,h=8.4,9.6; i=s.deco(w,D,0,0); f=D/2; st=xm('bk',('#d9cfb9','#c9bea6','#9c9280'),1,'stone',wall=True); tr=xm('bk2',('#e6ddc9','#d6ccb6'),2); i.box(0,0,0,w,D-1.0,h,st,0); f-=.5
    i.box(0,f+.7,0,w,1.5,.5,tr,0); i.box(0,f+1.2,0,w-1.6,1.0,.25,tr,0); [(i.cyl(-3.4+1.36*j,f+.95,.5,.3,5.6,tr,.25,n=14),i.box(-3.4+1.36*j,f+.95,.5,.72,.72,.2,tr,0),i.box(-3.4+1.36*j,f+.95,6.0,.7,.7,.22,tr,0)) for j in range(6)]; i.box(0,f+.75,6.2,w+.1,1.4,1.0,tr,0); i.box(0,f+.8,7.2,w+.4,1.6,.25,tr,0); s.gablet(0,1.0-.55,w+.1,7.4,1.7,st,('#8d8678','#9c9586','#6f695e'),False)
    s.door(i,0,f,1.9,3.0,'#5a4030',z=.5,step=False); [s.win(i,u,f,1.7,1.0,2.4,None,'#e6ddc9',None,False,int(u*3)) for u in(-2.72,2.72)]; [s.lantern(i,q*1.3,f,3.2) for q in(-1,1)]; lados(s,w,h,D-1.0,'#e6ddc9',9); return w,h
@modelo('altos',20)
def super_(s):
    w,h=8.4,6.4; i=s.deco(w,D,0,0); f=D/2; wl=xm('spw',('#e4e0d4','#d6d1c4','#a8a396'),1.4,'slab2',wall=True); g=xm('spg',('#3f8f6c','#357d5d'),3); i.box(0,0,0,w,D,h,wl,0); i.box(0,f+.06,3.3,w+.1,.3,1.5,g,0); i.box(0,f+.1,4.8,w+.1,.36,.14,'#efe7da',0); i.box(0,f+.5,3.1,w,1.2,.14,'#efe7da',0); i.box(0,f+.02,.4,w-.5,.05,2.6,lit('#f4ffe9',.1,2.6,'#8fb0a8'),0); [i.box(-w/2+.25+(w-.5)*j/6,f+.06,0,.1,.12,3.1,F.INK,0) for j in range(7)]; R=random.Random(3); [i.box(-3.7+.42*j,f+.06,.45,.34,.05,R.uniform(.3,.9),R.choice(['#e8705a','#f0c65f','#5f9ba5','#8db35a','#efe7da']),0) for j in range(18) if abs(-3.7+.42*j)>.9]; [i.box(q*.5,f+.1,.05,.95,.04,2.6,lit('#ffffff',.12,2.8,'#a8c4c0'),0) for q in(-1,1)]
    for j in range(3): X=-2.9+.95*j; i.box(X,f+1.0,.0,.8,.6,.55,F.wood(F.W1),0); [i.ball(X+R.uniform(-.28,.28),f+1.0+R.uniform(-.15,.2),.6,.11,['#d2553f','#f0a83f','#7da04a'][j],lvl=1) for _ in range(9)]
    [i.box(-2.4+1.5*j,-.6,h,1.1,1.1,.9,xm('ac',('#d9d6cc','#c4c1b7'),3),0) for j in range(3)]; i.box(0,f-.1,h,w,.2,.4,'#efe7da',0); lados(s,w,h,D,'#efe7da',4); s.glow(i,0,f+1.4,2.7,90,'#f0ffe0'); return w,h
@modelo('altos',20)
def estacion(s):
    w,h=14,8.4; i=s.deco(w,D,0,0); f=D/2; b=xm('esb',('#a9674f','#995a44','#c9b49a'),1,'brick',wall=True); tr=xm('bk2',('#e6ddc9','#d6ccb6'),2); i.box(0,0,0,w,D,6.0,b,0); i.box(0,.15,0,5.4,D+.3,h,b,0); [i.box(0,f+.3,z,5.7,.2,.3,tr,0) for z in(4.6,h-.2)]; [i.box(q*4.85,f+.06,5.8,4.3,.3,.35,tr,0) for q in(-1,1)]; i.cyl(0,f+.42,6.4,.95,.1,tr,ax='y',n=28); i.cyl(0,f+.48,6.4,.8,.1,lit('#fff2cf',.12,1.4,'#e6dcc4'),ax='y',n=28); i.box(0,f+.62,6.4,.09,.03,.58,F.INK,0); i.box(.2,f+.62,6.36,.45,.03,.09,F.INK,0)
    [(i.box(u,f+.31,.0,1.35,.08,3.3,lit('#ffe2ae',.08,2.4,'#5a7382'),0),i.box(u,f+.36,2.4,1.35,.06,.08,F.INK,0),i.box(u,f+.36,0,.07,.06,3.3,F.INK,0)) for u in(-1.6,0,1.6)]; i.box(0,f+1.1,3.5,6.4,2.0,.2,xm('mq',('#2b333d','#38424e'),2),0); [i.cyl(q*2.9,f+1.8,0,.1,3.5,F.INK,n=8) for q in(-1,1)]
    [s.win(i,q*(3.6+1.7*j),f,1.2,1.1,2.5,None,'#e6ddc9',None,False,j+3) for q in(-1,1) for j in range(2)]; s.gable_roof(0,0,w,D-1.2,6.1,1.5,('#5a5f66','#6b7078','#3c4046'),.4); lados(s,w,6.0,D,'#e6ddc9',6); s.glow(i,0,f+1.2,3.1,120); return w,h
@modelo('altos',16)
def viaducto(s):
    i=s.deco(10,3.4,0,0); c=xm('hor',('#a7a39b','#97938b','#7b776f'),2.2,'slab2',wall=True); i.box(0,0,5.6,10,3.4,.9,c,0); i.box(0,1.72,6.4,10,.16,.7,c,0); i.box(0,0,0,1.5,2.0,5.0,c,0); i.box(0,0,4.7,2.8,2.9,.95,c,0); [i.box(-5+2.5*j,1.82,6.4,.12,.1,.75,'#8a867e',0) for j in range(5)]; i.cyl(-3.4,-1.2,6.4,.08,3.6,F.INK,n=6); i.box(-3.4,-.4,9.6,.08,1.8,.08,F.INK,0); return 10,7
@modelo('altos',20)
def tren(s):
    i=s.deco(18,2.6,0,0); p=mat('#ece7da','gloss'); a=mat('#e07a4a','gloss')
    for q in(-1,1): X=q*4.55; i.box(X,0,.35,8.8,2.6,2.7,p,0); i.box(X,1.31,.75,8.8,.03,.4,a,0); i.box(X,1.31,2.75,8.8,.03,.16,a,0); [i.box(X-3.5+1.4*j,1.31,1.4,1.1,.03,1.0,lit('#ffe9c0',.05,2.0,'#3d566a'),0) for j in range(6)]; [i.box(X+k*2.1,1.32,.5,1.1,.03,2.1,lit('#ffe9c0',.05,1.8,'#4d6679'),0) for k in(-1,1)]; i.box(X,0,3.05,8.4,2.2,.18,'#b9b6ac',0); i.box(X,.9,0,7.6,.5,.4,F.INK,0)
    [i.box(q*8.97,.0,1.3,.04,2.1,1.2,lit('#fff2cf',.05,1.0,'#33485c'),0) for q in(-1,1)]; return 18,3.4
@modelo('altos',14)
def antena_tv(s):
    i=s.deco(9,1,0,0); r=xm('rj',('#d2603f','#bd5236'),3); w_=xm('bl',('#efe9dc','#ded7c7'),3)
    def pata(z0,z1,a0,a1,m):
        for q in(-1,1):
            L=math.hypot(z1-z0,a1-a0); o=i.box(q*(a0+a1)/2,0,(z0+z1)/2-L/2,.42,.42,L,m,0); o.rotation_euler[1]=-q*math.atan2(a0-a1,z1-z0); o.location[2]=z0; o.location[0]=q*a0
    P=[(0,4.4),(4,3.2),(8,2.2),(12,1.5),(16,1.0),(20,.6)]
    for j in range(5): (z0,a0),(z1,a1)=P[j],P[j+1]; m=r if j%2==0 else w_; pata(z0,z1,a0,a1,m); i.box(0,0,z1-.15,2*a1+.5,.5,.3,m,0); [setattr(o:=i.box(0,0,(z0+z1)/2-.12,math.hypot(a0+a1,z1-z0),.16,.2,m,0),'rotation_euler',(0,k*math.atan2(z1-z0,a0+a1),0)) for k in(-1,1)]
    i.box(0,.2,9.2,5.2,1.6,1.3,w_,0); i.box(0,1.02,9.6,4.9,.03,.6,lit('#ffe2ae',.1,3,'#4e7086'),0); i.box(0,.2,17,2.4,1.2,1.0,w_,0); i.box(0,.82,17.3,2.2,.03,.45,lit('#ffe2ae',.1,3,'#4e7086'),0); i.cyl(0,0,20,.18,5,r,.05,n=8); i.ball(0,0,25,.3,lit('#ff4a3a',.6,8,'#c23a30'),lvl=1); return 9,25
@modelo('altos',17)
def pisos(s): alto(s,7.6,16.6,6,31,bal=True); return 7.6,16.6
@modelo('altos',17)
def pisos2(s): alto(s,6.8,13.8,0,32,bal=True,tank=True); return 6.8,13.8
# ---- objetos de calle
P=lambda f:modelo('cosas',36)(f)
@P
def farola(s): s.lamp(0,0,'alta'); return 1,3.4
@P
def farol(s): s.lamp(0,0); return 1,3.4
@P
def banco(s): F.bench(s,0,0,1.7); return 1.7,.5
@P
def papelera(s): s.bin(0,0); return .4,.8
@P
def jardinera(s): i=s.item('p',1.5,.55,0,0); i.box(0,0,0,1.5,.55,.42,xm('pl',('#a77d58','#8f6847','#5d422f'),.8,'plank',wall=True),0); [i.box(q*.72,0,0,.1,.6,.48,F.wood(F.W2),0) for q in(-1,1)]; i.box(0,0,.4,1.36,.42,.05,xm('tie',('#4a3527','#5d4433'),5),0); return 1.5,.5
@P
def puesto_y(s): puesto(s,0,0,'YUZU','#c9a14e','x'); return 2.6,3
@P
def puesto_m(s): puesto(s,0,0,'MOMO','#b5473d','x'); return 2.6,3
@P
def puesto_s(s): puesto(s,0,0,'SOBA','#3f6b8d','x'); return 2.6,3
@P
def fuentecita(s): fuente(s,0,0,1.5); return 3,1.8
@P
def mesa(s): F.round_table(s,0,-.2,.42); F.chair(s,-.72,-.2,90); F.chair(s,.72,-.2,270); return 1.9,1
@P
def maquina(s): F.vend(s,0,0); return 1,1.9
@P
def bici(s): s.bike(0,0,'#c9a14e'); return 1.6,1
@P
def canasta(s): i=s.item('h',.5,.4,0,0); i.cyl(0,-.1,0,.09,3.0,F.ST,n=8); i.box(0,.05,2.6,1.7,.05,1.05,('#f3efe4','gloss')); i.box(0,.08,2.78,.56,.01,.42,'#d2553f',0); [i.box(math.cos(q*.63)*.23,.36+math.sin(q*.63)*.23,2.7,.16,.03,.03,'#e8602f',0,rz=-q*36-90) for q in range(10)]; return 1.7,3.6
@P
def semaforo(s): i=s.item('s',.3,.3,0,0); i.cyl(0,0,0,.06,3.0,F.INK,n=8); i.box(0,.05,2.5,.34,.26,.95,F.INK); [i.cyl(0,.2,2.65+.28*j,.1,.03,lit(c,.4 if j==0 else .08,6 if j==0 else .3,c),ax='y',n=10) for j,c in enumerate(('#4fd08a','#f0c65f','#e8503f'))]; return .4,3.5
@P
def parada(s):
    i=s.item('b',3.2,1.2,0,0); d=xm('mq',('#2b333d','#38424e'),2); [i.box(q*1.5,-.5,0,.1,.1,2.5,d) for q in(-1,1)]; i.box(0,0,2.5,3.4,1.4,.12,d); i.box(0,-.52,.5,2.9,.04,1.7,lit('#cfe6ff',.1,1.2,'#8fb0bd'),0); i.box(0,-.2,.45,2.2,.4,.06,F.wood(F.W1)); i.box(1.32,-.1,.3,.14,1.0,1.95,d,0); i.box(-1.0,-.47,.75,.9,.03,1.25,'#f2e6cc',0); i.box(-1.0,-.45,1.45,.8,.02,.5,lit('#5fb3b3',.15,1.2,'#4f98a0'),0); i.cyl(-.8,-.44,1.72,.13,.02,'#f0c65f',ax='y',n=12); i.box(-1.0,-.45,1.38,.8,.025,.1,'#e8705a',0); [i.box(-1.0,-.45,.9+.14*j,.66-.12*j,.02,.05,'#3a4a5a',0) for j in range(3)]; i.box(.55,-.47,1.55,1.1,.03,.5,'#2f5f86',0); [i.box(.55,-.45,1.62+.13*j,.9,.02,.05,'#e9efec',0) for j in range(3)]; s.glow(i,0,.2,2.3,40,'#e6f0ff'); return 3.4,2.6

@modelo('cosas',52)
def coche(s):
    """Turismo de formas redondeadas; el color lo pone el juego (tinte)."""
    i=s.item('car',4.1,1.7,0,0); p=mat('#e9e4da','gloss'); g=lit('#33485c',0,0,'#2a3e52'); dk=xm('gm',('#23262c','#2c3036'),4)
    def perfil(P,w,m,b,yy=0):
        k=len(P); me=bpy.data.meshes.new('cp'); me.from_pydata([(a,q*w/2,z) for q in(-1,1) for a,z in P],[],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(e,k+e,k+(e+1)%k,(e+1)%k) for e in range(k)]); X,Y=i.at(0,yy); o=s.ob(me,X,Y,0,m=m,n=i.n); q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=2; q.limit_method='ANGLE'; o['bisel']=1
    perfil([(-2.02,.34),(2.0,.34),(2.08,.58),(2.0,.8),(1.15,.93),(-1.55,.97),(-2.02,.92),(-2.08,.6)],1.7,p,.09); perfil([(1.12,.9),(.42,1.42),(-.95,1.45),(-1.62,.94)],1.46,g,.05); perfil([(.4,1.38),(.3,1.48),(-.9,1.5),(-1.02,1.42)],1.4,p,.04)
    [i.box(u,.735,.94,.08,.05,.46,p,0) for u in(-.98,-.2)]; i.box(0,.0,.26,3.7,1.62,.14,dk,0); i.box(0,.86,.62,3.5,.02,.05,'#b9b4a8',0); [i.box(u,.86,.78,.2,.03,.04,F.ST,0) for u in(-.75,.12)]; [i.box(u,.855,.45,.015,.012,.46,dk,0) for u in(-1.0,-.18,.85)]
    for u in(-1.25,1.3): i.cyl(u,.80,.34,.42,.06,dk,ax='y',n=16); i.cyl(u,.86,.33,.33,.1,F.INK,ax='y',n=16); i.cyl(u,.9,.33,.2,.06,F.ST,ax='y',n=12); i.cyl(u,-.5,.33,.33,.2,F.INK,ax='y',n=10)
    i.box(2.02,.55,.58,.08,.36,.17,lit('#fff2cf',.3,8,'#f4efe2'),0); i.box(-2.03,.58,.66,.08,.3,.18,lit('#ff4a3a',.25,4,'#a8332b'),0); i.box(1.96,.72,.6,.16,.18,.14,lit('#fff2cf',.3,6,'#f4efe2'),0); i.box(-1.98,.76,.68,.16,.12,.15,lit('#ff4a3a',.25,4,'#a8332b'),0); i.box(1.0,.9,.98,.16,.16,.12,p,0); return 4.1,1.5
@modelo('cosas',46)
def furgo(s):
    i=s.item('f',5.0,1.9,0,0); p=mat('#e9e4da','gloss'); g=lit('#33485c',0,0,'#2a3e52'); dk=xm('gm',('#23262c','#2c3036'),4)
    P=[(-2.4,.36),(2.3,.36),(2.42,.62),(2.36,1.02),(1.98,1.18),(1.3,2.0),(1.1,2.12),(-2.3,2.14),(-2.42,2.0)]; k=len(P); me=bpy.data.meshes.new('cp'); me.from_pydata([(a,q*.92,z) for q in(-1,1) for a,z in P],[],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(e,k+e,k+(e+1)%k,(e+1)%k) for e in range(k)]); X,Y=i.at(0,0); o=s.ob(me,X,Y,0,m=p,n=i.n); b=o.modifiers.new('b','BEVEL'); b.width=.08; b.segments=2; b.limit_method='ANGLE'; o['bisel']=1
    i.box(1.02,.925,1.2,.72,.03,.66,g,0); o=i.box(1.68,0,1.2,.03,1.5,.98,g,0); o.rotation_euler[1]=-.69; o.location[0]=1.66; o.location[2]=1.22; i.box(-.75,.93,.95,2.5,.02,.62,'#d8d2c4',0); i.box(-.75,.94,1.18,1.6,.02,.16,'#c9694f',0); i.box(0,.93,.6,4.5,.02,.06,'#b9b4a8',0); [i.box(u,.93,.5,.015,.015,1.5,dk,0) for u in(.6,1.42,-2.05)]; i.box(0,0,.26,4.5,1.7,.16,dk,0)
    for u in(-1.55,1.6): i.cyl(u,.90,.37,.44,.05,dk,ax='y',n=16); i.cyl(u,.95,.36,.36,.1,F.INK,ax='y',n=16); i.cyl(u,.99,.36,.2,.05,F.ST,ax='y',n=12)
    i.box(2.36,.66,.68,.1,.34,.2,lit('#fff2cf',.3,8,'#f4efe2'),0); i.box(-2.39,.78,.8,.08,.18,.4,lit('#ff4a3a',.25,4,'#a8332b'),0); return 5,2.2
@P
def bus(s):
    i=s.item('u',9.4,2.4,0,0); p=mat('#3f9aa0','gloss'); w_='#e9efec'; g=lit('#ffe9c0',0,1.4,'#2f4558'); dk=xm('gm',('#23262c','#2c3036'),4); o=i.box(0,0,.36,9.4,2.4,2.65,p,.14); o['bisel']=1; i.box(0,0,2.96,8.4,2.0,.22,w_,0); i.box(-1.5,0,3.15,2.4,1.5,.24,'#c9d3d0',0); i.box(0,1.21,.42,9.0,.02,.42,w_,0); i.box(0,1.21,1.0,9.1,.02,.1,'#f0c65f',0); i.box(0,1.205,1.3,8.9,.02,1.16,dk,0); [i.box(-3.75+1.32*j,1.22,1.36,1.18,.02,1.02,g,0) for j in range(5)]
    for u in(2.35,3.9): i.box(u,1.215,.5,1.0,.03,2.1,dk,0); [i.box(u+q*.24,1.235,.6,.42,.02,1.9,g,0) for q in(-1,1)]
    i.box(4.71,0,1.25,.02,2.1,1.4,g,0); i.box(1.0,1.225,2.56,3.0,.03,.3,lit('#ffb25c',.7,2.6,'#3a2a22'),0); [(i.cyl(u,1.17,.48,.56,.06,dk,ax='y',n=18),i.cyl(u,1.22,.47,.46,.1,F.INK,ax='y',n=18),i.cyl(u,1.26,.47,.26,.05,F.ST,ax='y',n=12)) for u in(-2.7,3.1)]; i.box(4.7,.85,.62,.06,.4,.24,lit('#fff2cf',.3,8,'#f4efe2'),0); i.box(-4.7,.95,.7,.06,.2,.5,lit('#ff4a3a',.25,4,'#a8332b'),0); return 9.4,3.4
@P
def moto(s):
    i=s.item('mo',1.8,.6,0,0); [(i.cyl(u,.05,.3,.3,.1,F.INK,ax='y',n=16),i.cyl(u,.08,.3,.16,.1,F.ST,ax='y',n=10)) for u in(-.6,.62)]; p=mat('#c9584a','gloss'); i.box(-.45,0,.42,.75,.34,.36,p,.1)['bisel']=1; i.box(0,0,.3,.6,.32,.1,p,0); o=i.box(.42,0,.35,.1,.36,.72,p,0); i.box(-.38,0,.78,.72,.3,.1,F.INK,0); i.box(.42,0,1.05,.08,.6,.05,F.INK,0); i.box(.5,.0,.86,.1,.2,.16,lit('#fff2cf',.3,6,'#f4efe2'),0); return 1.8,1.1
@P
def buzon(s): s.mailbox(0,0); return .5,1.2
@P
def poste(s): s.pole(0,0,7.2); return 1.6,7.2
@P
def valla_b(s): s.fence(-1.5,1.5,0,.8); return 3,.9
@P
def valla_m(s): s.fence(-1.5,1.5,0,.95,col=('#8d6a4c','#7a5a40'),kind='rail'); i=s.item('q',3,.1,0,0); [i.box(-1.5+1.5*j,0,0,.13,.13,1.0,F.wood(F.W2),0) for j in range(3)]; [i.box(0,0,z,3,.08,.1,F.wood(F.W1),0) for z in(.45,.88)]; return 3,1.1
@P
def muro_v(s): s.fence(-1.5,1.5,0,1.15,kind='wall'); return 3,1.25
@P
def panel(s): i=s.item('p',1.9,.24,0,0); [i.box(q*.8,0,0,.12,.12,2.15,F.wood(F.W2),0) for q in(-1,1)]; i.box(0,.02,.9,1.8,.1,1.15,F.wood(F.W1),0); i.box(0,0,2.1,2.15,.5,.1,F.wood(F.W2),0); return 1.9,2.2
@P
def hidrante(s): i=s.item('h',.4,.3,0,0); r=mat('#c9584a','gloss'); i.cyl(0,0,0,.13,.55,r,n=12); i.cyl(0,0,.55,.15,.12,r,.05,n=12); i.cyl(-.2,.0,.35,.07,.4,r,ax='x',n=8); i.cyl(0,.16,.35,.08,.08,r,ax='y',n=8); return .4,.7
@P
def contenedor(s): i=s.item('c',1.5,.9,0,0); g=xm('cont',('#3f7f66','#357058'),3); i.box(0,0,.15,1.5,.85,.95,g,0); i.box(0,.0,1.1,1.56,.92,.14,'#2f5a49',0); [i.box(-.6+.3*j,.44,.25,.05,.03,.8,'#2f5a49',0) for j in range(5)]; [i.cyl(q*.6,.35,.09,.09,.08,F.INK,ax='y',n=8) for q in(-1,1)]; return 1.5,1.25
@P
def bocata(s): puesto(s,0,0,'BOCATAS','#c9694f','x'); return 2.6,3
@P
def puesto_te(s): puesto(s,0,0,'TÉ','#4d7f5a','x'); return 2.6,3
@P
def zumos(s): puesto(s,0,0,'ZUMOS','#e0a04e','x'); return 2.6,3
@P
def helado(s): puesto(s,0,0,'HELADO','#d987a2','x'); return 2.6,3
@P
def camara(s): # catalejo de mirador
    i=s.item('c',.7,.6,0,0); d=xm('iron',('#26303a','#38444f'),4); a=xm('cat',('#c9694f','#b55a42'),3); i.cyl(0,0,0,.26,.1,d,n=12); i.cyl(0,0,.1,.08,.95,d,n=10); i.box(0,0,1.02,.2,.2,.14,d,0); i.box(0,-.05,1.14,.56,.5,.3,a,0); [i.cyl(q*.15,.34,1.29,.11,.16,F.INK,ax='y',n=12) for q in(-1,1)]; [i.cyl(q*.15,.36,1.29,.075,.03,lit('#cfe6ff',.1,.6,'#9fc4d4'),ax='y',n=12) for q in(-1,1)]; i.box(0,.02,1.44,.6,.5,.05,'#efe7da',0); return .8,1.6
@P
def roca(s): i=s.item('r',1.3,.8,0,0); m=xm('rk',('#8f8a80','#a39d92','#756f66'),2); random.seed(4); i.ball(0,0,.22,.5,m,1.2,.9,.8,2,.25); i.ball(.5,.12,.12,.28,m,1,1,.9,2,.25); i.ball(-.5,.16,.1,.22,m,1,1,.9,2,.25); return 1.3,.7
# ===== viviendas (afueras, pueblo y puerto)
def tri(s,X,Y,Z,rise,w,m,rot=0):
    """Triangulo de pinon; rot 0 mira al sur, 90 al este, 270 al oeste."""
    a=math.radians(rot); c,q=math.cos(a),math.sin(a); me=bpy.data.meshes.new('t'); P=[(-w/2,0),(w/2,0),(0,rise)]; me.from_pydata([(u*c,u*q,z) for u,z in P],[],[(0,1,2)]); return s.ob(me,X,Y,Z,m=m)
def tejado(s,w,d,h,rise,cols,eje='x',over=.45,wall=None,fr='#efe7d8'):
    """Cubierta a dos aguas con el frente en y=0. eje x: cumbrera paralela a la calle; y: pinon al frente."""
    i=s.deco(w,d,0,0); m=xm('tj'+cols[0],cols,1,'tile'); W,L=(d,w) if eje=='x' else (w,d); run=W/2+over; a=math.atan2(rise,W/2); S=run/math.cos(a); n=max(6,round(S/.3)); fm=xm('fr',(fr,motor_dark(fr,.88)),3)
    for sg in(1,-1):
        for j in range(n):
            t=(j+.5)/n; u=run-run*t; z=h-over*math.tan(a)+math.tan(a)*run*t
            if eje=='x':
                if sg<0 and j: continue
                if sg<0: o=i.box(0,-W/4,h+rise/2,L+2*over,math.hypot(W/2,rise),.08,m,0); o.rotation_euler[0]=a; continue
                o=i.box(0,u,z,L+2*over,S/n*1.12,.075,m,0); o.rotation_euler[0]=a-.07
            else: o=i.box(sg*u,0,z,S/n*1.12,L+2*over,.075,m,0); o.rotation_euler[1]=sg*(a-.07)
    if eje=='x':
        i.box(0,0,h+rise+.03,L+2*over+.06,.22,.13,xm('rg'+cols[0],(motor_dark(cols[0],.85),cols[1]),3),0); i.box(0,W/2+over-.02,h-over*math.tan(a)-.02,L+2*over+.05,.1,.12,fm,0)
        for q in(-1,1): tri(s,q*w/2,-d/2,h,rise,d,wall,90 if q>0 else 270); [setattr(i.box(q*(L/2+over),k*W/4,h+rise/2-.12,.07,S,.2,fm,0),'rotation_euler',(k*a,0,0)) for k in(1,)]
    else:
        i.box(0,0,h+rise+.03,.22,L+2*over+.3,.13,xm('rg'+cols[0],(motor_dark(cols[0],.85),cols[1]),3),0); tri(s,0,0,h,rise,w,wall)
        for q in(-1,1): o=i.box(q*W/4*1.04,L/2+over+.012*q,h+rise/2-.17,S,.07,.22,fm,0); o.rotation_euler[1]=q*a
    return i
def casa3(s,w,d,wall,cols,h1=2.9,pl=2,rise=1.5,eje='x',trim='#f1eadc',door='#5d7a6a',shut='#5d7a6a',tex='siding',dx=0,porche='t',gab=0,seed=0,chim=1,ven=2,box=True):
    """Casa con volumen completo: laterales con ventanas, pinones, porche y chimenea."""
    H=h1*pl+.25; f=d/2; i=s.deco(w,d,0,0); m=xm('w'+wall[0],wall,1,tex,wall=True); st=xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True); fr=xm('fr',(trim,motor_dark(trim,.88)),3)
    i.box(0,0,0,w+.08,d+.08,.4,st,0); i.box(0,0,.4,w,d,H-.4,m,0); [i.box(a*(w/2-.02),b*(d/2-.02),.4,.18,.18,H-.4,fr,0) for a in(-1,1) for b in(-1,1)]; i.box(0,0,h1+.12,w+.12,d+.12,.14,fr,0) if pl>1 else None
    tejado(s,w,d,H,rise,cols,eje,.5,m,trim); s.door(i,dx,f,1.0,2.1,door)
    xs=[u for u in ((-w*.32,w*.32) if abs(dx)<.6 else ((-w*.32,-w*.02) if dx>0 else (w*.02,w*.32))) if abs(u-dx)>1.0]
    for j,u in enumerate(xs): s.win(i,u,f,1.0,1.3,1.3,None,trim,shut if abs(dx)<.6 else None,box and j==0,seed+j,2)
    if pl>1:
        for j,u in enumerate((-w*.32,0,w*.32) if w>5.4 else (-w*.24,w*.24)): s.win(i,u,f,h1+.75,1.0,1.25,None,trim,shut if w>6 else None,box and j==1,seed+5+j)
    if eje=='y' and rise>1.6: s.win(i,0,f,H+rise*.16,.8,.8,None,trim,None,False,seed+9)
    for rot in(90,270):
        q=Item(s,0,d,w,0,0,rot); q.cx=0; q.cy=-d/2; n=max(2,round(d/2.9))
        for z in ((1.0,h1+.75) if pl>1 else (1.0,)): [s.win(q,-d/2+(j+.5)*d/n,w/2,z,1.0,1.25,None,trim,shut,False,seed+j+rot,2) for j in range(n)]
        if eje=='x': s.win(q,0,w/2,H+.15,.7,.7,None,trim,None,False,seed+rot) if rise>1.3 else None
        q.cyl(d*.46,w/2+.08,.1,.05,H-.3,fr,n=6)
    if gab: s.gablet(gab*w*.24,.25,w*.42,H-.05,w*.17,m,cols)
    if porche=='t': i.box(dx,f+.7,2.5,2.4,1.5,.12,fr,0); o=i.box(dx,f+.72,2.66,2.7,1.75,.09,xm('tj'+cols[0],cols,1,'tile'),0); o.rotation_euler[0]=.2; [i.box(dx+q*1.05,f+1.3,0,.15,.15,2.55,fr,0) for q in(-1,1)]; i.box(dx,f+.7,0,2.4,1.5,.16,st,0)
    if porche=='l':
        i.box(0,f+.95,0,w,1.9,.3,F.wood(F.W1),0); i.box(0,f+.95,2.6,w+.3,2.1,.14,fr,0); o=i.box(0,f+1.0,2.86,w+.5,2.3,.09,xm('tj'+cols[0],cols,1,'tile'),0); o.rotation_euler[0]=.2; [i.box(-w/2+.12+(w-.24)*j/4,f+1.78,.3,.14,.14,2.3,fr,0) for j in range(5)]; [i.box(q*(w/4+.4),f+1.78,.95,w/2-1.0,.06,.07,fr,0) for q in(-1,1)]; [i.box(q*(.9+.22*j),f+1.78,.3,.05,.04,.65,fr,0) for q in(-1,1) for j in range(int((w/2-1.0)/.22))]; i.box(dx,f+2.2,0,1.6,.6,.15,st,0)
    s.lantern(i,dx+.85,f,2.05)
    if chim: b=xm('ch',('#9a5a47','#84493a','#c9b8a2'),1,'brick',wall=True); cx=w*.3; i.box(cx,-d*.1,H,.75,.65,rise+.9,b,0); i.box(cx,-d*.1,H+rise+.9,.88,.78,.14,st,0); [i.cyl(cx+q*.18,-d*.1,H+rise+1.04,.1,.3,xm('cn',('#a5583f','#8f4a36'),3),n=8) for q in(-1,1)]
    return w,H+rise
R=lambda f:modelo('casas',30)(f)
AZ=('#3f5f7d','#4d7091','#2b4259'); TE=('#a3503c','#b8664a','#6d342a'); PZ=('#5a5f66','#6b7078','#3c4046'); VI=('#7c4a55','#91586a','#563240'); MR=('#6b5048','#7d6055','#453530')
@R
def zen(s): return casa3(s,7.6,6.4,('#e9d9ba','#dccaa6','#b7a27e'),AZ,2.9,2,1.7,'x',door='#2f5f86',shut='#3f6b8d',gab=-1,seed=2)
@R
def c_salvia(s): return casa3(s,6.4,6.2,('#a9bfa0','#99b090','#788d70'),MR,2.8,2,1.9,'y',door='#a0523f',shut='#7a5240',seed=5)
@R
def c_ladrillo(s): return casa3(s,6.3,6.2,('#b97a5f','#a96b52','#e2cdb6'),PZ,2.9,2,1.6,'x',door='#33485a',shut='#efe7d8',tex='brick',seed=3,dx=1.4)
@R
def c_malva(s): return casa3(s,5.8,6.4,('#cdb6c6','#bda5b6','#94808f'),VI,2.8,2,2.1,'y',door='#5d4a72',shut='#7a5f86',dx=-1.3,seed=8)
@R
def c_crema(s): return casa3(s,7.0,6.0,('#ead2a0','#dcc28e','#b39a68'),TE,2.8,1,2.4,'x',door='#5d7a6a',shut='#5d7a6a',porche='l',gab=1,seed=9)
@R
def c_gris(s):
    r=casa3(s,6.0,6.2,('#b9c2c4','#a8b2b5','#838e92'),PZ,2.9,2,1.5,'x',door='#c9694f',shut='#51606b',seed=11,dx=-1.2); i=s.deco(3.4,5,4.6,-.6); m=xm('w#b9c2c4',('#b9c2c4','#a8b2b5','#838e92'),1,'siding',wall=True); i.box(0,0,0,3.4,5,2.7,m,0); i.box(0,0,2.7,3.7,5.3,.2,xm('fr',('#efe7d8','#d2cbbe'),3),0); i.box(0,2.5,.05,2.7,.08,2.25,xm('gar',('#d9d6cc','#c6c2b6','#9b978c'),2,'siding',wall=True),0); return 10,r[1]
@R
def c_madera(s): # casa baja de madera con galeria, tejado ancho
    w,d=7.6,6.4; i=s.deco(w,d,0,0); f=d/2; m=xm('mad',('#8a6446','#7a573c','#533a28'),1,'board',wall=True); cr=xm('cal',('#ece2cd','#ddd2bb'),2); tm=F.wood(F.W2); i.box(0,0,.5,w,d,2.6,cr,0); i.box(0,0,.5,w+.06,d+.06,.9,m,0); [i.box(-w/2+w*j/4,f+.05,.5,.16,.14,2.6,tm,0) for j in range(5)]; i.box(0,f+.05,2.55,w,.14,.16,tm,0)
    for j in range(4):
        u=-w/2+(j+.5)*w/4; g=lit('#ffd694',.05,1.8,'#d8cdb4'); i.box(u,f+.04,.5,w/4-.2,.05,2.05,g,0); [i.box(u+k*.36,f+.08,.5,.04,.04,2.05,tm,0) for k in(-1,0,1)]; [i.box(u,f+.08,.5+z,w/4-.2,.04,.04,tm,0) for z in(.5,1.0,1.5)]
    tm2=xm('ptm',('#a0523f','#8c4635','#6b3226'),.9,'board',wall=True); i.box(0,f+.1,.5,1.9,.12,2.2,tm,0); [(i.box(q*.44,f+.17,.52,.84,.06,2.05,tm2,0),i.box(q*.44,f+.21,1.35,.5,.02,.95,lit('#ffd694',.05,2,'#8fa9b0'),0),i.box(q*.09,f+.23,1.2,.05,.05,.4,F.BR,0)) for q in(-1,1)]
    i.box(0,f+.7,.36,w+.4,1.5,.14,F.wood(F.W1),0); [i.box(-w/2+w*j/4,f+1.3,0,.14,.14,2.8,tm,0) for j in range(5)]; i.box(0,f+1.3,2.7,w+.3,.14,.18,tm,0); i.box(0,f+1.65,0,1.8,.5,.2,xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True),0); tejado(s,w,d+2.6,3.1,2.1,('#4b5560','#5a6570','#323a43'),'x',.5,cr); s.lantern(i,0,f+1.2,2.6)
    for rot in(90,270): q=Item(s,0,d,w,0,0,rot); q.cx=0; q.cy=-d/2; [s.win(q,-d/4+j*d/2,w/2,1.3,1.4,1.1,None,'#6b4a34',None,False,j+rot,3) for j in range(2)]
    return w,5.3
@R
def horno(s):
    w,d=6.6,6.2; i=s.deco(w,d,0,0); f=d/2; br=xm('wh',('#cf9a72','#c08a63','#efe0c8'),1,'brick',wall=True); H=4.3; i.box(0,0,0,w,d,H,br,0); tejado(s,w,d,H,1.8,TE,'x',.45,br); lados(s,w,H,d,'#efe0c8',4); fr='#6b3f2a'
    i.box(-1.0,f+.02,.25,3.7,.12,.6,xm('zoc',('#7c4a32','#6a3e2a'),2),0); i.box(-1.0,f,.85,3.5,.08,1.5,lit('#ffcf86',.05,2.4,'#6b7a80'),0); [i.box(-2.8+.9*j,f+.06,.85,.07,.08,1.5,xm('fr2',(fr,'#5a3422'),3),0) for j in range(5)]; r=random.Random(4); [i.box(-2.6+.33*j,f+.05,.9+.45*(j%3==1),.26,.04,.17,r.choice(['#d8924a','#c97a3a','#ecc27a']),0) for j in range(11)]; [i.box(-1.0,f+.05,z,3.4,.05,.04,F.wood(F.W1),0) for z in(.87,1.33)]
    s.door(i,2.0,f,1.05,2.15,fr); s.awning(i,-.55,f,2.75,5.0,'#b5473d'); s.lantern(i,2.85,f,2.3); b=xm('ch',('#9a5a47','#84493a','#c9b8a2'),1,'brick',wall=True); i.box(-w*.3,-d*.1,H,.95,.85,3.0,b,0); i.box(-w*.3,-d*.1,H+3.0,1.1,1.0,.16,xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True),0); s.glow(i,-.8,f+1.2,2.4,70); return w,6.1
@modelo('casas',22)
def deposito(s): i=s.deco(4,4,0,0); m=xm('tank',('#8d6a4c','#744f38','#503525'),1.4,'board',wall=True); d=xm('iron2',('#3e5560','#4d6874'),4); i.cyl(0,0,8,2.0,3.2,m,n=26); i.cyl(0,0,11.2,2.3,1.7,xm('tk2',('#7c4a42','#6a3d37'),2),.1,n=26); [i.cyl(0,0,z,2.05,.1,d,n=26) for z in(8.4,9.6,10.7)]; i.cyl(0,0,7.8,2.3,.2,d,n=26); [i.box(a*1.35,b*1.3,0,.2,.2,7.8,d,0) for a in(-1,1) for b in(-1,1)]; [setattr(i.box(0,1.35,z-.1,3.9,.08,.12,d,0),'rotation_euler',(0,k*.72,0)) for z in(2.2,5.4) for k in(-1,1)]; [i.box(0,1.35,z,2.7,.12,.12,d,0) for z in(.8,3.8,7.0)]; return 4.6,13
@modelo('casas',24)
def ermita(s):
    m=xm('erm',('#ece4d2','#ddd4c0','#b8ae99'),1.2,'stone',wall=True); i=s.deco(6,9,0,0); f=4.5; i.box(0,0,0,6,9,5,m,0); tejado(s,6,9,5,2.4,TE,'y',.35,m); i=s.deco(3,3,0,.9); i.box(0,0,0,3,3,9,m,0); [i.box(0,0,z,3.25,3.25,.22,xm('bk2',('#e6ddc9','#d6ccb6'),2),0) for z in(5.6,8.9)]; [(i.box(0,1.51,6.6,1.0,.03,1.7,'#2c3440',0),i.ball(0,1.4,7.4,.36,F.BR,lvl=2))]; o=i.cyl(0,0,9.1,2.25,3,xm('tj'+TE[0],TE,1,'tile'),.05,n=4); o.rotation_euler[2]=math.pi/4; s.door(i,0,1.5,1.5,2.7,'#6b4a34',glass=False); s.win(i,0,1.5,3.9,.8,1.0,True,'#d6ccb6'); lados(s,6,5,9,'#d6ccb6',2); return 6.7,12
@modelo('casas',34)
def cobertizo(s): i=s.deco(3,2.4,0,0); m=xm('cob',('#8a5f46','#7a523b','#54382a'),1,'board',wall=True); i.box(0,0,0,3,2.4,2.1,m,0); tejado(s,3,2.4,2.1,.8,PZ,'x',.25,m); s.door(i,.5,1.2,.95,1.85,'#5d7a6a',glass=False,step=False); s.win(i,-.85,1.2,1.0,.7,.7,None); return 3.4,3
@modelo('casas',40)
def tendedero(s): q=s.item('ropa',2.6,.3,0,0); [q.cyl(a*1.25,0,0,.04,1.9,F.ST,n=8) for a in(-1,1)]; q.box(0,0,1.82,2.5,.02,.02,'#e9e4d8',0); [q.box(-.9+.45*j,.02,1.1+.1*(j%2),.36,.02,.7-.1*(j%2),F.fab(c),0) for j,c in enumerate(('#e8705a','#efe7da','#5f9ba5','#f0c65f','#efe7da'))]; return 2.7,2
@modelo('casas',34)
def huerto(s):
    i=s.item('hu',3,1.2,0,0); i.box(0,0,0,3,1.2,.32,F.wood(F.W2),0); i.box(0,0,.3,2.84,1.04,.06,xm('tie',('#4a3527','#5d4433'),5),0); g=[xm('hj',('#3d6f3b','#5d8f46'),6),xm('hj2',('#6f9a45','#8fb55a'),6)]; r=random.Random(5)
    for j in range(7): u=-1.25+.42*j; i.ball(u,.2,.5,.17,g[j%2],lvl=1); i.ball(u,-.25,.52,.18,g[(j+1)%2],lvl=1); i.ball(u+.06,.36,.46,.06,['#d2553f','#f0a83f'][j%2],lvl=1)
    [i.box(-1.2+.8*j,-.42,.3,.04,.04,1.2,F.wood(F.W1),0) for j in range(4)]; return 3,1.4
# ===== instituto
LAD=('#ad6852','#9d5b46','#c9b59c'); I_=lambda d=24:modelo('insti',d)
def ladr(): return xm('lad',LAD,1,'brick',wall=True)
def pza(): return xm('sz2',('#d9cfbb','#c9bea9'),2)
def ventanal(s,i,u,f,z,w,h,seed=0,n=3):
    fr='#efe6d4'; on=random.Random(seed).random()<.5; i.box(u,f+.01,z,w,.05,h,lit(WARM if on else '#1d2a44',0,1.7 if on else .25,random.Random(seed+1).choice(['#46657a','#527287','#5f8295'])),0); m=xm('fr',(fr,motor_dark(fr,.88)),3); [i.box(u-w/2+w*j/n,f+.05,z,.07,.08,h,m,0) for j in range(n+1)]; [i.box(u,f+.05,z+h*k,w+.07,.08,.07,m,0) for k in(0,.62,1)]; i.box(u,f+.1,z-.12,w+.3,.24,.12,pza(),0)
    if on: i.box(u,f+.03,z+h*.62,w,.02,h*.38,'#e4dccb',0)
@I_()
def ala(s):
    w,d,h=12.4,9,7.2; i=s.deco(w,d,0,0); f=d/2; ro=ladr(); st=pza(); i.box(0,0,0,w,d,h,ro,0); i.box(0,0,0,w+.14,d+.14,.7,st,0); i.box(0,0,3.45,w+.14,d+.14,.22,st,0); i.box(0,0,h-.3,w+.4,d+.4,.4,st,0); i.box(0,0,h,w-.6,d-.6,.05,xm('grava',('#77736d','#8a857d'),5)); [i.box(-3+3*j,-1,h,1.4,1.2,.9,xm('ac',('#d9d6cc','#c4c1b7'),3),0) for j in(0,2)]
    for j in range(6):
        u=-w/2+(j+.5)*w/6; ventanal(s,i,u,f,4.15,1.6,2.2,j)
        if j not in(1,4): ventanal(s,i,u,f,1.05,1.6,2.1,j+9)
    [i.box(-w/2+w*j/6+(.2 if j==0 else -.2 if j==6 else 0),f+.07,.7,.4,.16,h-1.0,ro,0) for j in range(7)]
    for q in(-1,1): u=q*w/4; i.box(u,f+.15,0,2.0,.4,3.3,st,0); s.door(i,u,f+.35,1.4,2.4,'#3f6b78'); i.box(u,f+.7,3.0,2.7,1.2,.18,xm('mq',('#2b333d','#38424e'),2),0); s.lantern(i,u+1.15,f+.12,2.5)
    for rot in(90,270): q=Item(s,0,d,w,0,0,rot); q.cx=0; q.cy=-d/2; [ventanal(s,q,-d/2+(j+.5)*d/4,w/2,z,1.5,2.1,j+rot+int(z)) for j in range(4) for z in(1.05,4.15)]
    return w,h
@I_()
def principal(s):
    w,d,h=14,10,10.6; i=s.deco(w,d,0,0); f=d/2; ro=ladr(); st=pza(); rf=('#50606c','#5f717e','#37444e'); i.box(0,0,0,w,d,h,ro,0); [i.box(0,0,z,w+.14,d+.14,a,st,0) for z,a in((0,.8),(3.9,.25),(7.2,.2),(h-.3,.42))]
    tejado(s,w,d,h,2.4,rf,'x',.35,ro)
    for z,hh in((4.7,2.1),(7.9,2.0)): [ventanal(s,i,q*(3.4+2.1*j),f,z,1.55,hh,j+int(z)+q) for q in(-1,1) for j in range(2)]
    [ventanal(s,i,q*(3.9+1.9*j),f,1.2,1.4,2.2,j+q) for q in(-1,1) for j in range(2)]
    t=s.deco(4.6,3,0,.8); t.box(0,0,0,4.6,3,13.4,ro,0); [t.box(q*2.2,1.45,.0,.35,.25,13.2,st,0) for q in(-1,1)]; [t.box(0,0,z,4.9,3.3,.3,st,0) for z in(3.9,9.6,13.2)]; F_=1.5; ventanal(s,t,0,F_,5.0,2.6,3.6,3,4); t.cyl(0,F_+.12,11.4,1.35,.14,st,ax='y',n=32); t.cyl(0,F_+.18,11.4,1.18,.12,lit('#fff2cf',.35,1.6,'#f4ecd8'),ax='y',n=32); [t.cyl(math.sin(a*.5236)*.98,F_+.2,11.4+math.cos(a*.5236)*.98,.07,.03,F.INK,ax='y',n=6) for a in range(12)]; t.box(0,F_+.24,11.4,.09,.03,.85,F.INK,0); t.box(.25,F_+.24,11.35,.55,.03,.09,F.INK,0)
    o=t.cyl(0,0,13.5,3.1,3.2,xm('tj'+rf[0],rf,1,'tile'),.05,n=4); o.rotation_euler[2]=math.pi/4; o.scale[1]=.72; t.cyl(0,0,16.6,.05,1.6,F.INK,n=6)
    i=s.deco(6.4,2.4,0,3.0); i.box(0,0,0,7.4,2.6,.18,st,0); i.box(0,-.15,.18,6.6,2.2,.16,st,0); [i.cyl(q*u,.6,.34,.24,3.0,st,.2,n=14) for q in(-1,1) for u in(1.7,2.9)]; i.box(0,.05,3.3,6.9,2.2,.45,st,0); puerta_doble(i,0,-.98,'#3f6b78',2.7,2.55,.34); s.glow(i,0,.6,2.9,110)
    for rot in(90,270): q=Item(s,0,d,w,0,0,rot); q.cx=0; q.cy=-d/2; [ventanal(s,q,-d/2+(j+.5)*d/4,w/2,z,1.5,2.0,j+rot+int(z)) for j in range(4) for z in(1.2,4.7,7.9)]
    return w,14
@I_(22)
def gimnasio(s):
    w,d=14,10; i=s.deco(w,d,0,0); f=d/2; ro=ladr(); g=xm('gm',('#d3cebf','#c2bcac','#a09a8a'),1,'siding',wall=True); i.box(0,0,0,w,d,4.6,g,0); i.box(0,0,0,w+.1,d+.1,1.3,ro,0); n=14; R_=xm('ch2',('#5d7a86','#6d8a96'),3); pts=[(-math.cos(j*math.pi/n)*(w/2+.35),4.5+math.sin(j*math.pi/n)*2.7) for j in range(n+1)]
    for (a,z),(b,y) in zip(pts,pts[1:]): L=math.hypot(b-a,y-z); o=i.box((a+b)/2,0,(z+y)/2,L*1.04,d+.8,.16,R_,0); o.rotation_euler[1]=-math.atan2(y-z,b-a)
    me=bpy.data.meshes.new('ar'); me.from_pydata([(a*.97,0,z-.03) for a,z in pts],[],[tuple(range(n,-1,-1))]); s.ob(me,0,0,0,m=g); [i.box(-4.4+1.76*j,f+.03,4.4,1.5,.05,1.3,lit('#fff0cf',0,1.8,'#5d7d90'),0) for j in range(6)]; [i.box(q,f+.04,1.7,3.4,.05,1.4,lit('#fff0cf',0,1.8,'#5d7d90'),0) for q in(-4.8,-.7)]; [i.box(q+k*.85,f+.08,1.7,.07,.06,1.4,'#efe6d4',0) for q in(-4.8,-.7) for k in(-2,-1,0,1,2)]
    puerta_doble(i,4.2,f,'#c9694f',2.8,2.5); i.box(4.2,f+.8,3.0,4.4,1.7,.2,xm('mq',('#2b333d','#38424e'),2),0); lados(s,w,4.6,d,'#efe6d4',3,z0=.2); s.glow(i,4.2,f+1.2,2.7,80); return w,7.2
@I_(22)
def ciencias(s):
    w,d,h=18,8,9.6; i=s.deco(w,d,0,0); f=d/2; c=xm('cie',('#dcd8cc','#ccc7b9','#a8a393'),1.6,'slab2',wall=True); a=xm('cie2',('#4f8a90','#437b81'),3); i.box(0,0,0,w,d,h,c,0)
    for z in(.9,3.9,6.9): i.box(0,f+.02,z,w-1.2,.06,1.9,lit(WARM,0,1.3,'#4f6f84'),0); [i.box(-w/2+.6+(w-1.2)*j/14,f+.08,z,.09,.12,1.9,'#efe6d4',0) for j in range(15)]; i.box(0,f+.16,z-.35,w,.34,.2,a,0); [i.box(-w/2+.6+(w-1.2)*(j+.5)/14,f+.05,z+.95+.3*(j%3),(w-1.2)/14-.1,.03,.95-.3*(j%3),lit('#f0d9ae',0,.8,'#dcd4c2'),0) for j in range(14) if j%4!=1]
    i.box(-5.2,f+.12,0,3.4,.4,h+.8,a,0); puerta_doble(i,-5.2,f+.3,'#c9694f',2.6,2.5); i.box(-5.2,f+1.1,2.9,4.2,1.8,.18,'#efe6d4',0); i.box(0,0,h,w-.4,d-.4,.05,xm('grava',('#77736d','#8a857d'),5)); i.box(0,f-.1,h,w,.2,.5,c,0); i.ball(5.5,0,h+.9,1.7,xm('cup',('#e6e2d6','#d3cebf'),2),1,1,.95,3); i.box(5.5,1.62,h+1.0,.35,.2,1.5,F.INK,0); lados(s,w,h,d,'#efe6d4',7,z0=.6); return w,11.6
@I_(30)
def porton(s):
    i=s.deco(9,1,0,0); ro=ladr(); st=pza(); d=xm('iron',('#26303a','#38444f'),4); [(i.box(q*4.1,0,0,1.0,.8,3.2,ro,0),i.box(q*4.1,0,3.2,1.25,1.05,.25,st,0),i.box(q*4.1,0,3.45,.34,.34,.45,lit(WARM,.2,4,'#f3e3bd'),0),s.glow(i,q*4.1,.6,3.4,60)) for q in(-1,1)]; [i.box(0,z*0,h,7.4,.1,.1,d,0) for z,h in((0,3.35),(0,4.25))]; [i.box(-3.6+.3*j,0,3.35,.05,.05,.95,d,0) for j in range(25) if abs(-3.6+.3*j)>2.6]; return 9.2,4.3
@I_(30)
def muro_i(s): i=s.deco(3,.3,0,0); ro=ladr(); st=pza(); d=xm('iron',('#26303a','#38444f'),4); i.box(0,0,0,3,.26,.6,ro,0); i.box(0,0,.6,3,.36,.1,st,0); [i.box(-1.5+.2*j,0,.7,.04,.04,.75,d,0) for j in range(16)]; [i.box(0,0,z,3,.05,.05,d,0) for z in(.85,1.35)]; i.box(-1.42,0,0,.32,.36,1.55,ro,0); i.box(-1.42,0,1.55,.4,.44,.1,st,0); return 3,1.7
@I_(28)
def pergola(s): i=s.deco(3.4,2.4,0,0); t=F.wood('#b98a5e'); [i.box(a*1.5,b*1.0,0,.18,.18,2.7,t,0) for a in(-1,1) for b in(-1,1)]; [i.box(0,b*1.0,2.6,3.7,.14,.2,t,0) for b in(-1,1)]; [i.box(-1.6+.4*j,0,2.8,.1,2.7,.14,t,0) for j in range(9)]; r=random.Random(3); me=crown('glic',[(-1.4+.4*j,.7,0,.3) for j in range(8)]+[(-1.2+.6*j,-.3,.05,.32) for j in range(5)],700,.055,31); s.ob(me,0,-1.2,2.95,m=xm('leaf',LEAF['verde'],kind='leaf')); me=crown('glif',[(-1.5+.38*j,-1.3+.0*j,-.35-.12*(j%3),.17) for j in range(9)],1500,.04,32); s.ob(me,0,-1.2,2.95,m=xm('glf',('#8a6cc0','#b697dd','#dccbf0'),kind='leaf')); return 3.7,3.2
@I_(28)
def gradas(s): i=s.deco(6,2.4,0,0); [(i.box(0,1.0-.55*j,0,6,.55,.4*(j+1),xm('gr',('#a7a39b','#97938b'),3),0),i.box(0,1.02-.55*j,.4*(j+1),5.9,.42,.06,F.wood('#d29a5b') if j%2 else xm('gz',('#3f7d9a','#356c86'),3),0)) for j in range(4)]; [i.box(q*2.96,0,0,.08,2.4,1.9,F.INK,0) for q in(-1,1)]; return 6,2
@I_(34)
def porteria(s): i=s.item('goal',3.6,1.1,0,0); [i.cyl(q*1.75,.4,0,.06,2.15,'#f3efe4',n=8) for q in(-1,1)]; i.box(0,.4,2.1,3.6,.11,.11,'#f3efe4',0); [i.box(-1.7+.2*j,-.2,0,.02,.02,2.05,'#d9d4c8',0) for j in range(18)]; [i.box(0,-.2,.2*j,3.5,.02,.02,'#d9d4c8',0) for j in range(11)]; [i.box(q*1.75,.1,2.05,.05,.6,.05,'#d9d4c8',0) for q in(-1,1)]; return 3.7,2.3
@I_(30)
def marcador(s): i=s.deco(4,.5,0,0); [i.box(q*1.6,0,0,.16,.2,4.6,F.ST,0) for q in(-1,1)]; i.box(0,.05,2.4,4.2,.3,2.1,xm('mar',('#27414f','#213845'),3),0); [i.box(q*1.0,.22,2.8,1.1,.02,1.2,lit('#ff9d5c',.4,1.6,'#3a2622'),0) for q in(-1,1)]; i.box(0,.22,4.15,3.4,.02,.2,'#efe6d4',0); return 4.2,4.6
@I_(34)
def mastil(s): i=s.item('m',.5,.4,0,0); i.cyl(0,0,0,.2,.25,pza(),n=12); i.cyl(0,0,0,.05,6.6,F.ST,n=8); i.box(.72,0,5.3,1.4,.03,.95,F.fab('#3f8f95'),0); i.box(.72,.02,5.62,1.4,.02,.3,F.fab('#f6ecd8'),0); return 1.6,6.6
@I_(34)
def aparcabicis(s): i=s.item('a',2.6,.6,0,0); [i.box(-1.1+.44*j,0,0,.05,.4,.65,F.ST,0) for j in range(6)]; i.box(0,0,.6,2.4,.05,.05,F.ST,0); s.bike(-.4,.15,'#b5473d'); s.bike(.7,.0,'#4d7f86'); return 2.6,1
@I_(26)
def quiosco(s): return edif(s,-2.3,4.6,4.6,0,5,('#8fb0b4','#7f9fa4','#5f7d83'),'siding','','cafe',None,'#bff0ff',aw='#3f7d9a',trim='#efe6d4',seed=2) and (4.6,4.6)
@I_(26)
def quiosco2(s): return edif(s,-2.3,4.6,4.8,0,5,('#d9b27c','#c9a26c','#a27e4c'),'siding','','cafe',None,'#ffd694',aw='#c9694f',trim='#efe6d4',seed=4) and (4.6,4.8)
# ===== parque
Q=lambda d=30:modelo('parque',d)
@Q()
def casa_te(s):
    w,d=8.4,6.6; i=s.deco(w,d,0,0); f=d/2; tm=F.wood('#6b4330'); cr=xm('cal',('#f0e6d0','#e0d5bd'),2); rf=('#3f5d55','#4d6e64','#2a403a'); i.box(0,0,0,w+2.4,d+2.4,.4,xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True),0); i.box(0,0,.4,w,d,3.0,cr,0); [i.box(-w/2+w*j/4,f+.05,.4,.2,.18,3.0,tm,0) for j in range(5)]; i.box(0,f+.06,2.6,w,.16,.18,tm,0)
    for j in range(4): u=-w/2+(j+.5)*w/4; i.box(u,f+.04,.45,w/4-.22,.05,2.15,lit('#ffd694',.12,1.7,'#e2d6ba') if j!=1 else lit('#ffcf86',.2,2,'#7a5a3c'),0); [i.box(u+k*.42,f+.08,.45,.05,.04,2.15,tm,0) for k in(-1,0,1) if j!=1]; [i.box(u,f+.08,.45+z,w/4-.22,.04,.05,tm,0) for z in(.55,1.1,1.6) if j!=1]
    i.box(-w/8,f+.1,.42,w/4+.06,.1,2.5,tm,0); i.box(-w/8,f+.16,.45,w/4-.3,.02,2.3,lit('#ffcf86',.35,2.4,'#5a3a2a'),0); [i.box(-w/8+q*.6,f+.19,1.65,.56,.03,1.1,F.fab('#b8433a'),0) for q in(-1,0,1)]; i.box(-w/8,f+.21,2.72,w/4,.06,.07,tm,0); [i.box(-w/8+q*.6,f+.21,2.0,.26,.01,.3,'#f6ecd8',0) for q in(-1,0,1)]; [i.box(-w/2-.9+(w+1.8)*j/5,f+1.05,.4,.18,.18,2.9,tm,0) for j in range(6)]; i.box(0,f+1.05,3.2,w+2.2,.2,.24,tm,0); tejado(s,w+1.6,d+2.8,3.5,1.1,rf,'x',.5,cr); i.box(0,-.4,4.3,w*.62,d*.5,1.3,cr,0); [i.box(-2+j,-.4+d*.25+.03,4.6,.8,.05,.8,lit('#ffd694',.1,1.7,'#e2d6ba'),0) for j in range(5)]
    k=s.deco(w*.62,d*.5,0,-f+.4+.0*d); me0=len(s.col.objects); tejado(s,w*.66,d*.56,5.6,1.5,rf,'x',.6,cr); [setattr(o,'location',(o.location[0],o.location[1]+d*.24+.4,o.location[2])) for o in list(s.col.objects)[me0:]]; [i.ball(-w/2-.4+(w+.8)*j/3,f+1.2,2.7,.2,lit('#ff9d5c',.35,3,'#e8705a'),sz=1.2,lvl=2) for j in range(4)]; i.box(-w/8,f+1.7,0,2.0,.8,.2,xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True),0); s.glow(i,-1,f+1.4,2.5,90); lados(s,w,3.4,d,'#6b4330',3,z0=9); return w+2.4,7.2
@Q()
def club_p(s): i=edif(s,-3,6,6.6,0,6.5,('#b5685a','#a55b4e','#c9b39a'),'brick','','club',None,'#ff9db5',trim='#efe4cc',seed=6,interior='#ffb0c8'); D0=6.5; lados(s,6,6.6,D0,'#efe4cc',4); return 6,6.6
@Q(24)
def invernadero(s):
    w,d=12,6; i=s.deco(w,d,0,0); f=d/2; fr=xm('fv',('#e6ece4','#d3dbd1'),3); g=lit('#fff0c0',.03,.9,'#86b0ae'); i.box(0,0,0,w,d,.7,ladr(),0); i.box(0,0,.7,w-.1,d-.1,2.6,g,0)
    for j in range(13): i.box(-w/2+w*j/12,f,.7,.09,.1,2.6,fr,0)
    [i.box(0,f,z,w,.1,.09,fr,0) for z in(.7,1.95,3.25)]; n=8; P=[(math.cos(j*math.pi/n)*d/2,3.3+math.sin(j*math.pi/n)*2.3) for j in range(n//2+1)]
    for (a,z),(b,y) in zip(P,P[1:]): L=math.hypot(b-a,y-z); o=i.box(0,(a+b)/2,(z+y)/2,w,L*1.03,.05,g,0); o.rotation_euler[0]=math.atan2(y-z,a-b); [setattr(i.box(-w/2+w*j/12,(a+b)/2+.05,(z+y)/2+.03,.08,L*1.04,.08,fr,0),'rotation_euler',(math.atan2(y-z,a-b),0,0)) for j in range(13)]; i.box(0,b,y,w+.1,.1,.1,fr,0)
    for q in(-1,1): me=bpy.data.meshes.new('ar'); V=[(0,b,z) for b,z in [(math.cos(j*math.pi/12)*d/2,3.3+math.sin(j*math.pi/12)*2.3) for j in range(13)]]; me.from_pydata(V,[],[tuple(range(13))]); s.ob(me,q*w/2,-d/2,0,m=g)
    i.box(0,0,5.55,w+.1,.3,.2,fr,0); t=s.deco(3.2,2,0,1.4); t.box(0,0,0,3.2,2,3.6,g,0); [t.box(q*1.55,1.0,0,.14,.14,3.7,fr,0) for q in(-1,1)]; tejado(s,3.2,2,3.6,1.2,('#dfe6dd','#cfd8cd','#a9b3a7'),'y',.2,g); puerta_doble(t,0,1.0,'#4f7a5a',2.1,2.5)
    r=random.Random(2); [i.ball(-w/2+.8+j*.95,f-.0+.02,1.2+r.uniform(0,.9),r.uniform(.3,.5),xm('hj3',('#5f9a68','#7fb47e'),5),1,.2,1,1) for j in range(12) if abs(-w/2+.8+j*.95)>1.8]; s.glow(i,0,f+1.8,2.6,60); return 12,6
@Q()
def templete(s):
    i=s.deco(6,5.4,0,0); st=pza(); t='#efe7d8'; g=xm('kio',('#4f8a80','#5f9c90'),3); i.cyl(0,0,0,3.0,.7,st,n=8); i.cyl(0,0,.7,2.9,.08,F.wood('#b98a5e'),n=8); [i.box(0,3.0+.3*j,0,1.8,.35,.55-.18*j,st,0) for j in range(3)]
    for j in range(8):
        a=(j+.5)*math.pi/4; x,y=math.sin(a)*2.6,math.cos(a)*2.6; i.cyl(x,y,.78,.09,2.9,t,n=8); b=(j+1.5)*math.pi/4; x2,y2=math.sin(b)*2.6,math.cos(b)*2.6
        if j!=7: [setattr(i.box((x+x2)/2,(y+y2)/2,z,math.hypot(x2-x,y2-y),.06,.07,t,0),'rotation_euler',(0,0,-math.atan2(y2-y,x2-x))) for z in(1.55,.95)]
        setattr(i.box((x+x2)/2,(y+y2)/2,3.5,math.hypot(x2-x,y2-y)+.1,.12,.25,g,0),'rotation_euler',(0,0,-math.atan2(y2-y,x2-x)))
    i.cyl(0,0,3.7,3.3,.14,t,n=8); i.cyl(0,0,3.84,3.25,1.5,g,.7,n=8); i.cyl(0,0,5.34,.72,.5,t,n=8); i.cyl(0,0,5.84,.95,.9,g,.03,n=8); i.ball(0,0,6.8,.13,F.BR,lvl=2); s.glow(i,0,0,3.2,110); return 6.6,6.9
@Q()
def cenador(s):
    i=s.deco(4.6,4.6,0,0); r_=xm('rojo',('#b5503f','#a34637'),3); rf=('#3f5d55','#4d6e64','#2a403a'); i.box(0,0,0,4.4,4.4,.18,F.wood('#a87c56'),0); [i.box(a*1.8,b*1.8,.18,.2,.2,2.7,r_,0) for a in(-1,1) for b in(-1,1)]; [i.box(0,b*1.8,2.75,4.2,.18,.22,r_,0) for b in(-1,1)]; [i.box(a*1.8,0,2.75,.18,4.2,.22,r_,0) for a in(-1,1)]; [i.box(a*1.8,0,.6,.08,3.5,.08,r_,0) for a in(-1,1)]; o=i.cyl(0,0,3.0,3.7,1.5,xm('tj'+rf[0],rf,1,'tile'),.5,n=4); o.rotation_euler[2]=math.pi/4; [i.cyl(a*1.8,b*1.8,2.98,.1,.1,r_,n=6) for a in(-1,1) for b in(-1,1)]; i.ball(0,0,4.6,.2,F.BR,lvl=2); [i.ball(q*1.3,1.9,2.5,.17,lit('#ff9d5c',.35,3,'#e8705a'),sz=1.2,lvl=2) for q in(-1,1)]; s.glow(i,0,0,2.5,70); return 5.2,4.8
@Q()
def baranda_r(s): i=s.deco(.14,3,0,0); r_=xm('rojo',('#b5503f','#a34637'),3); [i.box(0,b*1.45,0,.16,.16,1.05,r_,0) for b in(-1,1)]; [i.box(0,0,z,.09,3,.09,r_,0) for z in(.5,.9)]; [i.ball(0,b*1.45,1.12,.11,F.BR,lvl=1) for b in(-1,1)]; return .2,1.2
@Q()
def columpio(s): i=s.item('columpio',3.6,1.4,0,0); c=mat('#c9584a','gloss'); [(i.box(a*1.7,b*.5,0,.11,.11,2.3,c,0,rx=-b*.2)) for a in(-1,1) for b in(-1,1)]; i.box(0,0,2.2,3.6,.12,.12,c,0); [(i.box(u+q*.24,.02,.5,.05,.05,1.72,'#c9ced0',0),i.box(u,0,.44,.62,.3,.09,'#3f7d9a',0)) for u in(-.8,.8) for q in(-1,1)]; return 3.7,2.4
@Q()
def tobogan(s): i=s.item('tobogan',3,1.1,0,0); az=mat('#3f7d9a','gloss'); am=mat('#f0c65f','gloss'); [i.box(-.9+a*.45,b*.42,0,.1,.1,2.4,az,0) for a in(-1,1) for b in(-1,1)]; i.box(-.9,0,1.3,1.0,.95,.08,am,0); o=i.box(.5,0,.7,2.3,.66,.07,am,0); o.rotation_euler[1]=.6; [setattr(i.box(.5,q*.34,.78,2.3,.06,.2,'#e8705a',0),'rotation_euler',(0,.6,0)) for q in(-1,1)]; [i.box(-1.4,0,.2+.25*j,.06,.8,.06,'#e8705a',0) for j in range(5)]; o=i.cyl(-.9,0,2.35,.85,.7,mat('#c9584a','gloss'),.03,n=4); o.rotation_euler[2]=math.pi/4; return 3,3
@Q()
def picnic(s): F.table(s,0,-.5,1.7,.8,F.W1,'x'); F.bench(s,0,0,1.6,180); F.bench(s,0,-1.45,1.6); return 1.8,1
@Q()
def farolillo(s): i=s.deco(.7,.7,0,0); st=xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True); i.cyl(0,0,0,.32,.16,st,n=8); i.cyl(0,0,.16,.12,.8,st,n=8); i.box(0,0,.95,.55,.55,.12,st,0); i.box(0,0,1.07,.34,.34,.36,lit(WARM,.15,5,'#e4d6b4'),0); o=i.cyl(0,0,1.43,.55,.34,st,.1,n=4); o.rotation_euler[2]=math.pi/4; s.glow(i,0,.4,1.2,35); return .8,1.8
@Q()
def reloj_p(s): # reloj de parque
    i=s.deco(1.6,1.6,0,0); st=pza(); d=xm('rjv',('#2f5a4c','#3a6a5a'),4); i.cyl(0,0,0,.8,.35,st,n=8); [i.ball(math.cos(a*.7)*.55,math.sin(a*.7)*.55,.45,.2,xm('hj',('#3d6f3b','#5d8f46'),6),lvl=1) for a in range(9)]; [i.ball(math.cos(a*.9)*.62,math.sin(a*.9)*.62,.58,.07,['#e8705a','#f0c65f','#f7e9e4'][a%3],lvl=1) for a in range(7)]; i.cyl(0,0,.35,.13,2.5,d,.09,n=10); i.cyl(0,0,.35,.22,.25,d,.13,n=10); i.box(0,0,2.75,.5,.3,.16,d,0)
    i.cyl(0,-.2,3.4,.56,.4,d,ax='y',n=26); i.cyl(0,.2,3.4,.46,.04,lit('#fff2cf',.25,1.8,'#f4ecd8'),ax='y',n=26); [i.box(math.sin(k*.5236)*.37,.27,3.4+math.cos(k*.5236)*.37-.025,.05,.02,.05,F.INK,0) for k in range(12)]; i.box(0,.29,3.4,.05,.02,.32,F.INK,0); i.box(.1,.29,3.38,.24,.02,.05,F.INK,0); i.cyl(0,0,3.95,.2,.25,d,.03,n=8); s.glow(i,0,.6,3.2,40); return 1.6,4.2
@Q()
def cartel_m(s): i=s.item('p',1.5,.24,0,0); [i.box(q*.6,0,0,.1,.1,1.7,F.wood(F.W2),0) for q in(-1,1)]; i.box(0,.02,.8,1.4,.08,.85,F.wood(F.W1),0); i.box(0,.07,.86,1.25,.02,.72,xm('map',('#dfe9c8','#a9c58d','#7fb0a8'),5),0); return 1.6,1.8
# ===== costa
K=lambda d=28:modelo('costa',d)
def pueblo(s,w,d,c,cols,pl,seed,eje='y',door='#3f6b8d',shut='#3f7d9a'): return casa3(s,w,d,c,cols,2.75,pl,1.9 if eje=='y' else 1.4,eje,trim='#f6f0e2',door=door,shut=shut,tex='siding',porche=None,seed=seed,chim=seed%2)
@K()
def p_blanca(s): return pueblo(s,5.0,6,('#efe9dc','#e0d9c9','#b9b2a1'),TE,2,3)
@K()
def p_azul(s): return pueblo(s,4.6,6,('#8fb3bf','#7ea3b0','#5e808c'),PZ,2,6,door='#e8dcc4',shut='#efe7d8')
@K()
def p_rosa(s): return pueblo(s,5.2,6,('#e0a594','#d19585','#a87465'),TE,2,9,'x',door='#5d7a6a',shut='#5d8f8a')
@K()
def p_amar(s): return pueblo(s,4.8,6,('#e9c878','#dab766','#b0914a'),MR,2,12,door='#a0523f',shut='#7a5240')
def chirin(s,w,h,wall,aw,seed,inte='#ffcf86'): i=edif(s,-w/2,w,h,0,5.5,wall,'siding','','cafe',None,'#ffd0dc',aw=aw,trim='#fff6e4',seed=seed,interior=inte); lados(s,w,h,5.5,'#fff6e4',seed); return w,h
@K()
def k_menta(s): return chirin(s,5.4,4.7,('#7fc0bc','#70b0ad','#559290'),'#d987a2',2)
@K()
def k_arena(s): return chirin(s,5.4,4.7,('#e2bd84','#d2ad74','#a88650'),'#3f7d9a',5)
@K()
def k_coral(s): return chirin(s,5.6,4.9,('#d98474','#c97566','#9f5a4e'),'#efe7da',7)
@K(24)
def faro(s):
    i=s.deco(4.4,4.4,0,0); n=6
    for j in range(n): z=j*1.7; i.cyl(0,0,z+.7,2.0-.16*j,1.7,xm('fa'+str(j%2),(('#f4ecdc','#e4dac5') if j%2 else ('#c24f45','#ad4239')),2),2.0-.16*(j+1),n=28,b=0)
    st=pza(); i.cyl(0,0,0,2.5,.7,st,n=28); i.cyl(0,0,10.9,1.75,.2,F.INK,n=24); [i.cyl(1.62*math.cos(a*.42),1.62*math.sin(a*.42),11.1,.03,.7,F.INK,n=5) for a in range(15)]; i.cyl(0,0,11.78,1.66,.05,F.INK,n=24); i.cyl(0,0,11.1,.85,1.4,lit('#ffe9a8',.8,5,'#fff2cf'),n=16); [i.cyl(.86*math.cos(a*.785),.86*math.sin(a*.785),11.1,.05,1.4,F.INK,n=5) for a in range(8)]; i.cyl(0,0,12.5,1.15,1.0,'#8e3b34',.06,n=24); i.ball(0,0,13.55,.14,F.BR,lvl=2); s.door(i,0,2.02,1.05,2.1,'#5a3a2c',z=.4,glass=False); i.box(0,2.75,0,1.8,.7,.35,st,0); [s.win(i,0,2.02-.095*z,z,.6,.8,True,sill=False) for z in(4.2,7.4)]; s.glow(i,0,3.0,10.6,200,'#ffe09a',.3)
    c=s.deco(3.4,3,3.6,-.6); m=xm('erm',('#ece4d2','#ddd4c0','#b8ae99'),1.2,'stone',wall=True); c.box(0,0,0,3.4,3,2.4,m,0); [setattr(o,'location',(o.location[0]+3.6,o.location[1]+.6,o.location[2])) for o in [q for q in nuevos(s,lambda:tejado(s,3.4,3,2.4,1.0,TE,'x',.25,m))]]; s.win(c,0,1.5,.9,.9,1.0,True); return 7,13.6
def nuevos(s,f): n=len(s.col.objects); f(); return list(s.col.objects)[n:]
@K(30)
def socorrista(s):
    i=s.item('so',2.2,2,0,0); w=xm('scw',('#f3ead8','#e2d6bf'),2); [i.box(a*.85,b*.75,0,.14,.14,1.7,F.wood(F.W1),0) for a in(-1,1) for b in(-1,1)]; [setattr(i.box(0,.77,.75,2.1,.07,.09,F.wood(F.W1),0),'rotation_euler',(0,k*.62,0)) for k in(-1,1)]; i.box(0,.15,1.65,2.3,2.2,.12,w,0); i.box(0,-.15,1.77,1.8,1.4,1.4,xm('scr',('#d2604f','#c25344','#97402f'),1,'siding',wall=True),0); i.box(0,.56,2.25,1.2,.04,.72,lit(WARM,0,1.4,'#4e7086'),0); i.box(0,0,3.17,2.4,2.1,.12,w,0); [i.box(-1.1+2.2*j/6,1.2,1.77,.05,.05,.6,w,0) for j in range(7)]; i.box(0,1.2,2.35,2.3,.07,.07,w,0); [i.box(1.35,1.0+.0*j,.28*j,.5,.4,.06,F.wood(F.W1),0) for j in range(6)]; i.cyl(-.9,-.6,3.2,.03,1.4,F.ST,n=6); i.box(-.55,-.6,4.2,.7,.02,.4,F.fab('#f0c65f'),0); return 2.6,4.6
def _so(s,c): sombrilla(s,0,0,c); return 2.6,2.4
@K(34)
def sombra_r(s): return _so(s,'#d2554a')
@K(34)
def sombra_a(s): return _so(s,'#3f7d9a')
@K(34)
def sombra_m(s): return _so(s,'#e0a04e')
@K(34)
def tumbona(s): i=s.item('tb',.8,1.7,0,0); [i.box(a*.32,b*.7,0,.07,.07,.32,F.wood(F.W1),0) for a in(-1,1) for b in(-1,1)]; i.box(0,.15,.3,.76,1.1,.07,F.fab('#3f8f95'),0); o=i.box(0,-.62,.32,.76,.09,.85,F.fab('#3f8f95'),0,rx=.5); [i.box(0,.0+.3*j,.375,.77,.13,.01,F.fab('#f6ecd8'),0) for j in range(3)]; return .9,1.1
@K(30)
def barca(s):
    i=s.item('ba',3.4,1.3,0,0); m=xm('bc',('#3f7d9a','#356c86','#27505f'),1,'siding',wall=True); w=xm('scw',('#f3ead8','#e2d6bf'),2); P=[(-1.7,.75),(-1.4,.1),(1.2,.1),(1.9,.85)]; me=bpy.data.meshes.new('b'); me.from_pydata([(a,b*(.62 if j in(0,1) else .55 if j==2 else .06),z) for b in(-1,1) for j,(a,z) in enumerate(P)],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)]); s.ob(me,0,-.65,0,m=m); i.box(0,.6,.68,3.2,.08,.1,w,0); i.box(-.1,0,.45,2.6,.9,.06,F.wood(F.W1),0); [i.box(u,0,.6,.26,1.1,.06,F.wood(F.W1),0) for u in(-.8,.4)]; i.box(-1.68,0,.35,.1,.9,.45,w,0); return 3.6,1
@K(26)
def pesquero(s):
    i=s.item('pq',7,2.4,0,0); m=xm('pq1',('#3f6b6f','#356064','#28494c'),1,'siding',wall=True); w=xm('scw',('#f3ead8','#e2d6bf'),2); P=[(-3.4,1.5),(-3.1,0),(2.7,0),(3.9,1.9)]; me=bpy.data.meshes.new('b'); me.from_pydata([(a,b*(1.15 if j<2 else 1.05 if j==2 else .1),z) for b in(-1,1) for j,(a,z) in enumerate(P)],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)]); s.ob(me,0,-1.2,0,m=m); o=i.box(.1,1.1,1.42,7.2,.1,.18,w,0); o.rotation_euler[1]=-.05; i.box(-.2,0,1.2,6.2,1.9,.08,F.wood(F.W1),0); i.box(-1.5,0,1.25,2.2,1.6,1.9,w,0); i.box(-1.5,0,3.15,2.6,1.9,.14,'#c9694f',0); [i.box(-2.2+.7*j,.82,2.1,.52,.03,.65,lit(WARM,.05,1.8,'#3d566a'),0) for j in range(3)]; i.cyl(.9,0,1.2,.07,4.2,F.wood(F.W1),n=6); setattr(i.box(1.9,0,3.6,2.6,.08,.08,F.wood(F.W1),0),'rotation_euler',(0,-.5,0)); i.cyl(-1.5,0,3.2,.04,1.6,F.INK,n=6); [i.cyl(1.4+.5*j,.5,1.28,.2,.35,['#e8705a','#f0c65f','#e8705a'][j],n=10) for j in range(3)]; return 7.4,5.4
@K(26)
def velero(s): i=s.item('v',5,1.6,0,0); w=xm('scw',('#f3ead8','#e2d6bf'),2); P=[(-2.2,.8),(-1.9,0),(1.6,0),(2.6,.95)]; me=bpy.data.meshes.new('b'); me.from_pydata([(a,b*(.7 if j<3 else .05),z) for b in(-1,1) for j,(a,z) in enumerate(P)],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)]); s.ob(me,0,-.8,0,m=w); i.box(0,.72,.55,4.4,.03,.14,'#3f7d9a',0); i.cyl(.2,0,.7,.05,6.2,F.wood(F.W1),n=6); a=bpy.data.meshes.new('ve'); a.from_pydata([(.1,0,1.4),(.1,0,6.6),(-2.1,0,1.4),(.35,0,1.2),(.35,0,5.8),(2.4,0,1.1)],[],[(0,1,2),(3,5,4)]); s.ob(a,0,-.75,0,m=F.fab('#f6ecd8')); return 5,7
@K(14)
def ferry(s): i=s.item('fe',26,5,0,0); w=xm('scw',('#f3ead8','#e2d6bf'),2); P=[(-12.6,2.6),(-12,0),(10.5,0),(13.4,3.2)]; me=bpy.data.meshes.new('b'); me.from_pydata([(a,b*(2.4 if j<3 else .1),z) for b in(-1,1) for j,(a,z) in enumerate(P)],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)]); s.ob(me,0,-2.5,0,m=xm('fer',('#2f5a72','#284e63'),1)); i.box(-1.6,0,2.6,20,4.4,2.2,w,0); i.box(-2.4,0,4.8,16,4,2.0,w,0); i.box(5,0,6.8,4.5,3.8,1.8,w,0); [i.box(-10.6+1.5*j,2.22,3.2,1.0,.04,.9,lit(WARM,.05,2.4,'#3d566a'),0) for j in range(13)]; [i.box(-9.6+1.5*j,2.02,5.3,1.0,.04,.9,lit(WARM,.05,2.4,'#3d566a'),0) for j in range(10)]; i.box(5.2,1.92,7.4,4.0,.04,.8,lit(WARM,.05,2.4,'#3d566a'),0); i.cyl(-4,0,6.8,1.1,2.6,'#c9694f',.95,n=14); i.cyl(-4,0,8.8,1.05,.7,F.INK,n=14); return 27,9.4
@K(18)
def noria(s):
    i=s.deco(15,3,0,0); w=xm('scw',('#f3ead8','#e2d6bf'),2); r=xm('nr',('#d2604f','#c25344'),3); cz=9.2; Rr=7.4; n=24
    for y in(-.7,.7):
        for j in range(n): a,b=j*2*math.pi/n,(j+1)*2*math.pi/n; o=i.box(math.cos((a+b)/2)*Rr,y,cz+math.sin((a+b)/2)*Rr,2*Rr*math.sin(math.pi/n)*1.04,.14,.18,r,0); o.rotation_euler[1]=-((a+b)/2+math.pi/2)
        for j in range(12): a=j*math.pi/6; o=i.box(math.cos(a)*Rr/2,y,cz+math.sin(a)*Rr/2,Rr,.07,.07,w,0); o.rotation_euler[1]=-a
        for q in(-1,1): L=math.hypot(cz,3.4); o=i.box(q*1.7,y*1.9,cz/2,.28,.28,L,w,0); o.rotation_euler[1]=q*-math.atan2(3.4,cz); o.location=(q*1.7,o.location[1],cz/2); o.data.transform(__import__('mathutils').Matrix.Translation((0,0,-L/2)))
    [i.ball(math.cos(j*math.pi/n)*Rr,.86,cz+math.sin(j*math.pi/n)*Rr,.13,lit(['#ffd36b','#ff9db5','#8ff0ff'][j%3],.6,5,'#ffe3ae'),lvl=1) for j in range(2*n)]; i.cyl(0,1.1,cz,.6,.3,F.BR,ax='y',n=16)
    for j in range(12): a=j*math.pi/6; x,z=math.cos(a)*Rr,cz+math.sin(a)*Rr; c=['#d2604f','#f0c65f','#4f8a90','#d987a2'][j%4]; i.box(x,0,z-1.35,1.15,1.1,.6,mat(c,'gloss'),0); i.box(x,0,z-.35,1.25,1.2,.12,mat(c,'gloss'),0); [i.box(x+q*.5,.5,z-.8,.06,.06,.5,w,0) for q in(-1,1)]
    i.box(0,0,0,8.6,3.6,.35,F.wood(F.W1),0); i.box(5.2,.9,0,1.6,1.4,2.1,r,0); i.box(5.2,1.62,1.0,1.1,.03,.7,lit(WARM,.1,2,'#4e7086'),0); i.box(5.2,.9,2.1,1.9,1.7,.14,w,0); return 16.5,17
def rocas(s,seed,w,n):
    i=s.deco(w,2.4,0,0); m=xm('rk',('#8f8a80','#a39d92','#756f66'),1.3); r=random.Random(seed); random.seed(seed)
    for _ in range(n): z=r.uniform(.35,.95); i.ball(r.uniform(-w/2+.6,w/2-.6),r.uniform(-.8,.5),z*.35,z,m,1.25,1,.85,2,.22)
    return w+1,1.5
@K(34)
def rocas_a(s): return rocas(s,3,5,13)
@K(34)
def rocas_b(s): return rocas(s,8,3.4,9)
@K(34)
def bolardo(s): i=s.deco(.4,.4,0,0); i.cyl(0,0,0,.13,1.15,F.wood(F.W2),n=10); i.cyl(0,0,1.15,.15,.08,'#efe7d8',n=10); [i.cyl(0,0,.7+.07*j,.15,.06,'#d9c9a4',n=10) for j in range(3)]; return .4,1.3
@K(34)
def baranda_c(s): i=s.deco(3,.14,0,0); [i.box(-1.5+1.5*j,0,0,.13,.13,1.05,F.wood(F.W2),0) for j in range(3)]; [i.box(0,0,z,3,.07,.09,F.wood(F.W1),0) for z in(.5,.95)]; return 3,1.1
@K(34)
def baranda_l(s): i=s.deco(.14,3,0,0); [i.box(0,-1.5+1.5*j,0,.13,.13,1.05,F.wood(F.W2),0) for j in range(3)]; [i.box(0,0,z,.07,3,.09,F.wood(F.W1),0) for z in(.5,.95)]; return .2,1.1
@K(34)
def tablas(s): i=s.item('t',2.2,.4,0,0); [i.soft(-.8+.4*j,0,.05,.34,.08,2.0,mat(c,'gloss'),.03) for j,c in enumerate(('#e8705a','#f0c65f','#5f9ba5','#efe7da','#d987a2'))]; i.box(0,.06,.9,2.2,.07,.09,F.wood(F.W2),0); [i.box(q*1.05,.04,0,.1,.1,1.2,F.wood(F.W2),0) for q in(-1,1)]; return 2.2,2.1
@K(34)
def red(s): i=s.item('net',4.6,.2,0,0); [i.cyl(q*2.25,0,0,.06,2.35,F.wood(F.W1),n=8) for q in(-1,1)]; [i.box(-2.2+.2*j,0,1.35,.02,.02,.9,'#efe6d6',0) for j in range(23)]; [i.box(0,0,1.35+.15*j,4.5,.02,.02 if 0<j<6 else .07,'#efe6d6',0) for j in range(7)]; return 4.7,2.4
@K(34)
def cana(s): i=s.item('rod',.9,.4,0,0); i.cyl(.3,0,0,.04,.7,F.ST,n=8); o=i.cyl(.3,0,.5,.025,2.6,F.wood(F.W2),.01,n=6); o.rotation_euler[0]=.7; i.box(-.2,0,0,.4,.3,.28,mat('#3f7d9a','gloss'),0); i.box(-.2,0,.28,.44,.34,.06,'#efe7da',0); return 1,2
@K(34)
def castillo(s): i=s.deco(1.4,1,0,0); a=xm('are',('#d9b783','#c9a570'),6); [i.cyl(x,y,0,.2,.45,a,.15,n=10) for x,y in((-.4,0),(.4,0),(0,-.25))]; i.cyl(0,.05,0,.34,.3,a,.3,n=12); i.cyl(0,-.25,.45,.17,.2,a,.02,n=10); i.box(.1,-.25,.7,.18,.01,.12,'#e8705a',0); i.cyl(.65,.3,0,.12,.22,mat('#3f7d9a','gloss'),.15,n=10); return 1.6,.9
@K(26)
def cajas(s): i=s.deco(2.4,1.2,0,0); w=F.wood(F.W1); [i.box(x,y,z,.9,.6,.45,w,0) for x,y,z in((-.6,0,0),(.45,.1,0),(-.5,0,.45))]; [i.box(x,y+.31,z+.12,.8,.02,.07,F.wood(F.W2),0) for x,y,z in((-.6,0,0),(.45,.1,0),(-.5,0,.45))]; i.cyl(1.2,.2,0,.3,.7,xm('barr',('#8a5f46','#7a523b'),1,'board',wall=True),n=14); n_=xm('red_',('#5f9ba5','#4f8a94'),8); i.ball(.4,.1,.6,.4,n_,1.3,.9,.5,2,.2); return 2.7,1

# ===== Gran Plaza y barrio alto
GP=lambda d=19:modelo('gran',d)
def follaje(s,x,y,z,w=1.,kind='verde',seed=1): me=crown('bush1',[(0,0,0,.34),(-.25,.02,-.04,.26),(.26,-.02,-.05,.27),(.05,.05,.12,.24)],900,.04,21); s.ob(me,x,y,z,sc=(w,.6,.8),m=xm('leaf',LEAF[kind],kind='leaf'))
def reja(q,u,g,z,w,p=.75):
    """Balcon con losa, barandilla de hierro y mensulas."""
    ir=xm('hie',('#2a2f38','#3a414c'),4); q.box(u,g+p/2,z-.14,w,p,.14,xm('cor',('#e6ddc9','#d6ccb6'),2),0); [q.box(u+k*(w/2-.2),g+.22,z-.42,.16,.4,.3,xm('cor',('#e6ddc9','#d6ccb6'),2),0) for k in(-1,1)]; n=max(4,round(w/.17)); [q.box(u-w/2+.03+(w-.06)*j/n,g+p-.03,z,.03,.03,.85,ir,0) for j in range(n+1)]; [q.box(u,g+p-.03,z+h,w,.05,.05,ir,0) for h in(.05,.83)]
def senorial(s,w,h,muro,tej,est,seed,puertas=(0,),torre=0,tr=('#efe7d6','#ddd3be'),bajo=('#cfc4ae','#beb39c','#8d836f'),tex='slab2'):
    """Edificio de ensanche: bajo de piedra con arcos, balcones o miradores, cornisa y mansarda con buhardillas."""
    i=s.deco(w,D,0,0); f=D/2; r=random.Random(seed); m=xm('se'+muro[0],muro,1.2,tex,wall=True); t=xm('set'+tr[0],tr,2); b=xm('seb'+bajo[0],bajo,1.5,'stone',wall=True); gl=['#3f6079','#4a6d84','#5a8096','#6b93a4']; dk=xm('mq',('#2b333d','#38424e'),2)
    i.box(0,0,0,w,D,h,m,0); fl=3.35; z1=4.9; nf=int((h-z1-.3)/fl)
    for rot,W,g in((0,w,f),(90,D,w/2),(270,D,w/2)):
        q=Item(s,0,W,1,0,0,rot); q.cx=0; q.cy=-D/2; n=max(3,round(W/2.35)); bw=W/n; q.box(0,g+.04,0,W+.1,.14,4.35,b,0); q.box(0,g+.12,4.3,W+.3,.36,.34,t,0); q.box(0,g+.08,0,W+.14,.2,.55,dk,0)
        for j in range(n):
            u=-W/2+(j+.5)*bw; ww=min(1.75,bw-.6); puerta=rot==0 and any(abs(u-p)<bw/2 for p in puertas)
            if not puerta: on=r.random()<.7; g_=lit(WARM if on else '#1d2a44',.04,1.7 if on else .3,r.choice(gl)); q.box(u,g+.1,.6,ww,.08,2.35,g_,0); q.cyl(u,g+.02,2.95,ww/2,.14,g_,ax='y',n=20); [q.box(u+k,g+.15,.6,.06,.06,2.35,dk,0) for k in(-ww/2+.03,0,ww/2-.03)]; q.box(u,g+.15,2.9,ww,.06,.09,dk,0)
            a=8; [setattr(q.box(u+math.cos((k+.5)*math.pi/a)*(ww/2+.13),g+.14,2.95+math.sin((k+.5)*math.pi/a)*(ww/2+.13)-.13,.4,.1,.26,t,0),'rotation_euler',(0,(math.pi/2-(k+.5)*math.pi/a),math.radians(rot))) for k in range(a)]; q.box(u,g+.2,2.95+ww/2+.02,.3,.18,.42,t,0)
        for k in range(nf):
            z=z1+.55+k*fl; q.box(0,g+.05,z-.62,W+.06,.14,.16,t,0)
            for j in range(n):
                u=-W/2+(j+.5)*bw; on=r.random()<.42; g_=lit(r.choice([WARM,'#ffd694','#ffe2b8']) if on else '#1d2a44',0,1.7 if on else .3,r.choice(gl)); mir=est=='mirador' and (j%2==(0 if n%2 else 1) or n<4 and j==1) and k<nf-0
                if mir:
                    mw=min(1.95,bw-.25); q.box(u,g+.42,z-.62,mw+.16,.95,.22,t,0); q.box(u,g+.4,z-.4,mw,.8,.7,t,0); q.box(u,g+.42,z+.3,mw-.06,.78,2.0,g_,0); [q.box(u-mw/2+.04+(mw-.08)*c/4,g+.82,z+.3,.08,.07,2.0,t,0) for c in range(5)]; [q.box(u,g+.82,z+y,mw,.07,.08,t,0) for y in(.3,1.55,2.24)]; [q.box(u+e*mw/2,g+.42,z+.3,.06,.8,2.0,t,0) for e in(-1,1)]; continue
                q.box(u,g+.02,z,1.12,.06,2.15,g_,0); [q.box(u+e*.62,g+.06,z-.05,.14,.12,2.3,t,0) for e in(-1,1)]; q.box(u,g+.07,z,.07,.06,2.15,t,0); q.box(u,g+.07,z+1.5,1.1,.06,.07,t,0); q.box(u,g+.12,z+2.2,1.55,.26,.18,t,0)
                if k%2==0: q.box(u,g+.1,z+2.38,1.0,.2,.16,t,0)
                if r.random()<.5: [q.box(u+e*.38,g+.055,z,.3,.02,2.1,xm('cu',('#e9ddc6','#d9c9ab'),5),0) for e in(-1,1)]
                if not(k==0 or k==nf-1) and (j+k)%2==0: reja(q,u,g,z-.02,1.6,.55)
            if k in(0,nf-1): reja(q,0,g,z-.02,W-.6,.7)
        q.box(0,g+.2,h-.45,W+.55,.6,.3,t,0); q.box(0,g+.1,h-.75,W+.3,.36,.3,t,0); [q.box(-W/2+.3+(W-.6)*j/(2*n),g+.22,h-.68,.2,.4,.24,t,0) for j in range(2*n+1)]
        # mansarda
        L=2.75; o=q.box(0,g-.52,h+1.05-L/2+.28,W-.2,.14,L,xm('tj'+tej[0],tej,1,'tile'),0,rx=-.38); 
        for j in range(n): u=-W/2+(j+.5)*bw; q.box(u,g-.42,h+.25,1.3,1.1,1.75,t,0); q.box(u,g+.14,h+.45,.86,.04,1.3,lit(WARM if j%3 else '#1d2a44',0,1.5 if j%3 else .3,'#4a6d84'),0); q.box(u,g+.16,h+.45,.06,.04,1.3,t,0); q.cyl(u,g-.98,h+2.0,.68,1.18,xm('tj'+tej[0],tej,1,'tile'),ax='y',n=14)
    i.box(0,0,h,w-2.2,D-2.2,2.62,m,0); i.box(0,0,h+2.6,w-1.7,D-1.7,.16,t,0); [i.box(-w*.32+w*.32*j,-1.2,h+2.7,.7,1.1,1.3,xm('ch',('#9a5a47','#84493a','#c9b8a2'),1,'brick',wall=True),0) for j in range(3)]
    for p in puertas: puerta_doble(i,p,f+.12,'#3b2a24' if est!='mirador' else '#2f4a44',1.7,2.75); i.box(p,f+.9,3.35,2.6,1.4,.14,dk,0); s.lantern(i,p+1.3,f+.14,2.7)
    if torre:
        x=torre*(w/2-2.0); c=s.deco(4.6,4.6,x,.9); R0=2.5; c.cyl(0,0,0,R0+.12,4.4,b,n=24); c.cyl(0,0,4.3,R0+.3,.35,t,n=24); c.cyl(0,0,4.6,R0,h-2.4,m,n=24); [c.cyl(0,0,z,R0+.16,.16,t,n=24) for z in [z1-.05+k*fl for k in range(nf+1)]]
        for k in range(nf+1):
            z=z1+.55+k*fl
            for a in range(-2,3): e=a*.62; X,Y=math.sin(e),math.cos(e); o=c.box(X*(R0+.02),Y*(R0+.02),z if k<nf else z-.35,.92,.1,2.1 if k<nf else 1.5,lit(WARM if (a+k)%3 else '#1d2a44',0,1.7 if (a+k)%3 else .3,gl[(a+k)%4]),0); o.rotation_euler[2]=e; o=c.box(X*(R0+.05),Y*(R0+.05),(z if k<nf else z-.35)+(2.1 if k<nf else 1.5),1.2,.16,.14,t,0); o.rotation_euler[2]=e
        c.cyl(0,0,h+1.9,R0+.4,.4,t,n=24); cu=xm('cob',('#5f9a8a','#4e8878','#7db3a2'),2); c.ball(0,0,h+2.2,R0+.05,cu,1,1,1.05,3); [setattr(c.box(math.sin(a*.7854)*(R0*.52),math.cos(a*.7854)*(R0*.52),h+2.3,.12,.12,2.4,t,0),'rotation_euler',(0,0,a*.7854)) for a in()]; c.cyl(0,0,h+4.7,.6,1.0,t,n=12); c.ball(0,0,h+5.75,.62,cu,1,1,.9,2); c.cyl(0,0,h+6.1,.06,1.5,F.BR,n=6)
    for p in puertas: s.glow(i,p,f+1.6,3.0,70)
    return w,h+3
@GP()
def gv_crema(s): return senorial(s,9.2,15.6,('#e8bf86','#dbb078','#b98e5a'),('#a3503c','#b8664a','#6d342a'),'mirador',3,(-2.3,2.3))
@GP()
def gv_esq(s): return senorial(s,10.6,18.8,('#d9cdb6','#cbbfa7','#a3977f'),('#56626e','#66737f','#3a444e'),'balcon',5,(-2.2,),1)
@GP()
def gv_blanco(s): return senorial(s,9.4,15.6,('#f0ece2','#e2ddd1','#bdb7a9'),('#5a5f66','#6b7078','#3c4046'),'mirador',8,(-2.35,2.35),tr=('#fbf8f0','#e6e1d5'))
@GP()
def gv_piedra(s): return senorial(s,8.6,15.6,('#c9b28f','#baa380','#917c5c'),('#4f5a56','#5f6b66','#36403c'),'balcon',11,(0,))
@GP()
def ayunta(s):
    w,h=15.4,11.6; i=s.deco(w,D,0,0); f=D/2; st=xm('ay',('#dccfb4','#cfc1a5','#a09377'),1.3,'stone',wall=True); t=xm('ay2',('#f0e8d6','#ded5c0'),2); sl=('#56626e','#66737f','#3a444e'); i.box(0,0,0,w,D,h,st,0); [i.box(0,0,z,w+.2,D+.2,a,t,0) for z,a in((0,.6),(5.0,.3),(h-.4,.5))]
    for j in range(6):
        u=(-1 if j<3 else 1)*(3.7+1.75*(j%3)); [ (i.box(u,f+.02,z,1.05,.06,hh,lit(WARM if (j+k)%2 else '#1d2a44',0,1.7 if (j+k)%2 else .3,'#4a6d84'),0),[i.box(u+e*.58,f+.07,z-.05,.13,.12,hh+.15,t,0) for e in(-1,1)],i.box(u,f+.12,z+hh+.05,1.5,.26,.2,t,0),i.box(u,f+.07,z,.06,.06,hh,t,0)) for k,(z,hh) in enumerate(((1.3,2.4),(6.2,2.9)))]; reja(i,u,f,6.1,1.5,.5)
    i.box(0,f+1.0,0,6.2,2.4,.45,t,0); [i.box(0,f+2.3+.3*j,0,5.4,.3,.45-.15*(j+1)+.0,t,0) for j in range(2)]; [i.cyl(-2.6+1.73*j,f+1.7,.45,.26,4.3,t,.22,n=14) for j in range(4)]; i.box(0,f+1.0,4.7,6.4,2.4,.6,t,0); reja(i,0,f+1.4,5.4,6.0,.75); puerta_doble(i,0,f,'#4a3428',2.4,3.0,.45); [i.box(u,f+.03,5.9,1.3,.06,3.2,lit('#ffe2b8',.05,2.0,'#4a6d84'),0) for u in(-1.9,0,1.9)]; [i.box(u,f+.12,9.2,1.8,.26,.2,t,0) for u in(-1.9,0,1.9)]
    c=s.deco(4.6,4,0,-.3); c.box(0,0,h,4.4,3.6,3.6,st,0); [c.box(0,0,z,4.7,3.9,.3,t,0) for z in(h+.1,h+3.4)]; c.cyl(0,1.7,h+1.95,1.15,.2,t,ax='y',n=28); c.cyl(0,1.9,h+1.95,1.0,.05,lit('#fff2cf',.15,1.6,'#efe6d0'),ax='y',n=28); [c.box(math.sin(k*.5236)*.82,1.97,h+1.95+math.cos(k*.5236)*.82-.04,.08,.02,.08,F.INK,0) for k in range(12)]; c.box(0,1.98,h+1.95,.08,.02,.72,F.INK,0); c.box(.26,1.98,h+1.92,.55,.02,.08,F.INK,0); cu=xm('cob',('#5f9a8a','#4e8878','#7db3a2'),2); o=c.cyl(0,0,h+3.7,3.1,2.0,cu,.7,n=4); o.rotation_euler[2]=math.pi/4; o.scale[1]=.82; c.cyl(0,0,h+5.6,.55,1.2,t,n=10); c.ball(0,0,h+6.9,.6,cu,lvl=2); c.cyl(0,0,h+7.3,.06,1.6,F.BR,n=6)
    for e in(-1,1): d=s.deco(2.8,2.8,e*(w/2-1.4),.25); d.box(0,0,0,2.8,2.8,h+1.6,st,0); [d.box(0,0,z,3.05,3.05,.3,t,0) for z in(5.0,h+1.5)]; [(d.box(0,1.42,z,1.1,.05,2.3,lit(WARM,0,1.7,'#4a6d84'),0),d.box(0,1.46,z+2.3,1.5,.16,.2,t,0),d.box(0,1.46,z,.06,.04,2.3,t,0)) for z in(1.4,6.3)]; o=d.cyl(0,0,h+1.8,2.1,2.4,xm('tj'+sl[0],sl,1,'tile'),.05,n=4); o.rotation_euler[2]=math.pi/4
    tejado_m=xm('tj'+sl[0],sl,1,'tile'); i.box(0,f-1.0,h+.3,w-5.8,.14,2.2,tejado_m,0,rx=-.5); [i.cyl(q*2.9,f+2.0,5.4,.04,2.2,F.ST,n=6) for q in(-1,1)]; [i.box(q*2.9+.4,f+2.0,6.7,.8,.02,.5,F.fab(c_),0) for q,c_ in((-1,'#3f8f95'),(1,'#d2553f'))]; lados(s,w,h,D,'#f0e8d6',4); s.glow(i,0,f+1.4,4.2,110); return w,h+5
def casco(s,w,h,col,tr,seed,est,puerta='#6b4330'):
    """Casa del barrio alto: bajo de piedra con arco, contraventanas o mirador blanco y alero de teja."""
    i=s.deco(w,D,0,0); f=D/2; r=random.Random(seed); m=xm('ca'+col[0],col,2,'noise'); t=xm('cat'+tr,(tr,motor_dark(tr,.88)),3); st=xm('cas',('#b9ab92','#a89a81','#7d715b'),1,'stone',wall=True); i.box(0,0,0,w,D,h,m,0); i.box(0,0,0,w+.08,D+.08,3.3,st,0); i.box(0,0,3.3,w+.2,D+.2,.18,t,0); sh=['#4f7a6a','#7a4a3a','#3f6b8d','#8a6a3a'][seed%4]
    du=-w*.24 if seed%2 else w*.24; i.box(du,f+.05,0,1.75,.14,2.75,t,0); i.cyl(du,f-.02,2.55,.86,.16,t,ax='y',n=20); i.box(du,f+.15,0,1.3,.06,2.5,xm('dr'+puerta,(puerta,motor_dark(puerta,.86),motor_dark(puerta,.6)),.9,'board',wall=True),0); i.cyl(du,f+.06,2.5,.64,.1,lit(WARM,.05,1.8,'#6f97a6'),ax='y',n=18); i.ball(du+.42,f+.21,1.1,.06,F.BR,lvl=1); i.box(du,f+.4,0,2.0,.7,.12,t,0); u=-du; i.box(u,f+.08,.7,w*.36,.08,1.9,lit('#ffcf86',.05,2.0,'#5f8295'),0); [i.box(u-w*.18+w*.36*j/3,f+.14,.7,.07,.06,1.9,t,0) for j in range(4)]; [i.box(u,f+.14,z,w*.38,.08,.08,t,0) for z in(.7,2.55)]; s.lantern(i,du+1.15,f+.08,2.5)
    for rot,W,g in((0,w,f),(90,D,w/2),(270,D,w/2)):
        q=Item(s,0,W,1,0,0,rot); q.cx=0; q.cy=-D/2; n=max(2,round(W/2.2)); z=4.0; k=0
        while z+2.0<h:
            if est=='mirador' and rot==0: mw=w*.62; q.box(0,g+.4,z-.5,mw+.1,.9,.2,t,0); q.box(0,g+.4,z-.3,mw,.8,.65,t,0); q.box(0,g+.42,z+.35,mw-.06,.76,1.6,lit(WARM if k%2 else '#1d2a44',.02,1.7 if k%2 else .3,'#5a8096'),0); [q.box(-mw/2+.04+(mw-.08)*c/7,g+.82,z+.35,.07,.06,1.6,t,0) for c in range(8)]; [q.box(0,g+.82,z+y,mw,.06,.08,t,0) for y in(.35,1.4,1.92)]
            else:
                for j in range(n):
                    u=-W/2+(j+.5)*W/n; q.box(u,g+.02,z,.95,.05,1.6,lit(WARM if r.random()<.45 else '#1d2a44',0,1.5,r.choice(['#46657a','#5a8096'])),0); [q.box(u+e*.53,g+.05,z-.05,.11,.1,1.72,t,0) for e in(-1,1)]; q.box(u,g+.06,z,.05,.05,1.6,t,0); q.box(u,g+.06,z+.95,.95,.05,.06,t,0); q.box(u,g+.08,z+1.62,1.25,.16,.12,t,0); ws=xm('sh'+sh,(sh,motor_dark(sh,.85),motor_dark(sh,.55)),.5,'siding',wall=True); [q.box(u+e*.84,g+.05,z-.02,.44,.07,1.66,ws,0) for e in(-1,1)] if W/n>2.0 else None
                    if rot==0 and k==0: reja(q,u,g,z-.06,1.5,.5)
                    elif rot==0 and (j+k)%2: X,Y=q.at(u,g+.3); q.box(u,g+.24,z-.32,1.1,.3,.22,F.wood(F.W2),0); follaje(s,X,Y,z-.02,1.0); [q.ball(u+r.uniform(-.45,.45),g+.42,z+r.uniform(-.1,.14),.05,r.choice(['#e8705a','#d987a2','#f0c65f']),lvl=1) for _ in range(8)]
            z+=2.95; k+=1
        [q.box(-W/2+.25+(W-.5)*j/round(W/.6),g+.32,h-.16,.12,.75,.16,F.wood(F.W2),0) for j in range(round(W/.6)+1)]
    tejado(s,w,D,h,1.7,TE,'x',.62,m,'#6b4330'); b=xm('ch',('#9a5a47','#84493a','#c9b8a2'),1,'brick',wall=True); i.box(w*.26,-1.3,h+.6,.7,.7,1.9,b,0); return w,h+1.8
C_=lambda f:modelo('gran',25)(f)
@C_
def casco_a(s): return casco(s,5.4,10.2,('#d98a5e','#cc7c50'),'#f1e6d0',1,'reja')
@C_
def casco_b(s): return casco(s,5.2,9.6,('#e6d3a4','#d8c491'),'#fbf6ea',2,'mirador','#3f6b78')
@C_
def casco_c(s): return casco(s,4.8,11.0,('#8fb0a6','#80a297'),'#f1e6d0',3,'reja','#7a3f33')
@C_
def casco_d(s): return casco(s,5.0,8.8,('#c96a5c','#bb5d50'),'#f6ecd8',4,'mirador','#4a3a5a')
@modelo('gran',20)
def iglesia(s):
    m=xm('igl',('#d9cdb4','#cbbfa5','#9d9178'),1.2,'stone',wall=True); t=xm('bk2',('#e6ddc9','#d6ccb6'),2); i=s.deco(9,8,0,0); i.box(0,0,0,9,8,7,m,0); tejado(s,9,8,7,3.2,TE,'y',.4,m); i.cyl(0,4.05,6.6,1.5,.1,t,ax='y',n=24); i.cyl(0,4.12,6.6,1.25,.05,lit('#ffd694',.1,2.2,'#4f7a9a'),ax='y',n=24); [setattr(i.box(0,4.2,6.6-1.2,.1,.04,2.4,t,0),'rotation_euler',(0,0,0)) for _ in(0,)]; i.box(0,4.2,6.55,2.4,.04,.1,t,0); puerta_doble(i,0,4.0,'#5a3a2c',2.2,3.0); i.cyl(0,4.02,3.3,1.3,.12,t,ax='y',n=20); T=s.deco(3.4,3.4,-5.6,.3); T.box(0,0,0,3.4,3.4,14,m,0); [T.box(0,0,z,3.7,3.7,.3,t,0) for z in(7,10.4,13.9)]; [T.box(0,1.72,z,1.1,.05,2.2,'#2c3440',0) for z in(11.2,)]; T.ball(0,1.6,12.2,.5,F.BR,lvl=2); o=T.cyl(0,0,14.2,2.5,4.2,xm('tj'+TE[0],TE,1,'tile'),.05,n=4); o.rotation_euler[2]=math.pi/4; T.box(0,0,18.3,.1,.1,1.4,F.INK,0); T.box(0,0,19.1,.7,.1,.1,F.INK,0); return 13,19
@C_
def balaustre(s): i=s.deco(3,.34,0,0); t=xm('bal',('#d9cfbb','#c9bea9'),2); i.box(0,0,0,3,.34,.16,t,0); i.box(0,0,.82,3,.34,.14,t,0); [i.cyl(-1.32+.33*j,0,.16,.07,.33,t,.11,n=8) for j in range(9)]; [i.cyl(-1.32+.33*j,0,.49,.11,.33,t,.06,n=8) for j in range(9)]; i.box(-1.5,0,0,.4,.44,1.08,t,0); return 3.2,1.1
@modelo('gran',30)
def fuente_g(s):
    i=s.deco(6.4,5.6,0,0); t=xm('ft',('#cfc8ba','#bab2a2'),2); a=lit('#69c6d8',0,.35,'#5fb0c4',.05); i.cyl(0,0,0,3.4,.18,t,n=32); i.cyl(0,0,.18,3.1,.5,t,n=32); i.cyl(0,0,.62,2.9,.08,a,n=32); [i.cyl(math.cos(k*.785+.39)*2.95,math.sin(k*.785+.39)*2.7,.68,.2,.35,t,n=10) for k in range(8)]; i.cyl(0,0,.5,.55,1.2,t,.4,n=14); i.cyl(0,0,1.7,.5,.3,t,1.6,n=24); i.cyl(0,0,1.98,1.52,.05,a,n=24); i.cyl(0,0,2.0,.3,1.0,t,.22,n=12); i.cyl(0,0,3.0,.25,.2,t,.8,n=18); i.cyl(0,0,3.19,.74,.04,a,n=18); i.cyl(0,0,3.2,.12,.6,t,.05,n=8); i.ball(0,0,3.9,.16,t,lvl=2); return 6.8,4.2
@modelo('gran',34)
def farola_g(s):
    i=s.item('fg',.5,.5,0,0); d=xm('iron',('#26303a','#38444f'),4); i.cyl(0,0,0,.24,.35,d,.16,n=10); i.cyl(0,0,.35,.1,.5,d,.07,n=10); i.cyl(0,0,.85,.06,2.9,d,n=8); [i.cyl(0,0,z,.11,.08,d,n=8) for z in(.85,2.4,3.4)]; [setattr(i.box(q*.36,0,3.35,.75,.05,.06,d,0),'rotation_euler',(0,-q*.25,0)) for q in(-1,1)]; [i.ball(x,0,z,.2,lit('#ffe2ae',.35,7,'#fff6e0'),lvl=2) for x,z in((-.7,3.72),(.7,3.72),(0,4.02))]; [i.cyl(x,0,z,.09,.08,d,n=8) for x,z in((-.7,3.5),(.7,3.5),(0,3.78))]; s.glow(i,0,.4,3.6,120,'#ffd9a0'); return 1.8,4.3
@modelo('gran',34)
def kiosko_p(s):
    i=s.item('kp',2.8,2.2,0,0); g=xm('kv',('#2f5a4c','#3a6a5a'),4); i.cyl(0,0,0,1.4,.2,g,n=8); i.cyl(0,0,.2,1.28,2.3,g,n=8); i.box(0,1.02,1.0,1.7,.3,1.1,lit('#ffe2ae',.2,2.4,'#5a4a3a'),0); r=random.Random(3); [i.box(-.75+.3*(j%6),1.2,1.05+.36*(j//6),.25,.04,.32,r.choice(['#e8705a','#f0c65f','#5f9ba5','#f2e6cc','#d987a2']),0) for j in range(18)]; i.box(0,1.35,.85,2.0,.45,.1,'#f2e6cc',0); [i.box(-.7+.35*j,1.36,.95,.28,.36,.1,r.choice(['#e9e4da','#cfd8dc','#f0dcae']),0) for j in range(5)]; i.cyl(0,0,2.5,1.75,.12,'#e6ddc9',n=8); i.cyl(0,0,2.62,1.7,.8,g,.35,n=8); i.ball(0,0,3.5,.2,F.BR,lvl=2); s.glow(i,0,1.7,2.2,40); return 3.4,3.7
@modelo('gran',34)
def terraza(s):
    i=s.item('tz',2.4,1.6,0,0); F.round_table(s,0,-.35,.42); F.chair(s,-.8,-.35,90); F.chair(s,.8,-.35,270); i.cyl(0,-.1,0,.05,2.5,F.wood(F.W1),n=8); c=F.fab('#e9dfc8'); c2=F.fab('#c9694f')
    for j in range(8): a,b=j*math.pi/4,(j+1)*math.pi/4; me=bpy.data.meshes.new('u'); R0=1.45; me.from_pydata([(0,0,.6),(R0*math.cos(a),R0*math.sin(a),0),(R0*math.cos(b),R0*math.sin(b),0),(R0*math.cos(a),R0*math.sin(a),-.16),(R0*math.cos(b),R0*math.sin(b),-.16)],[],[(0,1,2),(1,3,4,2)]); s.ob(me,0,-.9,2.05,m=c if j%2 else c2)
    return 2.9,2.7
@modelo('gran',32)
def metro_(s): # acceso acristalado propio, con marquesina plana
    i=s.deco(5.4,2.6,0,0); d=xm('mq',('#2b333d','#38424e'),2); g=lit('#ffe9c4',.03,1.0,'#8fb7c4'); i.box(0,0,0,5.4,2.6,.18,xm('cor',('#e6ddc9','#d6ccb6'),2),0); i.box(.4,-1.2,.18,4.4,.06,2.1,g,0); i.box(-1.0,1.2,.18,3.2,.06,1.1,g,0); [i.box(-2.55+1.7*j,k*1.2,.18,.1,.1,2.6,d,0) for j in range(4) for k in(-1,1)]; i.box(0,.1,2.75,6.0,3.0,.2,d,0); i.box(0,1.55,2.7,6.0,.1,.32,'#e07a4a',0); i.box(1.6,.3,.19,1.9,1.7,.02,'#15181e',0); [i.box(1.0+.32*j,.3,.2,.1,1.6,.03,'#6b6f76',0) for j in range(5)]; s.glow(i,0,.6,2.5,60); return 6,3
@P
def lancha(s):
    i=s.item('la',4.2,1.4,0,0); w=mat('#efe9dc','gloss'); m=xm('lm',('#c9584a','#b84d40','#8f382e'),1,'siding',wall=True); P=[(-2.0,.8),(-1.8,0),(1.3,0),(2.3,.95)]; me=bpy.data.meshes.new('b'); me.from_pydata([(a,b*(.68 if j<3 else .05),z) for b in(-1,1) for j,(a,z) in enumerate(P)],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)]); s.ob(me,0,-.7,0,m=m); i.box(-.1,.66,.76,3.9,.06,.1,w,0); i.box(-.2,0,.5,3.2,1.1,.06,F.wood(F.W1),0); i.box(.3,0,.55,.9,1.0,.5,w,0); i.box(.5,.0,1.05,.06,.95,.4,lit('#cfe6ff',.05,.4,'#8fb7c4'),0); i.box(-1.0,0,.55,.5,1.0,.3,'#3f7d9a',0); return 4.4,1.5
@P
def noray(s): i=s.deco(.5,.4,0,0); d=xm('iron',('#26303a','#38444f'),4); i.cyl(0,0,0,.2,.1,d,n=10); i.cyl(0,0,.1,.11,.35,d,n=10); i.cyl(0,0,.42,.2,.1,d,n=10); return .5,.6

MOD['porteria_o']=(porteria,'cosas',30,90); MOD['porteria_e']=(porteria,'cosas',30,-90)
# ---- arena laser: parapetos hinchables, muros y focos
Q_=lambda f:modelo('arena',34)(f)
LC,LR='#45d9e8','#ff7a5c'
def _tira(i,x,y,z,w,h,c): i.box(x,y,z,w,.02,h,lit(c,.75,3.2,c),0)
def _acol(c): return xm('ac'+c,(c,motor_dark(c,.84),motor_dark(c,.6)),3)
@Q_
def ar_bajo(s): i=s.deco(3,.7,0,0); g=_acol('#4a4f66'); i.box(0,0,0,3,.62,.16,xm('gm',('#23262c','#2c3036'),4),0); o=i.box(0,0,.14,2.92,.56,.86,g,.12); o['bisel']=1; [i.box(q*.98,.0,.13,.07,.6,.9,'#2b2e3d',0) for q in(-1,0,1)]; _tira(i,0,.305,.78,2.6,.06,LC); i.box(0,0,1.0,2.6,.3,.03,'#6b7190',0); return 3,1.05
@Q_
def ar_bajo_r(s): i=s.deco(3,.7,0,0); g=_acol('#5d4552'); i.box(0,0,0,3,.62,.16,xm('gm',('#23262c','#2c3036'),4),0); o=i.box(0,0,.14,2.92,.56,.86,g,.12); o['bisel']=1; [i.box(q*.98,.0,.13,.07,.6,.9,'#382a33',0) for q in(-1,0,1)]; _tira(i,0,.305,.78,2.6,.06,LR); i.box(0,0,1.0,2.6,.3,.03,'#8a6a78',0); return 3,1.05
@Q_
def ar_pilar(s): i=s.deco(1.6,1.4,0,0); g=_acol('#3f4560'); o=i.box(0,0,0,1.5,1.3,2.3,g,.1); o['bisel']=1; i.box(0,0,2.28,1.3,1.1,.12,'#262a3a',0); [i.box(q*.62,.655,.1,.1,.03,2.1,'#262a3a',0) for q in(-1,1)]; _tira(i,0,.665,.5,.06,1.4,LC); _tira(i,.25,.665,.8,.06,.8,LR); _tira(i,-.25,.665,.8,.06,.8,LC); [i.box(q*.755,0,.5,.02,.9,.06,lit(LC,.75,3.2,LC),0) for q in(-1,1)]; return 1.6,2.4
@Q_
def ar_cilindro(s): i=s.deco(1.2,1.2,0,0); i.cyl(0,0,0,.6,1.35,_acol('#c98a3e'),n=20); [i.cyl(0,0,z,.625,.1,'#2b2e3d',n=20) for z in(.05,.62,1.2)]; i.cyl(0,0,1.35,.52,.06,'#e0a860',n=20); return 1.25,1.45
@Q_
def ar_cajas(s): i=s.deco(2.4,1.2,0,0); m=xm('caj',('#5a6a72','#4c5a62','#37434a'),2); [(i.box(x,y,z,1.05,1.0,.98,m,.03),[i.box(x+q*.5,y+.5,z+.02,.08,.05,.94,'#2f3a40',0) for q in(-1,1)],[i.box(x,y+.5,z+k,1.0,.05,.08,'#2f3a40',0) for k in(.02,.88)],_tira(i,x,y+.515,z+.44,.5,.08,c)) for x,y,z,c in((-.56,0,0,LC),(.56,.04,0,LR),(-.02,-.05,.98,'#ffd36b'))]; return 2.4,2.0
@Q_
def ar_rampa(s): i=s.deco(2.2,.9,0,0); me=bpy.data.meshes.new('r'); P=[(-1.05,0),(1.05,0),(.45,1.25),(-.45,1.25)]; me.from_pydata([(a,q*.4,z) for q in(-1,1) for a,z in P],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]); X,Y=i.at(0,0); s.ob(me,X,Y,0,m=_acol('#6a5a8a'),n=i.n); _tira(i,0,.42,.3,1.3,.06,'#c79bff'); _tira(i,0,.42,.8,.8,.06,'#c79bff'); return 2.2,1.3
@Q_
def ar_muro(s): i=s.deco(4,.4,0,0); m=xm('arm',('#39405a','#323850','#22263a'),1.2,'slab'); i.box(0,0,0,4,.36,3.0,m,0); i.box(0,.02,3.0,4.06,.46,.16,'#1f2233',0); i.box(0,.03,0,4,.4,.3,'#1f2233',0); _tira(i,0,.24,.36,3.9,.06,LC); _tira(i,0,.255,2.86,3.9,.05,LR); [i.box(q*1.96,.05,0,.14,.42,3.05,'#2a2e44',0) for q in(-1,1)]; return 4,3.2
@Q_
def ar_foco(s): i=s.deco(.8,.6,0,0); [i.box(q*.2,0,0,.07,.4,5.6,F.ST,0) for q in(-1,1)]; [i.box(0,.0,.5+.7*j,.4,.36,.05,F.ST,0) for j in range(8)]; i.box(0,0,5.5,1.9,.3,.12,F.ST,0); [i.box(-.6+.6*j,.2,5.62,.46,.2,.4,lit('#eaf6ff',.8,5,'#f6fbff'),0) for j in range(3)]; s.glow(i,0,1.2,5.4,260,'#cfe6ff'); return 2,6.1
@Q_
def ar_meta(s): i=s.deco(5.2,.5,0,0); [i.box(q*2.4,0,0,.36,.4,3.4,'#2a2e44',0) for q in(-1,1)]; i.box(0,0,3.1,5.3,.44,.8,'#1f2233',0); [i.box(q*2.4,.21,.2,.08,.02,2.8,lit('#ffd36b',.75,3.2,'#ffd36b'),0) for q in(-1,1)]; return 5.3,3.9
for k_ in('coche','furgo','bus','moto'): del MOD[k_] # la flota esta en vehiculos.py
