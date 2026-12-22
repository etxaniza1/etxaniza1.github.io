"""Plantas de todas las estancias, en metros. (0,0) arriba a la izquierda; y crece hacia la camara."""
import math
from motor import *; from muebles import *
def arc(cx,cy,rx,ry,a0,a1,n): return [(round(cx+rx*math.cos(math.radians(a0+(a1-a0)*i/n)),3),round(cy+ry*math.sin(math.radians(a0+(a1-a0)*i/n)),3)) for i in range(n+1)]
MAD=('#a9785a','planks','#96664b'); ROB=('#c49a68','planks','#b38757'); OSC=('#7b5443','planks','#6c4839'); GRIS=('#b9b3a6','tiles','#aca697',2); CLARO=('#d7d2c4','checker','#c3c6bc',1.0)
S={}
def sala(id,title): 
    def d(f): S[id]=(title,f); return f
    return d
# ===== CASA DE ZEN
@sala('casa','Salón de Zen')
def _():
    s=Room([(0,0),(4.6,0),(5.3,-.55),(6.7,-.55),(7.4,0),(7.4,3.2),(6.6,4.4),(2.2,4.4),(2.2,3.7),(0,3.7)],2.6,MAD,'#d9c7a3','#6f4b38',wains='#8fa392')
    s.window(6.0,1.15,.8,1.3,'#b9583f'); s.window(2.75,1.3,cur='#b9583f'); s.door(4.05,'cocina','Cocina')
    rug(s,2.8,3.05,2.7,1.9,'#c9694f','#ecd9b4'); couch(s,2.75,1.42,0,2.0); coffee(s,2.75,2.3); tv(s,2.75,3.62,rot=180); armchair(s,1.0,2.45,90); bookcase(s,1.0,.36,1.1,2.0,seed=2); radio(s,6.1,.22); plant(s,7.05,.75,1.3); armchair(s,6.75,2.1,270,'#5d8b8a'); lamp_floor(s,.3,.75); round_table(s,5.75,2.05,.3,h=.5); plant(s,.35,3.45,.9,seed=5); frame(s,1.9,1.55,.32,.42,'#f0d9a8','#4d8a6c',2); 
    s.south(5.4,'entrada','Entrada'); return s
@sala('entrada','Entrada de casa')
def _():
    s=Room([(0,0),(5.6,0),(5.6,1.9),(3.9,1.9),(3.9,3.1),(.9,3.1),(.9,2.3),(0,2.3)],2.6,MAD,'#d8c9ae','#6f4b38',wains='#8fa392')
    s.door(.75,'aseo','Baño'); s.door(2.0,'casa','Salón'); st=stairs_up(s,4.2,1.02); s.stairs=(2.75,1.15,'piso','Subir')
    rug(s,2.4,2.4,1.3,.8,'#5d8b8a','#ecd9b4'); plant(s,.32,2.15,1.0); shoe(s,5.05,1.8); s.south(2.4,None,'Salida','exit'); return s
@sala('aseo','Baño')
def _():
    s=Room([(0,0),(2.2,0),(2.2,-.8),(3.3,-.8),(3.3,2.2),(2.7,2.8),(.9,2.8),(.9,2.3),(0,2.3)],2.5,('#dfeceb','checker','#7fb0b4',.55),'#c4ddd6','#5d8b8a',wains=('#e6f0ea','tiles',None,.4))
    s.window(1.6,.7,1.45,.65); shower(s,2.75,.12); vanity_sink(s,.6,.5,1.0); wc(s,1.62,.68); hamper(s,3.03,1.0); rug(s,1.8,1.95,1.0,.6,'#e8705a','#f6ead6'); bath(s,.42,2.2,rot=90,w=1.35); plant(s,3.05,1.95,.8,'#e8e0d2',4); s.south(1.8,'entrada','Entrada'); return s
@sala('cocina','Cocina y comedor')
def _():
    s=Room([(0,0),(4.0,0),(4.6,-.5),(5.9,-.5),(6.5,0),(6.5,2.6),(5.8,3.3),(2.6,3.3),(2.6,3.8),(0,3.8)],2.6,('#cfc3a6','tiles','#c4b696',1.1),'#ead9b2','#5b7a6e')
    s.window(2.05,1.1,1.05,1.0); s.window(5.25,1.1,.85,1.25,'#d9694f'); backsplash(s,1.9,3.8)
    counter(s,.62,.62,1.2,kind='prep'); counter(s,2.05,.62,1.4,'counterSink','Lavarse','sink'); counter(s,3.13,.62,.7,'counterStove','Preparar','stove'); hood(s,3.13); uppers(s,.72,1.1); 
    table(s,5.2,1.75,1.4,.85); chair(s,4.85,2.3,180); chair(s,5.55,2.3,180); chair(s,4.18,1.6,90); chair(s,6.2,1.6,270); pendant(s,5.2,1.35); rug(s,1.7,1.55,1.5,.6,'#5d8b8a','#ecd9b4'); island(s,1.5,2.85,1.5,.75); stool(s,1.1,3.35,.62); stool(s,1.9,3.35,.62); 
    plant(s,6.2,.42,1.0,seed=3); s.south(4.0,'casa','Salón'); 
    i=s.item('fridge',.62,.72,.36,1.95,90,'Nevera'); c=('#dfe7e4','gloss'); i.box(0,0,.03,.62,.68,1.8,c,.03); i.box(-.24,.36,.9,.03,.03,.5,ST); i.box(.1,.35,1.4,.1,.01,.1,'#e8705a'); return s
