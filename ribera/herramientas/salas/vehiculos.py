"""Vehiculos 3D completos (se ven desde cualquier angulo). Sin textura: color, material y sombra de contacto por vertice.
python3 vehiculos.py  ->  assets/mundo/coches.bin y src/coches-datos.js.  python3 vehiculos.py ver -> /tmp/coches.png
Ejes: x adelante, y izquierda, z arriba, en metros. El reflejo de la chapa y los faros los pone src/mundo3d."""
import sys,os,json,math,numpy as np; HERE=os.path.dirname(os.path.abspath(__file__))
import bpy,bmesh
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
MATE,PINT,CRIS,CROM,FARO,PILO,NARA,LUZI,PINT2=range(9)
hx=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5)); NEG='#1b1c22'; GOMA='#22232a'; MET='#c3c7cc'; BL='#f2efe8'
class Malla:
    def __init__(s): s.P=[]  # (bmesh, color, material, angulo de suavizado)
    def add(s,bm,col,mat=MATE,ang=38): bmesh.ops.recalc_face_normals(bm,faces=bm.faces) if len(bm.faces)>1 else None; s.P.append((bm,hx(col),mat,ang)); return bm
    def caja(s,x,y,z,l,w,h,col,mat=MATE,b=0,rot=None,espejo=False):
        for q in((1,-1) if espejo else (1,)):
            bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(l,w,h),verts=bm.verts)
            if b: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=2,affect='EDGES',profile=.6)
            if rot: bmesh.ops.rotate(bm,cent=(0,0,0),matrix=Matrix.Rotation(rot[1]*(1 if rot[0]=='Y' else q),3,rot[0]),verts=bm.verts)
            bmesh.ops.translate(bm,vec=(x,y*q,z),verts=bm.verts); s.add(bm,col,mat)
    def cil(s,x,y,z,r,l,col,mat=MATE,eje='y',n=20,r2=None,b=0,espejo=False):
        for q in((1,-1) if espejo else (1,)):
            bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=l)
            if b: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)],offset=b,segments=2,affect='EDGES',profile=.6)
            M={'z':Matrix.Identity(3),'y':Matrix.Rotation(-math.pi/2*q,3,'X'),'x':Matrix.Rotation(math.pi/2,3,'Y')}[eje]; bmesh.ops.rotate(bm,cent=(0,0,0),matrix=M,verts=bm.verts); bmesh.ops.translate(bm,vec=(x,y*q,z),verts=bm.verts); s.add(bm,col,mat)
    def rejilla(s,G,col,mat=MATE,ang=38,quita=None,cierra=None):
        """G: filas de puntos 3D -> superficie."""
        bm=bmesh.new(); V=[[bm.verts.new(p) for p in f] for f in G]
        for i in range(len(V)-1):
            for j in range(len(V[0])-1):
                if quita and quita(i,j): continue
                q=[V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]]
                try: bm.faces.new(q)
                except ValueError: pass
        for i in cierra or []: bm.faces.new(V[i])
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); return s.add(bm,col,mat,ang)
    def poli(s,pts,gr,col,mat=MATE,espejo=False):
        """Lamina: poligono con un grosor gr (vector)."""
        for q in((1,-1) if espejo else (1,)):
            bm=bmesh.new(); A=[bm.verts.new((x,y*q,z)) for x,y,z in pts]; f=bm.faces.new(A)
            if gr: r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(gr[0],gr[1]*q,gr[2]),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)])
            s.add(bm,col,mat)
    def tubo(s,pts,r,col,mat=MATE,n=8,espejo=False):
        for q in((1,-1) if espejo else (1,)):
            P=[Vector((x,y*q,z)) for x,y,z in pts]; G=[]
            for i,p in enumerate(P):
                d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); u=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized(); w=d.cross(u); G.append([tuple(p+(u*math.cos(a)+w*math.sin(a))*r) for a in [k*2*math.pi/n for k in range(n+1)]])
            s.rejilla(G,col,mat,60,cierra=[0,len(P)-1])
def interp(T,x):
    """Curva suave por puntos (x, valor)."""
    X=[t[0] for t in T]; Y=[t[1] for t in T]
    if x<=X[0]: return Y[0]
    if x>=X[-1]: return Y[-1]
    i=max(j for j in range(len(X)) if X[j]<=x); i=min(i,len(X)-2); h=X[i+1]-X[i]; t=(x-X[i])/h
    d=lambda k:0 if k in(0,len(X)-1) else (0 if (Y[k]-Y[k-1])*(Y[k+1]-Y[k])<=0 else 2/(1/((Y[k]-Y[k-1])/(X[k]-X[k-1]))+1/((Y[k+1]-Y[k])/(X[k+1]-X[k]))))
    return (2*t**3-3*t*t+1)*Y[i]+(t**3-2*t*t+t)*h*d(i)+(-2*t**3+3*t*t)*Y[i+1]+(t**3-t*t)*h*d(i+1)
