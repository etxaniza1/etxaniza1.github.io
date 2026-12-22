"""Animales de Ribera: cuerpos 3D sencillos pasados a pixel art, con contorno y paletas cortas.
python3 animales.py -> assets/mundo/animales.webp y src/animales-datos.js (100 pixeles por metro)"""
import ctypes,os,json,math,numpy as np; from PIL import Image
A=os.path.dirname(os.path.abspath(__file__)); L=ctypes.CDLL(A+'/sdf.so'); f32=np.ctypeslib.ndpointer(np.float32,flags='C'); c=ctypes.c_float; L.pinta.argtypes=[f32,ctypes.c_int,ctypes.c_int,ctypes.c_int,c,c,c,c,c,c,f32]
hx=lambda s:np.array([[int(q[i:i+2],16) for i in(1,3,5)] for q in s.split()],np.uint8); PPM=100
SOL=np.array([-.42,.68,.6]); SOL/=np.linalg.norm(SOL); sen=lambda t:math.sin(2*math.pi*t); cos=lambda t:math.cos(2*math.pi*t)
def pinta(pz,W,H,pal,suelo=6,elev=.2,yaw=.0,k=.03,ojos=(),rayas=None):
    d=np.array([[*a,*b,r1,r2,m,g] for a,b,r1,r2,m,g in pz],np.float32); o=np.zeros((H*3,W*3,6),np.float32); L.pinta(d,len(d),W,H,PPM,W/2/PPM,(H-suelo)/PPM,elev,yaw,k,o)
    g=o.reshape(H,3,W,3,6).transpose(0,2,1,3,4).reshape(H,W,9,6); on=g[...,0]>0; op=on.sum(2)>=5; n=np.maximum(on.sum(2),1); m=np.zeros((H,W),int); gr=np.zeros((H,W),int)
    for i in range(1,12): q=((g[...,0]==i)&on).sum(2); m=np.where(q>((g[...,0]==np.maximum(m,1)[...,None])&on).sum(2)*(m>0),i,m)
    gr=np.where(on,g[...,5],0).max(2); N=(g[...,1:4]*on[...,None]).sum(2)/n[...,None]; Z=(g[...,4]*on).sum(2)/n; t=(N@SOL)*.5+.5; X=(np.arange(W)+.5-W/2)/PPM; Y=(H-suelo-np.arange(H)-.5)/PPM
    im=np.zeros((H,W,4),np.uint8); q=np.digitize(t,(.38,.6,.83))
    if rayas: q=np.where((m==1)&rayas(*np.meshgrid(X,Y)),np.maximum(q-1,0),q)
    borde=np.zeros((H,W),bool)
    for a,b in((0,1),(0,-1),(1,0),(-1,0)): zz=np.roll(Z,(a,b),(0,1)); oo=np.roll(op,(a,b),(0,1)); gg=np.roll(gr,(a,b),(0,1)); borde|=oo&op&(zz-Z>.022)&(gg!=gr)
    q=np.where(borde,0,q)
    for i,r in enumerate(pal): R=hx(r); s=(m==i+1)&op; im[s,:3]=R[np.minimum(q[s],len(R)-1)]; im[s,3]=255
    for (x,y,z),col,tam in ojos: # ojos y narices: puntos a mano
        X_=math.cos(yaw)*x+math.sin(yaw)*z; Z_=-math.sin(yaw)*x+math.cos(yaw)*z; Y_=math.cos(elev)*y-math.sin(elev)*Z_; u=int(round(W/2+X_*PPM)); v=int(round(H-suelo-Y_*PPM)); C=hx(col)[0]
        im[v:v+tam[1],u:u+tam[0],:3]=C; im[v:v+tam[1],u:u+tam[0],3]=255
        if tam[0]>1 and tam[2:]: im[v,u,:3]=255
    al=im[...,3]>0; ex=np.zeros_like(al)
    for a,b in((0,1),(0,-1),(1,0),(-1,0)): ex|=np.roll(al,(a,b),(0,1))
    ex&=~al; im[ex]=(30,20,34,255); return im