@sala('piso','Pasillo de arriba')
def _():
    s=Room([(0,.0),(7.4,0),(7.4,1.7),(5.2,1.7),(5.2,2.5),(2.0,2.5),(2.0,1.7),(0,1.7)],2.5,MAD,'#cfd3c2','#6f4b38',wains='#8fa392')
    s.door(.8,'zen','Zen','#4a6f94'); s.door(3.6,'nara','Nara','#b9697a'); s.door(6.4,'mara','Mamá','#6d8a5e'); st=stairs_down(s,3.6,2.35); s.stairs=(2.38,2.1,'entrada','Bajar'); dresser(s,2.2,.46,1.0); frame(s,2.2,1.5,.4,.5,'#f0d9a8','#4d8a6c',2); frame(s,4.7,1.35,.7,.5,'#274b63',kind=0); bench(s,5.1,.44,1.1,label='Sentarse'); plant(s,.32,1.6,.95); lamp_floor(s,7.1,1.5); rug(s,1.2,1.05,1.4,.6,'#c9694f','#ecd9b4'); return s
@sala('zen','Dormitorio de Zen')
def _():
    s=Room([(0,0),(3.3,0),(3.3,-.7),(5.0,-.7),(5.0,2.5),(4.2,3.4),(1.4,3.4),(1.4,2.9),(0,2.9)],2.5,MAD,'#7f9db3','#4e3a38',sun=1.1)
    s.window(4.15,1.2,.9,1.2,'#2f5f86'); workdesk(s,4.15,-.06,w=1.45); chair(s,4.05,.5,180,seat='#355f8c'); bed(s,'bedzen',.62,2.15,'#355f8c','#e9a24e',label='Dormir'); nightstand(s,1.42,.44); closet(s,2.45,.6,1.25); rug(s,2.75,2.45,1.9,1.3,'#d98f4e','#3f6b8d'); bookcase(s,4.62,1.75,1.0,1.2,seed=4,rot=270); guitar(s,1.75,3.2-.2); frame(s,.62,1.5,.6,.45,'#274b63'); i=s.on_wall(1.42); i.box(0,.02,1.35,.32,.01,.46,'#d2434f'); i.cyl(0,.03,1.62,.09,.01,WH,ax='y'); s.south(2.9,'piso','Pasillo'); return s
@sala('nara','Dormitorio de Nara')
def _():
    s=Room([(0,.6),(.7,0),(4.4,0),(4.4,2.3),(3.7,3.1),(.7,3.1),(0,2.5)],2.5,ROB,'#e6b9bb','#9a6470',sun=1.1)
    s.window(2.05,1.2,.95,1.15,'#f3e3d0'); bed(s,'bednara',3.8,2.15,'#d9809a','#fbe9d6',frame_='#e9dcc8'); nightstand(s,3.0,.44,'#e9dcc8'); workdesk(s,1.95,.66,'artdesk','Dibujar',1.3,'#e9dcc8',kind='art'); chair(s,1.85,1.2,180,'#e9dcc8','#d9809a'); bear(s,.85,1.2); rug(s,1.9,2.55,1.5,1.2,'#f0c98a','#fbe9d6',True); bookcase(s,.34,2.35,.9,1.1,seed=6,c='#e9dcc8',rot=90)
    for j,q in enumerate(('#f0c65f','#7fc4bd','#e8705a','#b69ad0')): i=s.on_wall(2.85+.3*j); i.box(0,.02,1.62+.07*(j%2),.22,.01,.28,q,0); 
    i=s.on_wall(3.8); [i.ball(-.45+.15*j,.05,2.12-.05*math.sin(j/6*math.pi),.03,('#ffe3a0','emit',None,5),lvl=2) for j in range(7)]; s.south(2.3,'piso','Pasillo'); return s
@sala('mara','Dormitorio de Mara')
def _():
    s=Room([(0,0),(3.6,0),(3.6,.0),(5.4,0),(5.4,1.9),(4.4,1.9),(4.4,3.3),(0.8,3.3),(0,2.6)],2.5,ROB,'#c7cfb3','#6b5a42',wains=None)
    s.window(2.72,1.2,.95,1.15,'#e9d8b0'); bed(s,'bedmara',1.05,2.2,'#7f9a6e','#f3e6cc',1.5,pil=2); nightstand(s,2.05,.44); closet(s,4.6,.6,1.35); dresser(s,2.95,.46,1.05,'Escribir','vanity',True); chair(s,2.95,1.0,180,seat='#c98a6a'); rug(s,2.6,2.5,1.8,1.1,'#a9b58c','#f3e6cc'); plant(s,5.1,1.75,1.1); armchair(s,3.95,2.7,270,'#c98a6a'); frame(s,1.05,1.45,.9,.5,'#dfe7d0','#d98f5a',0); s.south(2.4,'piso','Pasillo'); return s
# ===== INSTITUTO
AZ='#4f8a93'; MURO='#e6e1cf'
@sala('vestibulo','Instituto · Entrada y taquillas')
def _():
    s=Room([(0,1.0),(1.4,0),(10.2,0),(11.6,1.0),(11.6,3.9),(10.2,4.9),(1.4,4.9),(0,3.9)],3.0,CLARO,MURO,'#4d7f86',wains='#8fb6b4')
    s.door(5.8,'pasillo','Pasillo','#4d7f86',1.5); lockers(s,2.5,.48,5); lockers(s,9.1,.48,5); panel_board(s,4.2,1.3); vend(s,7.35,.78); bench(s,3.0,2.9,1.7); bench(s,8.6,2.9,1.7); palm(s,.55,2.0); palm(s,11.05,2.0,3); rug(s,5.8,4.0,2.6,1.6,'#4d7f86','#d9cfae'); clock(s,5.8,2.45); divider(s,3.0,2.28,1.7,.75,W1); divider(s,8.6,2.28,1.7,.75,W1); s.south(5.8,None,'Salida','exit'); return s
