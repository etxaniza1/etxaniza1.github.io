"""Las cinco zonas exteriores, en metros. Se conservan las coordenadas de juego (1 m = 40 u)."""
from calle import *
Z={}
def zona(f): Z[f.__name__]=f; return f
CR=('#d9cbb0','#cbbb9d','#a08f74')
def casa(s,x,y,w=6.6,d=5.2,h=3.3,wall=('#e3d3b5','#d6c4a3','#b3a081'),roof=('#8a4a3c','#a35c47','#5d2f29'),trim='#f1eadc',door='#5d7a6a',shut='#5d7a6a',kind='casa',label=None,sign='',up=True,gab=0,dx=0,tex='siding',seed=0,porch=True,chim=1):
    m=xm('w'+wall[0],wall,1,tex,wall=True); i=s.deco(w,d,x,y); st=xm('sz',('#a69c8b','#92887a','#6c6358'),1,'stone',wall=True); fr=xm('fr',(trim,motor_dark(trim,.88)),3)
    H=h*2-.5 if up else h; i.box(0,0,0,w+.06,d+.06,.38,st); i.box(0,0,.38,w,d,H-.38,m,.01); [i.box(q*(w/2-.02),d/2-.0,.38,.16,.08,H-.38,fr) for q in(-1,1)]
    if up: i.box(0,d/2+.02,h-.28,w+.1,.08,.16,fr)
    d*=.82; s.gable_roof(x,y+.0,w,d,H,d*.27,roof); f=d/.82/2; s.door(i,dx,f,1.0,2.1,door)
    xs=[u for u in ([-w*.31,w*.31] if abs(dx)<.5 else [-w*.3 if dx>0 else w*.3, (w*.3 if dx>0 else -w*.3) if abs(dx)<w*.2 else -dx*.1])]
    for j,u in enumerate(xs): s.win(i,u,f,1.0,1.35,1.3,None,trim,shut,j==0,seed+j,3)
    if up:
        for j,u in enumerate((-w*.31,0,w*.31)): s.win(i,u,f,h+.45,1.0,1.2,None,trim,shut if w>6 else None,j!=1,seed+5+j)
    if gab: s.gablet(x+gab*w*.24,y,w*.42,H-.05,w*.17,m,roof)
    if porch:
        i.box(dx,f+.65,2.42,2.3,1.35,.1,fr); o=i.box(dx,f+.68,2.55,2.6,1.6,.08,xm('tj'+roof[0],roof,1,'tile')); o.rotation_euler[0]=.2; [i.box(dx+q*1.0,f+1.2,0,.13,.13,2.45,fr) for q in(-1,1)]
    s.lantern(i,dx+.85,f,2.05); s.ac(i,-w/2+.55 if dx>=0 else w/2-.55,f,2.35) if seed%2 else None
    if chim: b=xm('ch',('#9a5a47','#84493a','#c9b8a2'),1,'brick',wall=True); i.box(w*.33,-d*.12,H+d*.12,.62,.55,1.5,b); i.box(w*.33,-d*.12,H+d*.12+1.5,.74,.66,.12,st)
    i.cyl(w/2-.1,f+.1,.1,.045,H-.2,fr); s.block(x,y,w,d,H+d*.34,kind,sign,label,x+dx); return i
@zona
def afueras():
    s=Zone(-22.5,22.5,-8.5,8.2,5.6); g=xm('cesped',('#4f7a3f','#5f8b47','#7ba055'),1); s.ground(-23,-9,23,.62,g); s.ground(-23,5.9,23,9,g)
    sl=xm('acera',('#b9b0a1','#aea594','#827a6c'),1,'slab'); s.ground(-23,.6,23,2.1,sl,0,.1); s.ground(-23,2.1,23,5.0,xm('asfalto',('#56575c','#626369','#6d6e72'),1.3)); s.ground(-23,5.0,23,5.95,sl,0,.1)
    k=xm('bord',('#cfc7b8','#bdb4a3'),3); [s.ground(-23,y,23,y+.14,k,0,.13) for y in(2.0,5.0)]
    ln=xm('linea',('#d9d4c6','#b8b3a6'),6); [s.ground(x,3.48,x+1.5,3.6,ln,.004) for x in np.arange(-22,22,3)]; [s.ground(-1.7+.62*j,2.25,-1.34+.62*j,4.9,ln,.005) for j in range(6)]; [s.manhole(x,y) for x,y in((-9,3.1),(7.5,4.6))]
    lo=xm('losa',('#c2a98a','#b2977a','#7f6b55'),1,'stone')
    # Casa de Zen
    casa(s,0,-1.35,7.6,5.4,3.2,('#e9d9ba','#dccaa6','#b7a27e'),('#3f5f7d','#4d7091','#2b4259'),door='#2f5f86',shut='#3f6b8d',kind='hogar',label='Entrar',sign='CASA ZEN',gab=-1,seed=2)
    casa(s,-18.6,-1.9,6.4,5,3.1,('#b9c4b0','#a9b59f','#86917c'),('#5b4b4a','#6d5b58','#3d3232'),door='#a0523f',shut='#7a5240',label='Portal',gab=1,dx=-.1,seed=5)
    casa(s,10.9,-1.7,6.3,5.2,3.2,('#c98f73','#ba7f64','#e2cdb6'),('#5a5f66','#6b7078','#3c4046'),door='#33485a',shut='#efe7d8',label='Portal',gab=0,tex='brick',seed=3)
    casa(s,18.9,-1.5,5.8,5.4,3.3,('#d7c9d0','#c9b9c2','#a2919b'),('#7c4a55','#91586a','#563240'),door='#5d4a72',shut='#7a5f86',label='Portal',gab=1,up=False,seed=8)
    # Panaderia
    x,y=-10.2,-1.5; i=s.deco(6.4,4.8,x,y); br=xm('wh',('#cf9a72','#c08a63','#efe0c8'),1,'brick',wall=True); i.box(0,0,0,6.4,4.8,4.1,br,.01); s.gable_roof(x,y,6.4,4.0,4.1,1.15,('#99503c','#b2644a','#66342a')); f=2.4; fr='#6b3f2a'
    i.box(-1.0,f+.02,.25,3.7,.12,.6,xm('zoc',('#7c4a32','#6a3e2a'),2)); i.box(-1.0,f+.0,.85,3.5,.08,1.5,lit('#ffcf86',.05,3.6,'#5b6a70'),0); [i.box(-2.8+.9*j,f+.06,.85,.07,.08,1.5,xm('fr2',(fr,'#5a3422'),3)) for j in range(5)]; r=random.Random(4); [i.soft(-2.55+.31*j,f+.02,.9+.45*(j%3==1),.24,.05,.15,r.choice(['#d8924a','#c97a3a','#ecc27a']),.04) for j in range(11)]
    s.door(i,2.0,f,1.05,2.15,'#6b3f2a'); s.awning(i,-.55,f,2.75,5.0,'#b5473d'); i.box(0,f+.06,2.95,4.4,.1,.62,xm('rot',('#5a3626','#4a2b1e'),2),.02); s.text(i,0,f+.13,3.26,'PANADERÍA HORNO',.44,lit('#ffe3ae',.5,2.2,'#ffe9c4')); s.lantern(i,2.85,f,2.1); s.lantern(i,-3.0,f,2.6); s.block(x,y,6.4,4.8,5.7,'cafe','HORNO','Horno',x+2.0)
    s.planter(x-2.6,-.25,1.0,seed=3); q=s.item('sign',.6,.4,x+.6,-.05); [q.box(0,a*.12,0,.55,.04,.85,F.wood('#8a5a3c'),rx=a*.18) for a in(-1,1)]; q.box(0,.17,.12,.45,.01,.6,F.INK,0,rx=.18); F.round_table(s,x-1.2,.35,.38); F.chair(s,x-1.9,.3,90); F.chair(s,x-.5,.3,270)
    # Jardines
    path=[(-.75,-1.4,.75,.62),(-19.5,-1.9,-18.0,.62),(10.2,-1.7,11.6,.62),(18.2,-1.5,19.6,.62),(-14.2,-1.6,-6.4,.62)]
    for a in path: s.ground(*a,lo,.012)
    s.grass(-22.5,-8,22.5,.55,path,seed=4); s.grass(-22.5,5.95,22.5,8.1,(),seed=5,dens=130)
    for a,b in((-3.9,-1.0),(1.0,3.9)): s.fence(a,b,.5); 
    for a,b in((-22.4,-19.7),(-17.8,-14.6)): s.fence(a,b,.5,kind='wall',h=1.0)
    s.hedge(7.5,9.9,.5,.85); s.hedge(11.9,14.6,.5,.85,seed=3); s.fence(15.6,17.9,.5,col=('#8d6a4c','#7a5a40')); s.fence(19.9,22.3,.5,col=('#8d6a4c','#7a5a40'))
    for x,y,h,k,sd in((-5.6,-1.2,5.0,'cerezo',1),(5.8,-1.0,4.8,'verde',2),(-14.9,-3.6,5.6,'oscuro',4),(14.9,-2.4,5.4,'otono',3),(-22.0,-.6,4.4,'verde',5),(22.2,-.7,4.4,'olivo',6),(5.2,-5.2,5.6,'oscuro',7),(-6.0,-5.4,5.8,'verde',8)): s.tree(x,y,h,k,sd)
    for j,(x,y,k) in enumerate(((-2.9,-1.05,'seto'),(2.7,-1.05,'verde'),(-3.4,.1,'cerezo'),(3.2,.1,'seto'),(-21.2,-1.5,'seto'),(-16.3,-1.6,'verde'),(8.6,-1.4,'verde'),(13.3,-1.4,'seto'),(17.0,-1.2,'cerezo'),(20.9,-1.2,'seto'),(4.9,.25,'olivo'),(-4.7,.3,'seto'))): s.bush(x,y,.95,k,j)
    s.mailbox(4.55,.95); s.bike(8.6,1.05); s.bin(-6.2,.98); F.bench(s,-4.3,1.0,1.5); F.bench(s,6.2,1.02,1.5); [s.lamp(x,1.92) for x in(-15.4,-6.9,2.55,9.6,17.4)]; [s.pole(x,5.75) for x in(-19.5,-6.5,6.5,19.5)]
    for a in(-32.5,-19.5,-6.5,6.5,19.5): [s.wire(a+q*.6,a+13+q*.6,5.7,z) for z in(6.4,5.8) for q in(-1,1)]
    s.car(-13.0,3.0,'#5d8b8a'); s.car(15.0,3.0,'#c9a14e'); s.vend=F.vend(s,-14.35,.98)
    [s.tree(x,8.0,3.9,k,sd) for x,k,sd in((-16,'verde',11),(-3.2,'olivo',12),(11.5,'oscuro',13))]; s.hedge(-13,-8,7.6,.6,seed=8); s.hedge(1.5,6.5,7.6,.6,seed=9)
    q=s.item('ropa',2.6,.3,14.2,-4.6); [q.cyl(a*1.25,0,0,.04,1.9,F.ST) for a in(-1,1)]; q.box(0,0,1.82,2.5,.02,.02,WH if False else '#e9e4d8',0); [q.box(-.9+.45*j,.0,1.1+.1*(j%2),.36,.02,.7-.1*(j%2),F.fab(c),0) for j,c in enumerate(('#e8705a','#efe7da','#5f9ba5','#f0c65f','#efe7da'))]
    return s