def turismo(m,L,W,alto,ejes,R,capo,cab,suelo=.2,arco=None,hombro=.09,faros='liso',paragolpes=NEG,llanta=0,descap=False,techo=None,moldura=None,ala=False,doble=False,lam=.02,cola=0,barras=False,morro=.0,caja=None,ventanas=1,franja=False):
    """capo: linea superior de la chapa [(x,z)]. cab: (base luna, techo delante, techo detras, base luneta, z techo)."""
    a,b,c,d,zr=cab; arco=arco or R+.055; H=L/2; w0=W/2
    xs=set(np.round(np.linspace(-H,H,25),3)); xs|={round(q*(H-k),3) for q in(1,-1) for k in(.02,.06,.13,.22)}
    for e in ejes: xs={x for x in xs if abs(x-e)>arco+.012}|{round(e+arco*math.cos(t),4) for t in np.linspace(0,math.pi,13)}
    if descap: xs|={a-.16,d+.1}
    xs=sorted(xs); F=[]; planta=lambda x:1-.13*max(0,(abs(x)-H+.62)/.62)**2.4
    for x in xs:
        zt=interp(capo,x); fin=max(0,(abs(x)-H+.13)/.13); zt-=.05*fin**2; w=w0*planta(x)-.012*fin; zb=suelo+.05*fin; fl=0
        for e in ejes:
            q=abs(x-e)
            if q<=arco+1e-3: zb=max(zb,R+math.sqrt(max(0,arco**2-q*q)))
            fl=max(fl,math.exp(-(max(0,q-arco*.75)/.16)**2))
        w+=.028*fl; zs=zt-hombro; zb=min(zb,zs-.06); med=zb+(zs-zb)*.5; cr=.022
        F.append([(x,0,zt+cr),(x,w*.42,zt+cr*.8),(x,w*.74,zt),(x,w*.9,zt-.018),(x,w*.972,zt-hombro*.55),(x,w*.995,zs-.02),(x,w-lam*.2,med+(zs-med)*.45),(x,w-lam,med),(x,w-lam*.1,zb+.05*(1 if zb<suelo+.08 else .4)),(x,w-.012 if zb>suelo+.08 else w-.05,zb)])
    G=[[ (p[0],-p[1],p[2]) for p in reversed(f[1:])]+f for f in F]; nf=len(G[0]); hueco=None
    if descap: hueco=lambda i,j:xs[i]>=d+.1-1e-6 and xs[i+1]<=a-.16+1e-6 and 6<=j<=11
    m.rejilla(G,'#ffffff',PINT,34,quita=hueco,cierra=[0,len(G)-1])
    m.caja(0,0,suelo+.07,L-.5,W-.34,.14,NEG)
    for e in ejes: # paso de rueda
        for q in(1,-1): Q=[[(e+arco*1.0*math.cos(t),q*y,R+arco*1.0*math.sin(t)) for t in np.linspace(-.25,math.pi+.25,12)] for y in(w0-.03,w0-.36)]; m.rejilla(Q,'#0f1014'); m.poli([(e+arco*math.cos(t),q*(w0-.36),R+arco*math.sin(t)) for t in np.linspace(-.25,math.pi+.25,12)],None,'#0f1014'); m.tubo([(e+(arco+.004)*math.cos(t),q*(w0*planta(e+arco*math.cos(t))+.016),R+(arco+.004)*math.sin(t)) for t in np.linspace(.02,math.pi-.02,14)],.016,moldura or NEG,PINT if moldura is None else MATE,6)
    ws=lambda x:w0*planta(x); zc=lambda x:interp(capo,x)
    # cabina: techo, lunas y ventanillas
    yb=lambda x:ws(x)*.9; yr=w0*.735; T=[]
    n=9; base=lambda t:Vector((a+(d-a)*t,yb(a+(d-a)*t),zc(a+(d-a)*t)-.015)); rail=lambda t:Vector((b+(c-b)*t,yr*(1-.03*(2*t-1)**2),zr-.06+.03*math.sin(math.pi*min(1,max(0,t)))))
    def panel(p,q,r,s_,col,mat,n1=8,n2=4,cu=0,off=0):
        """Parche entre cuatro esquinas, con curvatura cu hacia fuera."""
        nn=(q-p).cross(s_-p).normalized(); G=[[tuple((p*(1-u)+q*u)*(1-v)+(s_*(1-u)+r*u)*v+nn*(cu*4*u*(1-u)+off)) for v in np.linspace(0,1,n2)] for u in np.linspace(0,1,n1)]; m.rejilla(G,col,mat,40)
    if not descap:
        A,D=base(0),base(1); B,C=rail(0),rail(1); mi=lambda v:Vector((v.x,-v.y,v.z))
        roof=[[ (b+(c-b)*t+(.05*(1-(k/4)**2) if t<.01 else -.05*(1-(k/4)**2) if t>.99 else 0), (yr*(1-.03*(2*t-1)**2))*k/4, zr-.06+.03*math.sin(math.pi*t)+.06*(1-(abs(k)/4)**2.6)) for k in range(-4,5)] for t in np.linspace(0,1,9)]; m.rejilla(roof,'#ffffff',PINT if techo is None else MATE if techo==NEG else PINT2,40)
        def lun(P0,P1,s0,sg): # luna curva: base -> techo
            G=[]
            for v in np.linspace(0,1,5):
                fila=[]
                for k in np.linspace(-1,1,11): y0,y1=P0.y*k,P1.y*k; e=(1-k*k); x0=P0.x+sg*.12*e; x1=P1.x+sg*.05*e; z0=P0.z+.02*e; z1=P1.z+.06*(1-abs(k)**2.6); fila.append((x0+(x1-x0)*v,y0+(y1-y0)*v,z0+(z1-z0)*v+.02*math.sin(math.pi*v)))
                G.append(fila)
            m.rejilla(G,'#ffffff',PINT,40); I=[]
            for i,v in enumerate(np.linspace(.07,.93,5)):
                fila=[]
                for k in np.linspace(-.9,.9,11): y0,y1=P0.y*k,P1.y*k; e=(1-k*k); x0=P0.x+sg*.12*e; x1=P1.x+sg*.05*e; z0=P0.z+.02*e; z1=P1.z+.06*(1-abs(k)**2.6); fila.append((x0+(x1-x0)*v+sg*.012,y0+(y1-y0)*v,z0+(z1-z0)*v+.02*math.sin(math.pi*v)+.01))
                I.append(fila)
            m.rejilla(I,'#24323f',CRIS,60)
        lun(A,B,0,1); lun(D,C,0,-1)
        for q in(1,-1):
            f=lambda v:Vector((v.x,v.y*q,v.z)); S=[[tuple(f(base(t)*(1-v)+rail(t)*v)) for v in np.linspace(0,1,4)] for t in np.linspace(0,1,11)]; m.rejilla(S,'#ffffff',PINT,40)
            if ventanas:
                pt=(b+c)/2-.02 if ventanas==1 else None; Z=[]
                t_=lambda x,v:max(0,min(1,(x-(a+(b-a)*v))/((d+(c-d)*v)-(a+(b-a)*v))))
                def vent(t0,t1,s0,s1): # limites en la base y en el techo
                    G=[]
                    for u in np.linspace(0,1,7):
                        fila=[]
                        for v in np.linspace(.09,.9,4): vv=(v-.09)/.81; t=(t0+(s0-t0)*vv)*(1-u)+(t1+(s1-t1)*vv)*u; p=base(t)*(1-v)+rail(t)*v; fila.append(tuple(f(p+Vector((0,.012,.004)))))
                        G.append(fila)
                    m.rejilla(G,'#24323f',CRIS,60)
                k=(a-pt)/(a-d) if pt is not None else .5; kr=(b-pt)/(b-c) if pt is not None else .5
                if ventanas==1: vent(.085,k-.02,.05,kr-.035); vent(k+.02,.93 if c-d<.5 else .84,kr+.035,.94)
                if ventanas==2: vent(.085,.9,.05,.9)
    else: # descapotable: parabrisas, interior y arcos
        A=Vector((a,yb(a),zc(a))); B=Vector((b,yr*.98,zr)); G=[]; 
        for v in np.linspace(0,1,5): G.append([(A.x+(B.x-A.x)*v+.1*(1-k*k)*(1-.5*v),(A.y+(B.y-A.y)*v)*k*.97,A.z+(B.z-A.z)*v+.03*(1-k*k)) for k in np.linspace(-1,1,11)])
        m.rejilla(G,'#3b5262',CRIS,60); m.tubo([p for p in G[-1]],.022,NEG); m.tubo([(A.x,A.y*.97,A.z-.02),(B.x,B.y*.97,B.z)],.024,NEG,espejo=True)
        xa,xd=a-.16,d+.1; zi=suelo+.16; yi=w0*.86; m.caja((xa+xd)/2,0,zi,xa-xd,2*yi,.05,'#2a2422')
        for q in(1,-1): m.caja((xa+xd)/2,q*yi,(zi+zc(0))/2,xa-xd,.05,zc((xa+xd)/2)-zi-.01,'#3a2f2b')
        m.caja(xa+.02,0,(zi+zc(xa))/2+.02,.3,2*yi,zc(xa)-zi+.02,'#2a2422',b=.05); m.caja(xd-.02,0,(zi+zc(xd))/2-.03,.1,2*yi,zc(xd)-zi-.04,'#3a2f2b')
        xq=(xa+xd)/2-.12
        for q in(1,-1): m.caja(xq,q*.36,zi+.2,.5,.5,.18,'#a8583c',b=.05); m.caja(xq-.27,q*.36,zi+.5,.16,.5,.66,'#a8583c',b=.05,rot=('Y',-.16)); m.caja(xq-.35,q*.36,zi+.9,.1,.26,.18,'#8f4630',b=.04,rot=('Y',-.16))
        bm=bmesh.new(); ring=[[(xa-.26+math.cos(u)*.0+.05*math.sin(t),.36+(.165+.018*math.cos(u))*math.cos(t),zc(xa)-.06+(.165+.018*math.cos(u))*math.sin(t)*.95+.0) if 0 else (xa-.24-.05*math.sin(t)+.018*math.sin(u),.36+(.165+.018*math.cos(u))*math.cos(t),zc(xa)-.04+(.165+.018*math.cos(u))*math.sin(t)) for u in np.linspace(0,2*math.pi,7)] for t in np.linspace(0,2*math.pi,17)]; m.rejilla(ring,NEG,MATE,70); m.tubo([(xa-.24,.36,zc(xa)-.04),(xa-.02,.36,zc(xa)-.09)],.03,NEG)
        for q in(1,-1): m.tubo([(xd-.03,q*.36+.17*math.cos(t),zc(xd)-.06+.24*math.sin(t)) for t in np.linspace(0,math.pi,9)],.026,MET,CROM)
    # morro: parrilla, faros, paragolpes, matricula
    X=H; zf=zc(H-.12); pf=lambda x,y:x-.0
    curva=lambda y:H-.02-.13*0*(y/w0)**2
    m.caja(H-.035,0,suelo+.17,.12,W*.8,.2,paragolpes,PINT if paragolpes=='p' else MATE,b=.035) if paragolpes!='p' else None
    m.caja(H-.012,0,suelo+.2,.05,W*.56,.1,'#0d0e12'); [m.caja(H+.012,0,suelo+.17+.03*k,.02,W*.55,.008,'#33363e') for k in range(3)]
    zg=zf-.16
    if faros=='liso': m.caja(H-.03,w0*.655,zg,.1,w0*.36,.095,'#fdf8ea',FARO,b=.03,espejo=True); m.caja(H-.04,w0*.655,zg,.09,w0*.42,.125,NEG,b=.03,espejo=True); m.caja(H-.015,0,zg-.005,.05,W*.42,.07,'#15161b'); m.caja(H+.012,0,zg-.005,.012,W*.43,.014,MET,CROM)
    if faros=='redondo': m.cil(H-.03,w0*.62,zg+.0,.115,.1,MET,CROM,'x',18,espejo=True); m.cil(H-.005,w0*.62,zg,.095,.08,'#fdf8ea',FARO,'x',18,espejo=True); m.caja(H-.012,0,zg-.02,.05,W*.36,.13,'#15161b',b=.02); [m.caja(H+.016,0,zg-.06+.04*k,.012,W*.35,.012,MET,CROM) for k in range(3)]
    if faros=='fino': m.caja(H-.03,w0*.6,zg+.02,.1,w0*.5,.05,'#fdf8ea',FARO,b=.02,espejo=True); m.caja(H-.045,w0*.6,zg+.01,.1,w0*.54,.09,NEG,b=.02,espejo=True); m.caja(H-.03,w0*.62,suelo+.2,.1,w0*.34,.16,'#0d0e12',b=.03,espejo=True)
    if faros=='alto': m.caja(H-.03,w0*.7,zg+.02,.1,w0*.3,.17,'#fdf8ea',FARO,b=.03,espejo=True); m.caja(H-.045,w0*.7,zg+.02,.1,w0*.36,.21,NEG,b=.03,espejo=True); m.caja(H-.015,0,zg-.01,.06,W*.46,.2,'#15161b',b=.02); [m.caja(H+.02,0,zg-.07+.06*k,.012,W*.44,.016,MET,CROM) for k in range(3)]
    m.caja(H+.015,0,suelo+.08,.02,.42,.095,BL)
    # zaga
    zt=zc(-H+.12); zp=zt-.17; m.caja(-H+.035,0,suelo+.17,.12,W*.8,.2,paragolpes if paragolpes!='p' else NEG,b=.035)
    if faros=='fino': m.caja(-H+.02,0,zp+.02,.05,W*.8,.045,'#e23a30',PILO,b=.01); m.caja(-H+.035,0,zp+.0,.05,W*.84,.12,NEG,b=.02)
    elif faros=='redondo': m.cil(-H+.02,w0*.62,zp,.075,.08,'#e23a30',PILO,'x',16,espejo=True); m.cil(-H+.03,w0*.62,zp,.09,.08,MET,CROM,'x',16,espejo=True)
    else: m.caja(-H+.03,w0*.72,zp,.1,w0*.26,.13,'#e23a30',PILO,b=.025,espejo=True); m.caja(-H+.022,w0*.6,zp,.09,w0*.1,.08,'#f4efe2',FARO if 0 else MATE,espejo=True)
    m.caja(-H-.005,0,zp-.03 if faros!='fino' else suelo+.2,.02,.44,.1,BL); m.cil(-H+.02,w0*.5,suelo+.06,.04,.12,MET,CROM,'x',10,espejo=doble) if not doble else [m.cil(-H+.0,w0*q,suelo+.09,.05,.14,MET,CROM,'x',12,espejo=True) for q in(.42,.56)]
    # retrovisores, juntas de puerta, tiradores, limpiaparabrisas
    m.caja(a-.12,w0+.06,zc(a)+.09,.1,.17,.12,'#ffffff',PINT,b=.03,espejo=True); m.caja(a-.12,w0-.03,zc(a)+.05,.05,.12,.03,NEG,espejo=True)
    pts=[a-.02,(b+c)/2-.02]+([d+.14] if not descap and not caja and ventanas==1 and c-d<9 else []) if not descap else [a-.16,d+.1]
    for x in pts:
        ex=[e for e in ejes if abs(x-e)<arco]; z0=suelo+.06 if not ex else R+math.sqrt(arco**2-(x-ex[0])**2)+.03; z1=zc(x)-hombro*.6
        if z1-z0>.1: Q=[[(x+e_,q*(ws(x)-.0+.0045+(-lam*(1-abs(2*v-1)))),z0+(z1-z0)*v) for e_ in(-.007,.007)] for v in np.linspace(0,1,6) for q in(1,)]; m.rejilla(Q,'#0c0d10'); m.rejilla([[(p[0],-p[1],p[2]) for p in f] for f in Q],'#0c0d10')
    for x in([(b+c)/2+.14,d+.32] if not descap and ventanas==1 else [(a+d)/2-.18]): m.caja(x,ws(x)-.0+.008,zc(x)-hombro-.05,.17,.03,.03,MET,CROM,b=.008,espejo=True)
    m.caja(0,w0-.02,suelo+.05,ejes[0]-ejes[1]-2*arco-.06,.05,.1,NEG,b=.015,espejo=True)
    if not descap: [m.tubo([(a+.1,q,zc(a)+.03),(a-.12,q-.28,zc(a)+.2)],.008,'#0c0d10',n=5) for q in(.32,-.18)]
    if barras: m.tubo([(b-.1,yr*.92,zr+.0),(b-.2,yr*.92,zr+.05),(c+.2,yr*.92,zr+.05),(c+.1,yr*.92,zr+.0)],.018,MET,CROM,espejo=True)
    if ala: m.caja(-H+.2,0,zt+.2,.26,W*.86,.03,'#ffffff',PINT,b=.01); m.caja(-H+.2,w0*.55,zt+.1,.12,.03,.2,NEG,espejo=True)
    if franja: [m.rejilla([[(x,y+q*.17,zc(x)+.024+.006),(x,y+q*.17+.2*0+.15,zc(x)+.024+.006-.003)] for x in np.linspace(a+.16,H-.14,9)],BL,PINT2) for y,q in((-.075,1),(-.075,-1))]