@sala('pasillo','Instituto · Pasillo principal')
def _():
    s=Room([(0,0),(5.6,0),(5.6,-.6),(12.4,-.6),(12.4,0),(18.0,0),(18.0,2.7),(11.4,2.7),(11.4,3.3),(6.6,3.3),(6.6,2.7),(0,2.7)],3.0,CLARO,MURO,'#4d7f86',wains='#8fb6b4')
    s.door(1.3,'aula','Aula 2º B'); s.door(4.5,'biblioteca','Biblioteca'); s.door(7.4,'comedor','Comedor'); s.door(10.6,'gym','Gimnasio'); s.door(13.5,'alaeste','Ala este'); s.door(16.7,'alaciencias','Ala norte'); lockers(s,2.9,.48,5); panel_board(s,9.0,1.6); lockers(s,15.1,.48,5); plant(s,6.05,-.12,1.2); plant(s,11.95,-.12,1.2,seed=4); bench(s,3.0,2.55,1.6,180); bench(s,15.0,2.55,1.6,180); palm(s,.4,2.5); palm(s,17.6,2.5,4); 
    
    s.south(9.0,'vestibulo','Entrada'); return s
@sala('alaeste','Instituto · Ala este')
def _():
    s=Room([(0,0),(6.0,0),(6.8,.8),(9.6,.8),(9.6,3.5),(5.6,3.5),(4.8,2.7),(0,2.7)],3.0,CLARO,MURO,'#7a5a86',wains='#b7a3c0')
    s.door(3.6,'radio','Radio','#7a5a86'); s.door(8.2,'club','Club de música','#7a5a86'); lockers(s,1.5,.48,5,c='#8a6a9a'); vend(s,5.0,.78,'#7a5a86'); bench(s,3.4,2.55,1.6,180); plant(s,9.25,1.2,1.2); bench(s,7.6,3.35,1.5,180); i=s.on_wall(7.25); i.box(0,.02,1.3,.5,.01,.7,'#f0c65f'); i.cyl(0,.03,1.72,.14,.01,'#7a5a86',ax='y'); s.south(1.4,'pasillo','Pasillo'); return s
@sala('alaciencias','Instituto · Ala norte')
def _():
    s=Room([(0,.7),(3.4,.7),(4.2,0),(9.4,0),(10.2,.7),(13.6,.7),(13.6,3.3),(0,3.3)],3.0,CLARO,MURO,'#5f8a5c',wains='#adc4a0')
    s.door(2.3,'laboratorio','Laboratorio','#5f8a5c'); s.door(5.4,'arte','Arte','#5f8a5c'); s.door(8.2,'aula2','Aula 2º A','#5f8a5c'); s.door(11.3,'salaestudio','Sala común','#5f8a5c'); lockers(s,.95,1.18,4,c='#6f9a6a'); panel_board(s,6.8,1.3); lockers(s,12.7,1.18,4,c='#6f9a6a'); bench(s,4.0,3.15,1.6,180); bench(s,9.6,3.15,1.6,180); palm(s,13.2,3.1); plant(s,.35,3.1,1.1); s.south(6.8,'pasillo','Pasillo'); return s
def clase(s,cx,color):
    blackboard(s,cx,3.4); clock(s,cx+2.2,2.2); teacher(s,cx,1.35)
@sala('aula','Aula 2º B')
def _():
    s=Room([(0,0),(8.2,0),(8.2,6.4),(6.6,6.4),(6.6,6.9),(1.6,6.9),(1.6,6.4),(0,6.4)],3.0,ROB,'#e9dfc4','#7b5a41',wains='#a5bca6',sun=1.2)
    s.window(1.05,1.4,.95,1.35,'#e9d8b0'); s.window(7.5,.95,.95,1.35,'#e9d8b0'); clase(s,4.2,0); school_set(s,(1.4,3.2,5.0,6.8),(2.7,4.0,5.3),seed=3); bookcase(s,.3,1.9,.9,1.2,rot=90,seed=5) ; plant(s,7.85,.6,1.2); i=s.item('bin',.32,.32,6.45,.5); i.cyl(0,0,0,.12,.36,'#5f9ba5',.16); s.south(4.1,'pasillo','Pasillo'); return s
@sala('aula2','Aula 2º A')
def _():
    s=Room([(0,0),(8.2,0),(8.2,5.9),(7.2,6.9),(1.0,6.9),(0,5.9)],3.0,ROB,'#dbe3d0','#5f7a5c',wains='#9ab59a',sun=1.2)
    s.window(1.05,1.4,.95,1.35,'#cfe0b8'); clase(s,4.0,0); school_set(s,(1.4,3.2,5.0,6.8),(2.7,4.0,5.3),seed=11,seat='#c9694f'); s.window(7.3,1.2,.95,1.35,'#cfe0b8'); plant(s,.4,.6,1.2,seed=7); bookcase(s,7.9,2.0,.9,1.2,rot=270,seed=8); s.south(4.1,'alaciencias','Ala norte'); return s