# ===== edificios urbanos
def edif(s,x0,w,h,y=0,d=6,wall=('#a8634c','#955541','#c9b39a'),tex='brick',sign='',kind='casa',label=None,neon='#ffb25c',aw=None,fl=None,seed=0,trim='#d8ccb8',base='#3b4652',door=0,bal=False,shop=True,tank=False,interior='#ffcf86',big=False):
    x=x0+w/2; i=s.deco(w,d,x,y); i.n=1000; f=d/2; R=random.Random(seed*13+int(x0*7)); m=xm('ed'+wall[0]+tex,wall,1,tex,wall=True); tr=xm('tr'+trim,(trim,motor_dark(trim,.86)),2); bs=xm('bs'+base,(base,motor_dark(base,.85)),2); g0=3.5
    i.box(0,0,0,w,d,h,m,.01); i.box(0,-.1,h,w-.3,d-.4,.05,xm('grava',('#77736d','#8a857d'),5)); [i.box(q*(w/2-.1),-.1,h,.2,d-.6,.45,tr) for q in(-1,1)]; i.box(0,f-.1,h,w,.2,.5,tr); i.box(0,f+.06,h-.12,w+.2,.3,.26,tr,.03); i.box(0,-f+.1,h,w,.2,.45,tr)
    if tank: i.cyl(-w*.22,-.6,h+.9,.8,1.5,xm('tank',('#7d5a42','#64462f'),1,'board',wall=True),n=20); i.cyl(-w*.22,-.6,h+2.4,.95,.6,xm('tk',('#4a4440','#5a534d'),2),.1,n=20); [i.box(-w*.22+a*.5,-.6+b*.4,h,.08,.08,.95,F.INK) for a in(-1,1) for b in(-1,1)]
    else: i.box(w*.2,-.8,h,1.4,1.1,.8,xm('cl',('#9aa0a2','#868d90'),2)); i.cyl(w*.2,-.25,h+.4,.3,.02,F.INK,ax='y')
    i.cyl(-w*.38,-1,h,.02,2.2,F.INK); 
    n=max(2,round((w-.5)/1.55)); fh=3.0; z=g0+.55; j0=0
    while z+1.7<h:
        for j in range(n):
            u=-w/2+(j+.5)*w/n; s.win(i,u,f,z,min(1.05,w/n*.66),1.45,None,trim,None,False,seed+j0,2,True)
            if bal and j%2==j0%2: i.box(u,f+.4,z-.16,1.5,.8,.1,tr); [i.box(u-.72+.16*q,f+.78,z-.06,.025,.025,.75,F.INK,0) for q in range(10)]; i.box(u,f+.78,z+.68,1.5,.05,.05,F.INK); [i.ball(u+R.uniform(-.5,.5),f+.6,z+.1,.13,xm('leaf',LEAF['verde'],kind='leaf'),lvl=2,rough=.3) for _ in range(3)] if R.random()<.6 else None
            elif j0 and R.random()<.2: s.ac(i,u,f,z-.62)
        i.box(0,f+.03,z-.42,w,.08,.12,tr); z+=fh; j0+=1
    # planta calle
    dw=1.15; du=door*w; [i.box((p+q)/2,f+.03,0,q-p,.1,.5,bs) for p,q in((-w/2-.01,du-dw/2-.1),(du+dw/2+.1,w/2+.01)) if q-p>.1]; i.box(0,f+.05,g0-.35,w+.06,.16,.4,bs)
    if shop:
        e=lit(interior,.06,4.2,'#5a6f7c'); a=-w/2+.3; b=w/2-.3
        for (p,q) in((a,du-dw/2-.15),(du+dw/2+.15,b)):
            if q-p<.6: continue
            c=(p+q)/2; i.box(c,f+.02,.5,q-p,.05,g0-1.0,e,0); k=max(1,round((q-p)/1.3)); [i.box(p+(q-p)*t/k,f+.06,.5,.07,.08,g0-1.0,bs) for t in range(k+1)]; i.box(c,f+.06,2.45,q-p,.07,.06,bs); i.box(c,f+.06,.5,q-p,.14,.08,bs)
            for t in range(int((q-p)/.34)): hh=R.uniform(.2,.62); i.box(p+.22+t*.34,f+.05,.6,.24,.02,hh,mat(R.choice(F.BOOKS)),0)
        s.door(i,du,f+.05,dw,2.3,base,step=False,fr=motor_dark(trim,.9)); s.lantern(i,du+.8,f+.05,2.55,30)
        if aw: s.awning(i,0,f+.05,2.75,w-.5,aw,d=.95)
        if sign:
            i.box(0,f+.12,g0-.28,min(w-.3,max(2.2,len(sign)*.42+.8)),.14,.72,xm('rot2',('#262733','#30323f'),3),.02); s.text(i,0,f+.21,g0+.08,sign,.62,lit(neon,.55,5,neon)); s.glow(i,0,f+1.0,g0+.1,34,neon)
    else:
        s.door(i,du,f+.05,dw,2.3,'#4a3a36',step=True); [s.win(i,u,f,1.0,1.1,1.5,None,trim,None,False,seed+3,2) for u in ((-w*.3,w*.3) if abs(door)<.1 else (-door*w*.8,))]; s.lantern(i,du+.8,f+.05,2.4)
    s.block(x,y,w,d,h,kind,sign,label,x+du); return i