def furgon(m,L,W,Ht,ejes,R,perfil,suelo=.22,luna=None,vent=None,arco=None,faros=True):
    """Caja alta (furgoneta, autobus): perfil = linea superior completa, con la luna incluida."""
    H=L/2; w0=W/2; arco=arco or R+.06; xs=set(np.round(np.linspace(-H,H,21),3))|{round(q*(H-k),3) for q in(1,-1) for k in(.03,.09)}|{round(p[0],3) for p in perfil}
    for e in ejes: xs={x for x in xs if abs(x-e)>arco+.012}|{round(e+arco*math.cos(t),4) for t in np.linspace(0,math.pi,13)}
    xs=sorted(xs); F=[]; li=lambda x:float(np.interp(x,[p[0] for p in perfil],[p[1] for p in perfil]))
    for x in xs:
        fin=max(0,(abs(x)-H+.1)/.1); zt=li(x)-.04*fin**2; w=w0*(1-.05*max(0,(abs(x)-H+.4)/.4)**2)-.02*fin; zb=suelo+.04*fin; fl=0
        for e in ejes:
            q=abs(x-e)
            if q<=arco+1e-3: zb=max(zb,R+math.sqrt(max(0,arco**2-q*q)))
            fl=max(fl,math.exp(-(max(0,q-arco*.75)/.16)**2))
        w+=.022*fl; r=min(.16,(zt-zb)*.3); med=zb+(zt-zb)*.45; F.append([(x,0,zt+.02),(x,w*.55,zt+.012),(x,w-r-.05,zt-.012),(x,w-r*.45-.045,zt-r*.32),(x,w-.05,zt-r),(x,w-.008,med),(x,w,zb+.08*(1 if zb<suelo+.06 else .3)),(x,w-.02,zb)])
    G=[[(p[0],-p[1],p[2]) for p in reversed(f[1:])]+f for f in F]; m.rejilla(G,'#ffffff',PINT,34,cierra=[0,len(G)-1]); m.caja(0,0,suelo+.08,L-.4,W-.3,.16,NEG)
    for e in ejes:
        for q in(1,-1): m.rejilla([[(e+arco*math.cos(t),q*y,R+arco*math.sin(t)) for t in np.linspace(-.25,math.pi+.25,12)] for y in(w0-.03,w0-.4)],'#0f1014'); m.poli([(e+arco*math.cos(t),q*(w0-.4),R+arco*math.sin(t)) for t in np.linspace(-.25,math.pi+.25,12)],None,'#0f1014'); m.tubo([(e+(arco+.004)*math.cos(t),q*(w0+.016),R+(arco+.004)*math.sin(t)) for t in np.linspace(.02,math.pi-.02,14)],.018,NEG,MATE,6)
    lado=lambda z,x=0:w0-.008-.042*max(0,(z-(suelo+li(x))*.45)/((li(x)-suelo)*.5))
    return lado,li
