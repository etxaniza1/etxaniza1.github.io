"""Motor y catalogo de exteriores. Mismas reglas que las salas: metros, misma inclinacion de camara.
Cada zona se hornea por losetas, de dia y de noche, con los objetos sueltos en un atlas para tapar al personaje."""
import bpy, math, random, os, numpy as np
import motor
from motor import Item, Room, M, mat, rgb, U, FY, ELEV, ASPECT
import muebles as F
PXE=44; S_EXT=PXE/U; TILE=704
_x={}; _mesh={}; NIGHT=[]
HERE=os.path.dirname(os.path.abspath(__file__))
def xm(name,cols,scale=1.,kind='noise',rough=.85,**k):
    """Material de exterior en coordenadas del mundo; `cols` = 2 o 3 tonos."""
    key=(name,tuple(cols),scale,kind)
    if key in _x: return _x[key]
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value=rough
    g=N.new('ShaderNodeNewGeometry'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sep.inputs[0])
    def noise(sc,det=4,vec=None):
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; L.new(vec or g.outputs['Position'],n.inputs['Vector']); return n.outputs[0]
    def ramp(f,cs,lo=.36,hi=.64):
        r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=lo; e[1].position=hi; e[0].color=(*rgb(cs[0]),1); e[1].color=(*rgb(cs[-1]),1)
        if len(cs)>2: q=e.new((lo+hi)/2); q.color=(*rgb(cs[1]),1)
        L.new(f,r.inputs[0]); return r.outputs[0]
    def mul(a,b,f): x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=f; L.new(a,x.inputs[6]); L.new(b,x.inputs[7]); return x.outputs[2]
    if kind=='noise': out=mul(ramp(noise(.7*scale),cols),ramp(noise(9*scale),['#8f8f8f','#ffffff'],.3,.6),.5)
    elif kind=='leaf':
        r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].color=(*rgb(cols[0]),1); e[1].color=(*rgb(cols[-1]),1); q=e.new(.55); q.color=(*rgb(cols[1]),1); L.new(g.outputs['Random Per Island'],r.inputs[0]); out=r.outputs[0]
        p.inputs['Subsurface Weight'].default_value=0
    else:   # aparejos: suelo (x,y) o muro (x+y,z)
        wall=k.get('wall',False); c=N.new('ShaderNodeCombineXYZ')
        if wall: a=N.new('ShaderNodeMath'); L.new(sep.outputs[0],a.inputs[0]); L.new(sep.outputs[1],a.inputs[1]); L.new(a.outputs[0],c.inputs[0]); L.new(sep.outputs[2],c.inputs[1])
        else: L.new(sep.outputs[0],c.inputs[0]); L.new(sep.outputs[1],c.inputs[1])
        w,h,mo,off={'brick':(.24,.075,.007,.5),'slab':(.6,.6,.012,0),'slab2':(1.0,.5,.012,.5),'cobble':(.2,.13,.014,.5),'siding':(6,.17,.012,.3),'plank':(2.2,.15,.01,.37),'tile':(.26,.2,.02,.5),'stone':(.5,.26,.02,.5),'board':(.2,8,.012,0)}[kind]
        b=N.new('ShaderNodeTexBrick'); L.new(c.outputs[0],b.inputs['Vector']); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=w*scale; b.inputs['Row Height'].default_value=h*scale; b.inputs['Mortar Size'].default_value=mo; b.offset=off
        b.inputs['Color1'].default_value=(*rgb(cols[0]),1); b.inputs['Color2'].default_value=(*rgb(cols[1]),1); b.inputs['Mortar'].default_value=(*rgb(cols[2] if len(cols)>2 else motor_dark(cols[0])),1)
        out=mul(mul(b.outputs[0],ramp(noise(.6),['#a8a49c','#ffffff'],.35,.6),.45),ramp(noise(14),['#9a9a9a','#ffffff'],.3,.55),.35)
    L.new(out,p.inputs['Base Color'])
    if k.get('metal'): p.inputs['Metallic'].default_value=k['metal']
    _x[key]=m; return m
def motor_dark(h,f=.6): return '#'+''.join(f'{int(int(h[i:i+2],16)*f):02x}' for i in (1,3,5))
def lit(col,day=.0,night=3.,base='#2c3f55',rough=.12):
    """Cristal o lampara: reflejo de dia, luz propia de noche."""
    key=('lit',col,day,night,base)
    if key in _x: return _x[key]
    m=bpy.data.materials.new('lit'); m.use_nodes=True; p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value=(*rgb(base),1); p.inputs['Roughness'].default_value=rough; p.inputs['Emission Color'].default_value=(*rgb(col),1); p.inputs['Emission Strength'].default_value=day; NIGHT.append((p,day,night)); _x[key]=m; return m