@sala('biblioteca','Biblioteca')
def _():
    s=Room([(0,1.6),(2.6,1.6)]+arc(5.0,1.6,2.0,1.9,180,360,9)+[(7.4,1.6),(10.0,1.6),(10.0,7.0),(6.4,7.0),(6.4,7.5),(3.6,7.5),(3.6,7.0),(0,7.0)],3.2,OSC,'#d8c4a0','#5e3f2f',wains='#7d5a44',sun=1.2)
    s.window(5.0,.9,.8,1.8); 
    for x in(.75,1.85,8.15,9.25): bookcase(s,x,1.98,1.05,2.4,seed=int(x*7),c=W2)
    round_table(s,5.0,2.3,.5,label='Estudiar',cup=False).box(0,0,.74,.3,.22,.03,WH); armchair(s,3.9,2.4,90,'#a5522f'); armchair(s,6.1,2.4,270,'#a5522f'); rug(s,5.0,2.75,2.6,1.7,'#8a3f3a','#e0c089',True)
    for x in(1.5,8.5):
        for y in(4.1,5.8): bookcase(s,x,y,1.8,1.5,seed=int(x*3+y*5),c=W2,d=.4)
    for x in(3.95,6.05):
        for y in(4.3,5.7): desk(s,x,y,1.1,.6,seed=int(x+y)); chair(s,x,y+.52,180,seat='#4d7f6a'); 
    pendant(s,5.0,3.9,2.0,shade='#3f6b57',p=40); pendant(s,5.0,5.5,2.0,shade='#3f6b57',p=40); plant(s,.35,6.85,1.2); plant(s,9.65,6.85,1.2,seed=3); s.south(4.4,'pasillo','Pasillo'); s.south(5.7,None,'Patio','exit'); return s
@sala('comedor','Comedor escolar')
def _():
    s=Room([(0,0),(7.6,0),(7.6,1.1),(10.4,1.1),(10.4,6.2),(9.4,7.0),(1.0,7.0),(0,6.2)],3.0,('#d9d2bd','checker','#c9b98f',.9),'#efe3c2','#c0704f',wains='#d99a6c',sun=1.1)
    serving(s,3.6,1.1,3.6); counter(s,.75,.68,1.2,'counterSink',None,'sink','#c0704f'); fridge(s,6.4,.7,None); i=s.on_wall(3.6); i.box(0,.03,2.2,3.0,.04,.5,INK); [i.box(-1.1+.75*j,.055,2.3,.55,.006,.3,q,0) for j,q in enumerate(('#f0c65f','#e8705a','#7fae5c','#f2d9c2'))]
    s.window(9.0,1.7,.95,1.3,'#e8a05f')
    for x in(1.7,4.3,8.0):
        for y in(3.35,5.35):
            table(s,x,y,1.6,.75); chair(s,x-.4,y+.52,180,seat='#c0704f'); chair(s,x+.4,y+.52,180,seat='#c0704f')
    vend(s,9.8,1.9); palm(s,.45,2.0); palm(s,10.0,4.6,5); i=s.item('bin',.4,.36,6.2,6.85); i.cyl(0,0,0,.15,.6,'#5f9a6e',.18); s.south(3.0,'pasillo','Pasillo'); s.south(7.4,None,'Patio','exit'); return s
@sala('gym','Gimnasio')
def _():
    s=Room([(0,1.0),(1.0,0),(14.0,0),(15.0,1.0),(15.0,8.4),(13.8,9.4),(1.2,9.4),(0,8.4)],4.2,('#cf9a5d','planks','#c28d50',1.6),'#dfe0d6','#40627e',wains='#6f93ad',sun=1.1)
    for x in(2.5,12.5): s.window(x,2.2,2.3,1.2,frame='#d5dde2')
    f=s.deco(1,1,7.5,.5)
    L=lambda x,y,w,d,c='#f3ead2': s.deco(w,d,x,y).box(0,0,.004,w,d,.004,c,0)
    L(7.5,8.55,10.6,.06); L(7.5,1.16,10.6,.06); L(2.2,8.55,.06,7.4); L(12.8,8.55,.06,7.4); L(7.5,3.9,3.6,2.76,'#40627e'); L(5.7,3.9,.06,2.76); L(9.3,3.9,.06,2.76); L(7.5,3.94,3.66,.06); L(7.5,6.6,10.6,.06)
    s.deco(3,3,7.5,5.4).cyl(0,0,.003,1.55,.004,'#f3ead2',n=48); s.deco(3,3,7.5,5.4).cyl(0,0,.005,1.49,.004,'#cf9a5d',n=48)
    hoop(s,7.5); lockers(s,1.9+.6,.48,5); bleacher(s,.68,6.6,4.6,90); bleacher(s,14.32,6.6,4.6,270); rack(s,12.4,.52); i=s.on_wall(7.5); i.box(-3.0,.04,2.6,1.5,.05,.8,INK); i.box(-3.35,.07,2.8,.35,.01,.4,('#ffb347','emit',None,2.5),0); i.box(-2.65,.07,2.8,.35,.01,.4,('#ffb347','emit',None,2.5),0); i=s.item('mats',1.8,.9,4.7,.98); [i.box(0,0,.12*j,1.8,.9,.11,fab(('#3f77a8','#c8504a')[j%2]),.02) for j in range(4)]
    s.south(5.4,'pasillo','Pasillo'); s.south(9.6,None,'Patio','exit'); return s
@sala('radio','Radio escolar')
def _():
    s=Room([(0,0),(3.4,0),(3.4,-.6),(6.0,-.6),(6.0,2.2),(5.2,3.4),(0.8,3.4),(0,2.7)],2.6,OSC,('#6d5f86','bricks','#66587e',2.2),'#3c3350',sun=.4)
    mic(s,4.7,.75); stool(s,4.7,1.22,.55); mixer(s,1.75,.72); chair(s,1.75,1.3,180,INK,'#c04f43'); speaker(s,.4,.6,'Música'); speaker(s,3.08,.6,'Música'); couch(s,1.5,3.1,180,1.8,'#8a5a9a','#f0c65f'); rug(s,3.6,2.6,1.7,1.0,'#8a5a9a','#e0b8d0'); palm(s,5.55,1.9,6); neon(s,1.75,2.1,1.4,'#ff6f91'); shelf_wall(s,1.75,1.55,1.7,seed=4); s.south(3.9,'alaeste','Ala este'); return s