def torre(s,x0,w,sign,floors,c=('#6f8796','#5f7786','#4a5f6d'),gl='#ffd694',seed=0):
    x=x0+w/2; d=5; h=13; i=s.deco(w,d,x,-3); f=2.5; m=xm('tw'+c[0],c,2); i.box(0,0,0,w,d,h,m,.01); R=random.Random(seed); n=round(w/.95)
    for a in range(5):
        z=4.4+a*1.75; i.box(0,f+.02,z-.35,w,.12,.28,xm('tb',('#c9ced0','#b5bbbe'),2))
        for j in range(n): u=-w/2+(j+.5)*w/n; i.box(u,f+.01,z,w/n-.12,.04,1.3,lit(R.choice([gl,'#cfe6ff',WARM]),0,R.choice([.2,2.2,2.6,3]),'#4e7086'),0)
    [i.box(-w/2+w*j/n,f+.06,3.9,.07,.12,h-3.9,xm('tb',('#c9ced0','#b5bbbe'),2)) for j in range(n+1)]
    i.box(0,f+.4,3.3,w+.6,1.3,.35,xm('mq',('#2b333d','#38424e'),2),.03); i.box(0,f+.02,.1,w-.6,.05,3.1,lit('#ffe2ae',.08,3.6,'#6f8c9b'),0); [i.box(-w/2+.3+(w-.6)*j/5,f+.06,0,.1,.1,3.3,xm('mq',('#2b333d','#38424e'),2)) for j in range(6)]; [i.box(q*.55,f+.09,.05,1.0,.04,2.4,lit('#fff0cf',.1,4.5,'#87a5b3'),0) for q in(-1,1)]; [i.cyl(q*(w/2-.1),f+.9,0,.14,3.3,xm('tb',('#c9ced0','#b5bbbe'),2)) for q in(-1,1)]
    s.text(i,0,f+1.09,3.48,sign,.5,lit('#ffe3ae',.8,5,'#ffe9c4')); s.glow(i,0,f+1.5,2.9,80); s.block(x,-3,w,d,22,'tower',sign,'Entrar',x); s.blocks[-1]['floors']=floors; s.planter(x-w*.32,-1.6,1.2,seed=seed); s.planter(x+w*.32,-1.6,1.2,seed=seed+1)
def sombrilla(s,x,y,c1='#d2554a',c2='#f6ecd8'):
    i=s.item('sol',.3,.26,x,y); i.cyl(0,0,0,.03,2.2,'#e9dfcb'); X,Y=i.at(0,0)
    for j in range(8):
        a,b=j*math.pi/4,(j+1)*math.pi/4; me=bpy.data.meshes.new('u'); me.from_pydata([(0,0,.55),(1.25*math.cos(a),1.25*math.sin(a),0),(1.25*math.cos(b),1.25*math.sin(b),0),(1.25*math.cos(a),1.25*math.sin(a),-.14),(1.25*math.cos(b),1.25*math.sin(b),-.14)],[],[(0,1,2),(1,3,4,2)]); s.ob(me,X,Y,1.75,m=F.fab(c1 if j%2 else c2),n=i.n)
    return i
def tumbona(s,x,y,c='#3f8f95'): i=s.item('bench',.8,1.7,x,y,0,'Sentarse'); [i.box(a*.32,b*.7,0,.06,.06,.3,F.wood(F.W1)) for a in(-1,1) for b in(-1,1)]; [i.box(0,-.05+.1*j,.3,.72,.085,.04,F.fab(c if j%2 else '#f6ecd8')) for j in range(9)]; [i.box(0,-.15-.07*j,.33+.075*j,.72,.05,.09,F.fab(c if j%2 else '#f6ecd8'),rx=.5) for j in range(8)]; return i
def puesto(s,x,y,name,c,label): 
    i=s.item('stand',2.6,1.1,x,y,0,label); i.box(0,.05,0,2.5,1.0,.95,xm('pz',('#8a5a3c','#734a31','#4f3221'),.8,'board',wall=True)); i.box(0,.05,.95,2.6,1.1,.06,xm('pz2',('#c39a66','#b0885a'),3)); [i.box(a*1.22,b*.45,0,.08,.08,2.6,F.wood(F.W2)) for a in(-1,1) for b in(-1,1)]; s.awning(i,0,.1,2.75,2.9,c,d=.9); i.box(0,-.45,.95,2.5,.06,1.6,xm('pz',('#8a5a3c','#734a31','#4f3221'),.8,'board',wall=True)); r=random.Random(3); [i.cyl(-1.0+.25*j,.1,1.01,.09,.12,(r.choice(['#e8dcc4','#5f9ba5','#d7705a']),'gloss')) for j in range(9)]; i.box(0,.62,.3,1.6,.02,.5,F.fab(c)); s.text(i,0,.65,.55,name,.42,'#fff6e4'); [i.ball(q,.55,2.0,.13,lit('#ff9d5c',.4,9,'#e8705a')) for q in(-1.0,1.0)]; s.glow(i,0,.9,1.9,48,'#ffb060'); return i
def fuente(s,x,y,r=1.25,label='Fuente'):
    i=s.item('fuente',2*r,2*r*.9,x,y,0,label); st=xm('ft',('#b9b2a4','#a39b8c','#8b8374'),2); i.cyl(0,0,0,r,.42,st,n=32,b=.03); i.cyl(0,0,.36,r-.16,.08,lit('#69c6d8',0,.1,'#4f9fb2',.05),n=32); i.cyl(0,0,.3,.16,.9,st,.12); i.cyl(0,0,1.15,.3,.16,st,.62,n=24); i.cyl(0,0,1.31,.56,.02,lit('#69c6d8',0,.1,'#4f9fb2',.05),n=24); i.cyl(0,0,1.3,.08,.45,st,.05); return i
def campo(s,x,y0,y1,hw,c,l='#eee6d4'):
    s.ground(x-hw,y0,x+hw,y1,c,.006); W=xm('ln',(l,motor_dark(l,.85)),6); t=.07
    for a in((x-hw+.3,y0+.3,x+hw-.3,y0+.3+t),(x-hw+.3,y1-.3-t,x+hw-.3,y1-.3),(x-hw+.3,y0+.3,x-hw+.3+t,y1-.3),(x+hw-.3-t,y0+.3,x+hw-.3,y1-.3),(x-hw+.3,(y0+y1)/2,x+hw-.3,(y0+y1)/2+t)): s.ground(*a,W,.012)
    return W