_M=motor.M
def anymat(v): return v if isinstance(v,bpy.types.Material) else _M(v)
motor.M=anymat
WARM,COOL,DARK='#ffc46b','#9fdcff','#33415a'
# ---------- vegetacion hoja a hoja
def quads(P,Nn,size,rng,name):
    """P puntos, Nn normales -> malla de hojas cuadradas."""
    n=len(P); t=rng.normal(size=(n,3)); t-=Nn*(t*Nn).sum(1,keepdims=True); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; b=np.cross(Nn,t); s=(size*rng.uniform(.6,1.25,n))[:,None]
    v=np.stack([P-t*s-b*s*.6,P+t*s-b*s*.6,P+t*s+b*s*.6,P-t*s+b*s*.6],1).reshape(-1,3); me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],np.arange(n*4).reshape(-1,4).tolist()); return me
def crown(key,blobs,density,size,seed):
    if key in _mesh: return _mesh[key]
    rng=np.random.default_rng(seed); P=[];Q=[]
    for x,y,z,r in blobs:
        k=int(density*r*r); d=rng.normal(size=(k,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); P.append(np.array([x,y,z])+d*(r*rng.uniform(.72,1.06,k))[:,None]*[1,1,.86]); q=d+rng.normal(size=(k,3))*.45+[0,0,.25]; Q.append(q/np.linalg.norm(q,axis=1,keepdims=True))
    _mesh[key]=quads(np.concatenate(P),np.concatenate(Q),size,rng,key); return _mesh[key]
LEAF={'verde':('#2f5a34','#4c7f3f','#8db35a'),'oscuro':('#20432f','#356144','#5d8a55'),'cerezo':('#b0597a','#e39ab0','#f9dbe0'),'otono':('#a4522c','#d08236','#eebf5c'),'olivo':('#5a6b46','#84946a','#b5bd8f'),'seto':('#28502f','#3d6f3b','#6a9a4c')}
class Zone(Room):
    def __init__(s,x0,x1,y0,y1,z=6):
        motor.reset(); _x.clear(); _mesh.clear(); NIGHT.clear(); s.col=bpy.context.scene.collection; s.H=2.6; s.x0,s.x1,s.y0,s.y1,s.ztop=x0,x1,y0,y1,z; s.items=[];s.lamps=[];s.blocks=[];s.cars=[]; s.poly=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    def ob(s,me,x,y,z=0,rz=0,sc=1,m=None,n=0,smooth=False):
        if not me.materials: me.materials.append(None)
        o=bpy.data.objects.new('o',me); o.location=(x,-y,z); o.rotation_euler[2]=rz; o.scale=(sc,sc,sc) if not isinstance(sc,tuple) else sc; s.col.objects.link(o); o['n']=n
        if m is not None: o.material_slots[0].link='OBJECT'; o.material_slots[0].material=anymat(m)
        return o
    def ground(s,x0,y0,x1,y1,m,z=0.,h=None):
        if h: i=s.deco(x1-x0,y1-y0,(x0+x1)/2,y1); return i.box(0,0,z,x1-x0,y1-y0,h,m,.02)
        s.gz=getattr(s,'gz',0)+1; z+=s.gz*.0007; me=bpy.data.meshes.new('g'); me.from_pydata([(x0,-y0,z),(x1,-y0,z),(x1,-y1,z),(x0,-y1,z)],[],[(0,3,2,1)]); return s.ob(me,0,0,0,m=m)
    def poly_ground(s,pts,m,z=0.):
        s.gz=getattr(s,'gz',0)+1; z+=s.gz*.0007; me=bpy.data.meshes.new('g'); me.from_pydata([(x,-y,z) for x,y in pts],[],[tuple(range(len(pts)))]); return s.ob(me,0,0,0,m=m)
    # --- hierba en manojos, evitando caminos
    def grass(s,x0,y0,x1,y1,avoid=(),dens=95,seed=1,tone='verde',flowers=.012):
        rng=np.random.default_rng(seed); n=int((x1-x0)*(y1-y0)*dens); x=rng.uniform(x0,x1,n); y=rng.uniform(y0,y1,n); k=np.ones(n,bool)
        for a,b,c,d in avoid: k&=~((x>a)&(x<c)&(y>b)&(y<d))
        clump=(np.sin(x*1.7+np.cos(y*2.1)*2)+np.sin(y*3.1+x*.6))*.5; k&=rng.uniform(-1.3,1,n)<clump+.35; x,y=x[k],y[k]; n=len(x); h=rng.uniform(.05,.15,n); w=.018; a=rng.uniform(-.06,.06,n)
        v=np.stack([np.stack([x-w,-y,0*x],1),np.stack([x+w,-y,0*x],1),np.stack([x+a,-y+rng.uniform(-.03,.03,n),h],1)],1).reshape(-1,3); me=bpy.data.meshes.new('gr'); me.from_pydata(v.tolist(),[],np.arange(n*3).reshape(-1,3).tolist()); s.ob(me,0,0,m=xm('blade',('#4d7a38','#6f9a45','#a5c063'),kind='leaf'))
        f=int(n*flowers)
        if f:
            j=rng.choice(n,f,False); P=np.stack([x[j],-y[j],rng.uniform(.08,.16,f)],1); N=np.tile([0,-.6,.8],(f,1))
            for c in range(3): q=slice(c,None,3); s.ob(quads(P[q],N[q],.035,rng,'fl'),0,0,m=('#f6efe0','#f0c65f','#d987a2')[c])
    def tree(s,x,y,h=4.6,kind='verde',seed=0,item=True,r=1.5):
        v=seed%3; rr=random.Random(v*7+3); key=f'crown{v}{r}'; bl=[(0,0,0,r*.82)]+[(math.cos(a)*r*rr.uniform(.6,.85),math.sin(a)*r*.5,rr.uniform(-.42,.5)*r,r*rr.uniform(.36,.58)) for a in [j*1.05+rr.random()*.4 for j in range(6)]]+[(rr.uniform(-.3,.3)*r,0,r*.62,r*.55)]
        me=crown(key,bl,620,.062,v+5); i=s.item('tree',.4,.34,x,y) if item else s.deco(.4,.34,x,y); n=i.n; bark=xm('bark',('#4a372b','#6b5140','#8a6d55'),3); t=h-r*1.3
        i.cyl(0,0,0,.17,t*.6,bark,.12,b=0); i.cyl(0,0,t*.55,.12,t*.6,bark,.07,b=0)
        for a in(-1,1): o=i.cyl(a*.03,0,t*.7,.06,t*.36,bark,.03,b=0); o.rotation_euler[1]=a*.55
        X,Y=i.at(0,0); o=s.ob(me,X,Y,t+r*.45,rz=seed*1.3,m=xm('leaf',LEAF[kind],kind='leaf'),n=n)
        i.ball(0,0,t+r*.45,r*.66,xm('core',(motor_dark(LEAF[kind][0],.7),LEAF[kind][0]),2),1,1,.85,2); return i
    def bush(s,x,y,w=.9,kind='seto',seed=0,item=False,h=.55):
        v=seed%3; me=crown(f'bush{v}',[(0,0,0,.34),(-.25,.02,-.04,.26),(.26,-.02,-.05,.27),(.05,.05,.12,.24)],900,.04,v+20); i=s.item('bush',w,.4,x,y) if item else s.deco(w,.4,x,y); X,Y=i.at(0,0); s.ob(me,X,Y,h*.5,rz=seed,sc=(w/1.05,.8,h/.5),m=xm('leaf',LEAF[kind],kind='leaf'),n=i.n); i.ball(0,0,h*.42,w*.3,xm('core',(motor_dark(LEAF[kind][0],.7),LEAF[kind][0]),2),1.2,.8,.8,2); return i
    def hedge(s,x0,x1,y,h=.8,kind='seto',seed=1,item=True):
        w=x1-x0; i=s.item('hedge',w,.45,(x0+x1)/2,y) if item else s.deco(w,.45,(x0+x1)/2,y); rng=np.random.default_rng(seed); n=int(w*(h+.45)*330); f=rng.random(n)<.62; P=np.stack([rng.uniform(-w/2,w/2,n),np.where(f,-.2,rng.uniform(-.2,.2,n)),np.where(f,rng.uniform(.03,h,n),h)],1)+rng.normal(size=(n,3))*.025; N=np.where(f[:,None],[0,-1,.35],[0,-.2,1])+rng.normal(size=(n,3))*.5; N/=np.linalg.norm(N,axis=1,keepdims=True)
        X,Y=i.at(0,0); s.ob(quads(P,N,.045,rng,'h'),X,Y,m=xm('leaf',LEAF[kind],kind='leaf'),n=i.n); i.box(0,0,0,w-.06,.34,h-.05,xm('core',(motor_dark(LEAF[kind][0],.7),LEAF[kind][0]),2),.04); return i
    def palm(s,x,y,h=4.6,seed=0,item=True):
        r=random.Random(seed); i=s.item('palma',.4,.34,x,y) if item else s.deco(.4,.34,x,y); lean=r.uniform(-.5,.5); bark=xm('pbark',('#7d6248','#a5845f','#c2a47a'),4); k=14
        for j in range(k): t=j/k; i.cyl(lean*t*t,0,h*t,.15-.05*t,h/k+.03,bark,.17-.05*t,n=10,b=0)
        rng=np.random.default_rng(seed); V=[];
        for j in range(15):
            a=j*2.4+r.uniform(-.2,.2); L=r.uniform(1.5,2.1); up=r.uniform(.1,.7)
            for q in range(26):
                t=q/26; px=math.cos(a)*L*t; py=math.sin(a)*L*t; pz=up*L*t-1.15*L*t*t*.75; wl=.42*math.sin(math.pi*min(1,t*1.1+.08))
                for sg in(-1,1): ex=px-math.sin(a)*sg*wl+math.cos(a)*.12; ey=py+math.cos(a)*sg*wl+math.sin(a)*.12; V+=[(px,py,pz),(px+math.cos(a)*.075,py+math.sin(a)*.075,pz),(ex,ey,pz-.17)]
        me=bpy.data.meshes.new('pf'); me.from_pydata(V,[],[(j,j+1,j+2) for j in range(0,len(V),3)]); X,Y=i.at(lean,0); s.ob(me,X,Y,h,m=xm('leaf',('#3c6b3a','#5f8f46','#a3b963'),kind='leaf'),n=i.n); [i.ball(lean+.1*math.cos(q),.1*math.sin(q),h-.12,.09,'#7a5236',lvl=2) for q in(0,2,4)]; return i
    # --- mobiliario urbano
    def lamp(s,x,y,kind='farol',h=3.4):
        i=s.item('lamp',.3,.26,x,y); d=xm('iron',('#26303a','#38444f'),4,metal=.4); i.cyl(0,0,0,.12,.3,d,.08); i.cyl(0,0,.28,.045,h-.5,d)
        if kind=='farol': i.box(0,0,h-.3,.26,.26,.36,lit(WARM,.15,16,'#f3e3bd')); [i.box(a*.13,b*.13,h-.32,.025,.025,.4,d) for a in(-1,1) for b in(-1,1)]; i.cyl(0,0,h+.08,.24,.16,d,.04); s.glow(i,0,.3,h-.2,95)
        else: i.box(.35,0,h-.24,.8,.06,.06,d); i.box(.68,0,h-.3,.36,.16,.07,lit('#fff0cf',.1,22,'#e9e6dc')); s.glow(i,.68,.2,h-.4,120,'#ffe2ae')
        return i
    def glow(s,i,x,y,z,p,col='#ffbf70',r=.12): i.light(x,y,z,p,col,r); s.col.objects[-1]['night']=p; s.col.objects[-1].data.energy=0
    def text(s,i,x,y,z,t,size,m,ry=0):
        c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=.012
        if 'jersey' not in bpy.data.fonts: f=bpy.data.fonts.load(os.path.join(HERE,'jersey.ttf')); f.name='jersey'
        c.font=bpy.data.fonts['jersey']; o=bpy.data.objects.new('t',c); X,Y=i.at(x,y); o.location=(X,-Y,z); o.rotation_euler=(math.pi/2,0,0); c.materials.append(anymat(m)); s.col.objects.link(o); o['n']=i.n
    def fence(s,x0,x1,y,h=.85,col=('#ece4d4','#d8cdb8'),item=True,kind='picket'):
        w=x1-x0; i=s.item('fence',w,.12,(x0+x1)/2,y) if item else s.deco(w,.12,(x0+x1)/2,y); m=xm('fp',col,3)
        if kind=='picket':
            for z in(.2,h-.26): i.box(0,-.03,z,w,.035,.07,m)
            n=int(w/.15)
            for j in range(n+1): u=-w/2+w*j/n; i.box(u,0,.03,.085,.022,h-.06+(.0 if j%2 else .03),m,.01)
            for j in range(int(w/1.9)+1): i.box(-w/2+min(w,j*1.9),-.02,0,.1,.1,h+.1,m,.015); 
        if kind=='wall':
            i.box(0,0,0,w,.16,h*.62,xm('st',('#b7aa95','#a89a85','#847864'),1,'stone',wall=True)); i.box(0,0,h*.62,w,.22,.06,xm('cap',('#cfc5b2','#b9ae9a'),2)); d=xm('iron',('#26303a','#38444f'),4,metal=.4); n=int(w/.16); [i.box(-w/2+w*j/n,0,h*.66,.022,.022,h*.42,d,0) for j in range(n+1)]; i.box(0,0,h*1.04,w,.03,.03,d)
        if kind=='rail': d=xm('iron2',('#3e5560','#4d6874'),4,metal=.3); [i.box(0,0,z,w,.035,.035,d) for z in(.35,.65,h)]; n=max(1,round(w/1.5)); [i.cyl(-w/2+w*j/n,0,0,.035,h+.02,d) for j in range(n+1)]
        return i
    def bin(s,x,y): i=s.item('bin',.42,.36,x,y); i.cyl(0,0,.05,.18,.68,xm('bg',('#35564c','#446a5e'),3),.2); i.cyl(0,0,.73,.21,.05,F.INK); i.cyl(0,0,.05,.185,.04,F.INK); return i
    def mailbox(s,x,y): i=s.item('mail',.42,.36,x,y,0,'Buzón'); i.cyl(0,0,0,.05,.75,F.INK); i.box(0,0,.75,.42,.34,.42,xm('mb',('#a93a34','#c04a40'),2),.05); i.box(0,.175,1.0,.26,.01,.04,F.INK,0); s.text(i,0,.18,.87,'CORREO',.09,'#fff6e4'); return i
    def bike(s,x,y,c='#4d7f86'):
        i=s.item('bike',1.6,.3,x,y); d=F.INK
        for u in(-.5,.5): 
            for a in range(24): q=a*math.pi/12; i.box(u+math.cos(q)*.31,0,.32+math.sin(q)*.31,.09,.035,.03,d,0) if False else i.cyl(u+math.cos(q)*.31,0,.32+math.sin(q)*.31,.026,.05,d,ax='y',n=6)
            [i.box(u,0,.32,.6,.01,.01,F.ST,0).rotation_euler.__setitem__(1,q) for q in(0,1.05,2.1)]
        def bar(a,b,r=.022,m=c):
            L=math.hypot(b[0]-a[0],b[1]-a[1]); o=i.box((a[0]+b[0])/2,0,(a[1]+b[1])/2-r,L,.04,2*r,m,0); o.rotation_euler[1]=-math.atan2(b[1]-a[1],b[0]-a[0])
        bar((-.5,.32),(-.15,.75)); bar((-.5,.32),(0,.32)); bar((0,.32),(.38,.78)); bar((-.15,.75),(.36,.8)); bar((-.13,.8),(0,.32)); bar((.5,.32),(.36,.95)); i.box(-.16,0,.84,.26,.1,.05,F.INK,.02); i.box(.34,0,.96,.05,.44,.03,F.ST); i.box(.56,0,.66,.3,.28,.22,xm('wick',('#a9824f','#c39c63'),4)); return i
    def planter(s,x,y,w=1.1,kind='seto',seed=0,fl=True):
        i=s.item('planter',w,.4,x,y); i.box(0,0,0,w,.38,.36,xm('pl',('#a77d58','#8f6847','#5d422f'),.8,'plank',wall=True),.015); X,Y=i.at(0,0); me=crown('bush1',[(0,0,0,.34),(-.25,.02,-.04,.26),(.26,-.02,-.05,.27),(.05,.05,.12,.24)],900,.04,21); s.ob(me,X,Y,.44,sc=(w/1.1,.55,.6),m=xm('leaf',LEAF[kind],kind='leaf'),n=i.n)
        if fl: r=random.Random(seed); [i.ball(r.uniform(-w/2+.1,w/2-.1),r.uniform(0,.18),r.uniform(.5,.62),.035,r.choice(['#e8705a','#f0c65f','#f7e9e4','#d987a2']),lvl=1) for _ in range(int(w*14))]
        return i
    def pole(s,x,y,h=6.8): i=s.item('post',.26,.24,x,y); m=xm('conc',('#8d8a84','#a19d96'),2); i.cyl(0,0,0,.13,h,m,.09); [i.box(0,0,z,1.5,.08,.1,m) for z in(h-.5,h-1.1)]; [i.cyl(q*.6,0,z+.1,.04,.1,'#d8d3c8') for q in(-1,1) for z in(h-.5,h-1.1)]; i.cyl(.28,.02,h-2.2,.2,.62,xm('trafo',('#6d777c','#7f8a8f'),2)); return i
    def wire(s,a,b,y,z,sag=.45):
        n=22; me=bpy.data.meshes.new('w'); V=[];Fc=[]
        for j in range(n+1): t=j/n; V+=[(a+(b-a)*t,-y,z-sag*4*t*(1-t)),(a+(b-a)*t,-y,z-sag*4*t*(1-t)+.028)]
        me.from_pydata(V,[],[(2*j,2*j+2,2*j+3,2*j+1) for j in range(n)]); s.ob(me,0,0,m='#20242c')
    def manhole(s,x,y): i=s.deco(.7,.7,x,y); i.cyl(0,0,.002,.33,.008,xm('mh',('#4a4c50','#5c5e62'),8),n=28)
    def car(s,x,y,c='#b9483f',n=0,rot=0,item=True):
        i=s.item('car',4.1,1.7,x,y) if item else Item(s,n,4.1,1.7,x,y); paint=mat(c,'gloss'); g=lit('#33485c',0,.0,'#24364a',.08)
        def prof(P,w,m,b=.05,yy=0):
            k=len(P); me=bpy.data.meshes.new('cp'); me.from_pydata([(a,q*w/2,z) for q in(-1,1) for a,z in P],[],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(e,k+e,k+(e+1)%k,(e+1)%k) for e in range(k)]); X,Y=i.at(0,yy); o=s.ob(me,X,Y,0,m=m,n=i.n); 
            if b: q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=3; q.limit_method='ANGLE'
        prof([(-2.03,.3),(2.02,.3),(2.06,.6),(1.98,.78),(1.05,.88),(.42,1.38),(-1.05,1.4),(-1.72,.96),(-2.06,.9)],1.6,paint); prof([(1.0,.9),(.46,1.32),(-1.02,1.34),(-1.6,.95),(-1.0,.9)],1.625,g,0); [i.box(u,.815,.86,.06,.02,.5,paint,0) for u in(-.98,-.12)]; i.box(-.05,.0,1.36,1.35,1.3,.05,paint,.02); i.box(0,.8,.3,2.1,.04,.1,F.INK,0); [i.box(u,.81,.42,.015,.012,.42,F.INK,0) for u in(-.98,-.12,.82)]
        for u in(-1.25,1.28): [i.cyl(u,q*.8,.32,.32,.2,F.INK,ax='y',n=22) for q in(-1,1)]; i.cyl(u,.83,.32,.19,.03,F.ST,ax='y',n=16)
        i.box(2.0,.52,.52,.07,.3,.14,lit('#fff2cf',.3,14,'#f4efe2')); i.box(-2.0,.52,.52,.07,.3,.14,lit('#ff4a3a',.2,6,'#a8332b')); [i.box(u,.82,.72,.16,.02,.03,F.ST) for u in(-.75,.12)]; i.box(2.04,0,.38,.06,1.5,.12,F.ST,.02); i.box(-2.05,0,.38,.06,1.5,.12,F.ST,.02); return i
    # --- arquitectura
    def win(s,i,x,y,z,w=.95,h=1.2,on=None,fr='#efe7d8',shut=None,box=False,seed=0,mull=2,sill=True):
        on=random.Random(f'{i.cx}{x}{z}{seed}').random()<.62 if on is None else on; gl=lit(random.Random(z*7+x).choice([WARM,'#ffd694','#ffb25c']),0,2.6,'#3b5468') if on else lit('#1d2a44',0,.25,'#2f4558'); m=xm('fr',(fr,motor_dark(fr,.88)),3)
        i.box(x,y,z,w,.05,h,gl,0); 
        for q in(-1,1): i.box(x+q*(w/2+.03),y+.02,z-.05,.08,.1,h+.12,m)
        i.box(x,y+.02,z+h,w+.14,.11,.09,m); i.box(x,y+.03,z+h*.55,w,.05,.045,m)
        for j in range(1,mull): i.box(x-w/2+w*j/mull,y+.03,z,.045,.05,h,m)
        if sill: i.box(x,y+.06,z-.1,w+.24,.18,.07,m)
        if on and h>.9: [i.box(x+q*w*.36,y+.028,z,w*.24,.012,h,xm('cu',('#e9ddc6','#d9c9ab'),5),0) for q in(-1,1)]
        if shut:
            sm=xm('sh'+shut,(shut,motor_dark(shut,.85),motor_dark(shut,.55)),.5,'siding',wall=True)
            for q in(-1,1): i.box(x+q*(w/2+.3),y+.03,z-.02,.42,.05,h+.04,sm)
        if box:
            i.box(x,y+.2,z-.3,w+.1,.26,.2,xm('fb',('#8a5a3c','#734a31'),2)); X,Y=i.at(x,y+.2); me=crown('bush1',[(0,0,0,.34),(-.25,.02,-.04,.26),(.26,-.02,-.05,.27),(.05,.05,.12,.24)],900,.04,21); s.ob(me,X,Y,z-.06,sc=(w/1.05,.42,.36),m=xm('leaf',LEAF['verde'],kind='leaf')); r=random.Random(seed+int(x*10)); [i.ball(x+r.uniform(-w/2,w/2),y+.3,z+r.uniform(-.1,.08),.036,r.choice(['#e8705a','#f7e9e4','#f0c65f','#d987a2']),lvl=1) for _ in range(12)]
    def door(s,i,x,y,w=1.0,h=2.1,c='#6d3f2c',z=0,step=True,fr='#efe7d8',glass=True):
        m=xm('fr',(fr,motor_dark(fr,.88)),3); i.box(x,y-.02,z,w,.08,h,xm('dr'+c,(c,motor_dark(c,.86),motor_dark(c,.6)),.9,'board',wall=True)); [i.box(x+q*(w/2+.06),y+.03,z,.12,.14,h+.08,m) for q in(-1,1)]; i.box(x,y+.04,z+h,w+.36,.18,.12,m); i.ball(x+w*.36,y+.07,z+1.0,.035,F.BR)
        if glass: i.box(x,y+.025,z+1.35,w*.56,.02,.48,lit(WARM,0,3.4,'#40586a'),0)
        if step: i.box(x,y+.28,0,w+.5,.55,.12,xm('stp',('#b3a998','#9d9382'),2))
    def gable_roof(s,x,yf,w,d,h,rise,cols,over=.45):
        """Cubierta a dos aguas con cumbrera paralela a la calle, por hiladas de teja."""
        i=s.deco(w,d,x,yf); m=xm('tj'+cols[0],cols,1,'tile'); run=d/2+over; L=math.hypot(run,rise*(run/(d/2))); a=math.atan2(rise,d/2); n=max(6,round(L/.26)); R=random.Random(w)
        for sg in(1,-1):
            for j in range(n if sg>0 else 1):
                if sg<0: o=i.box(0,-d/4,h+rise/2,w+2*over,math.hypot(d/2,rise),.08,m,0); o.rotation_euler[0]=a; break
                t=(j+.5)/n; yy=d/2+over-run*t; zz=h-over*math.tan(a)+math.tan(a)*run*t; o=i.box(0,yy,zz,w+2*over,L/n*1.12,.075,m,.012); o.rotation_euler[0]=a-.07
        k=int((w+2*over)/.27)
        for j in range(k+1): u=-(w/2+over)+j*(w+2*over)/k; o=i.box(u,d/4+over/2,h+rise/2-over*math.tan(a)/2+.06,.05,L*.99,.05,m,.015); o.rotation_euler[0]=a
        i.box(0,0,h+rise+.03,w+2*over+.06,.2,.12,xm('rg'+cols[0],(motor_dark(cols[0],.85),cols[1]),3),.05); i.box(0,d/2+over-.02,h-over*math.tan(a)-.02,w+2*over+.05,.1,.12,xm('gut',('#e4dccb','#cfc5b1'),3),.03); return i
    def gablet(s,x,yf,w,z,rise,wall,cols,win_=True):
        """Piñon frontal decorativo."""
        i=s.deco(w,1,x,yf); me=bpy.data.meshes.new('gb'); me.from_pydata([(-w/2,0,0),(w/2,0,0),(0,0,rise),(-w/2,1.6,0),(w/2,1.6,0),(0,1.6,rise)],[],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)]); s.ob(me,x,yf,z,m=wall); a=math.atan2(rise,w/2); L=math.hypot(w/2+.3,rise*(w/2+.3)/(w/2)); m=xm('tj'+cols[0],cols,1,'tile')
        for q in(-1,1): o=i.box(q*(w/4+.08),-.35,z+rise/2-.02,L,1.9,.1,m,.02); o.rotation_euler[1]=q*a; o=i.box(q*(w/4+.08),.6+.012*q,z+rise/2-.05,L,.06,.17,xm('fr',('#efe7d8','#d6cfc2'),3)); o.rotation_euler[1]=q*a
        if win_: j=s.deco(.1,0,x,yf); s.win(j,0,.0,z+rise*.18,.62,.62,True,mull=2,sill=False)
        return i
    def block(s,x,y,w,d,h,kind='casa',sign='',label=None,door=None): s.blocks.append(dict(x=round((x-w/2)*U),y=round(y*U),w=round(w*U),d=round(d*U),h=round(h*U),kind=kind,sign=sign,label=label,door=round((door if door is not None else x)*U)))
    def awning(s,i,x,y,z,w,c1,c2='#f4ecdc',d=1.0):
        n=max(4,round(w/.36)); 
        for j in range(n): u=-w/2+w/n*(j+.5); m=xm('aw'+(c1 if j%2 else c2),((c1 if j%2 else c2),motor_dark(c1 if j%2 else c2,.9)),4); o=i.box(x+u,y+d/2-.02,z-.19,w/n,d*1.08,.03,m,0); o.rotation_euler[0]=.38; i.box(x+u,y+d-.02,z-.6,w/n-.01,.02,.2,m,0)
    def lantern(s,i,x,y,z,p=26): i.box(x,y+.08,z,.05,.14,.05,F.INK); i.box(x,y+.17,z-.24,.15,.15,.26,lit(WARM,.1,10,'#f1ddb0'),.02); i.box(x,y+.17,z+.02,.2,.2,.05,F.INK); s.glow(i,x,y+.4,z-.15,p)
    def ac(s,i,x,y,z): i.box(x,y+.16,z,.72,.3,.5,xm('ac',('#d9d6cc','#c4c1b7'),3),.02); i.cyl(x-.1,y+.32,z+.25,.18,.02,F.INK,ax='y'); 
    # --- horneado
    def bake(s,out,name,spp=14,scale=1.5,modes=('d','n','i'),only=None):
        sc=bpy.context.scene; top=s.y0*FY-s.ztop; H=2*math.ceil((s.y1*FY-top)*PXE/2); W=2*math.ceil((s.x1-s.x0)*PXE/2); cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; cam.clip_end=300; co=bpy.data.objects.new('c',cam); s.col.objects.link(co); sc.camera=co; co.rotation_euler=(math.pi/2-ELEV,0,0)
        r=sc.render; r.pixel_aspect_x=ASPECT; r.engine='CYCLES'; r.film_transparent=True; r.use_persistent_data=True; cy=sc.cycles; cy.device='CPU'; cy.max_bounces=3; cy.diffuse_bounces=2; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=4; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); l=bpy.data.lights.new('sun','SUN'); l.angle=.03; so=bpy.data.objects.new('sun',l); so.rotation_euler=(math.radians(42),math.radians(-30),0); s.col.objects.link(so)
        nt=max(1,math.ceil(W/TILE)); tiles=[(k,k*TILE,min(TILE,W-k*TILE)) for k in range(nt)]
        def shoot(tag,k,x,tw,sca):
            r.resolution_x=int(tw*sca); r.resolution_y=int(H*sca); cam.ortho_scale=tw/PXE; cx=s.x0+(x+tw/2)/PXE; vc=top+H/PXE/2; co.location=(cx,-vc/FY-80*math.cos(ELEV),80*math.sin(ELEV)); r.filepath=f'{out}/{name}_{k}{tag}.png'; bpy.ops.render.render(write_still=True)
        for mode in modes:
            if mode in 'dn':
                n=mode=='n'; bg.inputs[0].default_value=(*rgb('#3450a0' if n else '#b9d3ff'),1); bg.inputs[1].default_value=.85 if n else .7; l.energy=.9 if n else 3.7; l.color=rgb('#8fb0ff' if n else '#fff0d6')
                for p,a,b in NIGHT: p.inputs['Emission Strength'].default_value=b if n else a
                for o in s.col.objects:
                    if 'night' in o: o.data.energy=o['night'] if n else 0
                cy.samples=spp; cy.use_denoising=True; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.04; sc.view_settings.view_transform='Khronos PBR Neutral'
                for t in tiles:
                    if only is None or t[0] in only: shoot(mode,*t,scale)
            else:
                ids={}
                for o in s.col.objects:
                    if o.type=='LIGHT': o.hide_render=True
                    if o.type not in('MESH','FONT'): continue
                    n=o.get('n',0)
                    if n not in ids: m=bpy.data.materials.new('id'); m.use_nodes=True; N=m.node_tree.nodes; N.clear(); e=N.new('ShaderNodeEmission'); u=N.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value=(n%256/255,n//256/255,0,1); m.node_tree.links.new(e.outputs[0],u.inputs[0]); ids[n]=m
                    if not o.material_slots: o.data.materials.append(None)
                    for sl in o.material_slots: sl.link='OBJECT'; sl.material=ids[n]
                bg.inputs[1].default_value=0; cy.samples=1; cy.use_denoising=False; cy.use_adaptive_sampling=False; cy.filter_width=.01; cy.max_bounces=0; sc.view_settings.view_transform='Raw'; r.dither_intensity=0
                for t in tiles:
                    if only is None or t[0] in only: shoot('i',*t,1)
        return dict(W=W,H=H,ox=round(s.x0*U,2),oy=round(top*PXE,2),tiles=nt)