def ventana(m,lado,x0,x1,z0,z1,col='#24323f',mat=CRIS,off=.012,inc=0,li=None):
    for q in(1,-1): m.rejilla([[(x+inc*(z-z0),q*(lado(z,x)+off),z) for z in np.linspace(z0,z1,4)] for x in np.linspace(x0,x1,3)],col,mat)
def rueda(m,tipo=0):
    m.cil(0,0,0,1,.62,GOMA,MATE,'y',26,b=.12); m.cil(0,.285,0,.7,.05,'#15161a',MATE,'y',24); m.cil(0,.3,0,.68,.05,MET,CROM,'y',24,r2=.64)
    m.cil(0,.318,0,.57,.03,'#17181d',MATE,'y',22)
    for k in range(5 if tipo==0 else 8):
        a=k*2*math.pi/(5 if tipo==0 else 8); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(.62,.07,.17 if tipo==0 else .1),verts=bm.verts); bmesh.ops.translate(bm,vec=(.3,.335,0),verts=bm.verts); bmesh.ops.rotate(bm,cent=(0,0,0),matrix=Matrix.Rotation(a,3,'Y'),verts=bm.verts); m.add(bm,MET,CROM)
    m.cil(0,.35,0,.17,.08,'#6d727a',CROM,'y',12)