def cartel(s,x,y,t1,to=None,label='Ir'): i=s.item('panel',1.9,.24,x,y,0,label,**(dict(to=to) if to else {})); [i.box(q*.8,0,0,.1,.1,2.1,F.wood(F.W2)) for q in(-1,1)]; i.box(0,.02,.95,1.7,.08,1.05,F.wood(F.W1)); i.box(0,.07,1.02,1.5,.02,.9,xm('pn',('#2f5b4c','#3a6a5a'),2),0); s.text(i,0,.09,1.68,t1,.34,'#fff0cf'); s.text(i,0,.09,1.3,'>  >  >',.24,'#ffc857'); i.box(0,0,2.1,2.0,.4,.08,F.wood(F.W2)); return i
@zona
def parque():
    s=Zone(-21.5,21.5,-11.5,8.2,4.8); s.ground(-22,-12,22,9,xm('cesped',('#4f7a3f','#5f8b47','#7ba055'),1)); L=xm('camino',('#c9b08c','#b99e7a','#8f7859'),1,'slab2'); B=xm('bordillo',('#a79a86','#93866f'),3)
    P=[(-2.2,-11.5,2.2,8.2),(-21.5,.4,21.5,3.2),(-15.0,-6.6,15.6,-4.4),(-15,-6.6,-12.4,.4),(12.6,-6.6,15.4,.4)]
    for a,b,c,d in P: s.ground(a-.12,b,c+.12,d,B,.006); 
    for a,b,c,d in P: s.ground(a,b+.0,c,d,L,.014)
    s.poly_ground([(2.9*math.cos(a*.1963),-2.75+2.3*math.sin(a*.1963)) for a in range(32)],L,.02); fuente(s,0,-1.75,1.35)
    pond=[(7.4+3.6*math.cos(a*.196)*(1+.08*math.sin(a*.9)),-8.9+1.75*math.sin(a*.196)*(1+.08*math.cos(a*1.3))) for a in range(32)]; s.poly_ground([(7.4+(x-7.4)*1.09,-8.9+(y+8.9)*1.13) for x,y in pond],xm('orilla',('#a08a66','#8d7857'),2),.016); s.poly_ground(pond,xm('agua',('#3d7f8c','#5a9fa6','#8cc4c0'),1.3,rough=.12),.024); r=random.Random(2)
    [s.deco(.3,.3,7.4+r.uniform(-2.4,2.4),-8.9+r.uniform(-.8,.8)).cyl(0,0,.026,r.uniform(.12,.24),.012,'#5f8f46',n=12) for _ in range(14)]; i=s.item('agua',7.0,3.3,7.4,-7.25,solid=True); i.box(-3.2,1.2,0,.4,.3,.24,xm('roca',('#8f8a80','#a39d92'),3),.08); i.box(2.9,1.3,0,.5,.34,.3,xm('roca',('#8f8a80','#a39d92'),3),.1); [s.bush(7.4+a,-7.2+b,.7,'olivo',j) for j,(a,b) in enumerate(((-3.9,-.6),(3.9,-.4),(-1.5,-3.7),(2.2,-3.7)))]
    s.grass(-21.5,-11.4,21.5,8.2,P+[(3.4,-11,11.4,-6.9)],dens=78,seed=9,flowers=.02)
    edif(s,-16.0,4.9,4.3,-7.1,4,('#5d8578','#4f7568','#3c5a50'),'siding','TÉ VERDE','cafe','Entrar','#c8f0b0',aw='#4d7f5a',trim='#efe4cc',base='#3f5a4c',seed=3); edif(s,11.75,4.5,4.6,-6.5,4,('#a5584c','#924b40','#c9b39a'),'brick','CLUB','club','Club','#ff9db5',trim='#efe4cc',seed=6)
    # juegos
    i=s.item('columpio',3.4,1.2,-7.6,-7.9); c=('#c9584a','gloss'); [(i.box(a*1.6,b*.45,0,.09,.09,2.2,c,rx=-b*.2)) for a in(-1,1) for b in(-1,1)]; i.box(0,0,2.14,3.4,.1,.1,c); [(i.box(u+q*.2,0,.5,.015,.015,1.65,F.INK,0),i.box(u,0,.46,.46,.2,.04,F.INK)) for u in(-.75,.75) for q in(-1,1)]
    i=s.item('tobogan',2.6,1.0,-4.6,-7.7); [i.box(-.9+a*.35,b*.35,0,.08,.08,2.2,('#3f7d9a','gloss')) for a in(-1,1) for b in(-1,1)]; i.box(-.9,0,1.3,.8,.8,.06,'#f0c65f'); o=i.box(.35,0,.72,2.0,.6,.05,('#f0c65f','gloss')); o.rotation_euler[1]=.68; [i.box(-1.28,0,.2+.25*j,.05,.6,.05,'#e8705a') for j in range(5)]; s.poly_ground([(-6.2+3.3*math.cos(a*.2618),-7.9+1.35*math.sin(a*.2618)) for a in range(24)],xm('arenero',('#d9bd8c','#c9aa78'),3),.02)
    for x in(-8.6,8.2): F.table(s,x,.2,1.7,.8,F.W1,'Merendar'); F.bench(s,x,.75,1.6,180); F.bench(s,x,-.75,1.6)
    puesto(s,-13.6,-.15,'TÉ','#4d7f5a','Té')['k'] if False else puesto(s,-17.6,0,'TÉ','#4d7f5a','Té'); s.items[-1]['k']='tea'; F.camera(s,16.8,-.1,'Foto'); cartel(s,-19.8,-.1,'CIUDAD','centro','Camino a la ciudad')
    for x,y in((-10.4,-3.9),(9.0,-3.9),(-4.0,3.85),(4.4,3.85)): F.bench(s,x,y,1.7,180 if y>3 else 0)
    for j,(x,y,h,k) in enumerate(((-19.6,-9.0,6,'oscuro'),(-17.9,-3.2,5,'cerezo'),(-10.6,-8.6,5.6,'verde'),(-2.9,-9.8,5.6,'cerezo'),(3.0,-6.9,4.8,'cerezo'),(12.0,-10.2,6,'oscuro'),(18.6,-8.6,5.8,'otono'),(18.6,-2.6,4.9,'cerezo'),(-5.2,-2.6,4.6,'cerezo'),(5.6,-2.4,4.8,'verde'),(-10.9,-1.6,4.7,'otono'),(10.9,-1.9,4.6,'olivo'),(-20.4,-5.6,5,'verde'),(20.7,-5.4,5.2,'oscuro'),(-15.4,6.3,4.2,'cerezo'),(-7.0,6.9,4.2,'verde'),(6.8,6.6,4.0,'cerezo'),(14.5,6.8,4.3,'olivo'))): s.tree(x,y,h,k,j)
    [s.lamp(x,y) for x,y in((-2.75,.25),(2.75,.25),(-12,.25),(12.1,.25),(-2.75,-7.4),(2.75,-4.2),(19.4,.25))]; [s.planter(x,y,1.3,k,j) for j,(x,y,k) in enumerate(((-3.0,-4.0,'seto'),(3.4,-3.7,'verde'),(-3.4,-1.0,'verde'),(3.6,-1.0,'seto')))]; s.bin(-6.6,.25); s.bin(6.2,.25); s.hedge(-20.8,-16.6,4.2,.6); s.hedge(16.4,21,4.2,.6,seed=4); s.hedge(-12.3,-6.0,4.4,.55,seed=5); s.hedge(6.4,12.4,4.4,.55,seed=6); return s