@sala('club','Club de música')
def _():
    s=Room([(1.3,0),(6.1,0),(7.4,3.9),(6.4,4.8),(1.0,4.8),(0,3.9)],2.8,ROB,('#8a6f94','bricks','#7f6589',3),'#4b3a55',sun=.4)
    i=s.deco(4.0,1.9,3.7,2.1); i.box(0,0,0,4.0,1.9,.09,wood(W2),.015); drums(s,3.7,1.3); speaker(s,1.95,.62); speaker(s,5.45,.62); keyboard(s,5.5,2.0); guitar(s,2.0,1.75,'#c8504a','Ensayar'); guitar(s,2.55,1.95,'#3d6fa3'); couch(s,2.3,4.4,180,1.8,'#c9694f','#f0c65f'); coffee(s,2.3,3.5,.9,.5); mixer(s,5.4,3.95); neon(s,3.7,2.1,2.0,'#6ee0d0'); frame(s,2.35,1.4,.45,.6,'#d2434f','#f0c65f',2); frame(s,5.0,1.4,.45,.6,'#274b63','#e8705a',2); s.south(3.9,'alaeste','Ala este'); return s
@sala('laboratorio','Laboratorio de ciencias')
def _():
    s=Room([(0,0),(6.2,0),(6.2,-.8),(8.6,-.8),(8.6,5.6),(7.6,6.4),(0,6.4)],3.0,('#cfd9d4','tiles','#c2cfca',1.5),'#dbe6dd','#4d7f7a',wains=('#e6f0ea','tiles',None,.4),sun=1.1)
    blackboard(s,3.6,2.8,c='#36424d'); teacher(s,3.6,1.3); s.window(1.0,1.2,.95,1.3); counter(s,7.4,-.16,2.2,'counterSink','Lavarse','sink','#4d8a86','#36424d'); s.window(7.4,1.5,1.2,1.0); bookcase(s,5.65,.36,.8,1.9,'Consultar',seed=6)
    for x in(1.7,4.3,6.9):
        for y in(3.0,4.9): lab_bench(s,x,y); [i.cyl(0,0,0,.02,.0,ST) for i in ()]; stool(s,x-.4,y+.45,.55,'#4d8a86'); stool(s,x+.4,y+.45,.55,'#4d8a86')
    i=s.item('skeleton',.45,.4,.45,1.3); i.cyl(0,0,0,.18,.04,INK); i.cyl(0,-.03,.04,.012,1.55,ST); i.ball(0,0,1.62,.1,WH,1,1,1.15); i.box(0,0,1.02,.03,.03,.5,WH); [i.box(0,.01,1.18+.075*j,.26-.02*abs(j-1),.12,.028,WH,.01) for j in range(4)]; i.box(0,0,.93,.22,.1,.09,WH,.03); [i.box(q*.075,0,.12,.03,.03,.8,WH) for q in(-1,1)]; [i.box(q*.18,0,.8,.026,.026,.6,WH) for q in(-1,1)]
    s.south(4.2,'alaciencias','Ala norte'); return s
@sala('arte','Taller de arte')
def _():
    s=Room([(0,0),(1.9,0),(2.7,-.9),(6.1,-.9),(6.9,0),(8.8,0),(8.8,4.6),(7.4,6.0),(0,6.0)],3.0,('#c9a97e','planks','#bd9a6c'),'#ece4d2','#9a6b4c',sun=1.4)
    s.window(3.55,1.35,.7,1.9); s.window(5.25,1.35,.7,1.9); pottery(s,.95,.46); bookcase(s,7.85,.36,1.1,1.9,'Consultar',seed=9); easel(s,3.3,.75); easel(s,4.4,.55,'#e0b96a','#5d8b8a'); easel(s,5.5,.75,'#8c7bb5','#f0c65f'); stool(s,3.3,1.25,.5); stool(s,5.5,1.25,.5)
    for x,y in((2.0,3.2),(6.4,3.2),(4.2,4.6)): t=table(s,x,y,1.9,.9,'#d9b27c','Dibujar',False,k='desk'); [t.box(-.6+.4*j,.05*(j%2),.74,.28,.2,.012,q,rz=j*9-12) for j,q in enumerate((WH,'#f2a488','#9fd0cf',WH))]; [t.cyl(-.1+.13*j,-.28,.74,.045,.09,(q,'gloss')) for j,q in enumerate(('#d2434f','#f0c65f','#3d6fa3','#4d8a6c'))]; stool(s,x-.5,y+.48,.5); stool(s,x+.5,y+.48,.5)
    
    palm(s,8.4,1.9); s.south(4.4,'alaciencias','Ala norte'); return s
@sala('salaestudio','Sala común de estudiantes')
def _():
    s=Room([(1.5,0),(6.7,0),(6.7,1.0),(8.2,1.0),(8.2,4.0),(6.7,4.0),(6.7,5.0),(1.5,5.0),(1.5,4.0),(0,4.0),(0,1.0),(1.5,1.0)],2.8,ROB,'#e2d3b4','#5d7a6a',wains='#9cb59f',sun=1.1)
    s.window(4.1,1.6,.9,1.3,'#e0a04e'); bookcase(s,2.35,.36,1.2,2.0,seed=3); bookcase(s,5.85,.36,1.2,2.0,seed=12); couch(s,4.1,1.75,0,2.0,'#c9694f'); coffee(s,4.1,2.6); armchair(s,2.5,2.75,90,'#5d8b8a'); armchair(s,5.7,2.75,270,'#5d8b8a'); rug(s,4.1,3.0,3.2,2.2,'#e0b96a','#c9694f'); round_table(s,.85,2.4,.4,label='Merendar'); chair(s,.85,2.95,180); round_table(s,7.35,2.4,.4,label='Merendar'); chair(s,7.35,2.95,180); desk(s,2.6,4.1,1.1,.6); chair(s,2.6,4.62,180); plant(s,.35,1.45,1.1); plant(s,7.8,1.45,1.1,seed=4); pendant(s,4.1,2.4,2.0,p=30); s.south(4.6,'alaciencias','Ala norte'); return s