def V(f): MODELOS[f.__name__]=f; return f
MODELOS={}
@V
def compacto(m): turismo(m,3.75,1.74,1.5,(1.2,-1.22),.315,[(-1.875,.9),(-1.6,.98),(-.4,.96),(.75,.9),(1.4,.8),(1.875,.66)],(.9,.28,-1.22,-1.66,1.5),faros='redondo',cola=1); return dict(l=3.75,w=1.74,r=.315,e=[1.2,-1.22],v=.76,h=1.5)
@V
def berlina(m): turismo(m,4.55,1.82,1.44,(1.4,-1.38),.33,[(-2.275,.9),(-1.9,.97),(-1.2,.96),(.8,.9),(1.7,.82),(2.275,.66)],(1.02,.3,-.95,-1.62,1.44),faros='liso'); return dict(l=4.55,w=1.82,r=.33,e=[1.4,-1.38],v=.8,h=1.44)
@V
def taxi(m):
    r=berlina(m); m.caja(-.25,0,1.53,.22,.62,.15,'#ffd34a',LUZI,b=.03); m.caja(-.25,0,1.465,.3,.7,.03,NEG)
    for q in(1,-1):
        for k in range(16): m.caja(-1.02+.12*k,q*.925,.64+.07*(k%2),.12,.014,.07,'#17181d')
    return r
