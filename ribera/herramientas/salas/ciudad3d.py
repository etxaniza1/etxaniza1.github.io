"""Ciudad HD-2D: modelos 3D con la luz horneada en textura (dia y noche) para src/ciudad3d.
python3 ciudad3d.py modelos|suelo|arboles|datos|todo      Salida: assets/ciudad y src/ciudad-datos.js"""
import sys,os,json,math,random,time; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import numpy as np, cv2, bpy, bmesh
from calle import *; import zonas as ZZ; from zonas import edif,puesto,fuente,cartel
OUT=HERE+'/../../assets/ciudad'; TMP=os.environ.get('CIUDAD_TMP','/tmp/ciudad'); os.makedirs(OUT,exist_ok=True); os.makedirs(TMP,exist_ok=True)
D=8.0; SPP=int(os.environ.get('SPP','24')); MOD={}; G0=3.5
def modelo(atlas,dens):
    def d(f): MOD[f.__name__]=(f,atlas,dens); return f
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
def rasca(s,w,h,c,gl,seed,lobby=False,style=0):
    i=s.deco(w,D,0,0); m=xm('tw'+c[0],c,2); i.box(0,0,0,w,D,h,m,.01); R=random.Random(seed); band=xm('tb',('#c9ced0','#b5bbbe'),2); dk=xm('mq',('#2b333d','#38424e'),2); fh=3.0; z0=4.6 if lobby else 4.2
    for rot,W,f in((0,w,D/2),(90,D,w/2),(270,D,w/2)):
        q=Item(s,0,W,1,0,0,rot); q.cx=0;q.cy=-D/2; n=round(W/(1.35 if style==0 else 1.9)); z=z0
        while z+1.6<h-1:
            if style==0: q.box(0,f+.03,z-.5,W,.12,.4,band,0)
            for j in range(n): u=-W/2+(j+.5)*W/n; q.box(u,f+.01,z,W/n-(.14 if style==0 else .7),.05,1.9 if style==0 else 1.6,lit(R.choice([gl,'#cfe6ff',WARM]),0,R.choice([.12,.2,2.0,2.6,3]),'#4e7086'),0)
            if style: [q.box(-W/2+(j+.5)*W/n,f+.08,z-.12,W/n-.5,.2,.1,band,0) for j in range(n)]
            z+=fh
        if style==0: [q.box(-W/2+W*j/n,f+.07,z0-.4,.08,.14,h-z0,band,0) for j in range(n+1)]
        else: [q.box(-W/2+W*j/3,f+.05,0,.5,.18,h,band,0) for j in range(4)]
        q.box(0,f+.08,h-.6,W+.2,.3,.7,band,0)
        if rot: q.box(0,f+.05,0,W,.12,3.4,dk,0)
    i.box(0,0,h,w-.4,D-.4,.05,xm('grava',('#77736d','#8a857d'),5)); i.box(w*.1,-.6,h,w*.42,D*.4,2.4,band); i.cyl(-w*.28,0,h,.05,5.5,F.ST,n=6); i.ball(-w*.28,0,h+5.5,.16,lit('#ff4a3a',.6,16,'#c23a30'),lvl=2); f=D/2
    if lobby: i.box(0,f+.5,3.3,w+.6,1.5,.35,dk,0); i.box(0,f+.02,.1,w-.6,.05,3.1,lit('#ffe2ae',.08,3.6,'#6f8c9b'),0); [i.box(-w/2+.3+(w-.6)*j/5,f+.06,0,.1,.1,3.3,dk,0) for j in range(6)]; [i.box(q*.55,f+.09,.05,1.0,.04,2.4,lit('#fff0cf',.1,4.5,'#87a5b3'),0) for q in(-1,1)]; [i.cyl(q*(w/2-.1),f+1.0,0,.14,3.3,band,n=10) for q in(-1,1)]; s.glow(i,0,f+1.5,2.9,80)
    else: i.box(0,f+.05,0,w,.12,.6,dk,0); [i.box(-w/2+(j+.5)*w/3,f+.03,.6,w/3-.5,.08,2.6,lit(WARM,.05,3.2,'#5a6f7c'),0) for j in range(3)]; i.box(0,f+.1,3.4,w,.2,.4,dk,0)
    return w,h
