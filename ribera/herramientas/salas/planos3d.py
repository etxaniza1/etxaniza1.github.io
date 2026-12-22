"""Planos de las cinco zonas exteriores HD-2D, en metros. x al este, y al sur (el frente de un edificio es su y).
Los comparten el suelo horneado (mundo3d.py) y el juego (src/mundo-datos.js).
Z[zona]: B edificios, O objetos, G suelo pintado por orden, area paseable, extension del suelo y calles."""
import random,math
AN=dict(ladrillo=5.6,azul=6.2,piedra=5.0,verde=4.6,ocre=5.8,malva=5.2,tienda=6.0,cine=7.4,torre_a=7.0,torre_b=7.4,bloque=8.4,oficina=9.0,pisos=7.6,pisos2=6.8,hotel=8.4,banco_ed=8.4,super_=8.4,estacion=14,
 zen=7.6,c_salvia=6.4,c_ladrillo=6.3,c_malva=5.8,c_crema=7.0,c_gris=6.0,c_madera=8.0,horno=6.6,deposito=4.2,ermita=6,cobertizo=3,ala=12.4,principal=14,gimnasio=14,ciencias=18,quiosco=4.6,quiosco2=4.6,casa_te=9.4,club_p=6,invernadero=12,templete=6,
 gv_crema=9.2,gv_esq=10.6,gv_blanco=9.4,gv_piedra=8.6,ayunta=15.4,casco_a=5.4,casco_b=5.2,casco_c=4.8,casco_d=5.0,iglesia=9,
 p_blanca=5.0,p_azul=4.6,p_rosa=5.2,p_amar=4.8,k_menta=5.4,k_arena=5.4,k_coral=5.6,faro=4.4,noria=9,socorrista=2.2,viaducto=10,antena_tv=9)
DP=dict(zen=6.4,c_salvia=6.2,c_ladrillo=6.2,c_malva=6.4,c_crema=6,c_gris=6.2,c_madera=6.4,horno=6.2,deposito=4,ermita=9,cobertizo=2.4,ala=9,principal=10,gimnasio=10,ciencias=8,quiosco=5,quiosco2=5,casa_te=6.6,club_p=6.5,invernadero=6,templete=5.4,p_blanca=6,p_azul=6,p_rosa=6,p_amar=6,k_menta=5.5,k_arena=5.5,k_coral=5.5,faro=4.4,noria=3,socorrista=2,viaducto=3.4,antena_tv=1)
ALTO=dict(ladrillo=7.6,azul=10.6,piedra=8.6,verde=7.2,ocre=10.8,malva=9.2,tienda=7,cine=10.4,torre_a=24,torre_b=30,bloque=16.5,oficina=21,pisos=16.6,pisos2=13.8,hotel=18,banco_ed=9.6,super_=6.4,estacion=7,zen=7,c_salvia=6.6,c_ladrillo=6.8,c_malva=6.6,c_crema=4.2,c_gris=6.6,c_madera=4.2,horno=5.2,deposito=11,ermita=6,cobertizo=2.5,ala=7.2,principal=12,gimnasio=6,ciencias=9.6,quiosco=4.6,quiosco2=4.8,casa_te=5,club_p=6.6,invernadero=5,templete=5,p_blanca=6.6,p_azul=6.6,p_rosa=6.6,p_amar=6.6,k_menta=4.7,k_arena=4.7,k_coral=4.9,faro=11,noria=2,gv_crema=18,gv_esq=21,gv_blanco=18,gv_piedra=18,ayunta=13,casco_a=11,casco_b=10.4,casco_c=11.8,casco_d=9.6,iglesia=9,socorrista=3.2,viaducto=7,antena_tv=9)
CAJA=dict(farola=(.3,.26),farol=(.3,.26),banco=(1.7,.42),papelera=(.42,.36),jardinera=(1.5,.55),puesto_y=(2.6,1.1),puesto_m=(2.6,1.1),puesto_s=(2.6,1.1),bocata=(2.6,1.1),puesto_te=(2.6,1.1),zumos=(2.6,1.1),helado=(2.6,1.1),fuentecita=(3,2.7),mesa=(1.9,.9),maquina=(.95,.75),bici=(1.6,.3),valla_b=(3,.12),valla_m=(3,.12),muro_v=(3,.2),muro_i=(3,.36),panel=(1.9,.24),canasta=(.4,.3),semaforo=(.26,.24),parada=(3.2,.8),arbol=(.4,.34),moto=(1.7,.5),buzon=(.42,.36),poste=(.26,.24),hidrante=(.4,.3),contenedor=(1.5,.85),camara=(.5,.5),roca=(1.4,.8),
 tendedero=(2.6,.3),huerto=(3,1.2),pergola=None,gradas=(6,2.4),porteria=(3.6,1),porteria_o=(1.1,3.7),porteria_e=(1.1,3.7),ar_bajo=(3,.62),ar_bajo_r=(3,.62),ar_pilar=(1.5,1.3),ar_cilindro=(1.2,1.1),ar_cajas=(2.3,1.1),ar_rampa=(2.1,.85),ar_muro=(4,.4),ar_foco=(.6,.4),ar_meta=None,marcador=(4,.4),mastil=(.4,.4),aparcabicis=(2.4,.5),porton=None,cenador=(4.4,4.4),baranda_r=(.14,3),columpio=(3.6,1.2),tobogan=(2.6,1),picnic=(1.7,.8),farolillo=(.7,.6),reloj_p=(1.5,1.4),cartel_m=(1.5,.24),
 sombra_r=(.3,.26),sombra_a=(.3,.26),sombra_m=(.3,.26),tumbona=(.8,1.7),barca=(3.2,1.2),pesquero=None,velero=None,rocas_a=(5,2),rocas_b=(3.4,1.8),bolardo=(.4,.3),baranda_c=(3,.14),baranda_l=(.14,3),tablas=(2.2,.4),red=(4.6,.2),cana=(.9,.3),castillo=(1.4,.8),balaustre=(3,.3),fuente_g=(6.4,5.6),farola_g=(.4,.36),kiosko_p=(2.8,2.4),terraza=(2.2,1.1),metro_=(5.4,2.6),lancha=None,noray=(.4,.3),cajas=(2.4,1.1),seto=(3,.5),mata=None,hortensia=None,rosal=None,juncos=None)
Z={}
class Plano:
    def __init__(s,id,area,suelo,atlas,**k): s.id=id;s.area=area;s.suelo=suelo;s.atlas=atlas;s.B=[];s.O=[];s.G=[];s.calles=[];s.cruces=[];s.trafico=[];s.slots=[];s.cables=[];s.flota=[];s.N=[];s.prop=k; Z[id]=s
    # --- relieve: rectangulos, elipses y escaleras (ys es el pie, al sur)
    def nivel(s,t,*a): s.N.append((t,*a))
    def esc(s,x0,x1,ys,yn,h0,h1):
        n=round((ys-yn)/.4)
        for k in range(n): s.N.append(('r',x0,round(ys-.4*(k+1),3),x1,round(ys-.4*k,3),round(h0+(k+1)*(h1-h0)/n if h1>h0 else h0,3)))
    # --- edificios
    def e(s,m,x,y,sx=1,sy=1,t=None,puertas=(),rot=(),**k):
        q=dict(m=m,x=round(x,2),y=round(y,2),sx=round(sx,3),t=t or [1,1,1],w=round(AN[m]*abs(sx),2),d=DP.get(m,8.0),**k)
        if sy!=1: q['sy']=sy
        if puertas: q['puertas']=list(puertas)
        if rot: q['rot']=list(rot)
        s.B.append(q); return q
    def fila(s,x0,x1,y,mods,signs=(),seed=0):
        """Modelos juntos entre x0 y x1; reparte el hueco sobrante."""
        w=sum(AN[m] for m in mods); assert w*.88<=x1-x0+.01,(x0,x1,w,mods); g=(x1-x0-w)/len(mods); r=random.Random(seed+int(x0*3)); x=x0
        for j,m in enumerate(mods):
            q=s.e(m,x+(AN[m]+g)/2,y,(AN[m]+g)/AN[m],1,[round((k:=r.uniform(.93,1.06))*v,2) for v in(1,r.uniform(.96,1.0),r.uniform(.93,1.0))]); c=signs[j] if j<len(signs) else None
            if c: q.update(c)
            x+=AN[m]+g
    # --- objetos
    def o(s,m,x,y,label=None,k=None,**e):
        q=dict(m=m,x=round(x,2),y=round(y,2),**e)
        if label: q['label']=label
        if k: q['k']=k
        s.O.append(q); return q
    def arbol(s,x,y,a,h=4.6): s.o('arbol',x,y,a=a,h=h)
    def planta(s,a,x,y,h=None,**k): s.o('planta',x,y,a=a,**({'h':h} if h else {}),**k)
    def setos(s,x0,x1,y,h=.9):
        n=max(1,round((x1-x0)/3))
        for j in range(n): s.o('planta',x0+(j+.5)*(x1-x0)/n,y,a='seto'+str(j%2),h=h,c=[round((x1-x0)/n,2),.5])
    def tira(s,m,x0,x1,y):
        n=round((x1-x0)/3); [s.o(m,x0+(j+.5)*(x1-x0)/n,y) for j in range(n)]
    # --- suelo
    def r(s,x0,y0,x1,y1,m): s.G.append(('r',x0,y0,x1,y1,m))
    def el(s,cx,cy,rx,ry,m): s.G.append(('e',cx,cy,rx,ry,m))
    def fn(s,f,m): s.G.append(('f',f,m))
    def calle(s,a,b,x0=None,x1=None,bord=True,linea=True,cr=()):
        x0=s.suelo[0] if x0 is None else x0; x1=s.suelo[1] if x1 is None else x1
        if bord: s.r(x0,a-.16,x1,a,'bordillo'); s.r(x0,b,x1,b+.16,'bordillo')
        s.r(x0,a,x1,b,'asfalto'); m=(a+b)/2; x=x0+1
        while linea and x<x1-1.6:
            if not any(abs(x+.8-c)<4 for c in cr): s.r(x,m-.06,x+1.6,m+.06,'linea')
            x+=3.2
        s.calles.append([a,b])
    def paso_v(s,x,a,b,w=1.6):
        """Paso de cebra para cruzar una calle este-oeste."""
        for j in range(int(w/.55)+1): s.r(x-w/2+.55*j,a+.2,x-w/2+.55*j+.3,b-.2,'linea')
    def paso_h(s,x,a,b):
        n=int((b-a-.4)/.62)
        for j in range(n): s.r(x,a+.25+.62*j,x+1.6,a+.58+.62*j,'linea')