@V
def suv(m): turismo(m,4.5,1.9,1.74,(1.36,-1.34),.38,[(-2.25,1.08),(-1.9,1.14),(-.6,1.12),(.8,1.08),(1.6,1.0),(2.25,.88)],(1.02,.48,-1.62,-2.0,1.74),suelo=.3,faros='alto',moldura='#2a2b31',barras=True,arco=.46); return dict(l=4.5,w=1.9,r=.38,e=[1.36,-1.34],v=.82,h=1.74)
@V
def deportivo(m): turismo(m,4.45,1.94,1.2,(1.4,-1.32),.345,[(-2.225,.86),(-1.8,.94),(-1.2,.93),(-.2,.86),(.8,.84),(1.4,.82),(2.225,.52)],(.98,.12,-.62,-1.62,1.2),suelo=.14,faros='fino',ala=True,doble=True,lam=.045,arco=.4,hombro=.06,paragolpes='p'); [m.caja(-.95,q*.945,.62,.36,.04,.16,'#0d0e12',b=.02) for q in(1,-1)]; return dict(l=4.45,w=1.94,r=.345,e=[1.4,-1.32],v=.85,h=1.2)
@V
def clasico(m): turismo(m,4.75,1.88,1.34,(1.5,-1.35),.345,[(-2.375,.86),(-1.9,.94),(-1.0,.94),(.6,.9),(1.7,.88),(2.375,.76)],(.72,.05,-.85,-1.72,1.34),suelo=.2,faros='redondo',franja=True,doble=True,lam=.03,arco=.42); return dict(l=4.75,w=1.88,r=.345,e=[1.5,-1.35],v=.81,h=1.34)
@V
def descapotable(m): turismo(m,4.05,1.76,1.24,(1.28,-1.22),.325,[(-2.025,.76),(-1.5,.87),(-.9,.86),(.5,.85),(1.3,.83),(2.025,.62)],(.78,.38,-.6,-.86,1.24),suelo=.17,faros='redondo',descap=True,doble=True,lam=.03,hombro=.07); return dict(l=4.05,w=1.76,r=.325,e=[1.28,-1.22],v=.77,h=1.1,asiento=[-.1,.36,.68])
@V
def camioneta(m):
    turismo(m,5.1,1.9,1.72,(1.65,-1.5),.39,[(-2.55,1.0),(-1.9,1.03),(-.2,1.04),(.9,1.04),(1.8,1.0),(2.55,.9)],(1.12,.55,-.32,-.5,1.72),suelo=.34,faros='alto',moldura='#2a2b31',arco=.47,ventanas=2)
    m.caja(-1.55,0,1.03,1.75,1.5,.05,'#1f2126'); [m.caja(-1.55,q*.82,1.09,1.85,.12,.08,NEG,b=.02) for q in(1,-1)]; m.caja(-2.44,0,1.09,.1,1.5,.08,NEG,b=.02); m.tubo([(-.62,.7,1.06),(-.66,.66,1.66),(-.66,-.66,1.66),(-.62,-.7,1.06)],.04,NEG); m.caja(-1.2,.3,1.2,.7,.6,.28,'#b98a5c',b=.02); m.caja(-1.95,-.25,1.16,.55,.7,.2,'#8a6a4c',b=.02); m.cil(-1.3,-.35,1.2,.3,.2,GOMA,MATE,'z',18,b=.05); return dict(l=5.1,w=1.9,r=.39,e=[1.65,-1.5],v=.82,h=1.72)
@V
def furgo(m):
    P=[(-2.55,2.12),(-2.3,2.2),(.95,2.2),(1.2,2.1),(1.98,1.2),(2.2,1.12),(2.55,1.0)]; l,li=furgon(m,5.1,1.98,2.2,(1.62,-1.55),.36,P)
    m.rejilla([[(x+.012+.05*(1-k*k),k*(.86-.0*(x)),li(x)+.028+.02*(1-k*k)) for k in np.linspace(-.92,.92,9)] for x in(1.3,1.6,1.9)],'#24323f',CRIS,60); ventana(m,l,.78,1.42,1.22,1.86,inc=-.42); m.rejilla([[(x,q*(l(z,x)+.004),z) for z in(.4,2.0)] for x in(.6,.612) for q in(1,)],'#0c0d10')
    for x in(.62,-.95): [m.rejilla([[(x+e,q*(l(z,x)+.005),z) for z in np.linspace(.34,2.02,5)] for e in(-.007,.007)],'#0c0d10') for q in(1,-1)]
    [m.caja(x,l(1.05)+.0,1.05,.18,.03,.035,MET,CROM,espejo=True) for x in(.78,-.82)]; [m.rejilla([[(x,q*(l(z,x)+.008),z) for z in(.92,1.02)] for x in(-2.4,.5)],'#f2efe8',PINT2) for q in(1,-1)]; ventana(m,l,-2.2,-1.1,1.3,1.86); m.caja(-1.6,0,2.24,.6,.5,.06,'#d9d5cb',b=.02)
    m.caja(2.53,.66,.86,.1,.34,.2,'#fdf8ea',FARO,b=.03,espejo=True); m.caja(2.55,0,.84,.05,.8,.18,'#15161b',b=.02); [m.caja(2.58,0,.79+.05*k,.012,.78,.014,MET,CROM) for k in range(3)]; m.caja(2.5,0,.42,.16,1.86,.26,NEG,b=.05); m.caja(-2.5,0,.42,.16,1.86,.24,NEG,b=.05); m.caja(2.59,0,.46,.02,.44,.1,BL); m.caja(-2.56,0,.72,.02,.44,.1,BL); m.caja(-2.54,.86,.95,.06,.13,.42,'#e23a30',PILO,b=.02,espejo=True); m.caja(-2.555,.42,1.58,.03,.66,.52,'#24323f',CRIS,espejo=True); m.caja(-2.56,0,1.3,.02,.014,1.6,'#0c0d10'); m.caja(1.55,1.09,1.32,.09,.18,.28,NEG,b=.03,espejo=True); return dict(l=5.1,w=1.98,r=.36,e=[1.62,-1.55],v=.86,h=2.2)