@zona
def instituto():
    s=Zone(-42,42,-11.5,8.2,6.2); s.ground(-43,-12,43,9,xm('cesped',('#4f7a3f','#5f8b47','#7ba055'),1)); L=xm('patio',('#c4b7a0','#b5a78f','#8d8069'),1,'slab'); P=[(-42,.6,42,3.4),(-19,-7.6,19,-4.4),(-3.4,-6,3.4,.7),(-42,-10.6,-20,-8.6),(20.5,-10.8,42,-9.0),(-21.5,-10,-19.2,.7),(19.2,-10,21.4,.7)]
    for a in P: s.ground(*a,L,.012)
    ro=xm('lad',('#a4604c','#955442','#c4b09a'),1,'brick',wall=True); st=xm('sz2',('#cfc5b2','#bdb29d'),2); tr='#efe6d4'
    def ala(x0,w,y,h,doors,cols=None):
        x=x0+w/2; i=s.deco(w,5,x,y); f=2.5; i.box(0,0,0,w,5,h,ro,.01); i.box(0,f+.04,0,w+.05,.14,.7,st); i.box(0,f+.08,h-.3,w+.3,.4,.34,st,.03); i.box(0,-.1,h,w-.4,4.6,.05,xm('grava',('#77736d','#8a857d'),5)); i.box(0,f+.04,3.35,w,.12,.22,st); n=2*round(w/3.5)
        for fl in range(int((h-.6)//3.1)):
            for j in range(n):
                u=-w/2+(j+.5)*w/n
                if fl==0 and any(abs(x+u-q[0])<1.35 for q in doors): continue
                s.win(i,u,f,1.05+3.15*fl,1.2,1.7,None,tr,None,False,j+fl,2)
        [i.box(-w/2+w*j/round(w/3.5),f+.05,.7,.34,.14,h-1.0,ro) for j in range(round(w/3.5)+1)]
        for (dx,kind,sign,label) in doors:
            u=dx-x; big=kind=='hall'; ww=2.6 if big else 1.3
            i.box(u,f+.12,0,ww+1.0,.36,3.0,st,.03)
            if big: [s.door(i,u+q*.66,f+.3,1.2,2.4,'#3f6b78',step=False) for q in(-1,1)]; i.box(u,f+.9,.0,5.0,1.7,.16,st); i.box(u,f+.75,.16,4.2,1.2,.14,st); [i.cyl(u+q*1.95,f+1.0,.16,.2,3.1,st,.17) for q in(-1,1)]; i.box(u,f+.7,3.25,4.9,1.5,.3,st,.03)
            else: s.door(i,u,f+.3,1.2,2.3,'#3f6b78')
            i.box(u,f+.34,3.02 if not big else 3.62,max(2.4,len(sign)*.42+.5),.1,.62,xm('rot3',('#2d4a58','#26404d'),2)); s.text(i,u,f+.41,3.34 if not big else 3.94,sign,.5,lit('#ffe9c4',.8,3,'#ffe9c4')); s.lantern(i,u+ww/2+.75,f+.1,2.4); s.block(dx,y,3.2,5,h,kind,sign,label,dx)
        s.block(x,y,w,5,h,'muro'); return i
    ala(-18.2,12.0,-7.3,6.9,[(-14.8,'biblioteca','BIBLIOTECA','Biblioteca'),(-8.9,'comedor','COMEDOR','Comedor')]); ala(6.2,12.0,-7.3,6.9,[(8.9,'emisora','RADIO','Radio'),(14.8,'club','MÚSICA','Club')]); i=ala(-6.2,12.4,-5.4,10.1,[(0,'hall','INSTITUTO RIBERA','Vestíbulo')]); s.gablet(0,-5.4,5.2,9.9,1.5,ro,('#5a5f66','#6b7078','#3c4046'),False); i.cyl(0,2.6,9.15,.72,.12,F.INK,ax='y',n=32); i.cyl(0,2.68,9.15,.62,.1,lit('#fff2cf',.35,3,'#f4ecd8'),ax='y',n=32); i.box(0,2.86,9.15,.06,.03,.42,F.INK,0); i.box(.14,2.86,9.12,.3,.03,.06,F.INK,0)
    edif(s,-41.6,7.6,4.6,-8.8,4,('#7f9aa0','#708b91','#566d73'),'siding','PATIO','cafe','Entrar','#bff0ff',aw='#3f7d9a',trim='#efe6d4',seed=2); edif(s,36.6,5.2,4.8,-9.0,4,('#c9a56b','#b8945c','#94733f'),'siding','KIOSCO','cafe','Entrar','#ffd694',aw='#c9694f',trim='#efe6d4',seed=4)
    # gimnasio
    x=28.4; i=s.deco(9.4,4,x,-9.1); i.box(0,0,0,9.4,4,5.2,xm('gm',('#b8b3a6','#a7a193','#8d877a'),1,'siding',wall=True)); i.box(0,2.05,0,9.4,.12,1.1,ro); 
    for j in range(11): a=j*math.pi/10; i.box(-math.cos(a)*4.55,.1,5.1+math.sin(a)*1.3,1.5,4.3,.12,xm('ch2',('#5d7a86','#6d8a96'),3),.02).rotation_euler[1]=-(math.pi/2-a)*.55
    [i.box(-3.3+1.32*j,2.02,3.5,1.15,.05,1.0,lit('#fff0cf',0,2.6,'#5d7d90'),0) for j in range(6)]; s.door(i,0,2.1,1.9,2.4,'#3f6b78'); i.box(0,2.14,2.75,4.2,.1,.66,xm('rot3',('#2d4a58','#26404d'),2)); s.text(i,0,2.21,3.08,'GIMNASIO',.52,lit('#ffe9c4',.8,3,'#ffe9c4')); s.lantern(i,1.6,2.1,2.4); s.block(x,-9.1,9.4,4,7,'gym','GIMNASIO','Gimnasio',x)
    c=-29.4; W=campo(s,c,-8.3,.2,7.2,xm('pista',('#3f6f8c','#4a7b98','#5f8ba5'),2)); s.ground(c-1.9,-8,c+1.9,-5.4,xm('zona',('#b8563f','#c5654d'),2),.014); [s.ground(c+a,-8,c+a+.07,-5.4,W,.018) for a in(-1.9,1.83)]; s.ground(c-1.9,-5.47,c+1.9,-5.4,W,.018)
    i=s.item('hoop',.5,.4,c,-7.8,0,'Lanzar'); i.cyl(0,-.1,0,.09,3.0,F.ST); i.box(0,.05,2.6,1.8,.05,1.1,('#f3efe4','gloss')); i.box(0,.08,2.78,.6,.01,.44,'#d2553f',0); i.box(0,.086,2.83,.5,.01,.34,'#f3efe4',0); [i.box(math.cos(q*.314)*.23,.36+math.sin(q*.314)*.23,2.7,.08,.03,.03,'#e8602f',0,rz=-q*18-90) for q in range(20)]
    c=29.4; W=campo(s,c,-8.3,.2,7.6,xm('futbol',('#3f7f47','#4b8c50','#5f9f5c'),1.4)); [s.ground(c+a,-8,c+b,d,W,.012) for a,b,d in((-2.9,-2.83,-5.6),(2.83,2.9,-5.6))]; s.ground(c-2.9,-5.6,c+2.9,-5.53,W,.012); i=s.item('goal',3.4,.9,c,-7.4,0,'Penalti'); [i.cyl(q*1.65,.3,0,.055,2.1,'#f3efe4') for q in(-1,1)]; i.box(0,.3,2.06,3.4,.1,.1,'#f3efe4'); [i.box(-1.6+.2*j,-.1,0,.012,.012,2.0,'#d9d4c8',0) for j in range(17)]; [i.box(0,-.1,.2*j,3.3,.012,.012,'#d9d4c8',0) for j in range(11)]
    for c in(-29.4,29.4):
        for y in(-6.4,-3.0): F.bleacher(s,c-(8.6 if c<0 else -8.8),y,2.6,90 if c<0 else 270)
        s.fence(c-7.2,c+7.2,-8.45,1.1,kind='rail')
    s.grass(-42,-11.4,42,8.2,P+[(-37,-8.6,-22,.3),(21.6,-8.6,37.2,.3)],dens=62,seed=3); [s.lamp(x,.5,'alta') for x in(-38,-20.4,-11.5,-4.2,4.2,11.5,20.3,38)]
    for j,(x,y,h,k) in enumerate(((-20.2,-2.6,5.2,'oscuro'),(-16.5,-2.2,4.8,'cerezo'),(-10.0,-1.9,4.9,'verde'),(-5.6,-2.0,4.7,'cerezo'),(5.6,-2.0,4.7,'cerezo'),(10.0,-1.9,4.9,'otono'),(16.5,-2.2,4.8,'cerezo'),(20.2,-2.6,5.2,'oscuro'),(-40.5,-3.0,5.0,'verde'),(40.4,-3.2,5.2,'otono'),(-34,6.7,4.2,'verde'),(-24,6.8,4.0,'cerezo'),(-13,6.6,4.2,'olivo'),(12.5,6.7,4.2,'cerezo'),(23,6.8,4.3,'verde'),(35,6.6,4.2,'oscuro'))): s.tree(x,y,h,k,j)
    s.hedge(-18,-12.4,-3.7,.6); s.hedge(-7.4,-3.6,-1.1,.6,seed=2); s.hedge(3.6,7.4,-1.1,.6,seed=3); s.hedge(12.4,18,-3.7,.6,seed=4); [s.hedge(a,a+7,4.5,.55,seed=j) for j,a in enumerate((-36,-22,-9.5,2.5,15,29))]; fuente(s,-12.2,-2.0,1.0); puesto(s,12.4,-.35,'BOCATAS','#c9694f','Merienda')
    for x in(-34.0,-15.2,-9.0,9.6,15.6,34.4): F.bench(s,x,.95,1.6)
    i=s.item('mastil',.5,.4,-2.9,.4); i.cyl(0,0,0,.05,6.4,F.ST); i.box(.62,0,5.3,1.2,.02,.8,F.fab('#3f8f95'),0); i=s.item('aparcabicis',2.4,.5,17.6,.45); [i.box(-1.1+.44*j,0,0,.04,.4,.6,F.ST) for j in range(6)]; s.bike(16.9,.1,'#b5473d'); s.bike(18.2,.15,'#c9a14e'); [s.planter(q*2.95,-3.3,1.2,seed=3+q) for q in(-1,1)]; s.bin(7.6,.5); s.bin(-7.4,.5); return s
@zona
def playa():
    s=Zone(-53,53,-15,8.4,4.6); sh=lambda x:(-300+40*math.sin(x*40*.012)+14*math.sin(x*40*.031))/40; X=np.arange(-54,54.1,.5); arena=xm('arena',('#d9b783','#e4c593','#efd6a8'),.9); s.ground(-54,-15,54,9,arena)
    def strip(off,m,z): s.poly_ground([(-54,-16)]+[(54,-16)]+[(x,sh(x)+off) for x in X[::-1]],m,z)
    strip(1.1,xm('mojada',('#b08d62','#bd9a6d'),1.2,rough=.35),.004); strip(.12,xm('espuma',('#dfeee9','#ffffff','#c4e2df'),3,rough=.3),.008); strip(-.22,xm('mar1',('#5fb3b3','#78c4bf','#a5dcd2'),1.6,rough=.15),.012); strip(-1.5,xm('espuma2',('#4fa3aa','#cdeae6','#5fb3b3'),2.2,rough=.2),.016); strip(-1.75,xm('mar2',('#3f8f9f','#4d9fab','#6bb7bb'),1.3,rough=.12),.02); strip(-3.8,xm('mar3',('#2f7389','#3a8296','#559caa'),1.0,rough=.1),.024)
    rc=lambda y:(1440+38*math.sin((y*40+295)*.007))/40; ys=np.arange(-7.4,9.5,.4); [s.poly_ground([(rc(y)-w,y) for y in ys]+[(rc(y)+w,y) for y in ys[::-1]],m,z) for w,m,z in((3.0,xm('mojada',('#b08d62','#bd9a6d'),1.2,rough=.35),.026),(2.6,xm('mar1',('#5fb3b3','#78c4bf','#a5dcd2'),1.6,rough=.15),.03),(1.9,xm('mar2',('#3f8f9f','#4d9fab','#6bb7bb'),1.3,rough=.12),.034))]
    tb=xm('tablas',('#a87c56','#98704d','#5f432e'),1,'plank'); c0=rc(4); [s.ground(a,3.1,b,7.3,tb,0,.12) for a,b in((-53,c0-2.9),(c0+2.9,53))]; i=s.deco(7.4,2.5,c0,5.2); i.box(0,0,.1,7.4,2.5,.12,tb); [s.fence(c0-3.6,c0+3.6,y,.95,col=('#8d6a4c','#7a5a40'),kind='rail') for y in(2.75,5.35)]
    r=random.Random(5); [s.deco(.3,.3,r.uniform(-52,52),r.uniform(-5.5,2.8)).ball(0,0,.0,r.uniform(.03,.07),r.choice(['#e9dcc4','#c9b08c','#b59a76']),1.4,1,.5,1) for _ in range(260)]
    for x,y in((-31.5,-1.4),(-44,-1.0),(28,-1.3),(48.5,-1.6),(-12,1.9),(8,2.1)): s.grass(x-1.6,y-.6,x+1.6,y+.6,(),60,int(x)+90,flowers=0)
    edif(s,-33,5,4.4,-4.4,4,('#6fb0ae','#62a19f','#4b8482'),'siding','HELADOS','cafe','Entrar','#ffd0dc',aw='#d987a2',trim='#fff6e4',seed=2); edif(s,-51.6,5,4.4,-.2,4,('#d9b27c','#c9a26c','#a27e4c'),'siding','PASEO','cafe','Entrar','#ffd694',aw='#3f7d9a',trim='#fff6e4',seed=5); edif(s,44.6,5.2,4.6,-2.0,4,('#c9786a','#b9695c','#925044'),'siding','MIRADOR','cafe','Entrar','#ffe3ae',aw='#c9694f',trim='#fff6e4',seed=7)
    # faro sobre rocas
    x,y=24.7,-6.1; rk=xm('roca',('#6f6a64','#857f77','#a39c91'),1.4); q=random.Random(8); d=s.deco(8,4,x,y+1.4); [d.ball(q.uniform(-4.2,4.2),q.uniform(-2.4,.5),q.uniform(-.2,.2),q.uniform(.5,1.1),rk,1.2,1,.75,2,.35) for _ in range(26)]
    i=s.deco(3.2,3.2,x,y); i.n=1000; n=5
    for j in range(n): z=j*1.35; i.cyl(0,0,z+.4,1.5-.13*j,1.35,xm('fa'+str(j%2),(('#efe6d6','#ddd2bd') if j%2 else ('#b9453b','#a63a32')),2),1.5-.13*(j+1),n=36,b=0)
    i.cyl(0,0,0,1.75,.45,xm('sz2',('#cfc5b2','#bdb29d'),2),n=36); i.cyl(0,0,7.1,1.25,.16,F.INK,n=30); [i.cyl(1.15*math.cos(a*.42),1.15*math.sin(a*.42),7.26,.02,.6,F.INK,n=6) for a in range(15)]; i.cyl(0,0,7.25,.62,1.0,lit('#ffe9a8',.8,14,'#fff2cf'),n=24); i.cyl(0,0,8.25,.85,.75,'#8e3b34',.05,n=24); s.door(i,0,1.55,.95,1.95,'#5a3a2c',glass=False); s.win(i,0,1.3,3.6,.5,.7,True,sill=False); s.glow(i,0,2.4,7.6,220,'#ffe09a',.3); s.block(x,y,3.4,3.2,8,'faro','FARO','Faro',x)
    # pantalan de pesca
    i=s.deco(1.7,4.4,13.8,-6.2); i.box(0,0,.2,1.7,4.4,.1,tb); [i.cyl(a*.8,-1.9+1.25*j,-.2,.08,.95,F.wood(F.W2)) for a in(-1,1) for j in range(4)]; i=s.item('rod',.7,.3,13.8,-6.35,0,'Pescar'); i.cyl(.3,0,.3,.03,.5,F.ST); o=i.cyl(.3,0,.6,.018,2.4,F.wood(F.W2),.006); o.rotation_euler[0]=-.7; i.box(-.2,0,.3,.36,.26,.26,('#3f7d9a','gloss'),.03)
    i=s.item('net',4.6,.2,-15.5,-1.6,0,'Sacar'); [i.cyl(q*2.25,0,0,.05,2.3,F.wood(F.W1)) for q in(-1,1)]; [i.box(-2.2+.2*j,0,1.35,.012,.012,.9,'#efe6d6',0) for j in range(23)]; [i.box(0,0,1.35+.15*j,4.5,.014,.014 if 0<j<6 else .05,'#efe6d6',0) for j in range(7)]
    i=s.item('socorrista',1.9,1.6,-3.6,-3.6); w=xm('scw',('#f3ead8','#e2d6bf'),2); [i.box(a*.8,b*.65,0,.12,.12,1.7,F.wood(F.W1)) for a in(-1,1) for b in(-1,1)]; i.box(0,0,1.65,2.0,1.7,.1,w); i.box(0,-.1,1.75,1.7,1.3,1.35,('#c9584a','siding')if False else xm('scr',('#c9584a','#b84d40','#8f382e'),1,'siding',wall=True)); i.box(0,.56,2.2,1.1,.04,.7,lit(WARM,0,2,'#4e7086'),0); i.box(0,0,3.1,2.2,1.9,.1,w); s.text(i,0,.6,1.95,'SOCORRO',.24,'#fff6e4'); [i.box(.0,.95+.09*j,1.45-.3*j,.7,.06,.05,F.wood(F.W1)) for j in range(5)]
    for x,c in((-20,'#d2554a'),(-5.6,'#3f7d9a'),(17.4,'#e0a04e'),(-46.2,'#d987a2'),(-37.6,'#3f8f95'),(43,'#d2554a'),(50.8,'#3f7d9a')): sombrilla(s,x,-.9,c); tumbona(s,x+.95,-.2,c); s.deco(.9,1.8,x-1.4,.4).box(0,0,.01,.85,1.7,.02,F.fab(c)); s.deco(.9,.3,x-1.4,-1.0).soft(0,0,.02,.6,.26,.12,F.fab('#f6ecd8'),.05)
    for j,(x,y) in enumerate(((-23.8,-2.4),(-22.3,-4.0),(-8.9,-1.8),(8.4,-2.8),(19.6,-2.4),(28.8,-3.0),(-49,-3.0),(-42.4,-2.2),(-35.6,-2.8),(31.4,1.8),(41.8,-3.4),(51.4,-2.6),(3.0,1.6))): s.palm(x,y,4.3+.35*(j%3),j)
    [s.planter(x,7.15,1.6,'olivo',j) for j,x in enumerate((-49,-39,-29,-19,-9,1,11,21,30,42,50))]; puesto(s,-21.5,4.2,'ZUMOS','#e0a04e','Merienda'); puesto(s,18.6,4.2,'HELADO','#d987a2','Merienda'); F.camera(s,48,1.6,'Foto'); cartel(s,-50.0,2.6,'CIUDAD','centro','Paseo a la ciudad'); [s.lamp(x,2.98) for x in(-47,-40,-30,-19,-9,1.2,11,21.5,31,42,49)]; [F.bench(s,x,2.95,1.6) for x in(-44,-34.6,-25,-14,5.6,15.8,26,45.5)]
    i=s.item('tablas',1.9,.4,-26.4,-3.9); [i.soft(-.7+.35*j,0,.05,.3,.07,2.0,(c,'gloss'),.03) for j,c in enumerate(('#e8705a','#f0c65f','#5f9ba5','#efe7da','#d987a2'))]; i.box(0,.05,.9,1.9,.06,.08,F.wood(F.W2))
    i=s.item('barca',3.0,1.1,30.4,-4.9); [i.soft(0,b*.42,.12,2.7-.3*abs(b),.14,.5,xm('bc',('#3f7d9a','#356c86'),2),.05) for b in(-1,1)]; [i.soft(a*1.35,0,.12,.16,.8,.5,xm('bc',('#3f7d9a','#356c86'),2),.05) for a in(-1,1)]; i.box(0,0,.1,2.6,.8,.1,F.wood(F.W2)); [i.box(a*.6,0,.45,.24,.86,.05,F.wood(F.W1)) for a in(-1,1)]
    i=s.deco(1,1,-1.2,.7); [i.cyl(a*.3,b*.2,0,.16,.36,arena,.11,n=12) for a,b in((-1,0),(1,0),(0,-1))]; i.cyl(0,.1,0,.3,.24,arena,.24,n=14); s.loose=[(-9.9,-5.0),(1.85,-5.0),(21.1,-5.0)]; return s
@zona
def centro():
    s=Zone(-80.5,80.5,-9.2,8.2,6.4); L=xm('acera2',('#8f8a86','#837e7a','#5d5956'),1,'slab2'); s.ground(-81,-10,81,2.3,L); s.ground(-81,2.2,81,5.2,xm('asfalto2',('#3f4147','#4a4c52','#56585e'),1.3,rough=.4)); s.ground(-81,5.1,81,8.4,L,0,.12); k=xm('bord',('#b9b3a8','#a59f94'),3); [s.ground(-81,y,81,y+.14,k,0,.13) for y in(2.12,5.1)]
    ln=xm('linea',('#d9d4c6','#b8b3a6'),6); [s.ground(x,3.64,x+1.5,3.76,ln,.004) for x in np.arange(-80,80,3)]
    for c in(-66,-32,2.0,31,54,72): [s.ground(c-1.7+.62*j,2.35,c-1.34+.62*j,5.0,ln,.005) for j in range(6)]
    [s.manhole(x,3.0) for x in(-50,-12,10,44,68)]
    BR=[(('#a45a48','#924e3e','#c9b39a'),'brick'),(('#5f7488','#546879','#3f4f5e'),'siding'),(('#8f8378','#7f7469','#5f574f'),'stone'),(('#5a8076','#4f7269','#3b564f'),'siding'),(('#b98a5c','#a87b50','#d9c4a4'),'brick'),(('#7a5a78','#6b4e6a','#4e384d'),'siding'),(('#c4b49a','#b3a388','#8f8069'),'stucco' if False else 'stone')]
    def e(x0,w,h,p,sign='',kind='casa',neon='#ffb25c',**k):
        b=BR[p%7]; lab=dict(cafe='Entrar',cine='Cine',mika='Tienda',biblioteca='Biblioteca',casa='Portal',club='Club').get(kind); lab='Arcade' if sign=='LUMEN' else lab; edif(s,x0,w,h,k.pop('y',0),4.4,b[0],b[1],sign,kind,lab,neon,seed=int(abs(x0)),shop=kind!='casa',**k)
    torre(s,-79.8,6.0,'TORRE ALBA',24,seed=1); torre(s,-70.0,6.4,'TORRE LUZ',28,('#8b7f8f','#7a6f7f','#5f5564'),seed=2); torre(s,65.0,5.4,'TORRE MAR',27,('#6d8f8a','#5f817c','#48655f'),seed=3); torre(s,73.2,6.4,'TORRE CIELO',30,('#9a8f80','#897e70','#6b6256'),seed=4)
    e(-63.2,5.8,10.6,1,'ORBIT','cafe','#7fe3ff',tank=True); e(-57.4,5.2,8.6,3,'ÉTER','cafe','#c79bff',bal=True); e(-52.2,3.6,10.4,5,'NOVA','cafe','#ff8fb8')
    e(-23.2,4.1,7.2,2,'CAFÉ','cafe','#ffd694',aw='#7a4b30'); e(-19.1,3.5,7.0,4,bal=True); e(-15.6,4.1,8.4,3,tank=True); e(-1.9,3.1,6.4,6,'FLORA','cafe','#ffb0c8',aw='#d987a2')
    # Cine Vela
    x=-5.05; i=s.deco(6.3,4.6,x,0); f=2.3; i.box(0,0,0,6.3,4.6,8.6,xm('cin',('#8e3f45','#7d353c','#5f262d'),1,'brick',wall=True)); i.box(0,f+.05,8.3,6.6,.4,.5,xm('tr#d8ccb8',('#d8ccb8','#b9ae9c'),2)); [i.box(q*2.6,f+.08,3.6,.5,.2,4.8,xm('tr#d8ccb8',('#d8ccb8','#b9ae9c'),2)) for q in(-1,1)]; i.box(0,f+.1,4.7,3.6,.1,3.2,xm('rot2',('#262733','#30323f'),3)); s.text(i,0,f+.2,7.0,'CINE',1.15,lit('#ffd36b',.8,7,'#ffe3ae')); s.text(i,0,f+.2,5.65,'VELA',1.5,lit('#ff8a6b',.8,7,'#ffb59a')); i.box(0,f+.75,3.05,6.5,1.6,.75,xm('mq2',('#efe3c8','#d9ccb0'),2),.03); i.box(0,f+1.56,3.13,6.2,.02,.6,lit('#fff2cf',.7,4,'#fff6e4'),0); s.text(i,0,f+1.6,3.42,'HOY: LA ISLA DE SAL',.42,'#3a2a3a'); [i.ball(-3.05+.32*j,f+1.6,z,.05,lit('#ffd36b',.8,14,'#ffe3ae'),lvl=1) for j in range(20) for z in(3.05,3.84)]; [s.door(i,q*.7,f+.05,1.25,2.4,'#5a2630',step=False) for q in(-1,1)]; [(i.box(q*2.3,f+.06,.8,1.2,.06,1.8,F.BR),i.box(q*2.3,f+.1,.88,1.04,.02,1.64,lit(('#3f7d9a','#d98f4e')[q>0],.4,2,('#3f7d9a','#d98f4e')[q>0]),0),i.ball(q*2.3,f+.12,1.9,.3,'#ffe3ae',1,.05,1)) for q in(-1,1)]; s.glow(i,0,f+1.8,2.6,150,'#ffd28a',.4); s.block(x,0,6.3,6,8.6,'cine','CINE VELA','Cine',x)
    e(4.7,4.2,7.0,1,'MIKA 24/7','mika','#8ff0ff',aw='#3f9aa0',interior='#dff6ff'); e(8.9,3.4,8.4,0,bal=True); e(12.3,3.0,6.6,3,'CAFÉ','cafe','#ffd694',aw='#5d7a6a'); e(48.4,4.6,8.8,5,'LUMEN','cafe','#ff7fd0',interior='#d9a8ff'); e(53.0,5.2,8.0,0,'KARAOKE','cafe','#ff8a6b',bal=True); e(58.2,5.8,10.8,2,'CIELO','cafe','#8fd0ff',tank=True)
    # fondos de las plazas
    e(-48.4,5.4,6.8,2,y=-7.9); e(-43.0,4.6,5.6,4,'SUSHI','cafe','#ff9d7a',y=-7.9); e(-38.4,5.6,7.4,1,y=-7.9,tank=True); e(-32.8,4.7,6.0,3,'BENTO','cafe','#ffe08a',y=-7.9); e(-28.1,4.7,7.2,0,y=-7.9,bal=True)
    e(15.8,4.8,6.8,2,y=-7.9); e(20.6,5.0,6.2,5,'CLUB','club','#ff9db5',y=-7.9); e(25.6,5.0,7.0,3,'AZUL','cafe','#8fd0ff',y=-7.9); e(41.2,5.4,6.4,6,'SAKURA','cafe','#ffb0c8',y=-7.9,aw='#d987a2'); e(46.4,1.9,6.8,1,y=-7.9,door=.0); e(-11.3,2.9,7.4,2,y=-5.5,door=0); e(1.4,3.1,6.8,5,'RAMEN','cafe','#ffb25c',y=-6.6,aw='#b5473d')
    # mercado
    lo=xm('adoquin',('#8a6a5c','#7a5c50','#4f3b35'),1,'cobble'); s.ground(-48.4,-7.9,-23.4,.4,lo,.01); c=-41.6; W=campo(s,c,-4.6,.4,3.6,xm('pista2',('#3d5f78','#486c86'),2)); i=s.item('hoop',.5,.4,c,-4.1,0,'Lanzar'); i.cyl(0,-.1,0,.09,3.0,F.ST); i.box(0,.05,2.6,1.7,.05,1.05,('#f3efe4','gloss')); i.box(0,.08,2.78,.56,.01,.42,'#d2553f',0); [i.box(math.cos(q*.314)*.23,.36+math.sin(q*.314)*.23,2.7,.08,.03,.03,'#e8602f',0,rz=-q*18-90) for q in range(20)]
    puesto(s,-35.6,-3.4,'YUZU','#c9a14e','Yuzu'); puesto(s,-32.2,-3.4,'MOMO','#b5473d','Momo'); puesto(s,-28.8,-3.4,'SOBA','#3f6b8d','Soba')
    for x in(-34.0,-30.5): F.round_table(s,x,-1.0,.4); F.chair(s,x-.65,-1.05,90); F.chair(s,x+.65,-1.05,270)
    for z,a,b in((4.3,-38,-27),(4.0,-37,-26.5)):
        s.wire(a,b,-2.0,z,.5); g=s.deco(.1,.1,(a+b)/2,-2.0); [g.ball((a-b)/2+(b-a)*t/12,0,z-.5*4*(t/12)*(1-t/12)-.16,.12,lit(('#ff9d5c','#ffd36b','#ff7f6b')[t%3],.5,9,('#e8705a','#f0c65f','#d2554a')[t%3]),lvl=2) for t in range(13)]
    # jardin
    s.ground(15.8,-7.9,31.4,.3,xm('cesped',('#4f7a3f','#5f8b47','#7ba055'),1),.008); P=[(15.8,-4.4,31.4,-3.0),(22.3,-7.9,23.9,.3)]; [s.ground(*a,xm('camino',('#c9b08c','#b99e7a','#8f7859'),1,'slab2'),.016) for a in P]; s.grass(15.8,-7.8,31.4,.25,P+[(16,-3.4,20,-.6)],85,6); fuente(s,17.8,-.9,1.25)
    [s.tree(x,y,h,k,j) for j,(x,y,h,k) in enumerate(((20.9,-.8,4.8,'cerezo'),(25.6,-.9,4.6,'verde'),(29.6,-1.0,4.9,'cerezo'),(27.4,-5.2,5.2,'oscuro'),(19.6,-5.0,5.0,'otono'),(30.6,-5.6,5.0,'olivo')))]; F.bench(s,21.6,-4.6,1.6); F.bench(s,25.4,-4.6,1.6); s.planter(24.6,-1.9,1.3,seed=2); s.fence(16.0,22.1,.3,.7,kind='rail'); s.fence(24.1,31.2,.3,.7,kind='rail')
    # canal
    s.ground(32.6,-7.85,41.0,.5,xm('sz3',('#8b857b','#7a746b','#575249'),1,'stone'),.01); s.ground(33.0,-7.7,40.6,.2,xm('agua2',('#2f5f78','#3a6d86','#5b8ea0'),1.4,rough=.08),.02); i=s.deco(3.2,6.0,37.4,.4); tb=xm('tablas',('#a87c56','#98704d','#5f432e'),1,'plank'); i.box(0,0,.02,3.2,5.6,.1,tb); i=s.item('rod',.7,.3,36.7,-4.4,0,'Pescar'); o=i.cyl(.2,0,.4,.018,2.2,F.wood(F.W2),.006); o.rotation_euler[0]=-.7; i.box(-.2,0,.12,.36,.26,.26,('#3f7d9a','gloss'),.03); [s.deco(.2,.2,a,b).cyl(0,0,0,.08,.6,F.wood(F.W2)) for a in(35.85,38.95) for b in(-4.9,-2.4,.2)]; s.fence(32.8,35.6,.5,.95,kind='rail'); s.fence(39.2,41.0,.5,.95,kind='rail'); [s.lamp(x,-4.6) for x in(38.6,)]
    # plazas de las torres
    fuente(s,-71.9+.0,-.25,1.05) if False else None; F.round_table(s,-71.9,-1.2,.42); [F.chair(s,-71.9+q*.68,-1.25,90 if q<0 else 270) for q in(-1,1)]; s.tree(-72.6,-3.6,4.8,'cerezo',3); s.tree(-71.2,-4.0,5.0,'verde',4); fuente(s,71.8,-.6,1.0); s.tree(71.6,-3.8,4.8,'cerezo',5); F.camera(s,-73.3,.1,'Foto'); cartel(s,-77.6,.3,'PARQUE','parque','Camino al parque'); cartel(s,79.0,.3,'PLAYA','playa','Paseo a la playa'); F.camera(s,69.0 if False else 72.9,.8,'Foto')
    # calle
    [s.lamp(x,2.0,'alta') for x in(-76,-68.3,-58.6,-50,-44.5,-37.5,-25,-15.4,-8.6,-1.2,4.3,12.4,19,25.6,31.8,41.6,48,56,64.6,75.8)]; [s.tree(x,1.9,4.2,k,j) for j,(x,k) in enumerate(((-61,'verde'),(-54.4,'olivo'),(-20.6,'verde'),(-12.4,'oscuro'),(9.4,'verde'),(15.0,'olivo'),(50.6,'verde'),(60.8,'oscuro'),(67.8,'cerezo')))]
    [F.bench(s,x,1.7,1.6) for x in(-46.5,-29.6,-16.9,7.2,22.8,29.4,43.8,58.6)]; [s.bin(x,1.8) for x in(-48.2,-27.2,-10.2,11.0,27.6,46.4,63)]; [s.planter(x,.35,1.2,seed=j) for j,x in enumerate((-62.6,-52.8,-22.8,-12.2,1.0,8.6,49.0,57.9))]; F.vend(s,3.6,.8); F.vend(s,14.6-.3,-.3,'#3f7d9a') if False else None; s.bike(-18.4,1.5,'#c9a14e'); s.bike(52.0,1.4,'#4d7f86')
    [s.planter(x,6.3,1.5,seed=j+20) for j,x in enumerate(np.arange(-74,76,12))]; [s.tree(x,7.9,3.7,k,30+j) for j,(x,k) in enumerate(((-68,'verde'),(-44,'cerezo'),(-20,'olivo'),(10,'verde'),(34,'cerezo'),(62,'oscuro')))]; s.car(-55.5,3.35,'#8a8f99'); s.car(20.8,3.35,'#b9483f'); s.car(63.0,3.35,'#5d8b8a'); return s

@zona
def coches():
    s=Zone(0,24,-2.4,.6,.6)
    for j,c in enumerate(('#b9483f','#e4dccb','#3f6b8d','#c9a14e','#5a6b5c')): s.car(2.4+4.7*j,.2,c)
    return s