def pata(cx,cz,alto,t,zan,alza,r,m,g,ap=.6,cod=0,pie=.03):
    """Pata de dos tramos con apoyo y vuelo. t: fase."""
    t%=1; x,y=(zan*(1-2*t/ap),0) if t<ap else (zan*(-1+2*(t-ap)/(1-ap)),alza*math.sin(math.pi*(t-ap)/(1-ap))); p=(cx+x,y+r*.8,cz); h=(cx,alto,cz); k=((h[0]+p[0])/2+cod,(h[1]+p[1])/2+.01,cz)
    return [(h,k,r*1.5,r*1.1,m,g),(k,p,r*1.1,r*.85,m,g),(p,(p[0]+pie,p[1]-r*.1,cz),r*.9,r*.75,m,g)]
def gato(an,t,rayado=False,pal=0):
    P=[]
    if an=='anda':
        b=.006*cos(2*t); Y=.2+b
        for cx,cz,f in((.12,.035,0),(-.13,.035,.72),(.12,-.035,.5),(-.13,-.035,.22)): P+=pata(cx,cz,.17+b,t+f,.055,.035,.016,1 if cz>0 else 2,1 if cz>0 else 2,cod=.012 if cx>0 else -.018)
        P+=[((-.13,Y,0),(.12,Y+.005,0),.062,.056,1,0),((.12,Y+.02,0),(.19,Y+.075,0),.045,.04,1,0)]; h=(.225,Y+.1,0); q=[(-.17,Y+.03,0),(-.25,Y+.06,0),(-.3,Y+.13+.02*sen(t),.0),(-.29+.02*sen(t),Y+.21,0)]
    elif an=='sentado':
        s=.004*sen(t); Y=.12; P+=[((-.06,.075,0),(-.03,.13,0),.085,.075,1,0),((-.02,.14,0),(.05,.25+s,0),.066,.05,1,0),((-.02,.05,.05),(.05,.02,.06),.045,.022,1,1)]; P+=[((.06,.2,z),(.085,.02,z),.022,.016,1 if z>0 else 2,2 if z>0 else 3) for z in(.028,-.02)]; P+=[((.085,.018,.028),(.11,.016,.028),.016,.014,3,2)]; h=(.085,.315+s,0); w=.03*sen(t); q=[(-.12,.04,.02),(-.2,.025,.05),(-.26,.04+max(0,w),.06),(-.3,.07+w*1.4,.05)]
    else:
        s=.004*sen(t); P+=[((-.13,.065,0),(.1,.07+s,0),.068,.062,1,0),((-.1,.045,.05),(-.02,.03,.075),.045,.02,1,1),((.13,.04,.04),(.22,.02,.05),.022,.016,1,2)]; h=(.19,.125+s,.01); q=[(-.18,.04,0),(-.25,.025,.05),(-.2,.02,.1),(-.11,.02,.115)]
    P+=[(q[j],q[j+1],.02-.002*j,.018-.002*j,1 if j<2 or pal!=0 else 1,4) for j in range(3)]; x,y,z=h; P+=[((x-.008,y,z),(x+.012,y-.004,z),.055,.046,1,5),((x+.045,y-.02,z),(x+.052,y-.022,z),.024,.022,3,5)]+[((x-.02,y+.035,z+s_*.032),(x-.018,y+.082,z+s_*.04),.024,.004,1,6 if s_>0 else 7) for s_ in(1,-1)]
    par=an=='tumbado' or (an=='sentado' and .45<t<.55); o=[((x+.036,y+.006 if not par else y+.0,z+.045),'#1c1420' if par else '#d8e05a',(3,1) if par else (3,3)),((x+.074,y-.012,z+.02),'#c9707a',(2,1))]+([] if par else [((x+.046,y+.006,z+.045),'#1c1420',(1,3))])
    PAL=[['#7a3a1c #b8622c #dd8a3e #f4b566','#5e2c18 #8a4a24 #a8622f #c98042','#b89a86 #e2cdb4 #f6e8d2 #fff8ea'],['#15141d #26253a #3b3a55 #5d5c7c','#0f0e16 #1b1a29 #2a2940 #3b3a55','#15141d #30304a #4a4966 #6a6988'],['#4a4c58 #72757f #9b9fa6 #c4c8cb','#3a3c48 #575a66 #72757f #9b9fa6','#a8a09c #d5cfc8 #efeae2 #ffffff']][pal]
    return pinta(P,96,64,PAL,yaw=-.22,ojos=o,rayas=(lambda X,Y:(np.sin(X*95+Y*22)>.55)&(Y>.1)) if rayado else None)