P=lambda dx,k,label,sign='',dice=None,ey=0:{kk:v for kk,v in dict(dx=dx,k=k,label=label,sign=sign,dice=dice,ey=ey).items() if v or kk in('dx','k','label')}
R=lambda t,dx,y,dz,w,c='#ffe9c4',ty='placa',h=None:{k:v for k,v in dict(t=t,dx=dx,y=y,dz=dz,w=w,c=c,ty=ty,h=h).items() if v is not None}
# ============================================================ CIUDAD
def ciudad():
    """Gran Via peatonal, Gran Plaza con anillo, barrio alto a 2,7 m con escalinatas y muelle bajo a -1,5 m."""
    z=Plano('centro',(-79.5,79.5,-48.6,17.3),(-84,84,-66,18.4),['bajos','altos','gran','cosas'],cielo=0,agua_sur=-2.15); o=z.o
    ALTA=2.7; MB=-1.5; EO=-35.0; EE=-39.8; F3=-49.0; PX,PY=38,-11; CR=z.cruces=[-62,-12]
    S=lambda n,c,v=0,k='cafe',dice=None,label='Entrar':dict(sign=n,neon=c,vert=v,puertas=[P(0,k,label,n,dice)])
    T=lambda n,k='tower',dice=None,label='Entrar':dict(rot=[R(n,0,3.28,1.29,None,'#ffe3ae','marq',.5)],puertas=[P(0,k,label,n,dice,.9)])
    por=dict(puertas=[P(0,'casa','Portal')])
    def G(*l): # locales de los edificios señoriales: (dx, rotulo, color, accion, etiqueta, texto)
        return dict(rot=[R(n,dx,3.56,.42,max(1.9,len(n)*.36+.5),c,'neon',.66) for dx,n,c,*_ in l],puertas=[P(dx,k,lb,n,di,.35) for dx,n,c,k,lb,di in l])
    DU=dict(casco_a=-1.3,casco_b=1.25,casco_c=-1.15,casco_d=1.2)
    def A(m,n,c,k,lb,di=None): d=DU[m]; return dict(rot=[R(n,-d,2.72,.24,2.1,c,'madera',.5)] if n else [],puertas=[P(d,k,lb,n,di)])
    # --- primera linea, junto al rio
    z.fila(-80,-65.2,0,['torre_a','torre_b'],[T('TORRE ALBA'),T('TORRE LUZ')])
    z.fila(-58.8,-42.4,0,['azul','malva','verde'],[S('ORBIT','#7fe3ff',1,'arena',None,'Arena láser'),S('LIBROS','#c79bff',1,'visita','Librería Éter. En el escaparate, un atlas de faros abierto por la página de Ribera.','Librería'),S('FARMACIA','#7fe0a0',0,'visita','Farmacia Nova. Un cartel recuerda el horario: de 9:00 a 21:00.','Farmacia')])
    z.fila(-24.6,-15.2,0,['piedra','verde'],[S('CAFÉ','#ffd694'),S('PENSIÓN','#ffb25c',1,'visita','Pensión Luna. Habitaciones con vistas al muelle. Hoy está completa.','Pensión')])
    q=S('CINE VELA','#ffd36b',0,'cine',None,'Cine'); q['cine']=1
    z.fila(-8.8,10.8,0,['cine','malva','tienda'],[q,S('FLORA','#ffb0c8',0,'visita','Flora prepara un ramo de hortensias y te saluda desde el mostrador.','Floristería'),S('MIKA 24/7','#8ff0ff',1,'mika',None,'Tienda')])
    z.fila(64.6,80,0,['torre_a','torre_b'],[T('TORRE MAR'),T('TORRE CIELO')])
    # --- Gran Via peatonal
    z.fila(-80,-65.2,-21.6,['pisos2','pisos'],[S('TABERNA','#ffb25c'),S('PAPELERÍA','#9fdcff',0,'visita','Cuadernos, tintas y maquetas de barcos. Reabre después de comer.','Papelería')])
    z.fila(-58.8,-15.2,-21.6,['gv_piedra','gv_blanco','hotel','gv_crema','pisos'],[G((0,'VINILOS','#c79bff','visita','Discos','Una caja de discos lleva escrito «Estrella del Norte». El dueño no recuerda quién la trajo.')),G((-2.35,'SUSHI','#ff9d7a','cafe','Entrar',None),(2.35,'MODA','#ffb0c8','visita','Tienda de ropa','La nueva temporada: chubasqueros y botas de agua. Muy de Ribera.')),T('HOTEL RIBERA','visita','Hotel Ribera. El recepcionista te indica que las visitas son solo para huéspedes.','Hotel'),G((-2.3,'BENTO','#ffe08a','cafe','Entrar',None),(2.3,'BARBERÍA','#8fd0ff','visita','Barbería','Barbería Azul. Hay dos clientes esperando y suena la radio del puerto.')),S('KARAOKE','#ff8a6b',0,'visita','Karaoke. Todas las salas están ocupadas y alguien desafina a pleno pulmón.','Karaoke')])
    z.fila(-8.8,10.8,-21.6,['piedra','banco_ed','malva'],[S('RAMEN','#ffb25c',1),dict(rot=[R('BANCO DEL PUERTO',0,6.42,1.0,5.6,'#4a3f2c','grabado',.6)],puertas=[P(0,'visita','Banco','BANCO','Banco del Puerto. Las oficinas atienden por las mañanas, de lunes a viernes.',1.1)]),S('TATAMI','#8fd0ff',1)])
    # --- Gran Plaza
    e=G((-2.3,'LUMEN','#ff7fd0','cafe','Arcade',None),(2.3,'SAKURA','#ffb0c8','cafe','Entrar',None)); z.e('gv_crema',18.4,-29.5,**e)
    e=G((-2.2,'TEATRO','#ff9db5','visita','Teatro','Teatro del Puerto. Ensayan una obra sobre un barco que nunca volvió. Estreno el viernes.')); z.e('gv_esq',28.4,-29.5,**e)
    e=G((2.2,'BAZAR','#ffe08a','visita','Bazar','El bazar vende de todo: linternas, cometas y una brújula que siempre apunta al faro.')); q=z.e('gv_esq',47.6,-29.5,-1,**e)
    e=G((-2.35,'CURRY','#ffb25c','cafe','Entrar',None),(2.35,'SENTO','#8ff0ff','visita','Baños','Baños públicos Sento. El vapor empaña los cristales. Abren al atardecer.')); z.e('gv_blanco',57.7,-29.5,**e)
    z.e('ayunta',72.4,-21.6,puertas=[P(0,'visita','Ayuntamiento','AYUNTAMIENTO','Ayuntamiento de Ribera. En el tablón piden voluntarios para la fiesta del muelle.',2.6)],rot=[R('AYUNTAMIENTO',0,4.76,2.24,4.6,'#4a3f2c','grabado',.5)])
    # --- barrio alto
    alto=dict(z=ALTA)
    def fila3(x0,x1,m,s): n=len(z.B); z.fila(x0,x1,F3,m,s); [b.update(z=ALTA) for b in z.B[n:]]
    fila3(-80,-65.2,['casco_a','casco_d','casco_c'],[A('casco_a','IMPRENTA','#ffd694','visita','Imprenta','La imprenta tira los carteles de la fiesta del muelle. Huele a tinta.'),A('casco_d','','','casa','Portal'),A('casco_c','TALLER','#ff9d7a','garaje','Taller y carreras',None)])
    fila3(-58.8,-15.2,['casco_b','casco_c','casco_a','estacion','casco_d','casco_b','casco_a'][:7] if 0 else ['casco_b','casco_c','casco_a','estacion','casco_d','casco_b'],[A('casco_b','TÉ Y PAN','#ffd694','cafe','Entrar'),A('casco_c','','','casa','Portal'),A('casco_a','CORREOS','#ffd694','visita','Correos','Correos. Hay una postal sin remitente en el tablón: un faro y una fecha.'),dict(rot=[R('ESTACIÓN RIBERA',0,4.93,.52,4.6,'#fff0cf','placa',.5)],puertas=[P(0,'visita','Estación','ESTACIÓN','El próximo tren de cercanías pasa en unos minutos por el viaducto.',.9)]),A('casco_d','LAVADO','#8ff0ff','visita','Lavandería','Lavandería automática. Las máquinas giran en silencio.'),A('casco_b','ACADEMIA','#ffd694','visita','Academia','Academia de idiomas y música. Se oye un piano en la segunda planta.')])
    fila3(-8.8,10.8,['casco_a','casco_d','casco_b','casco_c'],[A('casco_a','BICIS','#ffd694','visita','Tienda de bicis','Bicis de segunda mano. Una tiene una pegatina del Estrella del Norte.'),A('casco_d','','','casa','Portal'),A('casco_b','MIEL','#ffd36b','visita','Colmenar','Miel de las colinas y velas de cera. La dueña te deja probar un poco.'),A('casco_c','','','casa','Portal')])
    fila3(15,33,['bloque','oficina'],[T('PASEO NORTE 12','casa',None,'Portal'),T('RADIO RIBERA','visita','La emisora comercial. Aquí nadie sabe nada de la frecuencia 71.2.','Emisora')])
    fila3(43,61,['oficina','bloque'],[T('CLÍNICA DEL PUERTO','visita','Clínica del Puerto. En la sala de espera, un acuario y revistas de hace años.','Clínica'),T('PASEO NORTE 40','casa',None,'Portal')])
    fila3(64.4,80,['torre_b','pisos'],[T('TORRE NORTE','casa',None,'Portal'),por])
    # --- ladera y horizonte
    for x in range(-120,121,10): z.e('viaducto',x,-60.4,fondo=1,z=.4)
    r=random.Random(7); CA=['casco_a','casco_b','casco_c','casco_d']
    for j,(y,h) in enumerate(((-72,4.6),(-81,8.2),(-91,12.0),(-102,15.6))):
        x=-124+j*2.3
        while x<(6 if j else 4): m=CA[r.randrange(4)]; k=r.uniform(.92,1.04); z.e(m,x+AN[m]/2,y-r.uniform(0,2.4),1,1,[round(k*v,2) for v in(1,r.uniform(.94,1),r.uniform(.9,1))],fondo=1,z=round(h+r.uniform(-.5,.5),2)); x+=AN[m]+r.choice([.1,.2,1.6,3.4])
    z.e('iglesia',-37,-112,1.3,1.3,fondo=1,z=18.5); z.laderas=[[-69,-130,14,.4,4.4],[-78,-130,13,4.4,8.0],[-88,-130,12,8,11.8],[-99,-130,11,11.8,15.4],[-109,-130,6,15.4,18.5]]
    x=12; j=0
    while x<124: m=['oficina','torre_b','bloque','torre_a','hotel'][j%5]; w=AN[m]; x=43.5 if 25.5<x<43.5 and x+w>33.5 else x; z.e(m,x+w/2,-70-(j%3)*2.4,1,round(r.uniform(1,1.4),2),fondo=1,z=1); x+=w+r.uniform(.2,2); j+=1
    x=8; j=0
    while x<122: m=['torre_b','torre_a','oficina'][j%3]; z.e(m,x,-96-(j*7%9),1.25,round(1.2+.2*(j*5%4),2),[.9,.96,1.05],fondo=1); x+=13+(j*5%6); j+=1
    z.e('antena_tv',38,-122,1.6,1.4,fondo=1,z=1)
    z.flota=[dict(m='tren',x=-60,y=-59.7,z=6.9,v=11,l=170,p=36),dict(m='lancha',x=-30,y=20.4,z=-2.1,b=1),dict(m='lancha',x=14,y=20.2,z=-2.1,b=1,t=[.62,1.0,1.3]),dict(m='lancha',x=50,y=20.5,z=-2.1,b=1,t=[1.1,1.25,.7]),dict(m='lancha',x=-66,y=20.3,z=-2.1,b=1,t=[.8,1.2,.8])]
    # --- relieve (metros). El orden manda.
    n=z.nivel
    n('r',-84,3.8,84,8.4,-.14); n('e',PX,PY,24,14.7,-.14); n('e',PX,PY,19.9,10.5,0); [n('e',PX,PY,a,b,h) for a,b,h in((7.9,5.0,.16),(7.3,4.5,.32),(6.7,4.0,.48))]
    n('r',-84,-200,12.2,EO,ALTA); n('r',12.2,-200,84,EE,ALTA); n('r',-84,12.6,84,40,MB)
    ESC=[(-64.5,-59.5,EO),(-41,-32,EO),(-14.5,-9.5,EO),(34,42,EE)]
    for a,b,y in ESC: z.esc(a,b,y,y-6,0,ALTA)
    BAJ=[(-48,-44),(-6,-2),(35,41),(70,74)]
    for a,b in BAJ: z.esc(a,b,16.2,12.6,MB,0)
    n('r',-30.5,-16.0,-26.5,-13.6,.36) if 0 else None
    # --- suelo pintado
    g=z.r; g(-84,-66,84,18.4,'acera'); g(-84,-35,84,-8,'gran'); [g(c-2.6,-36,c+2.6,3.8,'gran') for c in CR]; g(10.8,-40,64.6,3.8,'gran')
    for x in range(-82,13,6): g(x,-21.0,x+.35,-8.6,'banda')
    for y in(-20.6,-9.2): g(-84,y,12,y+.3,'banda')
    z.calle(3.8,8.4); z.G+=[('e',PX,PY,24.16,14.86,'bordillo'),('e',PX,PY,24,14.7,'asfalto'),('e',PX,PY,20.06,10.66,'bordillo'),('e',PX,PY,19.9,10.5,'gran')]; g(16,3.8,60,8.4,'asfalto')
    for x in range(17,60,4): g(x,6.05,x+1.6,6.17,'linea') if abs(x+.8-38)>3.2 else None
    for k in range(44): t=k*math.pi/22; z.el(PX+21.95*math.cos(t),PY+12.6*math.sin(t),.42,.1,'linea') if k%2 and min(abs(math.sin(t)),abs(math.cos(t)))>.16 else None
    z.paso_v(PX,-.5,3.7,3.6); z.paso_v(PX,3.8,8.4,3.6); z.paso_v(PX,-25.7,-21.5,3.6); [[g(a,PY-1.7+.62*j,a+3.9,PY-1.4+.62*j,'linea') for j in range(6)] for a in(14.1,58.0)]; [z.paso_v(c,3.8,8.4,3.4) for c in CR+[-46,72]]
    # parterres radiales
    import numpy as np
    def sector(a,b,r0,r1,m,mg=0):
        def f(X,Y): x,y=(X-PX)/19.9,(Y-PY)/10.5; q=np.hypot(x,y); t=np.degrees(np.arctan2(-y,x))%360; d=np.minimum((t-a)%360,(b-t)%360)*np.pi/180*q*13; return ((t-a)%360<(b-a))&(q>r0+mg*.07)&(q<r1-mg*.055)&(d>mg*.5)
        z.fn(f,m)
    BED=[(12,40,'flor_r'),(50,78,'flor_b'),(102,130,'flor_r'),(140,168,'cesped'),(192,220,'flor_b'),(230,258,'flor_r'),(282,310,'flor_r'),(320,348,'cesped')]
    for a,b,m in BED: sector(a,b,.50,.90,'bordillo2',0); sector(a,b,.50,.90,'cesped',.35); (sector(a,b,.50,.90,m,1.3),sector(a+5,b-5,.60,.80,'flor_v' if m=='flor_r' else 'flor_r',1.6)) if m!='cesped' else None
    z.el(PX,PY,8.4,5.4,'banda'); z.el(PX,PY,7.9,5.0,'patio')
    # Gran Via: arriates centrales
    ARR=[(-78,-68),(-56,-49),(-46.5,-39.5),(-33,-26),(-23,-16),(-7,0),(2.5,9.5)]
    for a,b in ARR: g(a-.2,-16.2,b+.2,-13.4,'bordillo2'); g(a,-16,b,-13.6,'cesped'); g(a+.6,-15.5,b-.6,-14.1,['flor_r','flor_b','flor_v'][int(abs(a))%3])
    g(-42.2,-10.6,-24.8,.2,'adoquin'); g(-30.2,-7.2,-25.0,-1.2,'pista'); [g(*q,'linea') for q in((-30.0,-7.0,-25.2,-6.93),(-30.0,-1.4,-25.2,-1.33),(-30.0,-7,-29.93,-1.4),(-25.27,-7,-25.2,-1.4),(-28.6,-4.6,-26.6,-4.53),(-28.6,-7,-28.53,-4.6),(-26.67,-7,-26.6,-4.6))]
    # jardines al pie del muro, paseo del mirador y plaza del ayuntamiento
    PIE=[(-80,-66.5),(-57.5,-43),(-30,-16.5),(-7.5,10)]; ALT=[(-80,-67,-38.8),(-57,-43.5,-38.8),(-29.5,-17,-38.8),(-7,9,-38.8),(16,31,-43.2),(45,60,-43.2),(65.5,80,-43.2)]; AY=[(65.4,69.6,-13.2),(75.2,79.4,-13.2),(65.4,69.6,-10.2),(75.2,79.4,-10.2)]
    # barrio alto, muelle bajo y peldaños
    g(-84,-66,12.2,EO,'adoquin2'); g(12.2,-66,84,EE,'adoquin2'); g(-84,EO-.5,12.2,EO,'banda'); g(12.2,EE-.5,84,EE,'banda'); g(-50,-47,-20,-42.4,'patio'); g(-84,12.6,84,18.4,'muelle2'); g(-84,17.7,84,18.4,'muelle'); g(-84,12.2,84,12.6,'muelle')
    for a,b,y in ESC: g(a,y-6,b,y,'peldano'); [g(a,y-6+.4*k+.32,b,y-6+.4*k+.4,'canto') for k in range(15)]
    for a,b in BAJ: g(a,12.6,b,16.2,'peldano'); [g(a,12.6+.4*k+.32,b,12.6+.4*k+.4,'canto') for k in range(9)]
    for a,b in PIE: g(a-.2,-34.9,b+.2,-33.2,'bordillo2'); g(a,-34.9,b,-33.4,'cesped'); g(a+.8,-34.0,b-.8,-33.55,'flor_b')
    for j,(a,b,y) in enumerate(ALT+AY): h=.9 if j<7 else .75; g(a-.2,y-h-.2,b+.2,y+h+.2,'bordillo2'); g(a,y-h,b,y+h,'cesped'); g(a+.5,y-h+.4,b-.5,y+h-.4,['flor_r','flor_v','flor_b'][j%3])
    # --- objetos
    puertas=[(b['x']+p['dx'],b['y']) for b in z.B for p in b.get('puertas',[])]; libre=lambda x,y,m=1.6:all(abs(x-a)>m or not 0<y-b<6 for a,b in puertas)
    hueco=lambda x,l,m=.6:any(a-m<x<b+m for a,b,*_ in l)
    def bal(x0,x1,y,cortes,rz):
        q=[x0]+[v for a,b in sorted(c[:2] for c in cortes) for v in(a-.1,b+.1)]+[x1]
        for a,b in zip(q[::2],q[1::2]):
            n=math.ceil((b-a)/3); [o('balaustre',round(a+1.5+(b-a-3)*k/max(1,n-1),2),y) for k in range(n)]
    bal(-84,12,EO-.15,[c[:2] for c in ESC[:3]],0); bal(12.6,84,EE-.15,[ESC[3][:2]],0); bal(-84,84,12.55,BAJ,0)
    for x in range(-76,84,10):
        for d in(0,1.4,-1.4,2.4,-2.4):
            if 12<x+d<64 or any(abs(x+d-c)<3 for c in CR): continue
            if libre(x+d,3.45): o('farola',x+d,3.45); break
    for x in range(-78,84,12): o('farola_g',x,11.9) if not hueco(x,BAJ,1) else None
    for x in range(-74,84,16): o('farol',x,17.4)
    for x in range(-80,10,10): o('farola_g',x+1.4,-12.4); o('farola_g',x+6.4,-17.4)
    A5=['verde','oscuro','cerezo','olivo','otono']
    for j,(a,b) in enumerate(ARR):
        for k,x in enumerate((a+1.6,(a+b)/2,b-1.6)): z.arbol(x,-14.6,['cerezo','verde','cerezo','otono'][(j+k)%4],5.2) if k!=1 else z.planta(['cono','hortensia'][j%2],x,-14.5,1.3)
        o('banco',a+1.8,-12.7,'Sentarse','bench'); o('banco',b-1.8,-12.7,'Sentarse','bench')
    def ar(x,y,i,h=4.4):
        juntas=[b['x']+k*b['w']/2 for b in z.B if not b.get('fondo') and 0<y-b['y']<6 for k in(-1,1)]; c=sorted((abs(q-x),q) for q in juntas if libre(q,y) and not any(abs(q-k)<3 for k in CR) and not any(p['m']=='arbol' and abs(p['x']-q)<3.4 and abs(p['y']-y)<1.5 for p in z.O))
        if c and c[0][0]<6: z.arbol(c[0][1],y,A5[i%5],h)
    for j,x in enumerate((-72,-52,-47,-20,-1,4,72)): ar(x,3.2,j,4.2)
    for j,x in enumerate((-72,-50,-40,-30,-22,-3,5)): ar(x,-19.6,j+2,4.4)
    for j,x in enumerate((-75,-70,-54,-49,-22,-3,2,7,24,52,72)): ar(x,-46.2,j,4.4)
    for j,(a,b) in enumerate(PIE):
        n=round((b-a)/4.4); [z.arbol(a+1.4+(b-a-2.8)*k/(n-1),-34.1,['olivo','oscuro','olivo','verde'][(j+k)%4],4.0) for k in range(n)]; o('banco',(a+b)/2-2.6,-32.6,'Sentarse','bench'); o('banco',(a+b)/2+2.6,-32.6,'Sentarse','bench'); o('farola_g',(a+b)/2,-32.4); o('farola_g',a+.6,-32.4)
    for j,(a,b,y) in enumerate(ALT):
        n=round((b-a)/4.6); [z.arbol(a+1.5+(b-a-3)*k/(n-1),y+.1,['cerezo','verde','otono','cerezo','olivo'][(j+k)%5],4.8) if k%2==0 or n<4 else z.planta(['cono','hortensia','rosal'][(j+k)%3],a+1.5+(b-a-3)*k/(n-1),y+.1,1.2) for k in range(n)]; o('banco',a+3.6,y+1.75,'Sentarse','bench'); o('banco',b-3.6,y+1.75,'Sentarse','bench'); o('farola_g',(a+b)/2,y-1.6); o('farola_g',a-.9,y+1.5)
    for j,(a,b,y) in enumerate(AY): z.arbol((a+b)/2,y+.1,['cerezo','oscuro'][j//2],4.6) if j<2 else z.planta('cono',(a+b)/2,y+.1,1.2); z.planta('hortensia',a+.7,y+.2,.9); z.planta('rosal',b-.7,y+.2,.9)
    for x in(67.5,77.3): o('farola_g',x,-15.6); o('banco',x,-8.3,'Sentarse','bench')
    for x,y in((67,-33.5),(72.4,-34.6),(78,-33.5),(13.2,-34.5)): z.arbol(x,y,'verde',5)
    # terrazas, quioscos y bancos
    for x,y in((-51.5,-18.6),(-45.4,-18.4),(-27.5,-18.4),(-3.4,-18.5),(-73.4,-18.5),(4.6,-18.7),(18.4,-26.6),(57.7,-26.6),(-57.4,-45.6)): o('terraza',x,y)
    o('kiosko_p',-37.4,-12.4,'Prensa','visita',dice='Quiosco de prensa. En portada: «Una luz extraña en el faro».'); o('kiosko_p',12.9,-26.2,'Helados','stand') if 0 else None; o('metro_',60.4,1.6,'Metro','visita',dice='Metro de Ribera. La línea al puerto sigue en obras hasta primavera.')['rot']=[R('METRO',0,2.7,.09,2.4,'#ffd36b','placa',.42)]
    for m,x in(('puesto_y',-38.9),('puesto_m',-35.4),('puesto_s',-31.9)): o(m,x,-6.4,{'y':'Yuzu','m':'Momo','s':'Soba'}[m[-1]],'stand')
    for x,y in((-39.5,-3.6),(-35.6,-4.0),(-31.6,-3.5)): o('mesa',x,y)
    o('canasta',-27.6,-6.6,'Lanzar','hoop'); z.arbol(-41.3,-2.0,'cerezo',5); z.setos(-41,-39.6,-10.2,.8); z.arbol(-25.6,-9.6,'cerezo',5)
    # Gran Plaza: fuente, conos, arboles y farolas
    o('fuente_g',PX,PY+2.8,'Fuente','fuente')
    for a,b,m in BED:
        for t,q in((a+2.5,.86),(b-2.5,.86)): t=math.radians(t); z.planta('cono',PX+19.9*q*math.cos(t),PY-10.5*q*math.sin(t),1.15)
        t=math.radians((a+b)/2)
        if m=='cesped': z.arbol(PX+19.9*.72*math.cos(t),PY-10.5*.72*math.sin(t),'verde' if a<200 else 'cerezo',5.2); z.planta('hortensia',PX+19.9*.8*math.cos(t-.12),PY-10.5*.8*math.sin(t-.12)); z.planta('rosal',PX+19.9*.62*math.cos(t+.12),PY-10.5*.62*math.sin(t+.12))
    for t in(45,135,225,315): t=math.radians(t); o('farola_g',PX+19.9*.72*math.cos(t),PY-10.5*.72*math.sin(t))
    for x,y in((-9.6,2.6),(9.6,2.6),(-9.6,-1.6),(9.6,-1.6)): o('banco',PX+x,PY+y,'Sentarse','bench')
    for x,y,a in((13.0,-23.4,'verde'),(23.4,-26.2,'cerezo'),(52.6,-26.2,'cerezo'),(62.4,-22.6,'verde'),(13.6,1.6,'olivo'),(63.6,-5.4,'olivo'),(35,-32,'cerezo'),(41,-32,'cerezo'),(35,-36.6,'cerezo'),(41,-36.6,'cerezo')): z.arbol(x,y,a,5)
    for x,y in((32.4,-27.6),(43.6,-27.6),(16.6,-20.4),(60.2,-19.8),(17.6,.6),(55.8,2.4)): o('farola_g',x,y)
    # resto de mobiliario
    q=o('panel',-78.3,1.6,'Camino al parque','panel',to='parque'); q['rot']=[R('PARQUE',0,1.42,.12,1.6,'#fff0cf','placa',.52),R('> > >',0,1.0,.12,1.6,'#ffc857','placa',.4)]; q=o('panel',78.6,1.6,'Paseo a la playa','panel',to='playa'); q['rot']=[R('PLAYA',0,1.42,.12,1.6,'#fff0cf','placa',.52),R('> > >',0,1.0,.12,1.6,'#ffc857','placa',.4)]
    o('banco',29.0,17.4,'Pescar','rod')
    for x in(-54.6,-29,-8.2,4.3,66.6): o('banco',x,2.9,'Sentarse','bench')
    for x in(-54,-38,-18,10,24,52,64): o('banco',x,11.4,'Sentarse','bench')
    for x in(-60,-20,18,60): o('banco',x,14.4,'Sentarse','bench')
    for x in(-30.4,5): o('banco',x,-45.8,'Sentarse','bench')
    o('fuentecita',-46.6,-42.6,'Fuente','fuente') if 0 else o('fuentecita',-36.5,-44.6,'Fuente','fuente')
    J=[(-57,.55),(9.6,.55),(-70,11.8),(-32,11.8),(-12,11.8),(16,11.8),(46,11.8),(58,11.8),(-53,-45.8),(-43.6,-45.8),(-5,-46),(52,-45.8)]
    for j,(x,y) in enumerate(J): o('jardinera',x,y); z.planta(['hortensia','rosal','mata0'][j%3],x,y-.18,.95,z=.36)
    for b in z.B: # plantas de los portales de torres y oficinas
        if b['m'] in('torre_a','torre_b','bloque','oficina','hotel') and not b.get('fondo'): [z.planta('cono' if k else 'cono',b['x']+k*(b['w']/2-1.1*b['sx']),b['y']+.72,.95,z=.42) for k in(-1,1)]
    for x in(-52.0,-23.2,5.9,-6.6): o('papelera',x,3.1)
    for x,y in((-58.2,-12.6),(-13.8,-12.6),(12.6,-19.6),(63.2,-19.4)): o('papelera',x,y)
    for x,y in((-53.6,.5),(4.2,.5),(-65.9,-21.1),(-15.9,-21.1),(-14.6,-48.5)): o('maquina',x,y,'Bebida','vending')
    o('parada',-31.6,3.2); o('parada',72.3,3.2); [o('bici',x,y) for x,y in((-19.9,.7),(-59.6,-20.9),(-9.6,-48.2))]; [o('moto',x,y) for x,y in((-47.6,3.1),(-66.4,-47.6))]; o('contenedor',-64.6,-28.6); o('contenedor',11.8,-28.0); [o('hidrante',x,y) for x,y in((-41,3.4),(-10.4,-19.8))]; o('buzon',-43.6,-47.6)
    for c in CR: o('semaforo',c-3.3,3.45)
    for x in range(-70,84,9): o('noray',x,17.55) if x!=29 else None
    z.trafico=[dict(c=0,n=4)]; z.anillo=dict(cx=PX,cy=PY,rx=21.95,ry=12.6,n=5,v=4.4,R=[24,14.7],r=[19.9,10.5]); z.slots=[44,90,420,600,-470,-720,-770,-1280,-1700,-1870]; z.guirnaldas=[[-41,-25.5,-7.6,4.5],[-41,-25.5,-5,4.5],[-41,-25.5,-2.2,4.5],[33.8,42.2,-30.5,5.2],[33.8,42.2,-34,5.2]]; z.dens=0
# ============================================================ LAS AFUERAS
def afueras():
    z=Plano('afueras',(-46,46,-24.2,9.0),(-52,52,-42,17),['casas','cosas'],cielo=0); o=z.o; CR=z.cruces=[-24.6,24.6]
    z.r(-52,-42,52,17,'cesped')
    for a,b in((2.3,6.9),(-19.6,-15.2)): z.r(-52,a-1.7,52,b+1.7,'losa')
    for c in CR: z.r(c-3.6,-20,c+3.6,3,'losa')
    for a,b in((2.3,6.9),(-19.6,-15.2)): z.calle(a,b,cr=CR)
    for c in CR: z.r(c-2.36,-15.2,c-2.2,2.3,'bordillo'); z.r(c+2.2,-15.2,c+2.36,2.3,'bordillo'); z.r(c-2.2,-15.4,c+2.2,2.5,'asfalto'); z.paso_v(c,.4,2.2,3.6); z.paso_v(c,-15.0,-13.4,3.6)
    z.paso_h(-.8,2.3,6.9)
    casa=P(0,'casa','Portal')
    z.e('zen',0,-1.9,puertas=[P(0,'hogar','Entrar','CASA ZEN',ey=1.5)]); z.e('horno',-9.8,-1.3,puertas=[P(2.0,'cafe','Horno','HORNO')],rot=[R('PANADERÍA HORNO',-.2,3.02,.16,4.6,'#ffe3ae','madera',.62)])
    D=lambda dx,ey=1.5:[P(dx,'casa','Portal',ey=ey)]
    z.e('c_salvia',-17.9,-2.1,puertas=D(0)); z.e('c_ladrillo',10.0,-2.0,puertas=D(1.4)); z.e('c_malva',18.0,-2.3,puertas=D(-1.3))
    z.e('c_crema',-32.6,-2.6,puertas=D(0,2.5)); z.e('c_gris',-43.0,-2.2,puertas=D(-1.2),t=[1,.98,.95]); z.e('c_madera',33.0,-2.8,puertas=D(0,1.9)); z.e('c_salvia',42.6,-2.2,t=[1.08,1.0,.94],puertas=D(0))
    y=-23.4
    z.e('c_malva',-42.6,y,t=[.96,1.02,1.04],puertas=D(-1.3)); z.e('c_ladrillo',-33.4,y,t=[1.05,1.02,.96],puertas=D(1.4)); z.e('c_madera',-17.4,y,t=[1.04,1,.96],puertas=D(0,1.9)); z.e('c_crema',4.6,y,t=[.94,1.0,1.06],puertas=D(0,2.5)); z.e('c_salvia',14.2,y,t=[1.0,.95,.9],puertas=D(0)); z.e('ermita',33.4,y-1.0,puertas=[P(0,'visita','Ermita','','La ermita de San Telmo. Los marineros dejaban aquí sus nudos antes de zarpar.')]); z.e('c_crema',44,y,t=[1.02,.97,.93],puertas=D(0,2.5))
    z.e('cobertizo',-10.4,y-3.6); z.e('cobertizo',-14.6,-9.8); z.e('cobertizo',22.0,-9.0) if 0 else None; z.e('deposito',-26,-33,fondo=1)
    r=random.Random(4)
    for j in range(15): m=['c_salvia','c_crema','c_malva','c_ladrillo'][j%4]; z.e(m,-62+j*9+r.uniform(-1,1),-39-(j%3)*3.4,t=[round(r.uniform(.9,1.08),2) for _ in range(3)],fondo=1) if j%4!=2 else None
    lo='losa2'
    for x,y0 in((0,-1.9),(-7.8,-1.3),(-17.9,-2.1),(11.4,-2.0),(16.7,-2.3),(-32.6,-2.6),(-44.2,-2.2),(33,-2.8),(42.6,-2.2)): z.r(x-.8,y0,x+.8,.7,lo)
    z.r(-12.8,-1.3,-6.5,.7,lo); z.r(-40.2,-2.6,-37.0,2.3,'losa')
    for x in(-43.9,-32,-17.4,4.6,14.2,33.4,44): z.r(x-.8,-24.4,x+.8,-21.2,lo)
    z.r(28.6,-24.4,38.4,-21.2,'losa'); z.r(-14,-28.4,-5.4,-21.8,'tierra'); z.r(-10.2,-28,-9.2,-21,'camino')
    # jardines delanteros
    z.tira('valla_b',-4.2,-1.2,.3); z.tira('valla_b',1.2,4.2,.3); z.tira('muro_v',-21,-18.9,.3); z.tira('muro_v',-16.9,-14,.3); z.setos(6.7,10.3,.3); z.setos(12.5,14.2,.3); z.tira('valla_m',14.6,15.8,.3) if 0 else None; z.tira('valla_m',17.6,20.6,.3); z.tira('valla_b',-36.4,-33.6,.3); z.tira('valla_b',-31.6,-28.7,.3); z.setos(28.8,32,.3); z.setos(34,37.4,.3); z.tira('muro_v',38.8,41.6,.3); z.tira('muro_v',43.6,46.4,.3)
    # patios traseros
    for a,b in((-21.4,-12.4),(-9.4,-.4),(2.6,11.6),(14.6,20.6)): z.tira('valla_m',a,b,-12.6)
    for a,b in((-45,-36),(28.8,37.8)): z.tira('valla_m',a,b,-12.6)
    o('tendedero',12,-10.4); o('tendedero',-34,-10.6); o('huerto',4.4,-10.6); o('huerto',-18.2,-10.9); [o('huerto',x,yy,'Huerto','visita',dice='Tomates, calabazas y un cartel pintado a mano: «Coge uno, riega dos».') if j==0 else o('huerto',x,yy) for j,(x,yy) in enumerate(((-7.4,-22.6),(-7.4,-24.8),(-12.2,-22.6)))]
    AR='verde oscuro cerezo olivo otono'.split()
    for x,yy,a,h in((-5.4,-1.0,'cerezo',5.2),(5.6,-.9,'verde',5.0),(-13.9,-3.4,'oscuro',5.6),(14.4,-3.0,'otono',5.4),(-21.0,-3.2,'verde',5),(21.0,-4.2,'olivo',5),(-37.4,-5,'cerezo',5.4),(-28.4,-4.6,'otono',5.2),(28.0,-4.8,'cerezo',5.4),(38.0,-4.4,'verde',5.4),(46,-3.6,'oscuro',5.4),(5.6,-7.6,'oscuro',5.8),(-5.2,-9.4,'verde',5.8),(-13,-7.6,'olivo',5),(14.4,-8.6,'cerezo',5.4),(-20.8,-9.4,'otono',5.4),(-39,-10.6,'oscuro',5.8),(-29.4,-9.8,'verde',5.4),(29,-9.4,'olivo',5.4),(38.6,-10,'otono',5.6),(19,-10.8,'verde',5.2),(-2,-23.6,'cerezo',5.4),(9.6,-24.6,'verde',5.6),(19.6,-23.8,'oscuro',5.8),(-22.4,-24.2,'cerezo',5.2),(-28.4,-24.4,'verde',5.6),(-38,-25,'olivo',5.2),(28.0,-22.8,'cerezo',5.6),(38.8,-22.8,'cerezo',5.6),(-4.6,-26.8,'oscuro',5.6)): z.arbol(x,yy,a,h)
    for j in range(34): x=-58+j*3.6+r.uniform(-1,1); z.arbol(x,-32-r.uniform(0,3.4),['pino','oscuro','verde','pino','otono'][j%5],r.uniform(5.6,8))
    for j,(x,yy) in enumerate(((-3.0,-1.3),(2.9,-1.3),(-3.2,-.3),(3.4,-.2),(-20,-1.4),(-15.6,-1.2),(7.6,-1.4),(13,-1.4),(20,-1.4),(15.2,-1.2),(-35,-1.6),(-30.4,-1.4),(30.4,-1.4),(35.8,-1.5),(40.2,-1.4),(45.2,-1.2),(-45.6,-1.2),(1.2,-22.2),(8.0,-22.4),(11.6,-22.2),(17,-22.2),(-20.6,-22.0),(-14.6,-21.9),(-36.4,-22.2),(-45.4,-22.2),(41.2,-22.2))): z.planta(['hortensia','mata0','rosal','mata1'][j%4],x,yy)
    for x in(-41.5,-28.5,-15.5,-4.9,4.2,8.4,21.2,30,40): o('farol',x,1.95)
    for x in(-38,-20,-8,2,12,30,42): o('farola',x,-20.6)
    for x in(-45,-32,-19,-6,7,20,33,46): o('poste',x,-13.2)
    z.cables=[[-45+13*j+k,-32+13*j+k,-13.2+d,h] for j in range(-1,8) for k,d,h in((0,0,7.3),(0,-.3,6.7))]
    o('buzon',4.7,1.2,'Buzón','mail'); o('mesa',-11.6,.6,'Merendar','table'); o('banco',-5.0,1.4,'Sentarse','bench'); o('banco',6.4,1.4,'Sentarse','bench'); o('maquina',-13.9,.9,'Bebida','vending'); o('papelera',-6.2,1.5); o('bici',8.6,1.3); o('bici',-30,-20.8); o('hidrante',22,1.7); o('contenedor',-26.8,-13.4) if 0 else None; o('banco',30.6,-21.4,'Sentarse','bench'); o('banco',36.4,-21.4,'Sentarse','bench'); o('banco',-12,8.5,'Sentarse','bench'); o('banco',14,8.5,'Sentarse','bench'); o('parada',29.4,1.5); o('moto',-37.6,-1.2); o('jardinera',-13.2,-.4) if 0 else None
    z.setos(-50,-14,9.9,.75); z.setos(-10,12,9.9,.75); z.setos(16,50,9.9,.75); z.r(-52,10.6,52,10.9,'muelle'); z.r(-52,10.9,52,13.1,'agua'); z.r(-52,13.1,52,13.4,'muelle')
    z.trafico=[dict(c=0,n=3),dict(c=1,n=1)]; z.slots=[48,316,-540,-840]; z.relleno=None; z.dens=1.0; z.moto=1
# ============================================================ INSTITUTO
def instituto():
    z=Plano('instituto',(-52,52,-27.2,9.3),(-58,58,-46,18),['insti','cosas','casas'],cielo=0); o=z.o
    z.r(-58,-46,58,18,'cesped'); L='patio'; z.r(-58,7.0,58,18,'losa'); z.calle(9.9,14.5)
    z.r(-52,.5,52,3.5,L); z.r(-4.2,-6.5,4.2,8,L); z.r(-20.4,-9,20.4,-6.3,L); z.r(-25,-27.5,-20.4,3.5,L); z.r(20.4,-27.5,25,3.5,L); z.r(-25,-27.5,25,-24.6,L); z.r(-25,-21.6,25,-19.4,L); z.r(-1.8,-27,1.8,-19,L); z.r(-46,-10.6,-27.4,-8.2,L); z.r(-52,-9,-46,3.5,L); z.paso_h(-.8,9.9,14.5)
    c=-36.6; z.r(c-9,-8.2,c+9,.6,'pista'); z.r(c-2.2,-8,c+2.2,-4.6,'zona')
    def raya(x0,x1,y0,y1,t=.09): [z.r(*q,'linea') for q in((x0,y0,x1,y0+t),(x0,y1-t,x1,y1),(x0,y0,x0+t,y1),(x1-t,y0,x1,y1))]
    [z.fn(lambda X,Y,c=c,q=q:(((X-c)**2+(Y+7.4)**2)**.5<q)&(Y>-7.8)&(Y<.3),m) for q,m in((5.86,'linea'),(5.74,'pista'))]; z.r(c-2.2,-8,c+2.2,-4.6,'zona')
    raya(c-8.6,c+8.6,-7.9,.3); raya(c-2.2,c+2.2,-7.9,-4.6); z.el(c,-3.8,1.7,1.5,'linea'); z.el(c,-3.8,1.6,1.4,'pista')
    c=39; z.r(c-13,-15.4,c+13,2.4,'tartan'); [z.r(c-12.2+.0,yy,c+12.2,yy+.07,'linea') for yy in(-14.6,-13.8,1.0,1.7)]; z.r(c-12.9,-13.3,c+12.9,.7,'futbol'); [z.r(c-11.8+3.93*j,-13.0,c-11.8+3.93*(j+.5),.4,'futbol2') for j in range(6)]; raya(c-11.8,c+11.8,-13.0,.4); [(raya(*sorted((c+q*11.8,c+q*8.4)),-10.2,-2.4),raya(*sorted((c+q*11.8,c+q*10.2)),-8.7,-3.9),z.el(c+q*9.3,-6.3,.1,.1,'linea')) for q in(-1,1)]; z.el(c,-6.3,2.35,2.35,'linea'); z.el(c,-6.3,2.25,2.25,'futbol'); z.r(c-.05,-13,c+.05,.4,'linea'); z.el(c,-6.3,.14,.14,'linea'); z.r(c-13,.7,c+13,2.4,'tartan'); z.r(c-12.2,1.0,c+12.2,1.07,'linea'); z.r(c-12.2,1.7,c+12.2,1.77,'linea')
    cl='#fff0cf'; pl=lambda t,dx,y,dz,w,h=.62:R(t,dx,y,dz,w,cl,'placa',h)
    z.e('principal',0,-9.4,puertas=[P(0,'hall','Vestíbulo','INSTITUTO RIBERA',ey=3.2)],rot=[pl('INSTITUTO RIBERA',0,3.26,3.02,5.4,.56)])
    z.e('ala',-13.6,-9.2,puertas=[P(-3.1,'biblioteca','Biblioteca','BIBLIOTECA'),P(3.1,'comedor','Comedor','COMEDOR')],rot=[pl('BIBLIOTECA',-3.1,3.3,.62,3.1),pl('COMEDOR',3.1,3.3,.62,2.8)]); z.e('ala',13.6,-9.2,puertas=[P(-3.1,'emisora','Radio','RADIO'),P(3.1,'club','Club','MÚSICA')],rot=[pl('RADIO',-3.1,3.3,.62,2.2),pl('MÚSICA',3.1,3.3,.62,2.4)])
    z.e('gimnasio',-36.6,-10.6,puertas=[P(4.2,'gym','Gimnasio','GIMNASIO')],rot=[pl('GIMNASIO',4.2,3.3,.72,4,.7)]); z.e('ciencias',0,-28.4,puertas=[P(-5.2,'visita','Ciencias','','Pabellón de ciencias. Desde el patio está cerrado: se entra por el ala norte.',.6)],rot=[R('CIENCIAS',-5.2,8.9,.36,2.9,'#fff6e4','limpio',.7)])
    z.e('quiosco',-49.4,-9.4,puertas=[P(0,'stand','Merienda','PATIO')],rot=[pl('PATIO',0,2.96,.24,2.6,.7)]); z.e('quiosco2',22.8,-28.0,puertas=[P(0,'stand','Merienda','KIOSCO')],rot=[pl('KIOSCO',0,2.96,.24,2.8,.7)])
    r=random.Random(8); AR='verde oscuro cerezo olivo otono'.split()
    for j in range(17): x=-68+j*8.6+r.uniform(-1,1); (z.e(['c_salvia','c_ladrillo','c_crema','c_malva'][j%4],x,-42-(j%2)*4,t=[round(r.uniform(.9,1.08),2) for _ in range(3)],fondo=1) if j%5!=3 else None)
    for j in range(36): z.arbol(-60+j*3.4+r.uniform(-1,1),-37.5-r.uniform(0,3),['oscuro','verde','pino','otono','cerezo'][j*3%5],r.uniform(5.4,7.4))
    for x,y,a,h in((-19.0,-4.6,'cerezo',5.2),(-7.0,-4.4,'cerezo',5.4),(7.0,-4.4,'cerezo',5.4),(19.0,-4.6,'otono',5.2),(-15.6,-.6,'verde',5),(15.8,-.6,'oscuro',5),(-26.4,-6,'verde',5.4),(-26.2,.2,'cerezo',5),(25.8,-9,'verde',5.2),(-47.4,-1,'otono',5.2),(-51,-6,'oscuro',5.6),(-18.4,-23,'cerezo',5.4),(-11,-23.4,'verde',5.4),(-5,-23,'otono',5.2),(5,-23,'cerezo',5.4),(11.4,-23.4,'olivo',5.2),(18.4,-23,'verde',5.4),(-27,-24,'oscuro',5.8),(27.2,-22,'oscuro',5.8),(-31,-25,'verde',5.8),(-38,-24.6,'cerezo',5.6),(-45,-24,'otono',5.6),(33,-24,'verde',5.8),(40,-23,'cerezo',5.6),(47,-24,'pino',6.4),(-49,-17,'verde',5.6),(51,-18,'verde',5.8),(-14,5.6,'cerezo',4.8),(-30,5.6,'verde',4.8),(13.6,5.6,'olivo',4.8),(29,5.4,'cerezo',4.8),(-44,5.4,'olivo',4.8),(45,5.4,'oscuro',4.8),(-12,-32,'verde',6),(13,-33,'oscuro',6)): z.arbol(x,y,a,h)
    o('porton',0,7.6); [z.tira('muro_i',a,b,7.6) for a,b in((-52,-4.8),(4.8,52))]
    for a,b in((-19.6,-10.4),(-8.6,-5.2),(5.2,8.6),(14.4,19.6)): z.setos(a,b,-.2,.8)
    for a,b in((-19.6,-5.2),(5.2,19.6)): z.setos(a,b,4.2,.8)
    [z.setos(a,b,-10.2,.8) for a,b in((26,29.6),)] if 0 else None
    o('fuentecita',-12.4,-2.0,'Fuente','fuente'); o('bocata',12.2,.3,'Merienda','stand'); [z.o('jardinera',q*5.2,-6.8) for q in(-1,1)]
    o('canasta',-36.6,-7.9,'Baloncesto','hoop'); o('porteria_o',27.2,-6.3,'Fútbol','goal'); o('porteria_e',50.8,-6.3,'Fútbol','goal'); [o('panel',x,4.6,t,k)['rot'].append(0) if 0 else o('panel',x,4.6,t,k,rot=[R(t.upper(),0,1.42,.12,1.7,'#fff0cf','placa',.52),R(u,0,1.0,.12,1.7,'#ffc857','placa',.36)]) for x,t,k,u in((-32.6,'Baloncesto','hoop','1 CONTRA 1 / 2 CONTRA 2'),(33.6,'Fútbol','goal','PARTIDO DE TRES'))]; o('gradas',32,-15.8,'Gradas','bench'); o('gradas',46,-15.8,'Gradas','bench'); o('marcador',39,-16.4)
    for x in(-48.6,-24.2,-22.2,23.6): o('banco',x,.6 if x<0 else -.4,'Sentarse','bench') if x!=-22.2 else None
    for x,y in((-8.8,.75),(8.8,.75),(-16.4,.75),(17.4,.75),(-8,-19.6),(8,-19.6),(-14,-24.4),(14,-24.4)): o('banco',x,y,'Sentarse','bench')
    o('mastil',-5.6,5.8); o('aparcabicis',18,5.6); o('aparcabicis',21.4,5.6); o('papelera',6.4,.8); o('papelera',-6.4,.8); o('papelera',-20,-19.8)
    [o('pergola',x,-20.4) for x in(-11.4,-8.0)] ; [o('pergola',x,-20.4) for x in(8.0,11.4)]
    o('maquina',-19.6,-8.7,'Bebida','vending'); o('parada',14,8.8); o('panel',-7.4,5.8,'Tablón','panel') if 0 else None
    for x in(-50,-28,-21.6,-10.8,-4.9,4.9,10.8,21.6,26.2,50): o('farola',x,4.0)
    for x,y in((-20,-13),(20,-13),(-3,-24),(3,-24),(-19.6,-27),(19.4,-27)): o('farola',x,y)
    for j,(x,y) in enumerate(((-17.4,-3.4),(-9.6,-3.0),(-14.6,-3.6),(9.4,-3.2),(14.8,-3.8),(17.6,-3.0),(-6.4,-2.2),(6.4,-2.2),(-18,5.4),(-9,5.4),(9.4,5.4),(-23.4,5.4),(25,5.4),(-37,5.4),(37.6,5.4),(-14.8,-22.6),(-7.8,-23.6),(8.2,-23.6),(15,-22.6),(-28,-20),(29,-20.6),(-41,-22.6),(36,-21.4))): z.planta(['hortensia','rosal','mata0','mata1'][j%4],x,y)
    z.trafico=[dict(c=0,n=3)]; z.slots=[62,96,-1050,-820,330,-300]; z.dens=1.0; z.relleno=None
# ============================================================ PARQUE
def parque():
    z=Plano('parque',(-47,47,-31.5,8.8),(-52,52,-46,16),['parque','cosas','altos'],cielo=0); o=z.o
    z.r(-52,-46,52,16,'cesped'); L='camino'; B='bordillo2'
    pr=[(-52,.4,52,3.4),(-1.9,-22,1.9,8.8),(-34,-23.2,34,-20.8),(-32.2,-22,-29.8,2),(29.8,-22,32.2,2),(-42,-5,-36,1)]
    for a,b,c,d in pr: z.r(a-.14,b-.14,c+.14,d+.14,B)
    z.el(0,-6,5.9,5.2,B); z.el(0,-27,5.6,4.6,B)
    for q in pr: z.r(*q,L)
    z.el(0,-6,5.7,5.0,L); z.el(0,-6,3.4,2.9,'adoquin'); z.el(0,-27,5.4,4.4,L); z.r(-52,8.6,52,8.9,B); z.r(-26.4,-25.6,-13.6,-23,L)
    z.el(-20,-11,8.2,4.6,'arenero'); z.r(33.6,-5,46,.6,'tablas')
    lago=lambda X,Y,k=0:((X-17.4)/(10.6+k))**2+((Y+12)/(6.2+k))**2<1+.09*__import__('numpy').sin(X*1.1)+.07*__import__('numpy').cos(Y*1.7+X*.4)
    z.fn(lambda X,Y:lago(X,Y,.55),'orilla'); z.fn(lambda X,Y:lago(X,Y),'agua'); z.el(23.0,-12.2,3.4,2.7,'orilla'); z.el(23.0,-12.2,3.1,2.4,'cesped'); z.r(13.2,-19.6,15.4,-4.8,'tablas'); z.r(28,10.4,29,10.5,'camino') if 0 else None
    z.e('casa_te',40,-4.4,puertas=[P(-1.05,'cafe','Entrar','CASA DE TÉ',ey=1.9)],rot=[R('CASA DE TÉ',0,3.3,1.2,3.4,'#fff0cf','madera',.6)]); z.e('club_p',-39,-5,sign='BICIS',neon='#ffd694',puertas=[P(0,'visita','Alquiler de bicis','BICIS','Alquiler de bicis. Quedan dos: una sin frenos y otra con cesta. Mejor mañana.')]); z.e('invernadero',-20,-25.8,puertas=[P(0,'visita','Invernadero','','Orquídeas, helechos y un limonero enorme. El jardinero te deja mirar, pero no tocar.',.6)]); z.e('templete',0,-25.2)
    r=random.Random(3); x=-74; j=0
    while x<76: m=['oficina','torre_b','bloque','pisos','torre_a','hotel','pisos2'][j%7]; w=AN[m]; z.e(m,x+w/2,-56-(j*5%4)*3,1,round(.8+.2*(j*3%4),2),[.94,.98,1.03],fondo=1); x+=w+r.uniform(.3,4); j+=1
    o('fuentecita',0,-4.7,'Fuente','fuente'); o('reloj_p',-26.6,-2.2)
    for x in(-9.6,-13.6): o('picnic',x,-.6,'Merendar','table')
    o('picnic',9.4,-.6,'Merendar','table'); o('puesto_te',-18.4,-.4,'Té','tea'); o('camara',22.6,-3.6,'Foto','camera'); q=o('panel',-45,.2,'Camino a la ciudad','panel',to='centro'); q['rot']=[R('CIUDAD',0,1.42,.12,1.6,'#fff0cf','placa',.52),R('> > >',0,1.0,.12,1.6,'#ffc857','placa',.4)]; q=o('cartel_m',3.4,.1); q['rot']=[R('PARQUE RIBERA',0,1.52,.06,1.2,'#fff0cf','placa',.24)]
    o('columpio',-23,-11.6); o('tobogan',-16.8,-10.8); o('cenador',23,-10.2)
    for y in(-17.9,-14.9,-11.9,-8.9,-5.9): [o('baranda_r',x,y+1.3) for x in(13.1,15.5)]
    for x,y in((-6,-.2),(6,-.2),(-26.6,-14),(-13,-15.6),(9,4.4),(-9,4.4),(24,4.4),(-24,4.4),(-6.4,-20.5),(6.4,-20.5),(20,-20.5),(-33,-8),(33,-13),(38,4.4),(-38,4.4)): o('banco',x,y,'Sentarse','bench')
    for x,y in((-2.6,.1),(2.6,.1),(-12,3.9),(12,3.9),(-24,.0),(26,.0),(-2.6,-12),(2.6,-12),(-2.6,-17.5),(2.6,-17.5),(-29.2,-10),(29.2,-19),(-12,-20.4),(12,-20.4),(24,-20.4),(-36,3.9),(38,3.9),(-5.6,-24.4),(5.6,-24.4)): o('farol',x,y)
    for x,y in((11.6,-4.2),(17.4,-4.4),(12.2,-19.8),(34.0,-3.4),(45.6,-3.4)): o('farolillo',x,y)
    for x,y in((9.2,-5.4),(25.6,-17.6),(20.4,-5.2),(6.4,-13.6)): o('roca',x,y)
    for j in range(26): a=j*.2417; x=17.4+11*math.cos(a); y=-12+6.5*math.sin(a); (z.planta('juncos',x+r.uniform(-.3,.3),y+r.uniform(-.2,.2),r.uniform(.7,1.05)) if not 11.4<x<17 else None)
    AR='cerezo verde oscuro cerezo olivo otono'.split()
    for j,(x,y,h) in enumerate(((-6.6,-3,5.2),(6.8,-3,5.2),(-7.4,-10.4,5.4),(7.0,-9.6,5.2),(-5.4,-14.6,5.4),(5.2,-15.6,5.4),(-10.8,-5,5.4),(-27.4,-6.4,5.6),(-28,-17,5.6),(-12,-17.6,5.6),(-21,-17.6,5.2),(-20.4,-3.6,5),(28,-3.4,5.2),(27.8,-18.4,5.6),(8.4,-18.4,5.2),(34.4,-9,5.6),(34,-17,5.6),(-34.6,-10,5.8),(-34.4,-17,5.6),(-43.8,-9,5.8),(-45,-15,6),(-40,-19,6),(45.6,-12,5.8),(41,-15,6),(46,-19.5,6),(37,-20,6),(-9.6,-26,5.8),(9.6,-26,5.8),(16,-26,6),(23,-27,6),(30,-26,6),(38,-27,6.2),(45,-26,6.2),(-31,-27,6.2),(-38,-26,6),(-45,-24,6.2),(-15,6.6,4.6),(-29,6.4,4.6),(-42,6.6,4.8),(14.6,6.6,4.6),(30,6.4,4.6),(43,6.6,4.8))): z.arbol(x,y,AR[j%6],h)
    for j in range(46): z.arbol(-60+j*2.7+r.uniform(-1,1),-34.5-r.uniform(0,7),['oscuro','verde','cerezo','pino','otono','verde'][j*5%6],r.uniform(5.6,7.8))
    for a,b in((-28,-15.4),(-11,-7.4),(7.4,11.4)): z.setos(a,b,-.4,.7) if a<-20 and 0 else None
    for a,b in((-34,-14),(-8,-2.6),(2.6,8),(14,34)): z.setos(a,b,5.3,.7)
    for j,(x,y) in enumerate(((-3.6,-1.2),(3.6,-1.2),(-6.6,-7.6),(6.4,-7),(-3.2,-13.6),(3.2,-13.6),(-3.2,-16),(3.4,-16.4),(-28.4,-3),(-28.6,-13),(-11.4,-9),(-11.8,-13),(-35,-3.6),(-42.8,-4),(-35.4,1),(33,-6.4),(33.2,.2),(28.6,-7),(28.8,-14.6),(-7,-24),(7,-24),(-27.6,-24.4),(-12.6,-24.4),(20,4.6),(-20,4.6),(10,-20.4),(-9,-20.4))): z.planta(['hortensia','rosal','mata0','hortensia','mata1'][j%5],x,y)
    z.trafico=[]; z.slots=[62,100,-860,-500,-150]; z.dens=1.25; z.relleno=None
# ============================================================ PLAYA
def orilla(x):
    import numpy as np
    return (-300+40*np.sin(x*40*.012)+14*np.sin(x*40*.031))/40
def playa():
    import numpy as np
    z=Plano('playa',(-63,63,-25,8.8),(-68,68,-28,14),['costa','cosas'],cielo=1); o=z.o
    z.r(-68,-28,68,14,'arena'); z.fn(lambda X,Y:Y<orilla(X)+1.3,'mojada'); z.fn(lambda X,Y:Y<orilla(X),'agua')
    rc=lambda Y:(1440+38*np.sin((Y*40+295)*.007))/40
    z.fn(lambda X,Y:(abs(X-rc(Y))<3.0)&(Y>-9),'mojada'); z.fn(lambda X,Y:(abs(X-rc(Y))<2.5)&(Y>-9),'agua')
    # puerto, espigon del faro, muelle de pesca, muelle de la noria y puente
    z.r(-68,-24,-41.4,-3.6,'muelle2'); z.r(-68,-24,-41.4,-23.6,'muelle'); z.r(-41.8,-24,-41.4,-3.6,'muelle'); z.r(-68,-3.6,-41.4,-3.3,'muelle')
    z.r(23.0,-20,26.8,-5.2,'rocoso'); z.el(25.6,-20.6,6.6,4.4,'rocoso'); z.r(23.8,-19.4,26.0,-4.6,'muelle2'); z.el(25.4,-17.6,3.2,1.5,'muelle2')
    z.r(12.8,-17,14.9,-5.4,'tablas'); z.r(43.4,-20,62,-4.6,'tablas'); z.r(-68,3.2,68,7.4,'tablas'); z.r(-68,7.4,68,7.7,'muelle'); z.r(-68,7.7,68,14,'cesped')
    for m,x,t in(('p_blanca',-63.6,None),('p_rosa',-58.2,None),('p_azul',-52.9,None),('p_amar',-47.9,None)): z.e(m,x,-9.6,t=t,puertas=[P(0,'casa','Portal')] if m!='p_rosa' else [P(0,'visita','Lonja','','La lonja del puerto. Hoy hay sardinas, calamar y muchas historias.')])
    for m,x,t in(('p_amar',-61,[1.02,.96,.92]),('p_blanca',-55.8,[.95,1.0,1.04]),('p_azul',-50.4,[1.08,1.0,.9]),('p_rosa',-45.0,[1,1.02,1.05])): z.e(m,x,-17.2,t=t,fondo=2)
    z.e('k_menta',-30,-3.9,sign='HELADOS',neon='#ffd0dc',puertas=[P(0,'cafe','Entrar','HELADOS')]); z.e('k_arena',-58.6,.2,sign='PASEO',neon='#ffd694',puertas=[P(0,'cafe','Entrar','PASEO')]); z.e('k_coral',56.6,-3.4,sign='MIRADOR',neon='#ffe3ae',puertas=[P(0,'cafe','Entrar','MIRADOR')])
    z.e('faro',25.2,-18.4,puertas=[P(0,'faro','Faro','FARO',ey=1.0)]); z.e('noria',50.6,-12.4,puertas=[P(5.2,'visita','Noria','','La noria del muelle. Desde arriba se ve toda la costa, el faro y las torres de la ciudad.')]); z.e('socorrista',-3.6,-3.9)
    q=o('cana',14.2,-15.6,'Pescar','rod'); o('red',-15.5,-1.6,'Sacar','net')
    for x,m in((-20.6,'sombra_r'),(-8.6,'sombra_a'),(3.6,'sombra_r'),(17.8,'sombra_m'),(-37.4,'sombra_a'),(30.2,'sombra_r'),(-25,'sombra_m')): o(m,x,-1.0); o('tumbona',x+1.0,-.1,'Sentarse','bench')
    for x,y,a in((-33.9,-3.4,0),(-26.4,-4.4,1),(-11.6,-2.6,0),(-1,1.2,1),(8.4,-2.8,0),(20.6,-2.6,1),(28.6,-2.2,0),(-39.4,.8,1),(-45,1.6,0),(41.6,-2.0,1),(61.4,-2.8,0),(47.6,-2.2,1),(4.6,1.9,0)): z.arbol(x,y,'palma'+str(a),5.6)
    for j,x in enumerate(range(-62,64,9)): z.arbol(x+1,9.2,'palma'+str(j%2),5.2) if j%2 and abs(x-36)>4 else None
    [z.setos(a,b,8.4,.7) for a,b in((-62,-20),(-14,14),(20,32),(40,62))]
    for x in(-55,-43,-31,-19,-7,5,17,28.4,43.4,55): o('farol',x,3.0)
    for x in(-49,-37,-25,-13,-1,11,23,49,61): o('banco',x,3.0,'Sentarse','bench')
    for x in(-46,-16,2,14,47): o('jardinera',x,7.0)
    o('zumos',-21.5,4.6,'Merienda','stand'); o('helado',19.2,4.6,'Merienda','stand'); o('camara',44.6,-3.2,'Foto','camera'); q=o('panel',-61.8,2.9,'Paseo a la ciudad','panel',to='centro'); q['rot']=[R('CIUDAD',0,1.42,.12,1.6,'#fff0cf','placa',.52),R('> > >',0,1.0,.12,1.6,'#ffc857','placa',.4)]
    c=float(rc(5)); [o('baranda_c',c+k,y) for y in(3.25,7.35) for k in(-1.5,1.5)]
    o('tablas',-24.0,-5.0) if 0 else o('tablas',-26.0,-3.0); o('barca',29.6,-3.8); o('barca',-39.6,-1.6,t=[1.25,.75,.6]); o('castillo',-6,.8); o('castillo',9.6,.4); o('cajas',-54.6,-5.2); o('cajas',-43.6,-16); o('cajas',-46.6,-4.6)
    for y in(-22,-18,-14,-10,-6): o('bolardo',-42.0,y)
    for y in(-16.8,-13.8,-10.8,-7.8): o('bolardo',12.95,y); o('bolardo',14.75,y)
    for x in(-45.5,-51,-57,-63): o('farola',x,-8.4)
    for y in(-16.4,-13.4,-10.4,-7.4): [o('baranda_l',x,y+1.4) for x in(43.55,)]
    [o('baranda_c',45+3*j,-19.8) for j in range(6)]; o('farol',45,-6.2); o('farol',60.6,-6.2); o('farol',22.9,-6.4); o('farol',27.2,-13)
    for j,(m,x,y) in enumerate((('rocas_a',20.6,-15.6),('rocas_b',21.4,-11.8),('rocas_b',28.6,-10.6),('rocas_a',30.6,-16.4),('rocas_a',20.2,-19.6),('rocas_b',21.8,-8.2),('rocas_b',28.2,-7.2),('rocas_a',31.6,-20),('rocas_a',-70,-25) if 0 else ('rocas_b',5.6,-13.4),('rocas_b',-17,-14))): o(m,x,y)
    z.flota=[dict(m='pesquero',x=-37.2,y=-11,b=1),dict(m='barca',x=-39.2,y=-6.2,b=1),dict(m='barca',x=-39.0,y=-16.4,b=1,t=[1.2,.72,.6]),dict(m='velero',x=-30,y=-20.5,b=1),dict(m='velero',x=2,y=-34,b=1,v=.5,l=150),dict(m='velero',x=30,y=-46,b=1,v=-.4,l=170),dict(m='pesquero',x=-10,y=-58,b=1,v=.9,l=190),dict(m='ferry',x=20,y=-100,b=1,v=1.6,l=320),dict(m='velero',x=-60,y=-72,b=1,v=.35,l=240),dict(m='barca',x=16.8,y=-12,b=1,t=[1.1,1.1,.7])]
    z.loose=[(-9.9,-5.0),(1.85,-5.0),(18.6,-5.0)]; z.slots=[58,110,170,210,-20]; z.dens=.5; z.relleno=None; z.dens_arena=.22
# ============================================================ ARENA LASER
def arena():
    z=Plano('arena',(-23,23,-15.2,6.6),(-30,30,-24,12),['arena','altos','cosas'],cielo=0); o=z.o
    z.r(-30,-24,30,12,'laser2'); z.r(-23,-15.2,23,6.6,'laser')
    for x in range(-20,21,8): z.r(x-.04,-15.2,x+.04,6.6,'laser2')
    for q,m in((-1,'neonc'),(1,'neonr')):
        z.r(q*17-.07,-15.2,q*17+.07,6.6,m); z.el(q*20.4,-4.3,2,2,m); z.el(q*20.4,-4.3,1.82,1.82,'laser')
        z.r(*sorted((q*23,q*22.8)),6.6,.1,m) if 0 else None
    z.el(0,-4.3,3.17,3.17,'linea'); z.el(0,-4.3,3.03,3.03,'laser'); z.el(0,-4.3,.6,.6,'neonc'); z.el(0,-4.3,.42,.42,'laser')
    for y in(-15.2,6.5): z.r(-23,y,23,y+.12,'linea')
    for x in range(-28,29,4): o('ar_muro',x,-15.6)
    for x in(-23.4,23.4): [o('ar_pilar',x,y) for y in(-12,-8,-.4,3.4)]
    # parapetos: simetricos para los dos equipos
    for q in(-1,1):
        b='ar_bajo' if q<0 else 'ar_bajo_r'
        for m,x,y in((b,15.4,-9.6),(b,15.4,1.2),('ar_pilar',11.4,-4.0),('ar_cilindro',13.6,-12.6),('ar_cilindro',9.2,-8.2),(b,7.0,-12.0),('ar_cajas',7.4,.4),('ar_rampa',12.4,4.4),('ar_cilindro',4.6,3.6),(b,18.6,-4.2) if 0 else ('ar_rampa',18.4,-13.0)): o(m,q*x,y)
    o('ar_pilar',0,-8.6); o('ar_bajo',0,-1.2); o('ar_rampa',0,-13.4); o('ar_cajas',0,4.8); o('ar_cilindro',-3.6,-5.0); o('ar_cilindro',3.6,-5.0)
    for x in(-19,-6,6,19): o('ar_foco',x,-16.6)
    q=o('ar_meta',0,-15.0) ; q['rot']=[R('ARENA ORBIT',0,3.2,.24,4.4,'#7fe3ff','neon',.62)]
    r=random.Random(4); x=-46
    while x<46: m=['bloque','oficina','torre_a','hotel','torre_b'][r.randrange(5)]; z.e(m,x+AN[m]/2,-27-r.uniform(0,5),t=[.9,.94,1.05],fondo=1); x+=AN[m]+r.uniform(.4,2)
    z.slots=[-172,0,120]; z.dens=0
ciudad(); afueras(); instituto(); parque(); playa(); arena()
if __name__=='__main__':
    for k,z in Z.items(): print(k,len(z.B),'edificios',len(z.O),'objetos',len(z.G),'suelo',sorted({b['m'] for b in z.B}-set(AN)),sorted({q['m'] for q in z.O}-set(CAJA)-{'planta'}))