@V
def bus(m):
    P=[(-4.9,2.9),(-4.7,3.0),(4.6,3.0),(4.9,2.86)]; l,li=furgon(m,9.8,2.44,3.0,(2.75,-2.6),.47,P,suelo=.3)
    for j in range(6): x=-4.45+1.42*j; (ventana(m,l,x,x+1.34,1.32,2.42,'#31475a',LUZI if 0 else CRIS))
    for q in(1,-1): m.rejilla([[(x,q*(l(z)+.007),z) for z in(1.26,2.48)] for x in(-4.55,4.6)],'#15161b'); m.rejilla([[(x,q*(l(z)+.008),z) for z in(.95,1.12)] for x in(-4.8,4.8)],'#f0c65f',PINT2); m.rejilla([[(x,q*(l(z)+.02),z) for z in(2.56,2.78)] for x in(.2,3.2)],'#ffb648',LUZI)
    for x in(4.05,): [m.caja(x-.24+.48*k,l(1.4)+.012,1.4,.44,.03,1.98,'#1d2a36',CRIS,espejo=True) for k in(0,1)]; m.caja(x,l(1.4)+.004,1.4,1.0,.03,2.1,NEG,espejo=True)
    m.caja(4.905,0,1.95,.05,2.1,1.35,'#24323f',CRIS,b=.02); m.caja(4.9,0,1.95,.04,2.2,1.46,NEG,b=.02); m.caja(4.93,0,2.72,.03,1.5,.2,'#ffb648',LUZI); m.caja(4.9,.88,.86,.1,.34,.2,'#fdf8ea',FARO,b=.03,espejo=True); m.caja(4.88,0,.5,.14,2.3,.3,NEG,b=.05); m.caja(4.96,0,.6,.02,.46,.11,BL); m.caja(-4.88,0,.5,.14,2.3,.3,NEG,b=.05); m.caja(-4.9,1.02,1.1,.06,.14,.5,'#e23a30',PILO,b=.02,espejo=True); m.caja(-4.91,0,2.2,.04,1.7,.8,'#24323f',CRIS); m.caja(-1.6,0,3.1,2.4,1.5,.26,'#dcd8ce',b=.06); m.caja(2.4,0,3.06,1.2,1.3,.16,'#dcd8ce',b=.05); m.caja(4.95,1.36,2.2,.1,.12,.42,NEG,b=.03,espejo=True); return dict(l=9.8,w=2.44,r=.47,e=[2.75,-2.6],v=1.1,h=3.1)
@V
def moto(m):
    m.caja(-.42,0,.62,.78,.36,.34,'#ffffff',PINT,b=.13); m.caja(-.4,0,.82,.8,.32,.11,'#5a3626',b=.05); m.caja(0,0,.34,.62,.34,.08,'#2a2b31',b=.03); m.poli([(.28,-.19,.34),(.5,-.2,.98),(.56,-.2,.98),(.36,-.19,.32)],(0,.38,0),'#ffffff',PINT); m.caja(.53,0,.99,.14,.3,.2,'#ffffff',PINT,b=.06); m.cil(.61,0,1.0,.075,.06,'#fdf8ea',FARO,'x',14); m.tubo([(.44,.34,1.1),(.5,.2,1.12),(.5,-.2,1.12),(.44,-.34,1.1)],.018,NEG); m.caja(.44,.33,1.1,.05,.14,.045,NEG,b=.015,espejo=True); m.tubo([(.52,.12,.95),(.68,.09,.3)],.026,MET,CROM,espejo=True); m.caja(.66,0,.53,.36,.16,.06,'#ffffff',PINT,b=.025); m.caja(-.82,0,.66,.06,.2,.09,'#e23a30',PILO,b=.02); m.caja(-.83,0,.5,.02,.18,.12,BL); m.cil(-.62,-.17,.36,.05,.42,MET,CROM,'x',10); m.tubo([(.46,.28,1.12),(.44,.34,1.3)],.01,NEG,espejo=True); m.caja(.44,.36,1.33,.02,.12,.08,NEG,b=.015,espejo=True); return dict(l=1.85,w=.5,r=.26,e=[.68,-.6],v=0,h=1.15,asiento=[-.32,0,.88],dos=1)
@V
def kart(m):
    m.caja(0,0,.16,1.5,.62,.06,'#2a2b31',b=.02); m.tubo([(.75,-.5,.18),(.95,-.3,.18),(.95,.3,.18),(.75,.5,.18)],.035,NEG); m.caja(.72,0,.3,.55,.5,.2,'#ffffff',PINT,b=.09); m.caja(-.02,.44,.24,.72,.18,.2,'#ffffff',PINT,b=.07,espejo=True); m.caja(-.28,0,.34,.46,.46,.12,NEG,b=.05); m.caja(-.48,0,.5,.1,.44,.26,NEG,b=.04,rot=('Y',-.2)); m.caja(-.72,-.26,.36,.3,.26,.26,'#8a8f97',CROM,b=.03); m.cil(-.78,-.3,.5,.06,.1,MET,CROM,'z',10); m.tubo([(.3,0,.3),(.14,0,.62)],.022,MET,CROM)
    ring=[[(.12-.12*math.sin(t)*.5+.016*math.sin(u),(.15+.016*math.cos(u))*math.cos(t),.64+(.15+.016*math.cos(u))*math.sin(t)*.87) for u in np.linspace(0,2*math.pi,7)] for t in np.linspace(0,2*math.pi,17)]; m.rejilla(ring,NEG,MATE,70); m.caja(.99,0,.3,.02,.24,.2,BL); m.caja(-.95,0,.22,.08,.9,.1,NEG,b=.03); return dict(l=1.95,w=1.0,r=.16,e=[.62,-.66],v=.5,h=.8,asiento=[-.24,0,.44])