@modelo('altos',17)
def torre_a(s): return rasca(s,7.0,24,('#6f8796','#5f7786','#4a5f6d'),'#ffd694',1,True)
@modelo('altos',17)
def torre_b(s): return rasca(s,7.4,30,('#8b7f8f','#7a6f7f','#5f5564'),'#ffe2b8',2,True,1)
@modelo('altos',17)
def bloque(s): return rasca(s,8.4,16.5,('#a08a72','#8f7a63','#6b5a48'),'#ffc98a',3,False,1)
@modelo('altos',17)
def oficina(s): return rasca(s,9.0,21,('#5b7280','#4d6370','#3b4d58'),'#d6ecff',4,False,0)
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
def jardinera(s): i=s.item('p',1.4,.5,0,0); i.box(0,0,0,1.4,.5,.42,xm('pl',('#a77d58','#8f6847','#5d422f'),.8,'plank',wall=True)); r=random.Random(3); [i.ball(r.uniform(-.55,.55),r.uniform(-.1,.14),r.uniform(.42,.6),r.uniform(.12,.2),xm('hj',('#3d6f3b','#5d8f46'),6),lvl=1) for _ in range(16)]; [i.ball(r.uniform(-.6,.6),.2,r.uniform(.5,.68),.045,r.choice(['#e8705a','#f0c65f','#f7e9e4']),lvl=1) for _ in range(14)]; return 1.4,.6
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
def valla(s): s.fence(-1.5,1.5,0,1.0,kind='rail'); return 3,1
@P
def panel_p(s): cartel(s,0,0,'PARQUE'); return 1.9,2.2
@P
def panel_b(s): cartel(s,0,0,'PLAYA'); return 1.9,2.2
@P
def canasta(s): i=s.item('h',.5,.4,0,0); i.cyl(0,-.1,0,.09,3.0,F.ST,n=8); i.box(0,.05,2.6,1.7,.05,1.05,('#f3efe4','gloss')); i.box(0,.08,2.78,.56,.01,.42,'#d2553f',0); [i.box(math.cos(q*.63)*.23,.36+math.sin(q*.63)*.23,2.7,.16,.03,.03,'#e8602f',0,rz=-q*36-90) for q in range(10)]; return 1.7,3.6
@P
def semaforo(s): i=s.item('s',.3,.3,0,0); i.cyl(0,0,0,.06,3.0,F.INK,n=8); i.box(0,.05,2.5,.34,.26,.95,F.INK); [i.cyl(0,.2,2.65+.28*j,.1,.03,lit(c,.4 if j==0 else .08,6 if j==0 else .3,c),ax='y',n=10) for j,c in enumerate(('#4fd08a','#f0c65f','#e8503f'))]; return .4,3.5
@P
def parada(s):
    i=s.item('b',3.2,1.2,0,0); d=xm('mq',('#2b333d','#38424e'),2); [i.box(q*1.5,-.5,0,.1,.1,2.5,d) for q in(-1,1)]; i.box(0,0,2.5,3.4,1.4,.12,d); i.box(0,-.52,.5,2.9,.04,1.7,lit('#cfe6ff',.1,1.2,'#8fb0bd'),0); i.box(0,-.2,.45,2.2,.4,.06,F.wood(F.W1)); i.box(1.25,-.1,.3,.12,1.0,1.9,lit('#ff9d7a',.5,3,'#e8705a')); s.glow(i,0,.2,2.3,40,'#e6f0ff'); return 3.4,2.6
def _car(s,c): s.car(0,0,c); return 4.1,1.4
@P
def coche(s): return _car(s,'#e9e4da')
@P
def furgo(s):
    i=s.item('f',5.0,1.8,0,0); p=mat('#e9e4da','gloss'); g=lit('#33485c',0,0,'#24364a'); i.box(-.45,0,.35,3.9,1.75,1.75,p,0); i.box(1.95,0,.35,1.05,1.7,.75,p,0); o=i.box(1.72,0,1.05,.75,1.66,.95,p,0); i.box(1.72,.835,1.15,.55,.02,.6,g,0); i.box(2.1,0,1.15,.03,1.5,.7,g,0); i.box(-.6,.88,.8,2.6,.015,.7,('#d2553f','plain'),0); [i.cyl(u,q*.82,.34,.34,.2,F.INK,ax='y',n=14) for u in(-1.5,1.6) for q in(-1,1)]; i.box(2.48,.55,.6,.03,.3,.16,lit('#fff2cf',.3,14,'#f4efe2')); i.box(-2.42,.6,.7,.03,.2,.3,lit('#ff4a3a',.2,6,'#a8332b')); return 5,2.1