def perro(an,t,pal=0):
    P=[]
    if an=='anda':
        b=.01*cos(2*t); Y=.36+b
        for cx,cz,f in((.17,.055,0),(-.2,.055,.5),(.17,-.055,.5),(-.2,-.055,0)): P+=pata(cx,cz,.3+b,t+f,.1,.06,.024,1 if cz>0 else 2,1 if cz>0 else 2,cod=.02 if cx>0 else -.035,pie=.035)
        P+=[((-.2,Y,0),(.0,Y+.0,0),.088,.095,1,0),((0,Y,0),(.16,Y+.01,0),.1,.11,1,0),((.1,Y-.06,0),(.2,Y-.02,0),.06,.075,3,0),((.17,Y+.05,0),(.26,Y+.15,0),.075,.06,1,0)]; h=(.31,Y+.2,0); w=.05*sen(2*t); q=[(-.27,Y+.05,0),(-.34,Y+.13,.02),(-.33,Y+.21,.0+w),(-.27,Y+.24,w)]
    else:
        s=.006*sen(t); P+=[((-.12,.12,0),(-.06,.2,0),.12,.12,1,0),((-.05,.22,0),(.08,.4+s,0),.105,.085,1,0),((.06,.3,0),(.11,.37,0),.07,.06,3,0),((-.05,.07,.09),(.08,.03,.1),.06,.028,1,1)]; P+=[((.1,.33,z),(.14,.03,z),.034,.024,1 if z>0 else 2,2 if z>0 else 3) for z in(.045,-.035)]; P+=[((.14,.026,.045),(.18,.024,.045),.025,.022,3,2)]; h=(.15,.52+s,0); w=.06*sen(3*t); q=[(-.22,.08,0),(-.3,.1,.03+w),(-.34,.17,.05+w),(-.3,.23,.03+w)]
    P+=[(q[j],q[j+1],.036-.003*j,.034-.003*j,1 if j<1 else 3 if pal!=1 else 1,4) for j in range(3)]; x,y,z=h; bo=.012 if an!='anda' else 0; P+=[((x-.015,y,z),(x+.02,y,z),.085,.07,1,5),((x+.07,y-.03,z),(x+.13,y-.035,z),.045,.032,3,5)]
    if pal==1: P+=[((x-.02,y+.05,z+s_*.07),(x-.045,y-.055,z+s_*.095),.032,.03,2,6 if s_>0 else 7) for s_ in(1,-1)]
    else: P+=[((x-.03,y+.05,z+s_*.045),(x-.03,y+.13,z+s_*.055),.036,.008,1,6 if s_>0 else 7) for s_ in(1,-1)]
    if an!='anda': P+=[((x+.1,y-.07,z+.01),(x+.115,y-.1,z+.012),.016,.013,4,8)]
    o=[((x+.05,y+.022,z+.06),'#1c1420',(3,3,1)),((x+.15,y-.005,z+.0),'#1c1420',(4,3))]
    PAL=[['#6e3a1e #b26a34 #d89350 #f0bd7e','#552c1a #84502c #a8703e #c98f56','#a8917c #dccab0 #f5e8d2 #fffaf0','#a03a48 #d8606a #ee8a8c #f8a8a4'],['#5e5248 #a89a86 #dfd2ba #fbf3e2','#3a2018 #5e3622 #7e4c2e #a0683e','#8a7c6c #c4b7a2 #eee2cc #fffaf0','#a03a48 #d8606a #ee8a8c #f8a8a4']][pal]
    P+=[((x-.07,y-.09,z-.05),(x-.03,y-.1,z+.075),.03,.03,5,9)]; PAL=PAL+['#1f4a5c #2f7a8c #45a0ac #7cc8c8']; return pinta(P,112,96,PAL,yaw=-.24,ojos=o)
