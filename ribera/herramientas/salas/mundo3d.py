"""Exteriores HD-2D: hornea la luz (dia y noche) de modelos, suelos y plantas, y lo empaqueta para src/mundo3d.
python3 mundo3d.py <modelos...> | suelo:<zona> | plantas | montar      Salida: assets/mundo y src/mundo-datos.js
Modelos en modelos3d.py, planos en planos3d.py. SPP y SPPS fijan las muestras; CIUDAD_TMP, los renders intermedios."""
import sys,os,json,math,random,time; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import numpy as np, cv2, bpy, bmesh
from calle import *; from modelos3d import *; from modelos3d import MOD
OUT=HERE+'/../../assets/mundo'; TMP=os.environ.get('CIUDAD_TMP','/tmp/ciudad'); os.makedirs(OUT,exist_ok=True); os.makedirs(TMP,exist_ok=True)
SPP=int(os.environ.get('SPP','24')); ABIERTOS={'templete','noria','socorrista'}; SMART={'bocata','helado','zumos','buzon'}
# ---- geometria y horneado
def oculta(b):
    """Quita las caras encerradas dentro de otras piezas: nadie las ve, salian negras y gastaban textura."""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    b.faces.ensure_lookup_table(); t=BVHTree.FromBMesh(b,epsilon=0); r=random.Random(4); D_=[Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))) for a,e in((math.radians(r.uniform(-84,84)),math.radians(r.uniform(-50,78))) for _ in range(70))]; fuera=[]
    for f in b.faces:
        n=f.normal; vs=[v.co for v in f.verts]; c=f.calc_center_median(); T=[(vs[0],vs[i],vs[i+1]) for i in range(1,len(vs)-1)]; ps=[c]+[c+(v-c)*.93 for v in vs[:8]]
        for _ in range(min(60,6+int(f.calc_area()*8))): p,q,u=r.choice(T); x,y=r.random(),r.random(); x,y=(1-x,1-y) if x+y>1 else (x,y); ps.append(p+(q-p)*x+(u-p)*y)
        ds=[d for d in D_ if d.dot(n)>.04]; r.shuffle(ds)
        if not any(t.ray_cast(p+n*.0015,d)[0] is None for p in ps for d in ds[:24]): fuera.append(f)
    bmesh.ops.delete(b,geom=fuera,context='FACES'); print('caras ocultas',len(fuera))
def unir(s,giro=0):
    vl=bpy.context.view_layer; obs=[o for o in s.col.objects if o.type in('MESH','FONT') and not o.get('suelo')]
    bpy.ops.object.select_all(action='DESELECT')
    import mathutils; vl.update()
    for k,o in enumerate(obs): # caras a ras de otras: se separan unos milimetros para que no se horneen en negro
        d=o.dimensions
        if o.type=='MESH' and min(d)>.09 and k%5 and not o.get('bisel'):
            e=.005*(k%5); c=sum((mathutils.Vector(p) for p in o.bound_box),mathutils.Vector())/8; M=mathutils.Matrix.Diagonal([(v-e)/v for v in d]).to_4x4(); o.matrix_world=o.matrix_world@mathutils.Matrix.Translation(c)@M@mathutils.Matrix.Translation(-c)
    for o in obs:
        o.modifiers.clear() if not o.get('bisel') else None
        if o.type=='FONT': o.data.resolution_u=1
        if o.data.users>1: o.data=o.data.copy()
        for q in o.material_slots:
            if q.link=='OBJECT': m=q.material; q.link='DATA'; q.material=m
        o.select_set(True)
    vl.objects.active=next(o for o in obs if o.type=='MESH' and not o.get('bisel'))
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join(); o=vl.objects.active; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if giro: # gira sobre el centro de la huella
        c=mathutils.Vector((0,.85,0)); o.data.transform(mathutils.Matrix.Rotation(math.radians(giro),4,'Z')@mathutils.Matrix.Translation(-c))
    b=bmesh.new(); b.from_mesh(o.data); b.normal_update(); bad=[f for f in b.faces if f.normal.y>.3 or f.normal.z<-.3 and not(f.calc_area()<.03 and f.calc_center_median().z>2.2) or f.calc_area()<2e-5]; bmesh.ops.delete(b,geom=bad,context='FACES'); oculta(b); b.to_mesh(o.data); b.free(); return o
def luz(s,noche):
    sc=bpy.context.scene
    if 'sol' not in bpy.data.objects:
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; l=bpy.data.lights.new('sol','SUN'); l.angle=.04; o=bpy.data.objects.new('sol',l); o.rotation_euler=(math.radians(46),math.radians(-34),0); s.col.objects.link(o)
    bg=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND'); l=bpy.data.objects['sol'].data; bg.inputs[0].default_value=(*rgb('#3450a0' if noche else '#b9d3ff'),1); bg.inputs[1].default_value=.75 if noche else .8; l.energy=.7 if noche else 3.5; l.color=rgb('#8fb0ff' if noche else '#fff0d6')
    for p,a,b in NIGHT: p.inputs['Emission Strength'].default_value=min(b,1.25) if noche else a
    for o in s.col.objects:
        if 'night' in o: o.data.energy=o['night'] if noche else 0
def motor_c(spp):
    c=bpy.context.scene; c.render.engine='CYCLES'; c.cycles.device='CPU'; c.cycles.samples=spp; c.cycles.max_bounces=3; c.cycles.diffuse_bounces=2; c.cycles.use_adaptive_sampling=True; c.cycles.adaptive_threshold=.05; c.cycles.sample_clamp_indirect=4; c.view_settings.view_transform='Khronos PBR Neutral'; c.render.image_settings.file_format='PNG'
def tono(a): # lineal -> sRGB con hombro suave
    a=np.clip(a,0,None); k=.76; a=np.where(a>k,k+(1-k)*(1-np.exp(-(a-k)/(1-k))),a); return np.where(a<=.0031308,a*12.92,1.055*np.power(np.maximum(a,1e-6),1/2.4)-.055)