# ===== CIUDAD
@sala('cinehall','Cine · Recepción')
def _():
    s=Room([(0,.9),(1.2,0),(6.8,0),(8.0,.9),(8.0,3.4)]+arc(4.0,3.4,4.0,1.5,0,180,10)[1:-1]+[(0,3.4)],2.9,('#7a3244','checker','#8f4152',.9),'#a8505a','#3f2233',wains='#6b2c40',sun=0)
    s.door(5.6,'cine','Sala de cine','#3f2233',1.2); till(s,2.0,1.35,w=1.4,c='#8e2f3f'); display(s,3.6,1.35,w=1.4,seed=4); neon(s,2.8,2.35,2.4,'#ffc46b'); i=s.on_wall(2.8); [(i.box(-.8+.8*j,.03,1.45,.6,.03,.75,INK),i.box(-.8+.8*j,.05,1.49,.52,.01,.67,q,0),i.cyl(-.8+.8*j,.06,1.95,.13,.01,('#ffe3a0','#fff6e4','#ff8f6b')[j],ax='y'),i.box(-.8+.8*j,.06,1.55,.4,.01,.12,INK,0)) for j,q in enumerate(('#d98f4e','#3f7d9a','#7a4f8a'))]; bench(s,1.4,3.4,1.4,c='#8e2f3f'); palm(s,7.5,2.1); palm(s,.5,2.2,4); rug(s,4.6,4.2,1.5,2.0,'#c8504a','#e0b96a'); pendant(s,4.0,2.6,2.2,p=45); s.south(4.0,None,'Salida','exit'); return s
@sala('cine','Cine Vela · Sala')
def _():
    s=Room([(1.6,0),(7.6,0),(9.2,5.2),(8.2,6.4),(1.0,6.4),(0,5.2)],3.3,('#4a2436','fabric'),'#5b2b40','#2f1826',wains='#73344a',sun=0,warm=.45)
    screen(s,4.6,4.0,.75,1.95)
    for j,y in enumerate((2.6,3.7,4.8)): seat_row(s,2.45-.12*j,y,4); seat_row(s,6.75+.12*j,y,4)
    s.deco(1.2,5,4.6,6.2).box(0,0,.004,1.1,4.8,.012,fab('#a03a4c')); camera(s,8.0,6.05); s.south(4.6,'cinehall','Recepción'); return s
@sala('arcade','Salón recreativo')
def _():
    s=Room([(0,0),(3.0,0),(3.0,.7),(6.0,.7),(6.0,0),(9.0,0),(9.0,3.3),(8.0,3.3),(8.0,4.5),(1.0,4.5),(1.0,3.3),(0,3.3)],2.9,('#3a2f5c','checker','#4b3a72',.8),'#4b3d78','#241b3d',sun=0,warm=.55)
    for j,x in enumerate((.6,1.5,2.4,6.6,7.5,8.4)): game(s,x,.85,c=['#d2434f','#3d6fa3','#e0ac4e'][j%3],sc=['#69d7e0','#ff8fb0','#a5f08a'][j%3])
    claw(s,3.75,1.55); claw(s,5.25,1.55); neon(s,1.5,2.35,2.4,'#ff5fa2'); neon(s,7.5,2.35,2.4,'#5fe0ff'); neon(s,4.5,2.3,2.2,'#ffd36b')
    i=s.item('airhockey',2.0,1.05,4.5,3.4); i.box(0,0,.15,1.9,.95,.55,'#d2434f',.04); i.box(0,0,.7,2.0,1.05,.08,INK,.02); i.box(0,0,.77,1.85,.9,.012,('#c8f2ff','emit',None,1),0); i.box(0,0,.784,.02,.9,.003,'#d2434f',0); i.cyl(-.5,.1,.785,.07,.04,'#ffd36b'); i.cyl(.6,-.1,.785,.07,.04,'#5fe0ff'); i.light(0,.0,1.5,14,'#c8f2ff',.3)
    speaker(s,1.4,4.35,'Música'); speaker(s,7.6,4.35,'Música'); stool(s,.6,1.4,.55); stool(s,8.4,1.4,.55); s.south(4.5,None,'Salida','exit'); return s
@sala('mika','Mika 24/7')
def _():
    s=Room([(0,0),(8.4,0),(8.4,4.0),(7.2,5.2),(1.4,5.2),(0,3.8)],2.8,('#e3e6e0','tiles','#d9ddd6',1.4),'#eef1e8','#3f9aa0',sun=0,warm=1.15)
    cooler(s,1.0,.7,seed=1); cooler(s,2.55,.7,seed=2); shelf_shop(s,4.4,.52,1.9,seed=3); shelf_shop(s,6.3,.52,1.7,seed=4); neon(s,4.2,2.45,7.4,'#ff8a5c'); neon(s,4.2,2.34,7.4,'#5fc4bd',.05)
    shelf_shop(s,2.4,2.5,2.0,seed=5,h=1.2); shelf_shop(s,2.4,3.9,2.0,seed=6,h=1.2); shelf_shop(s,5.0,2.5,1.8,seed=7,h=1.2); shelf_shop(s,5.0,3.9,1.8,seed=8,h=1.2); till(s,7.6,2.9,'Caja',1.3,'#3f9aa0'); display(s,7.75,1.3,'Bollo',1.1,seed=6); s.south(4.0,None,'Salida','exit'); return s