def ave(tipo,an,t):
    """paloma, gaviota, gorrion, pato."""
    C=dict(paloma=(1.,['#3c3f52 #5e6379 #868ca0 #b4b9c6','#2a2c3c #44485c #5e6379 #868ca0','#245048 #37786a #7a5a9a #a886c0','#8a4038 #c4605a #de8478 #f0a898','#20202a #3a3a46 #54545f #70707a']),gaviota=(1.45,['#9aa0b0 #ccd2da #eef1f2 #ffffff','#565e72 #7f889a #a4adba #c6cdd5','#9aa0b0 #ccd2da #eef1f2 #ffffff','#a8641c #dc9428 #f4b838 #ffd868','#16161e #26262f #3a3a44 #54545f']),gorrion=(.55,['#8a7560 #b8a184 #d8c6a6 #efe2c8','#4a2c1c #744a2c #966540 #b88658','#5e3420 #8a5232 #a86c44 #c48a60','#4a3a34 #6e5a50 #8a766a #a89488','#1c1620 #2e2630 #443a44 #5e525c']),pato=(1.35,['#8a8478 #b8b2a4 #d8d3c6 #f0ece2','#4c3a30 #6e5644 #8c725a #ab9076','#123c30 #1d5c46 #2c8060 #58ac82','#a8641c #dc9428 #f4b838 #ffd868','#16161e #26262f #3a3a44 #54545f']))[tipo]; e,PAL=C
    P=[]; ad=lambda a,b,r1,r2,m,g:P.append((tuple(e*v for v in a),tuple(e*v for v in b),r1*e,r2*e,m,g)); lp={'gaviota':.075,'pato':.03}.get(tipo,.05); W,H=(144,112) if an=='vuela' and tipo=='gaviota' else (96,80) if an=='vuela' else (72,56)
    if an=='vuela':
        s=sen(t); Y=.24; ad((-.08,Y,0),(.06,Y+.01,0),.045,.05,1,0); ad((-.12,Y,0),(-.2,Y-.005,0),.03,.022,2 if tipo!='gaviota' else 1,0); h=(.12,Y+.03,0)
        for z,g in((1,1),(-1,2)): a=(.03,Y+.03,z*.03); k=(.02,Y+.05+.12*s,z*.13); f=(-.06,Y+.04+.2*sen(t-.12),z*.3); ad(a,k,.034,.026,2,g); ad(k,f,.026,.007,2,g); ad((a[0]-.05,a[1],a[2]),(k[0]-.06,k[1]-.01,k[2]),.026,.02,2,g); ad((k[0]-.05,k[1]-.01,k[2]),(f[0]-.02,f[1]-.005,f[2]*.9),.02,.006,5 if tipo in('gaviota','paloma') else 2,g)
    else:
        pic=0; cab=0
        if an=='picotea': pic=max(0,math.sin(math.pi*t))**.6
        if an=='anda': cab=.018*sen(2*t)
        Y=lp+.055 if an!='nada' else .02+.004*sen(t)
        if an!='nada':
            for z,f,g in((.022,0,1),(-.022,.5,2)):
                q=(t+f)%1; zan=.03 if an=='anda' else 0; x=zan*(1-2*q/.6) if q<.6 else zan*(-1+2*(q-.6)/.4); al=.016*math.sin(math.pi*(q-.6)/.4) if q>.6 and an=='anda' else 0; ad((0,Y-.03,z),(x,.008+al,z),.009,.007,4,g); ad((x,.007+al,z),(x+.028,.006+al,z),.008,.006,4,g)
        r=.055 if tipo!='pato' else .062; ad((-.05,Y-.004,0),(.035,Y+.008+(-.012*pic),0),r*.9,r,1,0); ad((-.07,Y+.008,.028),(.02,Y+.012,.034),.03,.036,2,3); ad((-.09,Y,.0),(-.155 if tipo!='pato' else -.13,Y+(-.012 if tipo!='pato' else .03),0),.03,.014,5 if tipo=='gaviota' else 2,3)
        h=(.075+cab+.045*pic,Y+(.085 if tipo!='pato' else .115)-.115*pic,0); ad((.04,Y+.02,0),(h[0]-.005,h[1],0),.038,.026,3,0)
    x,y,_=h; ad((x-.002,y,0),(x+.008,y,0),.031,.029,3,4); pk=.045 if tipo in('gaviota','pato') else .028; dy=-.01 if an!='picotea' else -.012-.03*max(0,math.sin(math.pi*t)); ad((x+.03,y-.006,0),(x+.03+pk,y-.006+dy,0),.011 if tipo!='pato' else .012,.005 if tipo!='pato' else .011,4 if tipo in('gaviota','pato') else 5,5)
    if tipo=='pato': ad((.055,Y+.045,0),(.062,Y+.05,0),.034,.033,1,6)
    im=pinta(P,W,H,PAL,yaw=-.2 if an!='vuela' else -.35,elev=.2 if an!='vuela' else .32,k=.02*e,ojos=[((e*(x+.012),e*(y+.008),e*.03),'#1c1420' if tipo!='paloma' else '#e8702c',(2,2))])
    if an=='nada': im[H-6:,...]=0; im[:4]=0
    return im