@P
def bus(s):
    i=s.item('u',9.4,2.3,0,0); p=mat('#3f9aa0','gloss'); g=lit('#ffe9c0',0,1.6,'#2f4558'); i.box(0,0,.4,9.4,2.3,2.5,p,0); i.box(0,0,2.9,9.0,2.0,.16,'#e9efec',0); i.box(0,1.16,.4,9.4,.02,.5,'#e9efec',0); [i.box(-3.9+1.3*j,1.17,1.35,1.12,.02,1.05,g,0) for j in range(5)]; [i.box(u,1.17,.5,1.0,.03,2.1,g,0) for u in(2.7,)]; i.box(4.0,1.17,1.3,.9,.02,1.1,g,0); i.box(4.71,0,1.2,.02,2.0,1.3,g,0); [i.cyl(u,1.02,.46,.46,.26,F.INK,ax='y',n=16) for u in(-2.9,3.5)]; i.box(4.71,.8,.6,.02,.4,.22,lit('#fff2cf',.3,14,'#f4efe2')); return 9.4,3
# ---- geometria y horneado
def unir(s):
    vl=bpy.context.view_layer; obs=[o for o in s.col.objects if o.type in('MESH','FONT') and not o.get('suelo')]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.modifiers.clear()
        if o.type=='FONT': o.data.resolution_u=1
        if o.data.users>1: o.data=o.data.copy()
        for q in o.material_slots:
            if q.link=='OBJECT': m=q.material; q.link='DATA'; q.material=m
        o.select_set(True)
    vl.objects.active=next(o for o in obs if o.type=='MESH')
    if any(o.type=='FONT' for o in obs): bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join(); o=vl.objects.active; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    b=bmesh.new(); b.from_mesh(o.data); b.normal_update(); bad=[f for f in b.faces if f.normal.y>.3 or f.normal.z<-.3 or f.calc_area()<2e-5]; bmesh.ops.delete(b,geom=bad,context='FACES'); b.to_mesh(o.data); b.free(); return o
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
    f,atlas,dens=MOD[k]; t=time.time(); s=Zone(-12,12,-12,12); motor_c(SPP); w,h=f(s); g=s.ground(-14,-14,14,14,xm('acera2',('#8f8a86','#837e7a','#5d5956'),1,'slab2')); g['suelo']=1
    o=unir(s); me=o.data; area=sum(p.area for p in me.polygons); L=int(math.ceil(math.sqrt(area*dens*dens/.78)/8)*8)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); (bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=.004,scale_to_bounds=False) if k.startswith('puesto') else bpy.ops.uv.lightmap_pack(PREF_CONTEXT='ALL_FACES',PREF_PACK_IN_ONE=True,PREF_NEW_UVLAYER=True,PREF_BOX_DIV=24,PREF_MARGIN_DIV=.06)); bpy.ops.object.mode_set(mode='OBJECT'); me.uv_layers.active_index=len(me.uv_layers)-1
    img=bpy.data.images.new('b',L,L,float_buffer=True)
    for m in {q.material for q in o.material_slots if q.material}:
        n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; [setattr(x,'select',False) for x in m.node_tree.nodes]; n.select=True; m.node_tree.nodes.active=n
    out={}
    for md in os.environ.get('PASES','dn'):
        luz(s,md=='n'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='COMBINED',margin=2,use_clear=True); a=np.empty(L*L*4,np.float32); img.pixels.foreach_get(a); a=(tono(a.reshape(L,L,4)[::-1,:,:3])*255).clip(0,255).astype(np.uint8)[:,:,::-1]; cv2.imwrite(f'{TMP}/{k}_{md}.png',a)
    me.calc_loop_triangles(); uv=me.uv_layers.active.data; V=[];Q={};I=[]
    for tr in me.loop_triangles:
        for l in tr.loops:
            v=me.vertices[me.loops[l].vertex_index].co; u=uv[l].uv; key=(round(v.x,3),round(v.z,3),round(-v.y,3),round(u.x,5),round(1-u.y,5))
            if key not in Q: Q[key]=len(V); V.append(key)
            I.append(Q[key])
    np.savez(f'{TMP}/{k}.npz',v=np.array(V,np.float32),i=np.array(I,np.uint32),L=L,wh=[w,h]); print('OK',k,'tex',L,'tris',len(I)//3,'m2',int(area),'s',int(time.time()-t),flush=True)
DS=24; SX0,SX1,SY0,SY1=-84,84,-50,10.4
def suelo():
    """Suelo visto en planta: los edificios y arboles solo aportan sombra y luz."""
    import plano3d as p; s=Zone(SX0,SX1,SY0,SY1); motor_c(int(os.environ.get('SPPS','20'))); no=[]
    L=xm('acera2',('#8f8a86','#837e7a','#5d5956'),1,'slab2'); A=xm('asfalto2',('#3f4147','#4a4c52','#56585e'),1.3,rough=.5); K=xm('bord',('#b9b3a8','#a59f94'),3); W=xm('linea',('#d9d4c6','#b8b3a6'),6)
    s.ground(SX0,SY0,SX1,SY1,L)
    for a,b in p.CALLES_EO:
        for q in(a-.16,b): s.ground(SX0,q,SX1,q+.16,K)
    for c in p.CRUCES:
        for q in(c-1.96,c+1.8): s.ground(q,-31.8,q+.16,2.3,K)
        s.ground(c-1.8,-32,c+1.8,2.4,A)
    for a,b in p.CALLES_EO:
        s.ground(SX0,a,SX1,b,A); m=(a+b)/2
        for x in np.arange(-83,83,3.2):
            if not any(abs(x+.8-c)<4 for c in p.CRUCES): s.ground(x,m-.06,x+1.6,m+.06,W)
        for c in p.CRUCES: [s.ground(c-3.9+.0,a+.25+.62*j,c-2.3,a+.58+.62*j,W) for j in range(7)]; [s.ground(c+2.3,a+.25+.62*j,c+3.9,a+.58+.62*j,W) for j in range(7)]
    for c in p.CRUCES: [s.ground(c-1.6+.55*j,.5,c-1.3+.55*j,1.9,W) for j in range(6)]
    s.ground(-42.2,-10.6,-24.8,.2,xm('adoquin',('#96705f','#84604f','#54403a'),1,'cobble')); q=s.ground(-30.2,-7.2,-25.0,-1.2,xm('pista2',('#3d5f78','#486c86'),2)); [s.ground(*r,W) for r in((-30.0,-7.0,-25.2,-6.93),(-30.0,-1.4,-25.2,-1.33),(-30.0,-7,-29.93,-1.4),(-25.27,-7,-25.2,-1.4),(-28.6,-4.6,-26.6,-4.53),(-28.6,-7,-28.53,-4.6),(-26.67,-7,-26.6,-4.6))]
    s.ground(17.2,-10.8,30.8,.0,xm('cesped',('#4f7a3f','#5f8b47','#7ba055'),1)); pc=xm('camino',('#c9b08c','#b99e7a','#8f7859'),1,'slab2'); s.ground(17.2,-5.6,30.8,-4.2,pc); s.ground(23.2,-10.8,24.8,.0,pc); s.poly_ground([(24+2.6*math.cos(a*.1963),-4.4+2.4*math.sin(a*.1963)) for a in range(32)],pc)
    s.ground(SX0,9.7,SX1,10.4,xm('muelle',('#a59f94','#8f897f','#625d55'),1,'stone')); r=random.Random(3); [s.manhole(r.uniform(-78,78),r.choice([3.6,5.8,-13.5,-15.8,-33])) for _ in range(26)]
    n0=len(s.col.objects); wl=mat('#8a7f76')
    for b in p.B:
        if b.get('fondo'): continue
        f=MOD[b['m']][0]; H=dict(ladrillo=7.6,azul=10.6,piedra=8.6,verde=7.2,ocre=10.8,malva=9.2,tienda=7,cine=10.4,torre_a=24,torre_b=30,bloque=16.5,oficina=21,pisos=16.6,pisos2=13.8)[b['m']]; w=p.AN[b['m']]*b['sx']; i=s.deco(w,p.FONDO,b['x'],b['y']); i.box(0,0,0,w,p.FONDO,H,wl,0)
        if b['m'] not in('ocre',) : i.box(0,p.FONDO/2+.04,.6,w-.8,.02,2.4,lit('#ffcf86',0,3.4,'#5a6f7c'),0); s.glow(i,0,p.FONDO/2+1.1,2.6,55,b.get('neon','#ffcf86'))
    for o in p.O:
        m=o['m']
        if m in('farola','farol'): s.lamp(o['x'],o['y'],'alta' if m=='farola' else 'farol',3.4)
        elif m=='arbol': s.tree(o['x'],o['y'],o['h'],'verde',int(o['x']))
        elif m.startswith('puesto'): i=s.deco(2.6,1.1,o['x'],o['y']); i.box(0,0,2.2,2.9,1.6,.1,wl); i.box(0,0,0,2.5,1,.95,wl); s.glow(i,0,.9,1.9,60,'#ffb060')
        else: w,d=p.CAJA.get(m,(.4,.4)); i=s.deco(w,d,o['x'],o['y']); i.box(0,0,0,w,d,.5,wl)
    for o in list(s.col.objects)[n0:]:
        if o.type=='MESH': o.visible_camera=False
    sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); co.location=((SX0+SX1)/2,-(SY0+SY1)/2,80); s.col.objects.link(co); sc.camera=co; cam.ortho_scale=SX1-SX0; W_=int((SX1-SX0)*DS); H_=int((SY1-SY0)*DS); sc.render.resolution_x=W_; sc.render.resolution_y=H_; sc.cycles.use_denoising=True; sc.render.use_persistent_data=True
    for md in 'dn': luz(s,md=='n'); sc.render.filepath=f'{TMP}/suelo_{md}.png'; bpy.ops.render.render(write_still=True)
    print('OK suelo',W_,H_,flush=True)