@sala('cafe','Cafetería')
def _():
    s=Room([(0,0),(7.6,0),(7.6,3.0),(5.6,3.0),(5.6,4.9),(.8,4.9),(0,4.1)],2.8,('#b98a5e','herring','#a87a50'),'#e3c79f','#5c3d2e',wains='#4f7a70',sun=1.2)
    s.window(1.5,2.0,.85,1.4); till(s,4.1,1.6,w=1.2,c='#4f7a70'); display(s,5.5,1.6,'Bollo',1.5); counter(s,6.55,.62,1.5,kind='coffee',c='#4f7a70'); counter(s,4.9,.62,1.6,'counterSink',None,'sink','#4f7a70'); shelf_wall(s,4.3,1.6,1.6,'cups'); shelf_wall(s,6.3,1.75,1.6,'jars'); i=s.on_wall(5.35); 
    round_table(s,1.0,1.7,.42); chair(s,1.0,2.25,180,seat='#c9694f'); round_table(s,2.5,2.7,.42); chair(s,2.5,3.25,180,seat='#c9694f'); chair(s,3.2,2.6,270,seat='#c9694f'); round_table(s,4.5,3.4,.42); chair(s,4.5,3.95,180,seat='#c9694f'); couch(s,.5,3.7,90,1.7,'#8a4b30','#e0b96a'); round_table(s,1.35,3.3,.32,h=.5); [pendant(s,x,y,1.95,shade='#3f5f58',p=24) for x,y in((1.0,1.35),(2.5,2.35),(4.5,3.05))]; palm(s,7.2,2.8); plant(s,2.95,.5,1.2); s.south(2.9,None,'Salida','exit'); return s
@sala('horno','Panadería')
def _():
    s=Room([(0,0),(3.7,0),(3.7,-.7),(6.3,-.7),(6.3,2.6),(5.4,3.6),(.9,3.6),(0,2.8)],2.7,('#c58a63','tiles','#b97c56',.9),'#f0dcb6','#8a4b30',wains='#e0b083',sun=1.1)
    oven(s,5.0,.15,1.7); breadrack(s,.75,.55,None); s.window(2.45,1.5,1.0,1.1,'#d2434f'); island(s,4.55,1.55,1.5,.7); display(s,1.3,2.0,'Bollo',1.5,seed=3); display(s,2.95,2.0,'Pan',1.4,seed=8); till(s,4.6,2.62,'Mostrador',1.0,'#8a4b30') ; plant(s,.4,2.75,1.0); i=s.on_wall(.75); i.box(0,.03,1.9,.9,.03,.4,INK); [i.box(-.05*(j%2),.05,2.17-.1*j,.6,.004,.025,'#f0dcb6',0) for j in range(3)]; i=s.item('sacks',.8,.5,5.85,1.0); [i.soft(-.2+.38*j,0,0,.36,.34,.52,fab('#ecd9b4'),.1) for j in range(2)]; s.south(2.4,None,'Salida','exit'); return s
@sala('farol','Faro')
def _():
    s=Room([*arc(2.9,2.3,2.9,2.5,180,540,24)[:-1]],2.9,OSC,('#e6e0d0','bricks','#dcd4c0',2.4),'#8e3b34',sun=1.3)
    s.window(2.05,.75,.95,1.25); s.window(3.75,.75,.95,1.25); lamp_big(s,2.9,2.95); telescope(s,3.75,.98); bookcase(s,1.25,1.2,.8,1.6,'Bitácora',seed=5); radio(s,4.85,1.35); workdesk(s,1.15,3.05,'cabinet',None,1.1,kind='write'); bench(s,4.75,3.15,1.0); s.south(2.9,None,'Salida','exit'); return s
# ===== TORRES
@sala('torre','Vestíbulo residencial')
def _():
    s=Room([(0,.8),(.9,0),(7.7,0),(8.6,.8),(8.6,3.6),(7.4,4.8),(1.2,4.8),(0,3.6)],3.2,('#cfcabd','checker','#a9b2b1',1.5),'#d8d2c2','#4c5b66',wains=('#7f8f96','wood'),sun=.9)
    s.opening(4.3,1.2,0,2.05,'lift'); y=s.nw(4.3)[1]; s.links.append(dict(x=172,y=round((y+.18)*U),k='door',to='terraza',label='Ascensor',lift=True)); reception(s,2.0,1.35); s.window(6.6,1.4,.8,1.7); couch(s,7.0,2.2,0,1.8,'#4c6a7d','#e0b96a'); coffee(s,7.0,3.05); couch(s,1.4,3.5,90,1.7,'#4c6a7d','#e0b96a'); palm(s,8.15,1.7); palm(s,3.35,.55,5); palm(s,.55,1.55,7); rug(s,4.3,3.6,1.8,2.2,'#4c5b66','#c9b27c'); s.south(4.3,None,'Salida','exit'); return s
@sala('terraza','Mirador panorámico')
def _():
    s=Room([(0,1.3),(1.6,0),(8.4,0),(10.0,1.3),(10.0,4.3),(8.4,5.6),(1.6,5.6),(0,4.3)],2.9,('#9aa3a4','tiles','#8d9798',1.8),'#b9c3c6','#4c5b66',sun=1.5)
    s.opening(2.4,1.1,0,2.05,'lift'); s.links.append(dict(x=96,y=8,k='door',to='torre',label='Ascensor',lift=True))
    for x in(4.1,5.75,7.4): s.window(x,1.45,.35,2.2,frame='#4c5b66')
    telescope(s,6.6,1.15); [round_table(s,x,2.9,.42) or 0 for x in(3.2,7.0)]; [chair(s,x,3.45,180,seat='#4c6a7d') for x in(3.2,7.0)]; [chair(s,x,y,r,seat='#4c6a7d') for x,y,r in((2.5,2.8,90),(7.7,2.8,270))]; divider(s,1.35,4.7,1.6,.5); divider(s,8.65,4.7,1.6,.5); bench(s,5.1,4.4,1.8,c='#8d6a4c'); palm(s,.7,2.2); palm(s,9.3,2.2,6); palm(s,3.25,.5,3); return s