@V
def rueda_a(m): rueda(m,0); return dict(l=2,w=.62,h=1)
@V
def rueda_b(m): rueda(m,1); return dict(l=2,w=.62,h=1)
# ---------------- sombra de contacto, normales y empaquetado
def saca(f):
    m=Malla(); info=f(m); P=[]; N=[]; C=[]; T=[]; tris=[]
    rng=np.random.default_rng(3)
    for bm,col,mat,ang in m.P:
        me=bpy.data.meshes.new('q'); [setattr(fa,'smooth',True) for fa in bm.faces]; bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(ang)); me.calc_loop_triangles(); cn=me.corner_normals
        for tr in me.loop_triangles:
            if tr.area<1e-7: continue
            t=[]
            for li in tr.loops: P.append(tuple(me.vertices[me.loops[li].vertex_index].co)); N.append(tuple(cn[li].vector)); C.append(col); T.append(mat); t.append(len(P)-1)
            tris.append(t)
        bpy.data.meshes.remove(me)
    P=np.array(P); N=np.array(N); C=np.array(C); T=np.array(T); tris=np.array(tris)
    bv=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(t) for t in tris]); D=rng.normal(size=(40,3)); D/=np.linalg.norm(D,axis=1)[:,None]; ao={}
    A=np.ones(len(P)); suelo=not f.__name__.startswith('rueda')
    for k in range(len(P)):
        key=(*np.round(P[k],3),*np.round(N[k],1))
        if key not in ao:
            p,n=Vector(P[k]),Vector(N[k]); p=p+n*.012; h=s=0
            for d in D:
                w=float(np.dot(d,N[k]))
                if w<=.05: continue
                s+=w; v=Vector(d); q=bv.ray_cast(p,v,1.2)
                if q[0] is not None: h+=w*(1-.6*q[3]/1.2)
                elif suelo and d[2]<0 and P[k][2]/-d[2]<1.6: h+=w*.55
            ao[key]=1-h/max(s,1e-6)
        A[k]=ao[key]
    C=C*(.34+.66*np.clip(A*1.12,0,1)[:,None]); Q={}; V_=[]; I=[]
    for t in tris:
        for k in t:
            key=(*np.round(P[k]*500).astype(int),*np.round(N[k]*100).astype(int),*np.round(C[k]*255).astype(int),int(T[k]))
            if key not in Q: Q[key]=len(V_); V_.append(key)
            I.append(Q[key])
    return info,np.array(V_),np.array(I)
def exporta():
    out=bytearray(); mods={}
    for k,f in MODELOS.items():
        info,v,i=saca(f); assert len(v)<65536; e=dict(info,n=len(v),i=len(i),p=len(out)); g=lambda a,b,c:np.stack([a,c,-b],1)
        pos=np.zeros((len(v),4),np.int16); pos[:,:3]=g(v[:,0],v[:,1],v[:,2]); nor=np.zeros((len(v),4),np.int8); nor[:,:3]=np.clip(g(v[:,3],v[:,4],v[:,5])*1.27,-127,127); col=np.zeros((len(v),4),np.uint8); col[:,:3]=v[:,6:9]; col[:,3]=v[:,9]
        out+=pos.tobytes(); e['q']=len(out); out+=nor.tobytes(); e['c']=len(out); out+=col.tobytes(); e['x']=len(out); out+=i.astype(np.uint16).tobytes(); out+=b'\0'*(-len(out)%8); mods[k]=e; print(k,'vert',len(v),'tris',len(i)//3,flush=True)
    open(HERE+'/../../assets/mundo/coches.bin','wb').write(out); open(HERE+'/../../src/coches-datos.js','w').write('/* Generado por herramientas/salas/vehiculos.py. Posicion int16 (1/500 m), normal int8, color y material uint8. */\nconst COCHES='+json.dumps(mods,separators=(',',':'))+';\n'); print('bin',len(out))
def ver(nombres,sal='/tmp/coches.png'):
    """Hoja de vistas con Cycles, para revisar las formas."""
    from PIL import Image; ims=[]
    for k in nombres:
        bpy.ops.wm.read_factory_settings(use_empty=True); info,v,i=saca(MODELOS[k]); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=14; sc.cycles.use_denoising=False; sc.view_settings.view_transform='Standard'; sc.render.resolution_x=460; sc.render.resolution_y=300
        def malla(v,i,loc=(0,0,0),sca=(1,1,1),rot=0):
            me=bpy.data.meshes.new(k); me.from_pydata([tuple(p) for p in v[:,:3]/500],[],[tuple(t) for t in i.reshape(-1,3)]); me.validate(); a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([(v[:,6:9]/255)**2.2*np.where(v[:,9:10]==PINT,np.array([[.75,.12,.1]]),1),np.ones((len(v),1))],1).ravel()); mt=me.attributes.new('m','INT','POINT'); mt.data.foreach_set('value',v[:,9].astype(int)); [me.materials.append(M_[j]) for j in range(9)]
            me.polygons.foreach_set('material_index',[int(v[q.vertices[0],9]) for q in me.polygons]); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.normals_split_custom_set_from_vertices([tuple(q) for q in v[:,3:6]/100]); o=bpy.data.objects.new(k,me); o.location=loc; o.scale=sca; o.rotation_euler[2]=rot; sc.collection.objects.link(o); return o
        M_=[]
        for j in range(9):
            q=bpy.data.materials.new(str(j)); q.use_nodes=True; p=next(n for n in q.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); at=q.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name='c'; q.node_tree.links.new(at.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value={0:.8,1:.3,2:.08,3:.25}.get(j,.5); p.inputs['Metallic'].default_value=.8 if j==3 else 0
            if j in(4,5,7): q.node_tree.links.new(at.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.7
            M_.append(q)
        malla(v,i)
        if 'e' in info:
            _,rv,ri=saca(MODELOS['rueda_a'])
            for e in info['e']:
                for q in((1,-1) if info['v'] else (1,)): malla(rv,ri,(e,q*info['v'],info['r']),(info['r'],)*3,0 if q>0 else math.pi)
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.6,.75,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8; su=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); su.data.energy=3; su.rotation_euler=(.8,-.6,0); sc.collection.objects.link(su); bpy.ops.mesh.primitive_plane_add(size=40)
        cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='ORTHO'; cam.ortho_scale=info['l']*1.25
        for az,el in((-55,18),(-90,8),(-128,22),(0,10)):
            a,b=math.radians(az),math.radians(el); d=Vector((math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))); co.location=d*20+Vector((0,0,info['h']/2)); co.rotation_euler=d.to_track_quat('Z','Y').to_euler(); sc.render.filepath='/tmp/_v.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open('/tmp/_v.png').convert('RGB').copy())
    o=Image.new('RGB',(460*4,300*len(nombres))); [o.paste(q,(j%4*460,j//4*300)) for j,q in enumerate(ims)]; o.save(sal)
if __name__=='__main__': ver(sys.argv[2:] or [k for k in MODELOS if k[:5]!='rueda']) if sys.argv[1:2]==['ver'] else exporta()