def ardilla(an,t):
    P=[]
    if an=='corre':
        s=sen(t); Y=.075+.02*max(0,s)
        for cx,cz,f in((.05,.02,0),(-.05,.02,.45),(.05,-.02,.1),(-.05,-.02,.55)): P+=pata(cx,cz,Y,t+f,.045,.025,.011,1,1 if cz>0 else 2,.5)
        P+=[((-.06,Y,0),(.05,Y+.008,0),.036,.032,1,0)]; h=(.095,Y+.04,0); q=[(-.09,Y+.02,0),(-.16,Y+.05+.015*s,0),(-.23,Y+.07+.03*s,0)]
    else:
        s=.003*sen(2*t); P+=[((-.02,.05,0),(.01,.11,0),.045,.032,1,0),((.03,.07,0),(.028,.1,0),.022,.02,2,0),((-.01,.02,.03),(.04,.012,.032),.024,.012,1,1),((.025,.105,.018),(.06,.1+.006*sen(3*t),.012),.012,.009,1,2),((.066,.1+.006*sen(3*t),.005),(.07,.1+.006*sen(3*t),.005),.013,.012,3,3)]; h=(.04,.155+s,0); q=[(-.06,.04,0),(-.1,.13,0),(-.075,.2,0),(-.11,.235,0)]
    P+=[(q[j],q[j+1],.026+.008*j,.034+.004*j,1,4) for j in range(len(q)-1)]; x,y,z=h; P+=[((x,y,z),(x+.025,y-.008,z),.03,.018,1,5)]+[((x-.01,y+.022,z+s_*.014),(x-.012,y+.05,z+s_*.016),.01,.004,1,6 if s_>0 else 7) for s_ in(1,-1)]
    return pinta(P,64,48,['#5a2414 #94401e #c4642e #e4915a','#a88a72 #dcc4a6 #f4e4ca #fff6e6','#4a2c1c #744a2c #966540 #b88658'],yaw=-.2,k=.018,ojos=[((x+.016,y+.008,z+.024),'#1c1420',(2,2)),((x+.045,y-.004,z),'#1c1420',(1,1))])
def conejo(an,t):
    P=[]
    if an=='salta':
        s=max(0,sen(t)); Y=.095+.07*s; e=.03*sen(t+.1); P+=[((-.05,Y,0),(.05,Y+.005+e*.5,0),.062,.05,1,0),((-.06,Y-.03,.035),(-.1+e*2.2,Y-.075+.02*s,.04),.036,.018,1,1),((.05,Y-.03,.025),(.08-e*2,Y-.08+.03*s,.028),.018,.012,1,2)]; h=(.11,Y+.055+e*.4,0)
    else: s=.003*sen(t); P+=[((-.05,.07,0),(.03,.085+s,0),.068,.054,1,0),((-.03,.035,.045),(.03,.018,.05),.036,.016,1,1),((.05,.06,.02),(.07,.016,.024),.018,.013,1,2)]; h=(.085,.145+s,0)
    P+=[((-.115,h[1]-.055,0),(-.12,h[1]-.05,0),.028,.026,2,4)]; x,y,z=h; P+=[((x,y,z),(x+.03,y-.012,z),.042,.03,1,5)]+[((x-.015,y+.03,z+s_*.016),(x-.045-(.03 if an=='salta' else 0),y+.115-(.03 if an=='salta' else 0),z+s_*.022),.014,.014,1 if s_>0 else 3,6 if s_>0 else 7) for s_ in(1,-1)]
    return pinta(P,64,56,['#6a5444 #977a60 #bc9c7c #dcc0a0','#b0a494 #e0d6c6 #f8f2e6 #ffffff','#84505a #b07a78 #cc9a94 #e0b8b0'],yaw=-.2,k=.02,ojos=[((x+.02,y+.006,z+.034),'#1c1420',(3,3,1)),((x+.058,y-.006,z),'#c9707a',(2,1))])