def hornea_modelo(k):
    f,atlas,dens,giro=MOD[k]; t=time.time(); s=Zone(-12,12,-12,12); motor_c(SPP); w,h=f(s); g=s.ground(-14,-14,14,14,xm('acera2',('#8f8a86','#837e7a','#5d5956'),1,'slab2')); g['suelo']=1
    o=unir(s,giro); me=o.data; area=sum(p.area for p in me.polygons); L=int(math.ceil(math.sqrt(area*dens*dens/.78)/8)*8)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); (bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=.004,scale_to_bounds=False) if k in SMART or k.startswith('puesto') else bpy.ops.uv.lightmap_pack(PREF_CONTEXT='ALL_FACES',PREF_PACK_IN_ONE=True,PREF_NEW_UVLAYER=True,PREF_BOX_DIV=24,PREF_MARGIN_DIV=.4 if atlas=='cosas' or k[:5] in('coche','rocas') else .1)); bpy.ops.object.mode_set(mode='OBJECT'); me.uv_layers.active_index=len(me.uv_layers)-1
    img=bpy.data.images.new('b',L,L,float_buffer=True)
    for m in {q.material for q in o.material_slots if q.material}:
        n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; [setattr(x,'select',False) for x in m.node_tree.nodes]; n.select=True; m.node_tree.nodes.active=n
    out={}
    for md in os.environ.get('PASES','dn'):
        luz(s,md=='n'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='COMBINED',margin=3,use_clear=True); a=np.empty(L*L*4,np.float32); img.pixels.foreach_get(a); a=(tono(a.reshape(L,L,4)[::-1,:,:3])*255).clip(0,255).astype(np.uint8)[:,:,::-1]; cv2.imwrite(f'{TMP}/{k}_{md}.png',a)
    me.calc_loop_triangles(); uv=me.uv_layers.active.data; V=[];Q={};I=[]
    for tr in me.loop_triangles:
        for l in tr.loops:
            v=me.vertices[me.loops[l].vertex_index].co; u=uv[l].uv; key=(round(v.x,3),round(v.z,3),round(-v.y,3),round(u.x,5),round(1-u.y,5))
            if key not in Q: Q[key]=len(V); V.append(key)
            I.append(Q[key])
    np.savez(f'{TMP}/{k}.npz',v=np.array(V,np.float32),i=np.array(I,np.uint32),L=L,wh=[w,h]); print('OK',k,'tex',L,'tris',len(I)//3,'m2',int(area),'s',int(time.time()-t),flush=True)
DS=24
def materiales():
    x=lambda *a,**k:xm(*a,**k)
    return dict(cesped=x('cesped',('#4f7a3f','#5f8b47','#7ba055'),1),acera=x('acera2',('#8f8a86','#837e7a','#5d5956'),1,'slab2'),losa=x('acera',('#b9b0a1','#aea594','#827a6c'),1,'slab'),losa2=x('losa',('#c2a98a','#b2977a','#7f6b55'),1,'stone'),patio=x('patio',('#c4b7a0','#b5a78f','#8d8069'),1,'slab'),
     bordillo=x('bord',('#b9b3a8','#a59f94'),3),bordillo2=x('bordi2',('#a79a86','#93866f'),3),asfalto=x('asfalto2',('#45474d','#505258','#5c5e64'),1.3,rough=.5),linea=x('linea',('#d9d4c6','#b8b3a6'),6),adoquin=x('adoquin',('#96705f','#84604f','#54403a'),1,'cobble'),pista=x('pista2',('#3f6f8c','#4a7b98','#5f8ba5'),2),zona=x('zona',('#b8563f','#c5654d'),2),tartan=x('tart',('#a8553f','#b4614a'),2),futbol=x('futbol',('#4a8a4c','#549553','#66a25f'),1.4),futbol2=x('futbol2',('#437f46','#4c8a4d','#5c9757'),1.4),
     camino=x('camino',('#c9b08c','#b99e7a','#8f7859'),1,'slab2'),muelle=x('muelle',('#a59f94','#8f897f','#625d55'),1,'stone'),muelle2=x('muelle2',('#b3a894','#a39883','#7a705f'),1.3,'stone'),tierra=x('tierra',('#7a5b40','#6b4e36','#8a6a4c'),2),arenero=x('arenero',('#d9bd8c','#c9aa78'),3),tablas=x('tablas',('#a87c56','#98704d','#5f432e'),1,'plank'),arena=x('arena',('#d9b783','#e4c593','#efd6a8'),.9),mojada=x('mojada',('#b08d62','#bd9a6d'),1.2,rough=.35),orilla=x('orilla',('#a08a66','#8d7857'),2),agua=x('lecho',('#4f8a86','#5b9890'),1.2),laser=x('laser',('#565b72','#4c5167','#343849'),1.1,'slab'),laser2=x('laser2',('#3f4458','#393d50','#2a2d3d'),1.1,'slab'),neonc=x('neonc',('#4fe0ee','#3fc4d6'),4),neonr=x('neonr',('#ff8a6c','#e8705a'),4),gran=x('granv',('#cfc3ad','#c2b59d','#998d78'),1,'slab2'),banda=x('banda',('#b28a72','#a37b65','#7c5a49'),1,'cobble'),adoquin2=x('adoq2',('#a39482','#948573','#6b5f51'),1.25,'cobble'),peldano=x('peld',('#c9bfac','#bbb09b'),2),canto=x('canto',('#efe7d6','#e2d9c5'),3),flor_r=x('flr',('#7d1f2c','#b83440','#e06a6a'),3.2),flor_b=x('flb',('#8f9a6a','#d9d8b8','#f6f1e0'),3.2),flor_v=x('flv',('#8a4a72','#c27aa2','#eab8cf'),3.2),rocoso=x('rocoso',('#7d786f','#8f8a80','#a39d92'),1.4))
def raster(z,ppm):
    """Indice del ultimo material pintado en cada celda."""
    X0,X1,Y0,Y1=z.suelo; W=int(round((X1-X0)*ppm)); H=int(round((Y1-Y0)*ppm)); X,Y=np.meshgrid(X0+(np.arange(W)+.5)/ppm,Y0+(np.arange(H)+.5)/ppm); im=np.full((H,W),'',dtype='U10')
    for g in z.G:
        m=(X>=g[1])&(X<g[3])&(Y>=g[2])&(Y<g[4]) if g[0]=='r' else ((X-g[1])/g[3])**2+((Y-g[2])/g[4])**2<1 if g[0]=='e' else g[1](X,Y); im[m]=g[-1]
    return im,X,Y
def relieve(z,ny=0,ex=0,c=.2):
    """Alturas en celdas de 0,2 m (con prolongacion en espejo a los lados): losas, caras verticales y bordes que cortan el paso."""
    X0,X1,Y0,Y1=z.suelo; Y0-=ny; W=round((X1-X0)/c); H=round((Y1-Y0)/c); X,Y=np.meshgrid(X0+(np.arange(W)+.5)*c,Y0+(np.arange(H)+.5)*c); A=np.zeros((H,W),np.int32)
    N=list(z.N) or [('r',X0,a,X1,b,-.14) for a,b in z.calles]+[('r',k-2.2,-15.4,k+2.2,2.5,-.14) for k in z.cruces]
    for g in N: m=(X>=g[1]-1e-4)&(X<g[3]-1e-4)&(Y>=g[2]-1e-4)&(Y<g[4]-1e-4) if g[0]=='r' else ((X-g[1])/g[3])**2+((Y-g[2])/g[4])**2<1; A[m]=round(g[5]*100)
    e=round(ex/c); A=np.pad(A,((0,0),(e,e)),mode='symmetric') if e else A; return A,X0-ex,Y0,c
def runs(B):
    """Une celdas iguales en rectangulos (i0,i1,j0,j1,valor); None no cuenta."""
    act={}; out=[]
    for j in range(B.shape[0]+1):
        nu={}
        if j<B.shape[0]:
            r=B[j]; k=np.flatnonzero(np.diff(r))+1; ini=np.concatenate([[0],k]); fin=np.concatenate([k,[len(r)]])
            for a,b in zip(ini,fin):
                v=int(r[a]) 
                if v!=-9999: t=(int(a),int(b),v); nu[t]=act.pop(t,j)
        for (a,b,v),j0 in act.items(): out.append((a,b,j0,j,v))
        act=nu
    return out
def caras(A):
    """Caras verticales visibles: sur (S), este (E) y oeste (O). Cada una: linea, inicio, fin, alto bajo, alto alto."""
    S=[];E=[];O=[]; K=100000
    a,b=A[:-1],A[1:]; m=np.where(a>b,(a+5000)*20000+(b+5000),-9999).astype(np.int64); 
    for i0,i1,j0,j1,v in runs(m): [S.append((j+1,i0,i1,v%20000-5000,v//20000-5000)) for j in range(j0,j1)]
    a,b=A[:,:-1],A[:,1:]
    for L,p,q in((E,a,b),(O,b,a)):
        m=np.where(p>q,(p+5000)*20000+(q+5000),-9999).astype(np.int64).T
        for j0,j1,i0,i1,v in runs(m): [L.append((i+1,j0,j1,v%20000-5000,v//20000-5000)) for i in range(i0,i1)]
    return S,E,O
def alto_en(z,cache={}):
    if z.id not in cache: cache[z.id]=relieve(z)
    A,x0,y0,c=cache[z.id]; return lambda x,y:A[min(A.shape[0]-1,max(0,int((y-y0)/c))),min(A.shape[1]-1,max(0,int((x-x0)/c)))]/100
def suelo(id):
    """Suelo visto en planta: edificios y arboles solo aportan sombra y luz."""
    import planos3d as p; z=p.Z[id]; X0,X1,Y0,Y1=z.suelo; s=Zone(X0,X1,Y0,Y1); motor_c(int(os.environ.get('SPPS','12'))); M=materiales()
    for g in z.G:
        if g[0]=='r': s.ground(*g[1:5],M[g[5]])
        elif g[0]=='e': s.poly_ground([(g[1]+g[3]*math.cos(a*.19635),g[2]+g[4]*math.sin(a*.19635)) for a in range(32)],M[g[5]])
        else: # zona dada por una funcion: contornos
            q=10; Xs,Ys=np.meshgrid(np.arange(X0-1,X1+1,1/q),np.arange(Y0-1,Y1+1,1/q)); b=np.pad(g[1](Xs,Ys).astype(np.uint8),1); cs,_=cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
            for c in cs:
                if len(c)>12: s.poly_ground([(X0-1+(a[0][0]-1)/q,Y0-1+(a[0][1]-1)/q) for a in c[::3]],M[g[2]])
    if z.dens and id!='playa':
        im,X,Y=raster(z,2); no=[]; H,W=im.shape
        for y in range(H):
            x=0
            while x<W:
                if im[y,x]!='cesped':
                    a=x
                    while x<W and im[y,x]!='cesped': x+=1
                    no.append((X0+a/2,Y0+y/2,X0+x/2,Y0+(y+1)/2))
                else: x+=1
        rng=np.random.default_rng(4); n=int((X1-X0)*(Y1-Y0)*46); x=rng.uniform(X0,X1,n); y=rng.uniform(Y0,Y1,n); k=im[((y-Y0)*2).astype(int).clip(0,H-1),((x-X0)*2).astype(int).clip(0,W-1)]=='cesped'; k&=rng.uniform(-1.3,1,n)<(np.sin(x*1.7+np.cos(y*2.1)*2)+np.sin(y*3.1+x*.6))*.5+.35; x,y=x[k],y[k]; n=len(x); w=.03; d=rng.uniform(.08,.2,n); a=rng.uniform(0,6.28,n)
        v=np.stack([np.stack([x-w,-y,0*x+.01],1),np.stack([x+w,-y,0*x+.01],1),np.stack([x+d*np.cos(a),-y+d*np.sin(a),0*x+.1],1)],1).reshape(-1,3); me=bpy.data.meshes.new('gr'); me.from_pydata(v.tolist(),[],np.arange(n*3).reshape(-1,3).tolist()); s.ob(me,0,0,m=xm('blade',('#4d7a38','#6f9a45','#a5c063'),kind='leaf'))
    r=random.Random(3)
    for a,b in z.calles: [s.manhole(r.uniform(X0+3,X1-3),r.uniform(a+.6,b-.6)) for _ in range(int((X1-X0)/18))]
    alt=alto_en(z)
    if z.N: # con desniveles: primero el color plano, luego la luz sobre el relieve real
        sc=bpy.context.scene; w=bpy.data.worlds.new('b'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=1; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); co.location=((X0+X1)/2,-(Y0+Y1)/2,80); s.col.objects.link(co); sc.camera=co; cam.ortho_scale=X1-X0; sc.render.resolution_x=int((X1-X0)*DS); sc.render.resolution_y=int(round((Y1-Y0)*DS)); sc.cycles.samples=6; sc.cycles.max_bounces=0; sc.view_settings.view_transform='Raw'; sc.render.image_settings.color_depth='16'; sc.render.filepath=f'{TMP}/base-{id}.png'; bpy.ops.render.render(write_still=True)
        s=Zone(X0,X1,Y0,Y1); motor_c(int(os.environ.get('SPPS','12'))); bpy.context.scene.render.image_settings.color_depth='8'; A,x0,y0,c=relieve(z); V=[];Fc=[];UV=[]
        def cara(p): k=len(V); V.extend((x,-y,h) for x,y,h in p); Fc.append((k,k+1,k+2,k+3)); UV.extend(((x-X0)/(X1-X0),1-(y-Y0)/(Y1-Y0)) for x,y,h in p)
        for i0,i1,j0,j1,h in runs(A): xa,xb,ya,yb=x0+i0*c,x0+i1*c,y0+j0*c,y0+j1*c; cara([(xa,yb,h/100),(xb,yb,h/100),(xb,ya,h/100),(xa,ya,h/100)])
        SS,EE,OO=caras(A)
        for j,a,b,lo,hi in SS: y=y0+j*c; cara([(x0+a*c,y,lo/100),(x0+b*c,y,lo/100),(x0+b*c,y,hi/100),(x0+a*c,y,hi/100)])
        for L in(EE,OO):
            for i,a,b,lo,hi in L: x=x0+i*c; cara([(x,y0+a*c,lo/100),(x,y0+b*c,lo/100),(x,y0+b*c,hi/100),(x,y0+a*c,hi/100)])
        me=bpy.data.meshes.new('rel'); me.from_pydata(V,[],Fc); u=me.uv_layers.new(name='u'); u.data.foreach_set('uv',np.array(UV,np.float32).ravel()); m=bpy.data.materials.new('rel'); m.use_nodes=True; p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value=.85; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{TMP}/base-{id}.png'); t.image.colorspace_settings.name='Non-Color'; m.node_tree.links.new(t.outputs[0],p.inputs['Base Color']); s.ob(me,0,0,0,m=m)
    n0=len(s.col.objects); wl=mat('#8a7f76'); import planos3d as p
    def sube(k,h):
        for o in list(s.col.objects)[k:]: o.location.z+=h
    for b in z.B:
        if b.get('fondo')==1: continue
        k0=len(s.col.objects); w,d=b['w'],b['d']; h=p.ALTO[b['m']]*b.get('sy',1); i=s.deco(w,d,b['x'],b['y']); i.box(0,0,0,w,d,h,wl,0) if b['m'] not in ABIERTOS else [i.cyl(0,0,3.6,3.1,.3,wl,n=8) if b['m']=='templete' else i.box(0,0,1.6,w,d,.3,wl,0)]
        for q in b.get('puertas',[]): s.glow(i,q['dx'],d/2+1.0+q.get('ey',0),2.6,60 if not b.get('neon') else 75,b.get('neon','#ffcf86'))
        sube(k0,b.get('z',alt(b['x'],b['y']+.3)))
    for o in z.O:
        m=o['m']; k0=len(s.col.objects)
        if m=='ar_foco': i=s.deco(.5,.5,o['x'],o['y']); s.glow(i,0,4.2,6.4,620,'#d6e8ff')
        elif m[:3]=='ar_' and m!='ar_meta': w,d=p.CAJA[m]; i=s.deco(w,d,o['x'],o['y']); i.box(0,0,0,w,d,3.0 if m=='ar_muro' else 2.2 if m in('ar_pilar','ar_cajas') else 1.05,wl,0); s.glow(i,0,d/2+.5,.8,14,'#7fe3ff' if o['x']<0 else '#ff9d7a') if m!='ar_muro' else None
        elif m=='farola_g': i=s.deco(.5,.5,o['x'],o['y']); i.cyl(0,0,0,.07,3.8,wl,n=8); s.glow(i,0,0,3.9,150,'#ffd9a0')
        elif m=='terraza': i=s.deco(2.4,1.6,o['x'],o['y']); i.cyl(0,0,2.1,1.4,.5,wl,.05,n=12)
        elif m=='metro_': i=s.deco(5.4,2.6,o['x'],o['y']); i.box(0,0,2.7,6,3,.2,wl,0); s.glow(i,0,1,2.4,60)
        elif m=='kiosko_p': i=s.deco(2.8,2.4,o['x'],o['y']); i.cyl(0,0,0,1.5,3.1,wl,n=8); s.glow(i,0,1.8,2.1,40)
        elif m=='fuente_g': i=s.deco(6.4,5.6,o['x'],o['y']); i.cyl(0,0,0,3.3,.7,wl,n=24); i.cyl(0,0,0,.5,3.6,wl,n=8)
        elif m in('farola','farol'): s.lamp(o['x'],o['y'],'alta' if m=='farola' else 'farol',3.4)
        elif m=='arbol':
            a=o['a']; (s.palm(o['x'],o['y'],4.6,abs(int(o['x']))) if a[:5]=='palma' else s.tree(o['x'],o['y'],o['h'] if a!='pino' else 5,'verde',int(o['x'])))
        elif m=='planta': c=o.get('c'); i=s.deco(1,1,o['x'],o['y']); (i.box(0,0,0,c[0],.45,.7,wl,0) if c else i.ball(0,0,.2,.35,wl,1.2,1,.8,2))
        elif m in('puesto_y','puesto_m','puesto_s','bocata','puesto_te','zumos','helado'): i=s.deco(2.6,1.1,o['x'],o['y']); i.box(0,0,2.2,2.9,1.6,.1,wl,0); i.box(0,0,0,2.5,1,.95,wl,0); s.glow(i,0,.9,1.9,60,'#ffb060')
        elif m[:6]=='sombra': i=s.deco(.3,.3,o['x'],o['y']); i.cyl(0,0,1.8,1.2,.4,wl,.05,n=12)
        elif m in('pergola','cenador'): i=s.deco(3.4,2.4,o['x'],o['y']); [i.box(-1.6+.4*j,0,2.7,.14,2.6,.14,wl,0) for j in range(9)]
        elif m=='porton': i=s.deco(9,1,o['x'],o['y']); [i.box(q*4.1,0,0,1,.8,3.2,wl,0) for q in(-1,1)]
        else: w,d=p.CAJA.get(m) or (.6,.4); i=s.deco(w,d,o['x'],o['y']); i.box(0,0,0,w,d,.5 if m not in('muro_i','muro_v','valla_b','valla_m','balaustre') else .8,wl,0)
        sube(k0,alt(o['x'],o['y']-.1)+o.get('z',0))
    for o in list(s.col.objects)[n0:]:
        if o.type=='MESH': o.visible_camera=False
    sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); co.location=((X0+X1)/2,-(Y0+Y1)/2,80); s.col.objects.link(co); sc.camera=co; cam.ortho_scale=X1-X0; W_=int((X1-X0)*DS); H_=int(round((Y1-Y0)*DS)); sc.render.resolution_x=W_; sc.render.resolution_y=H_; sc.cycles.use_denoising=True; sc.render.use_persistent_data=True
    for md in os.environ.get('PASES','dn'): luz(s,md=='n'); sc.render.filepath=f'{TMP}/suelo-{id}_{md}.png'; bpy.ops.render.render(write_still=True)
    print('OK suelo',id,W_,H_,flush=True)
CEL=[('verde',5),('oscuro',5),('cerezo',5),('olivo',5),('otono',5),('pino',5),('palma0',6),('palma1',6)]
CHI=[('seto0',3.3),('seto1',3.3),('mata0',1.5),('mata1',1.5),('hortensia',1.5),('rosal',1.5),('juncos',1.5),('cono',1.5)]+[(f'hierba{j}',.9) for j in range(4)]+[(f'flor{j}',.9) for j in range(4)]
def plantas():
    """Arboles, setos, flores y hierba como sprites: 2D dentro del mundo 3D."""
    for tira_,L,alto_ in(('g',CEL,6.4),('p',CHI,1.7)):
        W=sum(w for _,w in L); s=Zone(0,W,-3,1); motor_c(48); x=0; rng=np.random.default_rng(6); r=random.Random(5)
        def hojas(x,n,w,h,col,ancho=.02,nm='hoja'):
            X=rng.normal(0,w/2.4,n)+x; Y=rng.uniform(-.12,.12,n); H=rng.uniform(.45,1,n)*h; T=rng.normal(0,.16*h,n); v=np.stack([np.stack([X-ancho,-Y,0*X],1),np.stack([X+ancho,-Y,0*X],1),np.stack([X+T,-Y,H],1)],1).reshape(-1,3); me=bpy.data.meshes.new('h'); me.from_pydata(v.tolist(),[],np.arange(n*3).reshape(-1,3).tolist()); s.ob(me,0,0,m=xm(nm,col,kind='leaf')); return X+T,Y,H
        def flores(P,col,t=.05):
            P=np.array(P); N=np.tile([0,-.8,.6],(len(P),1)); s.ob(quads(P,N,t,rng,'f'),0,0,m=xm('fl'+col[0],col,kind='leaf'))
        for k,w in L:
            c=x+w/2; x+=w
            if k=='pino':
                me=crown('pino',[(0,0,.55*j,1.35-.19*j) for j in range(7)],560,.06,9); i=s.deco(.4,.3,c,0); i.cyl(0,0,0,.16,1.6,xm('bark',('#4a372b','#6b5140','#8a6d55'),3),.1); s.ob(me,c,0,1.55,m=xm('leaf',('#1f4a3a','#2f6248','#5a8a5e'),kind='leaf')); i.cyl(0,0,1.3,1.0,3.6,xm('core',('#16332a','#1f4a3a'),2),.05,n=10)
            elif k[:5]=='palma': s.palm(c,0,4.7,int(k[5])+1)
            elif tira_=='g': s.tree(c,0,4.6,k,[a for a,_ in L].index(k)+1)
            elif k[:4]=='seto': s.hedge(c-1.55,c+1.55,0,.95,['seto','oscuro'][int(k[4])],int(k[4])+3)
            elif k[:4]=='mata': s.bush(c,0,1.15,['verde','olivo'][int(k[4])],int(k[4])+1,h=.8)
            elif k=='hortensia': s.bush(c,0,1.15,'seto',2,h=.8); flores([(c+r.gauss(0,.05)+a,-.3+r.uniform(-.05,.05),b+r.gauss(0,.05)) for a,b in((-.38,.5),(-.1,.68),(.2,.6),(.42,.4),(.02,.36),(-.3,.26)) for _ in range(26)],('#6f7fc4','#94a3dc','#c9d2f2'),.04)
            elif k=='rosal': s.bush(c,0,1.15,'verde',0,h=.85); flores([(c+a+r.gauss(0,.025),-.3+r.uniform(-.05,.05),b+r.gauss(0,.025)) for a,b in((-.42,.42),(-.22,.7),(.05,.55),(.3,.72),(.44,.44),(.12,.28),(-.16,.4)) for _ in range(12)],('#b83a4a','#dd6a6f','#f3b0ac'),.045)
            elif k=='cono': me=crown('cono',[(0,0,.16+.17*j,.36-.055*j) for j in range(6)],1500,.032,12); s.ob(me,c,0,.02,m=xm('leaf',LEAF['oscuro'],kind='leaf')); s.deco(.1,.1,c,0).cyl(0,.05,.0,.34,1.1,xm('core',('#16332a','#1f4a3a'),2),.05,n=10)
            elif k=='juncos': hojas(c,70,.9,1.35,('#4f7a45','#7a9a4f','#b3b86a'),.022,'junco'); i=s.deco(.1,.1,c,0); [i.cyl(a,.05,b,.035,.2,'#6b4a34',n=6) for a,b in((-.2,1.0),(.08,1.2),(.28,.92))]
            elif k[:6]=='hierba': hojas(c,[46,34,26,40][int(k[6])],[.5,.4,.3,.55][int(k[6])],[.36,.46,.26,.3][int(k[6])],('#4d7a38','#6f9a45','#a9c465'),.016,'brizna')
            else:
                X,Y,H=hojas(c,30,.42,.32,('#4d7a38','#6f9a45','#a9c465'),.014,'brizna'); col=[('#e8dcc4','#f6efe0','#ffffff'),('#d9a53f','#f0c65f','#f8e08f'),('#c06a8f','#d987a2','#f0b8c8'),('#a8242f','#d23f45','#f08a80')][int(k[4])]; flores([(X[j]+r.gauss(0,.01),-.2,H[j]+.03+r.gauss(0,.01)) for j in range(0,30,3) for _ in range(5)],col,.035)
        sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); a=math.radians(8); zc=alto_/2-.2; co.location=(W/2,-40*math.cos(a),zc+40*math.sin(a)); co.rotation_euler=(math.pi/2-a,0,0); s.col.objects.link(co); sc.camera=co; cam.ortho_scale=W; sc.render.resolution_x=int(W*64); sc.render.resolution_y=int(alto_*64); sc.render.film_transparent=True; sc.cycles.use_denoising=True
        for md in 'dn': luz(s,md=='n'); sc.render.filepath=f'{TMP}/plantas{tira_}_{md}.png'; bpy.ops.render.render(write_still=True)
    print('OK plantas',flush=True)
def monta_plantas():
    P=[]
    for t,L,alto_ in(('g',CEL,6.4),('p',CHI,1.7)):
        im={m:cv2.imread(f'{TMP}/plantas{t}_{m}.png',-1) for m in 'dn'}; x=0; base=(alto_/2+(alto_/2-.2)*math.cos(math.radians(8)))*64
        for k,w in L:
            c={m:im[m][:,int(x*64):int((x+w)*64)] for m in 'dn'}; a=c['d'][:,:,3]>90; ys=np.where(a.any(1))[0]; xs=np.where(a.any(0))[0]; y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1; P.append((k,{m:c[m][y0:y1,x0:x1] for m in 'dn'},(x0+x1)/2/64-w/2,(base-y1)/64)); x+=w
    P.sort(key=lambda q:-q[1]['d'].shape[0]); W=1024; X=Y=2; h=0; pos=[]
    for k,c,ox,by in P:
        a,b=c['d'].shape[:2]
        if X+b+2>W: X=2; Y+=h+3; h=0
        pos.append((X,Y)); X+=b+3; h=max(h,a)
    H=math.ceil((Y+h+2)/4)*4; spr={}
    for m in 'dn':
        o=np.zeros((H,W,4),np.uint8)
        for (k,c,ox,by),(X,Y) in zip(P,pos): a,b=c[m].shape[:2]; o[Y:Y+a,X:X+b]=c[m]; spr[k]=[round(X/W,5),round(Y/H,5),round(b/W,5),round(a/H,5),round(b/64,3),round(a/64,3),round(ox,3),round(by,3)]
        # extender color bajo el borde para que las reducciones no oscurezcan
        rgb_=o[:,:,:3].copy(); al=(o[:,:,3]<100).astype(np.uint8); b_=cv2.blur(np.where(al[:,:,None]>0,0,rgb_).astype(np.float32),(9,9)); w_=cv2.blur((1-al).astype(np.float32),(9,9)); f=b_/np.maximum(w_,1e-3)[:,:,None]; o[:,:,:3]=np.where((al>0)[:,:,None],f.clip(0,255),rgb_).astype(np.uint8); o[:,:,3]=np.where(o[:,:,3]>100,255,0); cv2.imwrite(f'{OUT}/plantas-{m}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,90])
    return spr
def aclara(im,g,a):
    """Iguala la luz de dia: los modelos oscuros suben mas que los claros."""
    if a in('bajos','altos'): v=im[im.max(2)>20]; g=float(np.clip(math.log(.47)/math.log(max(.05,v.mean()/255)),.68,.95))
    return (255*np.power(im/255.,g)).astype(np.uint8)
def monta_modelos():
    g={}; mods={}; tam={}
    for k,(f,a,_,_g) in MOD.items():
        if os.path.exists(f'{TMP}/{k}.npz'): g.setdefault(a,[]).append((k,np.load(f'{TMP}/{k}.npz')))
    for a,l in g.items():
        l.sort(key=lambda q:-int(q[1]['L'])); best=None
        for AW in(1024,1536,2048,2560,3072):
            pos={};x=y=h=0
            for k,z in l:
                L=int(z['L'])
                if x+L>AW: x=0;y+=h+4;h=0
                pos[k]=(x,y); x+=L+4; h=max(h,L)
            if AW>=int(l[0][1]['L']) and y+h<=AW: best=(AW,y+h,pos); break
            if AW>=int(l[0][1]['L']): best=(AW,y+h,pos)
        AW,AH,pos=best; AH=int(math.ceil(AH/4)*4); assert AH<=4096,(a,AH); tam[a]=[AW,AH]; ims={m:np.zeros((AH,AW,3),np.uint8) for m in 'dn'}; bs=bytearray()
        for k,z in l:
            L=int(z['L']); x,y=pos[k]
            for m in 'dn': im=cv2.imread(f'{TMP}/{k}_{m}.png'); im=np.clip(cv2.bilateralFilter(im,5,14,2).astype(np.float32)@np.array([[.94,0,0],[0,.93,0],[.13,0,1]],np.float32).T.T,0,255).astype(np.uint8) if m=='n' else aclara(im,.84,a); bl=cv2.GaussianBlur(im,(0,0),1); im=cv2.addWeighted(im,1.35,bl,-.35,0); ims[m][y:y+L,x:x+L]=im
            v=z['v'].copy(); assert np.abs(v[:,:3]).max()*400<65535,k; esc=400 if np.abs(v[:,:3]).max()*400<32767 else 200; pq=np.round(v[:,:3]*esc).astype(np.int32); u=np.stack([(v[:,3]*L+x)/AW,(v[:,4]*L+y)/AH],1); uq=np.round(u*65535).clip(0,65535).astype(np.uint16); ix=z['i'].astype(np.uint16)
            while len(bs)%4: bs+=b'\0'
            e=dict(a=a,n=len(v),i=len(ix),p=len(bs)); bs+=np.hstack([pq,np.zeros((len(pq),1),np.int32)]).astype(np.int16).tobytes(); e['u']=len(bs); bs+=uq.tobytes(); e['x']=len(bs); bs+=ix.tobytes(); mods[k]=e
            if esc!=400: e['e']=esc
        for m in 'dn': cv2.imwrite(f'{OUT}/{a}-{m}.webp',ims[m],[cv2.IMWRITE_WEBP_QUALITY,88])
        open(f'{OUT}/{a}.bin','wb').write(bs)
    return mods,tam
def huella(h,w,m):
    """Solar de un edificio, visible cuando se desvanece para no tapar a Zen."""
    r=np.random.default_rng(2); b=np.array([104,108,112] if m=='d' else [52,34,30],np.float32); im=np.ones((h,w,3),np.float32)*b+cv2.GaussianBlur(r.normal(0,30,(h,w)).astype(np.float32),(0,0),2)[:,:,None]; im[::DS]*=.86; im[:,::DS]*=.86; im[:4]*=.8; im[-4:]*=.8; im[:,:4]*=.8; im[:,-4:]*=.8; return im.clip(0,255).astype(np.uint8)
def monta_zona(z):
    X0,X1,Y0,Y1=z.suelo; ref=cv2.imread(f'{TMP}/suelo-{z.id}_d.png')
    for m in 'dn':
        if ref is None: break
        g=cv2.imread(f'{TMP}/suelo-{z.id}_{m}.png'); neg=(ref.max(2)<16).astype(np.uint8)
        for b in z.B:
            if b.get('fondo')==1 or b['m'] in ABIERTOS: continue
            x0,x1=int((b['x']-b['w']/2-X0)*DS)-1,int((b['x']+b['w']/2-X0)*DS)+2; y0,y1=int((b['y']-b['d']-Y0)*DS)-1,int((b['y']-Y0)*DS)+2; x0,x1,y0,y1=max(x0,0),min(x1,g.shape[1]),max(y0,0),min(y1,g.shape[0]); g[y0:y1,x0:x1]=huella(y1-y0,x1-x0,m); neg[y0:y1,x0:x1]=0
        g=cv2.inpaint(g,cv2.dilate(neg,np.ones((3,3),np.uint8)),4,cv2.INPAINT_TELEA)
        if m=='d': g=np.clip(255*np.power(g/255.,.64 if z.id=='centro' else .74)*np.array([.93,.98,1.04]),0,255).astype(np.uint8)
        cv2.imwrite(f'{OUT}/suelo-{z.id}-{m}.webp',g,[cv2.IMWRITE_WEBP_QUALITY,82])
    d=dict(area=[round(v*40) for v in z.area],suelo=list(z.suelo),atlas=z.atlas,calles=z.calles,cruces=z.cruces,trafico=z.trafico,slots=z.slots,flota=z.flota,cables=z.cables,**z.prop)
    for k in('guirnaldas','loose','moto'):
        if hasattr(z,k): d[k]=getattr(z,k)
    im,X,Y=raster(z,10); agua=im=='agua'
    if agua.any():
        A=agua.astype(np.uint8); P_=np.pad(A,40,mode='edge'); sd=np.where(P_>0,cv2.distanceTransform(P_,cv2.DIST_L2,5),-cv2.distanceTransform(1-P_,cv2.DIST_L2,5))[40:-40,40:-40]/10; cv2.imwrite(f'{OUT}/agua-{z.id}.png',cv2.resize(np.clip(128+sd*16,0,255).astype(np.uint8),None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA)); W=(sd>-.1)[::2,::2]; rec=[]; act={}
        for y in range(W.shape[0]+1):
            tramos=[]
            if y<W.shape[0]:
                q=np.diff(np.pad(W[y].astype(np.int8),1)); tramos=list(zip(np.where(q==1)[0],np.where(q==-1)[0]))
            nu={}
            for r_ in tramos: nu[r_]=act.pop(r_,y)
            for (a,b),y0 in act.items(): rec.append([round((X0+a*.2)*40),round((X0+b*.2)*40),round((Y0+y0*.2)*40),round((Y0+y*.2)*40)])
            act=nu
        d['agua']=rec
    # hierba y flores sueltas
    rng=np.random.default_rng(11); hier=[]; n=int((X1-X0)*(Y1-Y0)*2.2*(z.dens or .35)); x=rng.uniform(X0,X1,n); y=rng.uniform(Y0,Y1-1,n); mt=im[((y-Y0)*10).astype(int).clip(0,im.shape[0]-1),((x-X0)*10).astype(int).clip(0,im.shape[1]-1)]; cl=(np.sin(x*.9+np.cos(y*1.1)*2)+np.sin(y*1.7+x*.4))*.5; u=rng.uniform(-1,1,n)
    ocup=[(b['x']-b['w']/2-.3,b['x']+b['w']/2+.3,b['y']-b['d']-.2,b['y']+.5) for b in z.B if b.get('fondo')!=1]
    for a,b,t,c,e in zip(x,y,mt,cl,u):
        if any(q[0]<a<q[1] and q[2]<b<q[3] for q in ocup): continue
        if t=='cesped' and e<c+.1: hier.append([round(a*20),round(b*20),int(rng.integers(0,4)) if rng.random()<.8 or c<.2 else 4+int(rng.integers(0,3)),int(rng.integers(8,15))])
        elif t=='arena' and b>-3.4 and c>.62 and e<.0: hier.append([round(a*20),round(b*20),int(rng.integers(0,4)),int(rng.integers(9,15))])
    n=int((X1-X0)*(Y1-Y0)*7); x=rng.uniform(X0,X1,n); y=rng.uniform(Y0,Y1-1,n); mt=im[((y-Y0)*10).astype(int).clip(0,im.shape[0]-1),((x-X0)*10).astype(int).clip(0,im.shape[1]-1)]
    for a,b,t in zip(x,y,mt):
        if t[:5]=='flor_': hier.append([round(a*20),round(b*20),4+dict(r=3,b=0,v=2)[t[5]],int(rng.integers(8,13))])
    d['hierba']=[v for q in sorted(hier,key=lambda q:q[1]) for v in q]
    if z.N or z.calles:
        A,x0,y0,c=relieve(z,20 if z.prop.get('cielo')==1 else 34,60); S_,E_,O_=caras(A); d['rel']=dict(o=[x0,y0,c],t=[v for q in runs(A) for v in q],s=[v for q in S_ for v in q],e=[v for q in E_ for v in q],w=[v for q in O_ for v in q])
        B=np.zeros(A.shape,bool); g=np.abs(np.diff(A,axis=0))>35; B[:-1]|=g; B[1:]|=g; g=np.abs(np.diff(A,axis=1))>35; B[:,:-1]|=g; B[:,1:]|=g; d['bordes']=[[round((x0+a*c)*40),round((x0+b*c)*40),round((y0+j0*c)*40),round((y0+j1*c)*40)] for a,b,j0,j1,v in runs(np.where(B,1,-9999)) if x0+b*c>X0 and x0+a*c<X1]
    for k in('anillo','laderas'):
        if hasattr(z,k): d[k]=getattr(z,k)
    import planos3d as p
    E=[dict(b) for b in z.B]; O=[dict(q,**({'c':p.CAJA.get(q['m'])} if 'c' not in q and p.CAJA.get(q['m']) else {})) for q in z.O]
    # el barrio continua mas alla del borde: copia en espejo, sin colision ni acciones
    for ax in(X0,X1):
        for b in z.B:
            x=2*ax-b['x']
            if b.get('fondo')==1 or abs(x)>abs(ax)+38 or b['m'] in('noria','faro','estacion','antena_tv','ermita','principal','ayunta'): continue
            E.append({k:v for k,v in dict(b,x=round(x,2),fondo=1).items() if k in('m','x','y','sx','sy','t','w','d','fondo','z')})
        for q in z.O:
            x=2*ax-q['x']
            if abs(x)>abs(ax)+26 or q['m'] in('panel','porton','cana','canasta','porteria','marcador') or q['m']=='planta' and 'c' not in q and 'z' not in q: continue
            O.append({k:v for k,v in dict(q,x=round(x,2),f=1).items() if k in('m','x','y','a','h','t','f','z') or k=='c' and q['m']=='planta'})
    d['edificios']=E; d['objetos']=O; print(z.id,'edificios',len(E),'objetos',len(O),'hierba',len(d['hierba'])//4,'agua',len(d.get('agua',[]))); return d
def muros():
    """Silleria para muros, bordillos y contrahuellas: 4 x 4 m, repetible."""
    r=np.random.default_rng(8); n=160; im=np.zeros((n,n,3),np.float32); h=16
    for j in range(n//h):
        x=-(j%2)*14
        while x<n: w=28; v=r.uniform(.86,1.06); c=np.array([140,158,172],np.float32)*v*np.array([1,1,1+r.uniform(-.02,.03)]); im[j*h:(j+1)*h,max(0,x):x+w]=c; im[j*h:j*h+1,max(0,x):x+w]*=1.14; im[(j+1)*h-1,max(0,x):x+w]*=.62; im[j*h:(j+1)*h,max(0,x+w-1):x+w]*=.68; x+=w
    im*=1+cv2.GaussianBlur(r.normal(0,.5,(n,n)).astype(np.float32),(0,0),1.2)[:,:,None]*.25; cv2.imwrite(f'{OUT}/muro-d.webp',im.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92]); cv2.imwrite(f'{OUT}/muro-n.webp',(im*np.array([.55,.33,.27])).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92])
def montar():
    muros()
    import planos3d as p; spr=monta_plantas(); mods,tam=monta_modelos(); usados={b['m'] for z in p.Z.values() for b in z.B}|{q['m'] for z in p.Z.values() for q in z.O}-{'arbol','planta'}; falta=usados-set(mods); print('FALTAN',falta) if falta else None
    d=dict(tam=tam,modelos=mods,spr=spr,zonas={k:monta_zona(z) for k,z in p.Z.items()})
    fin=lambda o:float(o) if isinstance(o,np.floating) else int(o); open(HERE+'/../../src/mundo-datos.js','w').write('/* Generado por herramientas/salas/mundo3d.py. No editar a mano. */\nconst MUNDO='+json.dumps(d,ensure_ascii=False,separators=(',',':'),default=fin)+';\n'); print('atlas',tam,'tris',sum(m['i'] for m in mods.values())//3)
if __name__=='__main__':
    for k in sys.argv[1:]: suelo(k[6:]) if k[:6]=='suelo:' else {'plantas':plantas,'montar':montar}.get(k,lambda:hornea_modelo(k))()