@sala('planta','Rellano')
def _():
    s=Room([(0,0),(4.4,0),(4.4,-.6),(6.6,-.6),(6.6,0),(11.0,0),(11.0,2.3),(6.9,2.3),(6.9,2.9),(4.1,2.9),(4.1,2.3),(0,2.3)],2.7,('#8f5f54','fabric'),'#dccfb4','#5b4a3c',wains='#8b9a93',sun=.8)
    s.opening(5.5,1.1,0,2.05,'lift'); s.links.append(dict(x=220,y=-17,k='door',to='torre',label='Ascensor',lift=True)); s.door(1.4,'vivienda','Vivienda','#5c6f7d'); s.door(3.5,'vecinos','Vecinos','#5c6f7d'); s.door(8.4,'estudio','Estudio','#5c6f7d'); dresser(s,2.45,.46,.95); frame(s,2.45,1.5,.6,.5,'#dfe7d0','#d98f5a'); s.window(10.0,1.2,.9,1.3); bench(s,7.35,.46,1.0); palm(s,.45,1.7); palm(s,9.25,.5,4); bench(s,9.9,2.15,1.4,180); return s
@sala('vivienda','Vivienda de muestra')
def _():
    s=Room([(0,0),(4.7,0),(4.7,-.8),(7.6,-.8),(7.6,2.6),(5.2,2.6),(5.2,4.0),(.7,4.0),(0,3.3)],2.7,ROB,'#dfe0d2','#5d6b66',sun=1.2)
    s.window(6.9,1.0,1.1,1.0); counter(s,5.3,-.18,1.1,'counterSink','Lavarse','sink','#d8d2c2'); counter(s,6.25,-.18,.75,'counterStove',None,'stove','#d8d2c2'); fridge(s,7.1,-.1); island(s,6.0,1.35,1.7,.7,c='#d8d2c2'); stool(s,5.5,1.85,.6); stool(s,6.5,1.85,.6); pendant(s,6.0,1.0,1.9); s.window(2.3,2.2,.5,1.8,'#d8c8a4'); couch(s,2.3,1.75,0,2.1,'#6a8f9a','#e0a04e'); coffee(s,2.3,2.6); rug(s,2.3,3.05,2.9,1.9,'#d9c7a3','#6a8f9a'); bookcase(s,.62,.36,.9,1.9,seed=8); tv(s,2.3,3.75,1.5,180); lamp_floor(s,3.75,.7); armchair(s,.62,3.25,90,'#d98f5a'); plant(s,4.3,.5,1.2); plant(s,7.25,2.4,.9,seed=5); s.south(4.4,'planta','Rellano'); return s
@sala('vecinos','Sala de vecinos')
def _():
    s=Room([(0,1.4),(1.8,0),(6.4,0),(8.2,1.4),(8.2,3.2),(6.4,4.6),(1.8,4.6),(0,3.2)],2.8,ROB,'#e6cf9f','#8a5a3c',wains='#c98a5e',sun=1.2)
    s.window(4.1,1.7,.85,1.4,'#c9694f'); counter(s,2.4,.62,1.1,kind='coffee',c='#5d8b8a'); display(s,5.8,.7,'Bollo',1.1,seed=2); table(s,4.1,2.55,2.2,.95); chair(s,3.5,3.1,180); chair(s,4.7,3.1,180); chair(s,2.65,2.4,90); chair(s,5.55,2.4,270); pendant(s,3.5,2.1); pendant(s,4.7,2.1); bookcase(s,.36,2.95,.9,1.1,rot=90,seed=4); couch(s,7.6,3.1,270,1.6,'#5d8b8a','#e0a04e'); speaker(s,2.3,4.4,'Música'); plant(s,1.45,.75,1.1); plant(s,6.85,.85,1.1,seed=6); s.south(4.9,'planta','Rellano'); return s
@sala('estudio','Estudio compartido')
def _():
    s=Room([(0,0),(5.2,0),(6.0,-.7),(7.8,-.7),(8.6,0),(8.6,3.4),(7.4,4.4),(0,4.4)],2.8,('#b7ad9d','planks','#aba08f'),'#d3dcd8','#46606a',sun=1.3)
    s.window(1.2,1.5,.85,1.5); s.window(3.8,1.5,.85,1.5); s.window(6.9,1.4,.6,1.8); bookcase(s,2.5,.36,.95,2.1,seed=10); workdesk(s,1.0,1.55,'desk','Estudiar',1.4); chair(s,.95,2.1,180,seat='#46606a'); workdesk(s,3.2,1.55,'desk','Estudiar',1.4,kind='art'); chair(s,3.15,2.1,180,seat='#46606a'); t=table(s,2.2,3.5,2.0,.9,'#d9b27c','Estudiar',False,k='desk'); [t.box(-.6+.6*j,0,.74,.32,.22,.02,(INK,WH,INK)[j]) for j in range(3)]; chair(s,1.7,4.05,180,seat='#46606a'); chair(s,2.7,4.05,180,seat='#46606a'); armchair(s,6.5,.9,0,'#e0a04e'); armchair(s,7.7,1.7,270,'#e0a04e'); round_table(s,6.6,1.8,.35,h=.5); rug(s,6.7,2.4,2.2,1.6,'#46606a','#d3c7a6',True); palm(s,8.2,.5); palm(s,5.0,.5,5); pendant(s,2.2,3.0,2.0,p=30); s.south(5.6,'planta','Rellano'); return s