def cangrejo(an,t):
    P=[((-.045,.045,0),(.045,.045,0),.036,.036,1,0)]
    for s in(1,-1):
        for j in range(3): f=.012*sen(t+j*.33+(0 if s>0 else .5)); P+=[((s*.05,.04,.015-j*.02),(s*(.085+.012*j),.055+f,.03-j*.035),.01,.008,1,1),((s*(.085+.012*j),.055+f,.03-j*.035),(s*(.105+.014*j),.008+max(0,f),.035-j*.04),.008,.004,1,1)]
        a=.012*sen(2*t); P+=[((s*.05,.055,.02),(s*.085,.09+a,.05),.012,.012,1,2),((s*.085,.095+a,.05),(s*.07,.135+a,.055),.022,.012,2,2),((s*.1,.1+a,.05),(s*.098,.13+a,.055),.012,.006,2,2),((s*.018,.075,.02),(s*.02,.1,.025),.006,.007,1,3)]
    return pinta(P,48,32,['#6e1f1c #ad3a2c #dc5f42 #f59468','#7e2a20 #c04c34 #ea7650 #ffb088'],suelo=4,elev=.35,k=.012,ojos=[((s*.02-.005,.108,.03),'#1c1420',(2,2)) for s in(1,-1)])
SERIES=[('gato0','anda',8,lambda t:gato('anda',t,True,0)),('gato0','quieto',8,lambda t:gato('sentado',t,True,0)),('gato0','tumbado',4,lambda t:gato('tumbado',t,True,0)),('gato1','anda',8,lambda t:gato('anda',t,False,1)),('gato1','quieto',8,lambda t:gato('sentado',t,False,1)),('gato1','tumbado',4,lambda t:gato('tumbado',t,False,1)),('gato2','anda',8,lambda t:gato('anda',t,True,2)),('gato2','quieto',8,lambda t:gato('sentado',t,True,2)),('gato2','tumbado',4,lambda t:gato('tumbado',t,True,2)),
 ('perro0','anda',8,lambda t:perro('anda',t,0)),('perro0','quieto',8,lambda t:perro('sentado',t,0)),('perro1','anda',8,lambda t:perro('anda',t,1)),('perro1','quieto',8,lambda t:perro('sentado',t,1)),
 *[(k,a,n,(lambda t,k=k,a=a:ave(k,a,t))) for k,l in(('paloma',(('anda',6),('picotea',6),('vuela',6))),('gaviota',(('anda',6),('picotea',6),('vuela',8))),('gorrion',(('anda',4),('picotea',4),('vuela',4))),('pato',(('anda',6),('nada',4)))) for a,n in l],
 ('ardilla','anda',6,lambda t:ardilla('corre',t)),('ardilla','quieto',8,lambda t:ardilla('come',t)),('conejo','anda',6,lambda t:conejo('salta',t)),('conejo','quieto',4,lambda t:conejo('quieto',t)),('cangrejo','anda',6,lambda t:cangrejo('anda',t))]
if __name__=='__main__':
    AW=1024; x=y=h=0; at=np.zeros((2048,AW,4),np.uint8); D={}
    for k,an,n,f in SERIES:
        F=[f(j/n) for j in range(n)]; al=np.max([q[...,3] for q in F],0); ys,xs=np.where(al>0); H,W=al.shape; suelo=4 if k=='cangrejo' else 6; x0,x1,y0,y1=max(0,xs.min()-1),min(W,xs.max()+2),max(0,ys.min()-1),min(H,ys.max()+2); w,hh=x1-x0,y1-y0; e=[]
        for q in F:
            if x+w>AW: x=0; y+=h+1; h=0
            at[y:y+hh,x:x+w]=q[y0:y1,x0:x1]; e.append([x,y]); x+=w+1; h=max(h,hh)
        D.setdefault(k,{})[an]=dict(w=int(w),h=int(hh),ox=round(float(x0+w/2-W/2),1),oy=int(H-suelo-y1),f=e)
    AH=(y+h+3)//4*4; at=at[:AH]; O=A+'/../../'; Image.fromarray(at).save(O+'assets/mundo/animales.webp',lossless=True); open(O+'src/animales-datos.js','w').write('/* Generado por herramientas/animales/animales.py. 100 pixeles por metro. */\nconst ANIMALES='+json.dumps(dict(tam=[AW,AH],esp=D),separators=(',',':'),default=int)+';\n'); print(AW,AH)
    b=Image.new('RGBA',(AW,AH),(140,160,130,255)); b.alpha_composite(Image.fromarray(at)); b.convert('RGB').resize((AW*3//2,AH*3//2),0).save('/tmp/t/ani.png')
