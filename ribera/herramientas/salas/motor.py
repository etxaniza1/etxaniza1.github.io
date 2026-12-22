"""Motor de salas de Ribera: geometria en metros -> imagen horneada + mapa de objetos.
Escala unica: 1 m = 40 unidades del juego = 64 px de arte. Zen mide 1,72 m."""
import bpy, math, os
from mathutils import Vector
U=40; PX=64; FY=.60
ELEV=math.atan(FY); ASPECT=1/math.cos(ELEV)
_m={}
DK=('#2a2236','emit',None,.55);DK2=('#4a3f55','emit',None,.55)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()
def rgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def mat(color,kind='plain',c2=None,s=1.):
    key=(color,kind,c2,s)
    if key in _m: return _m[key]
    m=bpy.data.materials.new(str(key)); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); base=(*rgb(color),1); p.inputs['Base Color'].default_value=base
    p.inputs['Roughness'].default_value={'metal':.32,'gloss':.22,'glass':.08,'tile':.35}.get(kind,.72)
    def coord(scale):
        t=N.new('ShaderNodeTexCoord'); q=N.new('ShaderNodeMapping'); q.inputs['Scale'].default_value=scale; L.new(t.outputs['Object'],q.inputs[0]); return q.outputs[0]
    def mix(fac,a,b):
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(fac,x.inputs[0]); x.inputs[6].default_value=a; x.inputs[7].default_value=b; return x.outputs[2]
    def dark(f): return (*[v*f for v in rgb(color)],1)
    if kind=='metal': p.inputs['Metallic'].default_value=.75
    if kind=='emit':
        p.inputs['Emission Color'].default_value=base; p.inputs['Emission Strength'].default_value=s
    if kind=='glass':
        p.inputs['Alpha'].default_value=.12
    if kind=='wood':
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; L.new(coord((1.2,9,9)),n.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.65; L.new(n.outputs[0],r.inputs[0]); L.new(mix(r.outputs[0],dark(.72),dark(1.12)),p.inputs['Base Color'])
    if kind=='fabric':
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=16; L.new(coord((1,1,1)),n.inputs['Vector']); L.new(mix(n.outputs[0],dark(.8),dark(1.15)),p.inputs['Base Color']); p.inputs['Roughness'].default_value=.95
    if kind in('planks','tiles','bricks','checker','herring'):
        b=N.new('ShaderNodeTexBrick'); v=coord((1,1,1)); L.new(v,b.inputs['Vector'])
        c=(*rgb(c2 or color),1); b.inputs['Color1'].default_value=base; b.inputs['Color2'].default_value=c
        w,h,mo,off={'planks':(1.5*s,.16*s,.006,.37),'tiles':(.4*s,.4*s,.012,0),'bricks':(.3*s,.1*s,.012,.5),'checker':(.5*s,.5*s,.006,0),'herring':(.6*s,.12*s,.005,.5)}[kind]
        b.inputs['Mortar'].default_value=dark(.52 if kind!='tiles' else .7); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=w; b.inputs['Row Height'].default_value=h; b.inputs['Mortar Size'].default_value=mo; b.offset=off; b.offset_frequency=2
        out=b.outputs[0]
        if kind=='checker':
            k=N.new('ShaderNodeTexChecker'); k.inputs['Scale'].default_value=1/(.5*s); k.inputs['Color1'].default_value=base; k.inputs['Color2'].default_value=c; L.new(v,k.inputs['Vector']); out=k.outputs[0]
        if kind in('planks','herring'):
            n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2; L.new(coord((1.3,16,1)),n.inputs['Vector']); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=.38; L.new(out,x.inputs[6]); L.new(n.outputs[0],x.inputs[7]); out=x.outputs[2]
        L.new(out,p.inputs['Base Color']); p.inputs['Roughness'].default_value=.3 if kind in('tiles','checker') else .5
    _m[key]=m; return m
def M(v): return mat(*v) if isinstance(v,tuple) else mat(v)
class Item:
    """Coordenadas locales: x derecha, y hacia el frente, z arriba, centradas en la huella (w x d)."""
    def __init__(s,sc,n,w,d,X=0,Y=0,rot=0):
        s.sc=sc;s.n=n;s.w=w;s.d=d;s.rot=rot%360
        fw,fd=(d,w) if s.rot in(90,270) else (w,d); s.fw=fw;s.fd=fd;s.cx=X;s.cy=Y-fd/2
    def at(s,x,y):
        a=math.radians(s.rot);c,q=round(math.cos(a),6),round(math.sin(a),6)
        return s.cx+x*c+y*q, s.cy-x*q+y*c     # rot 90: el frente mira al este
    def _add(s,ob,x,y,z,mt,b=0,seg=2,rz=0,smooth=False):
        X,Y=s.at(x,y); ob.location=(X,-Y,z); ob.rotation_euler[2]+=math.radians(s.rot)+rz
        ob.data.materials.append(M(mt)); s.sc.col.objects.link(ob); ob['n']=s.n
        if b:
            m=ob.modifiers.new('b','BEVEL'); m.width=b; m.segments=seg; m.limit_method='ANGLE'
        if smooth or b>.03:
            for f in ob.data.polygons: f.use_smooth=True
        return ob
    def box(s,x,y,z,w,d,h,mt,b=.012,rz=0,rx=0,seg=2):
        v=[(i*w/2,j*d/2,k*h) for k in(0,1) for j in(-1,1) for i in(-1,1)]
        me=bpy.data.meshes.new('b'); me.from_pydata(v,[],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
        o=bpy.data.objects.new('b',me); o.rotation_euler[0]=rx; return s._add(o,x,y,z,mt,min(b,w/2.1,d/2.1,h/2.1),seg,math.radians(rz))
    def soft(s,x,y,z,w,d,h,mt,r=.06,rz=0,rx=0): return s.box(x,y,z,w,d,h,mt,r,rz,rx,4)
    def cyl(s,x,y,z,r,h,mt,r2=None,n=20,b=.006,ax=None):
        r2=r if r2 is None else r2; v=[];f=[]
        for k,(R,Z) in enumerate(((r,0),(r2,h))):
            for i in range(n): a=2*math.pi*i/n; v.append((R*math.cos(a),R*math.sin(a),Z))
        f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        me=bpy.data.meshes.new('c'); me.from_pydata(v,[],f); o=bpy.data.objects.new('c',me)
        if ax=='x': o.rotation_euler[1]=math.pi/2
        if ax=='y': o.rotation_euler[0]=math.pi/2
        s._add(o,x,y,z,mt,min(b,r/3,h/3) if r2>.01 else 0)
        for q in me.polygons: q.use_smooth=len(q.vertices)==4
        return o
    def ball(s,x,y,z,r,mt,sx=1,sy=1,sz=1,lvl=3,rough=0):
        import bmesh,random
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=lvl,radius=r)
        for q in bm.verts:
            k=1+(random.random()-.5)*rough; q.co.x*=sx*k;q.co.y*=sy*k;q.co.z*=sz*k
        me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); return s._add(bpy.data.objects.new('s',me),x,y,z,mt,0,smooth=not rough)
    def light(s,x,y,z,power=20,col='#ffd9a0',r=.08):
        l=bpy.data.lights.new('p','POINT'); l.energy=power; l.color=rgb(col); l.shadow_soft_size=r
        o=bpy.data.objects.new('p',l); X,Y=s.at(x,y); o.location=(X,-Y,z); s.sc.col.objects.link(o); s.sc.lamps.append((X,Y,z,col))