def arboles():
    """Arboles como sprites: 2D dentro del mundo 3D."""
    s=Zone(0,20,-3,1); motor_c(40); [s.tree(2+4*j,0,4.6,k,j+1) for j,k in enumerate(('verde','oscuro','cerezo','olivo','otono'))]; sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); a=math.radians(8); co.location=(10,-40*math.cos(a),2.42+40*math.sin(a)); co.rotation_euler=(math.pi/2-a,0,0); s.col.objects.link(co); sc.camera=co; cam.ortho_scale=20; sc.render.resolution_x=1280; sc.render.resolution_y=326; sc.render.film_transparent=True; sc.cycles.use_denoising=True
    for md in 'dn': luz(s,md=='n'); sc.render.filepath=f'{TMP}/arboles_{md}.png'; bpy.ops.render.render(write_still=True)
    print('OK arboles',flush=True)
def montar():
    """Empaqueta atlas, geometria cuantizada y plano."""
    import plano3d as p; g={}; bs=bytearray(); mods={}
    for k,(f,a,_) in MOD.items():
        if os.path.exists(f'{TMP}/{k}.npz'): g.setdefault(a,[]).append((k,np.load(f'{TMP}/{k}.npz')))
    tam={}
    for a,l in g.items():
        l.sort(key=lambda q:-int(q[1]['L']))
        for AW in(1024,1536,2048,3072,4096):
            pos={};x=y=h=0;ok=True
            for k,z in l:
                L=int(z['L'])
                if x+L>AW: x=0;y+=h+4;h=0
                pos[k]=(x,y); x+=L+4; h=max(h,L)
            if y+h<=AW and AW>=int(l[0][1]['L']): break
        AH=int(math.ceil((y+h)/4)*4); tam[a]=[AW,AH]; ims={m:np.zeros((AH,AW,3),np.uint8) for m in 'dn'}
        for k,z in l:
            L=int(z['L']); x,y=pos[k]
            for m in 'dn': im=cv2.imread(f'{TMP}/{k}_{m}.png'); im=np.clip(cv2.bilateralFilter(im,5,14,2).astype(np.float32)@np.array([[.94,0,0],[0,.93,0],[.13,0,1]],np.float32).T.T,0,255).astype(np.uint8) if m=='n' else (255*np.power(im/255.,.84)).astype(np.uint8); bl=cv2.GaussianBlur(im,(0,0),1); im=cv2.addWeighted(im,1.35,bl,-.35,0); ims[m][y:y+L,x:x+L]=im
            v=z['v'].copy(); pq=np.round(v[:,:3]*400).astype(np.int32); assert np.abs(pq).max()<32767,k; u=np.stack([(v[:,3]*L+x)/AW,(v[:,4]*L+y)/AH],1); uq=np.round(u*65535).clip(0,65535).astype(np.uint16); ix=z['i'].astype(np.uint16) if len(v)<65536 else None
            while len(bs)%4: bs+=b'\0'
            e=dict(a=a,n=len(v),i=len(ix),p=len(bs),w=[float(q) for q in z['wh']]); bs+=np.hstack([pq,np.zeros((len(pq),1),np.int32)]).astype(np.int16).tobytes(); e['u']=len(bs); bs+=uq.tobytes(); e['x']=len(bs); bs+=ix.tobytes(); mods[k]=e
        for m in 'dn': cv2.imwrite(f'{OUT}/{a}-{m}.webp',ims[m],[cv2.IMWRITE_WEBP_QUALITY,88])
    open(f'{OUT}/modelos.bin','wb').write(bs)
    for m in 'dn':
        g_=cv2.imread(f'{TMP}/suelo_{m}.png')[:,:,:3]; ref=cv2.imread(f'{TMP}/suelo_d.png')[:,:,:3]; neg=(ref.max(2)<16).astype(np.uint8); H_,W_=neg.shape
        # Bajo los edificios no llega luz: se rellena con acera tomada de una zona limpia, para cuando se desvanecen.
        tile=g_[int((-11.6-SY0)*DS):int((-10.0-SY0)*DS),int((-36-SX0)*DS):int((-30-SX0)*DS)] if m=='d' else g_[int((-11.6-SY0)*DS):int((-10.0-SY0)*DS),int((-8-SX0)*DS):int((-2-SX0)*DS)]
        for b in p.B:
            if b.get('fondo'): continue
            w=p.AN[b['m']]*b['sx']; x0,x1=int((b['x']-w/2-SX0)*DS)-1,int((b['x']+w/2-SX0)*DS)+2; y0,y1=int((b['y']-p.FONDO-SY0)*DS)-1,int((b['y']-SY0)*DS)+2; rep=np.tile(tile,(math.ceil((y1-y0)/tile.shape[0])+1,math.ceil((x1-x0)/tile.shape[1])+1,1))[:y1-y0,:x1-x0]; q=neg[y0:y1,x0:x1]>0; g_[y0:y1,x0:x1][q]=rep[q]; neg[y0:y1,x0:x1]=0
        g_=cv2.inpaint(g_,cv2.dilate(neg,np.ones((3,3),np.uint8)),4,cv2.INPAINT_TELEA)
        if m=='d': g_=np.clip(255*np.power(g_/255.,.8)*np.array([.93,.98,1.04]),0,255).astype(np.uint8)
        cv2.imwrite(f'{OUT}/suelo-{m}.webp',g_,[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(f'{OUT}/arboles-{m}.webp',cv2.imread(f'{TMP}/arboles_{m}.png',-1),[cv2.IMWRITE_WEBP_QUALITY,90])
    d=dict(modelos=mods,tam=tam,edificios=p.B,objetos=[dict(q,c=p.CAJA.get(q['m'])) for q in p.O],cruces=p.CRUCES,calles=p.CALLES_EO,an=p.AN,fondo=p.FONDO,suelo=[SX0,SX1,SY0,SY1])
    open(HERE+'/../../src/ciudad-datos.js','w').write('/* Generado por herramientas/salas/ciudad3d.py. No editar a mano. */\nconst CIUDAD='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n'); print('atlas',tam,'bin',len(bs),'edificios',len(p.B),'objetos',len(p.O),'tris',sum(m['i'] for m in mods.values())//3)
if __name__=='__main__':
    for k in sys.argv[1:]: {'suelo':suelo,'arboles':arboles,'montar':montar}.get(k,lambda:hornea_modelo(k))()