class Room:
    def __init__(s,poly,H=2.6,floor=('#b98a5e','planks','#a8784f'),wall='#dfd3bd',trim='#8b6b52',base=None,wains=None,out='#a9d3ea',sun=1.,warm=1.):
        reset(); s.col=bpy.context.scene.collection; poly=[p for i,p in enumerate(poly) if math.hypot(p[0]-poly[i-1][0],p[1]-poly[i-1][1])>1e-3]; s.poly=poly;s.H=H;s.wall=wall;s.trim=trim;s.wains=wains;s.base=base or trim;s.out=out;s.sun=sun;s.warm=warm
        s.items=[];s.openings=[];s.lamps=[];s.links=[];s.walls=[]
        z=0; me=bpy.data.meshes.new('floor'); me.from_pydata([(x,-y,0) for x,y in poly],[],[tuple(range(len(poly)))]); o=bpy.data.objects.new('floor',me); me.materials.append(M(floor)); s.col.objects.link(o); o['n']=0
        # Recorrido horario visto en planta: comprobar orientacion.
        area=sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly))); assert area>0,'poligono en orden incorrecto'
    def edges(s):
        P=s.poly
        for i in range(len(P)):
            (x0,y0),(x1,y1)=P[i],P[(i+1)%len(P)]; yield i,x0,y0,x1,y1
    def nw(s,x):
        """Pared posterior sobre x: devuelve (arista, y)."""
        best=None
        for i,x0,y0,x1,y1 in s.edges():
            if x1>x0+1e-6 and x0-1e-6<=x<=x1+1e-6:
                y=y0+(y1-y0)*(x-x0)/(x1-x0)
                if best is None or y<best[1]: best=(i,y)
        return best
    def opening(s,x,w,z0,z1,kind,**k): s.openings.append(dict(x=x,w=w,z0=z0,z1=z1,kind=kind,i=s.nw(x)[0],**k))
    def window(s,x,w=1.2,z0=.95,h=1.15,cur=None,frame='#f1e7d6'): s.opening(x,w,z0,z0+h,'win',cur=cur,frame=frame)
    def door(s,x,to,label,color='#8a5a3c',w=.9,**k):
        s.opening(x,w,0,2.05,'door',color=color); y=s.nw(x)[1]; s.links.append(dict(x=round(x*U),y=round((y+.18)*U),k='door',to=to,label=label,**k))
    def south(s,x,to,label,k='door',**kw):
        ys=[y0+(y1-y0)*(x-x0)/(x1-x0) for i,x0,y0,x1,y1 in s.edges() if x1<x0-1e-6 and x1-1e-6<=x<=x0+1e-6]; y=max(ys)
        l=dict(x=round(x*U),y=round((y-.3)*U),k=k,label=label,side='s',**kw)
        if to: l['to']=to
        s.links.append(l); it=Item(s,0,1.1,.6,x,y-.02); it.box(0,0,.0,1.1,.55,.025,('#5d6b66','fabric'),.01); it.box(0,0,.02,.96,.42,.012,('#8d9a8c','fabric'),.004)
    def panel(s,i,a,b,z0,z1,mt,t=.12,off=0,inn=0):
        """Tramo de pared a..b (metros desde el inicio de la arista)."""
        _,x0,y0,x1,y1=list(s.edges())[i]; L=math.hypot(x1-x0,y1-y0); dx,dy=(x1-x0)/L,(y1-y0)/L; nx,ny=dy,-dx  # hacia fuera
        if b-a<1e-4 or z1-z0<1e-4: return
        q=lambda u,o:(x0+dx*u+nx*o,-(y0+dy*u+ny*o))
        pts=[q(a,off),q(b,off),q(b,off+t),q(a,off+t)]
        me=bpy.data.meshes.new('w'); me.from_pydata([(*p,z0) for p in pts]+[(*p,z1) for p in pts],[],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]); me.update()
        o=bpy.data.objects.new('w',me); me.materials.append(M(mt)); s.col.objects.link(o); o['n']=0; return o
    def build_walls(s):
        for i,x0,y0,x1,y1 in s.edges():
            L=math.hypot(x1-x0,y1-y0); north=x1>x0+1e-6; side=abs(x1-x0)<=1e-6
            P=s.poly; n0=P[i-1]; nxt=P[(i+2)%len(P)]
            # Una pared lateral solo es alta si su extremo norte remata en pared posterior; el resto es un zocalo.
            tall=side and ((y1<y0 and nxt[0]>x1+1e-6) or (y1>y0 and n0[0]<x0-1e-6))
            if not north and not tall:
                s.panel(i,-.06,L+.06,-.16,.03,DK2,.12); continue
            if side:
                s.panel(i,-.0,L,0,s.H,s.wall,.02); s.panel(i,-.12 if y1<y0 else -.0,L+(.0 if y1<y0 else .12),-.16,s.H+.02,DK,.1,.02); s.panel(i,0,L,0,.11,s.base,.02,-.02); continue
            ops=sorted([o for o in s.openings if o['i']==i],key=lambda o:o['x'])
            k=L/(x1-x0) if north else 1; u=0; wl=s.wall if isinstance(s.wall,tuple) else s.wall
            for o in ops:
                c=(o['x']-x0)*k; a,b=c-o['w']/2,c+o['w']/2
                s.panel(i,u,a,0,s.H,wl); s.panel(i,a,b,0,o['z0'],wl); s.panel(i,a,b,o['z1'],s.H,wl); u=b
                fr=o.get('frame','#f1e7d6')
                if o['kind']=='win':
                    for (p,q,r,t) in((a-.07,b+.07,o['z1'],o['z1']+.08),(a-.09,b+.09,o['z0']-.07,o['z0'])): s.panel(i,p,q,r,t,fr,.1,-.05)
                    for p in(a-.07,b): s.panel(i,p,p+.07,o['z0'],o['z1'],fr,.08,-.03)
                    n=max(2,round(o['w']/.6))
                    for j in range(1,n): s.panel(i,a+(b-a)*j/n-.02,a+(b-a)*j/n+.02,o['z0'],o['z1'],fr,.04,.03)
                    s.panel(i,a,b,(o['z0']*.42+o['z1']*.58)-.018,(o['z0']*.42+o['z1']*.58)+.018,fr,.03,.036)
                    if o.get('cur'):
                        s.panel(i,a-.28,b+.28,o['z1']+.13,o['z1']+.16,('#6b5140','wood'),.03,-.12)
                        for sg in(-1,1):
                            for j in range(4):
                                p=(a-.24+j*.085) if sg<0 else (b+.24-j*.085-.08); s.panel(i,p,p+.08,.0+o['z0']-.35,o['z1']+.14,(o['cur'],'fabric'),.05+.03*(j%2),-.12)
                    g=s.panel(i,a-.05,b+.05,o['z0']-.25,o['z1']-.0,(s.out,'emit',None,.95),.01,.13); g['sky']=1
                else:
                    c0=o.get('color')
                    for p in(a-.07,b): s.panel(i,p,p+.07,0,2.12,s.trim,.16,-.03)
                    s.panel(i,a-.07,b+.07,2.05,2.13,s.trim,.16,-.03)
                    if o['kind']=='door':
                        s.panel(i,a,b,0,2.05,(c0,'wood'),.05,.05)
                        dk=mat(c0,'wood'); W=b-a
                        for (z0,z1) in((.16,.92),(1.08,1.9)):
                            s.panel(i,a+.12,b-.12,z0,z1,(c0,'wood',None,1.01),.02,.035)
                        s.panel(i,b-.13,b-.07,.98,1.03,('#e6c06a','metal'),.05,.0)
                        s.panel(i,a+.3,b-.3,1.58,1.68,('#f4e7c8','plain'),.012,.028)
                    elif o['kind']=='lift':
                        for q0,q1 in((a,(a+b)/2-.008),((a+b)/2+.008,b)): s.panel(i,q0,q1,0,2.05,('#aeb8bf','metal'),.04,.06)
                        s.panel(i,b+.16,b+.28,1.05,1.3,('#5c6670','metal'),.02,-.02); s.panel(i,b+.2,b+.24,1.16,1.2,('#ffcf6b','emit',None,3),.012,-.03)
            s.panel(i,u,L,0,s.H,wl)
            gaps=[]; u=0
            for o in ops:
                if o['kind'] in('door','lift','arch'): c=(o['x']-x0)*k; gaps.append((u,c-o['w']/2-.07)); u=c+o['w']/2+.07
            gaps.append((u,L))
            for a,b in gaps:
                s.panel(i,a,b,0,.11,s.base,.02,-.02)
                if s.wains and north:
                    zt=.95; s.panel(i,a,b,.11,zt,s.wains,.012,-.012); s.panel(i,a,b,zt,zt+.045,s.trim,.03,-.03)
                    n=int((b-a)/.42)
                    for j in range(n+1):
                        p=a+(b-a)*j/max(n,1); s.panel(i,max(a,p-.012),min(b,p+.012),.11,zt,s.trim if isinstance(s.trim,str) else s.trim,.018,-.018) if n else None
            s.panel(i,-.0,L,s.H-.07,s.H,s.trim if not isinstance(s.trim,tuple) else s.trim,.02,-.02)
            s.panel(i,-.12,L+.12,s.H,s.H+.02,DK,.14)
    def item(s,k,w,d,x,y,rot=0,label=None,solid=True,**kw):
        n=len(s.items)+1; it=Item(s,n,w,d,x,y,rot); r=dict(n=n,k=k,x=round(x*U,1),y=round(y*U,1),w=round(it.fw*U,1),d=round(it.fd*U,1),solid=solid,**kw)
        if rot%360: r['rot']=rot%360
        if label: r['label']=label
        s.items.append(r); return it
    def deco(s,w,d,x,y,rot=0): return Item(s,0,w,d,x,y,rot)
    def on_wall(s,x):
        """Adorno pegado a la pared posterior en x."""
        i,y=s.nw(x); return Item(s,0,1,.0,x,y)
    def render(s,out,name,spp=48,scale=2):
        s.build_walls(); sc=bpy.context.scene
        xs=[p[0] for p in s.poly]; ys=[p[1] for p in s.poly]; mg=.35
        x0,x1=min(xs)-mg,max(xs)+mg; top=min(ys)*FY-s.H-.2; bot=max(ys)*FY+.35   # metros proyectados (y*FY - z)
        W=math.ceil((x1-x0)*PX); H=math.ceil((bot-top)*PX)
        cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; cam.ortho_scale=W/PX; cam.clip_end=200
        co=bpy.data.objects.new('c',cam); s.col.objects.link(co); sc.camera=co
        cx=(x0*2+W/PX)/2; vc=(top+H/PX/2)       # centro en pantalla
        gy=vc/FY; ce,se=math.cos(ELEV),math.sin(ELEV); D=60
        co.location=(cx,-gy-D*ce,D*se); co.rotation_euler=(math.pi/2-ELEV,0,0)
        sc.render.pixel_aspect_x=ASPECT; sc.render.pixel_aspect_y=1
        sc.render.resolution_percentage=100; sc.render.film_transparent=True
        sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.max_bounces=5; cy.caustics_reflective=False; cy.caustics_refractive=False
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(*rgb('#cfd8ff'),1); bg.inputs[1].default_value=.42
        # Techo invisible: deja entrar el sol solo por las ventanas.
        me=bpy.data.meshes.new('t'); me.from_pydata([(x0-1,-min(ys)+1.2,s.H+.03),(x1+1,-min(ys)+1.2,s.H+.03),(x1+1,-max(ys)-0,s.H+.03),(x0-1,-max(ys)-0,s.H+.03)],[],[(0,1,2,3)]); t=bpy.data.objects.new('t',me); me.materials.append(M('#e8e0d4')); s.col.objects.link(t); t['n']=0; t.visible_camera=False
        if s.sun:
            l=bpy.data.lights.new('sun','SUN'); l.energy=5.5*s.sun; l.color=rgb('#ffe9c4'); l.angle=.02; o=bpy.data.objects.new('sun',l); o.rotation_euler=(math.radians(-44),math.radians(16),0); s.col.objects.link(o)
        area=(x1-x0)*(max(ys)-min(ys)); nx=max(1,round((x1-x0)/4)); ny=max(1,round((max(ys)-min(ys))/4))
        for a in range(nx):
            for b in range(ny):
                l=bpy.data.lights.new('a','AREA'); l.energy=6.4*area/(nx*ny)*s.warm*(s.H/2.6); l.color=rgb('#fff7ee'); l.size=1.1; o=bpy.data.objects.new('a',l); o.location=(x0+(a+.5)*(x1-x0)/nx,-(min(ys)+(b+.5)*(max(ys)-min(ys))/ny),s.H-.05); s.col.objects.link(o); o.visible_camera=False
        for o in s.col.objects:
            if o.get('sky'): o.visible_shadow=False; o.visible_diffuse=False
        # Pase de color
        sc.render.resolution_x=W*scale; sc.render.resolution_y=H*scale; cy.samples=spp; cy.use_denoising=True; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03
        sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.look='None'; sc.view_settings.exposure=.0
        sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
        sc.render.filepath=f'{out}/{name}_c.png'; bpy.ops.render.render(write_still=True)
        # Pase nocturno: sin sol, cielo oscuro y solo las lamparas de la sala.
        for o in s.col.objects:
            if o.type=='LIGHT' and o.data.type=='SUN': o.data.energy=0
            if o.type=='LIGHT' and o.data.type=='AREA': o.data.energy*=(.30 if s.sun else .8); o.data.color=rgb('#ffd7a3')
        q=_m.get((s.out,'emit',None,.95))
        if q: p=next(n for n in q.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value=(*rgb('#26346e'),1); p.inputs['Base Color'].default_value=(*rgb('#141c3e'),1); p.inputs['Emission Strength'].default_value=.6
        bg.inputs[0].default_value=(*rgb('#5a6fc0'),1); bg.inputs[1].default_value=.2 if s.sun else .36; sc.render.filepath=f'{out}/{name}_n.png'; bpy.ops.render.render(write_still=True)
        # Pase de identificadores (un color plano por objeto)
        ids={}
        for o in s.col.objects:
            if o.type=='LIGHT': o.hide_render=True
            if o.type!='MESH': continue
            if o.visible_camera is False: o.hide_render=True; continue
            n=o.get('n',0)
            if n not in ids:
                m=bpy.data.materials.new('id'); m.use_nodes=True; N=m.node_tree.nodes; N.clear(); e=N.new('ShaderNodeEmission'); u=N.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value=(n/255,0,0,1); m.node_tree.links.new(e.outputs[0],u.inputs[0]); ids[n]=m
            o.data.materials.clear(); o.data.materials.append(ids[n])
        bg.inputs[1].default_value=0; sc.render.resolution_x=W; sc.render.resolution_y=H; cy.samples=1; cy.use_denoising=False; cy.use_adaptive_sampling=False; cy.filter_width=.01; cy.max_bounces=0
        sc.view_settings.view_transform='Raw'; sc.render.dither_intensity=0; sc.render.filepath=f'{out}/{name}_i.png'; bpy.ops.render.render(write_still=True)
        return dict(W=W,H=H,ox=x0*U,oy=top*PX)   # pixel = ((x-ox)*1.6 , y*1.6*FY - z*1.6 - oy)
