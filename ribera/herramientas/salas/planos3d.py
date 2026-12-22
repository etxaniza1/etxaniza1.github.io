"""Planos de las cinco zonas exteriores HD-2D, en metros. x al este, y al sur (el frente de un edificio es su y).
Los comparten el suelo horneado (mundo3d.py) y el juego (src/mundo-datos.js).
Z[zona]: B edificios, O objetos, G suelo pintado por orden, area paseable, extension del suelo y calles."""
import random,math
AN=dict(ladrillo=5.6,azul=6.2,piedra=5.0,verde=4.6,ocre=5.8,malva=5.2,tienda=6.0,cine=7.4,torre_a=7.0,torre_b=7.4,bloque=8.4,oficina=9.0,pisos=7.6,pisos2=6.8,hotel=8.4,banco_ed=8.4,super_=8.4,estacion=14,
 zen=7.6,c_salvia=6.4,c_ladrillo=6.3,c_malva=5.8,c_crema=7.0,c_gris=6.0,c_madera=8.0,horno=6.6,deposito=4.2,ermita=6,cobertizo=3,ala=12.4,principal=14,gimnasio=14,ciencias=18,quiosco=4.6,quiosco2=4.6,casa_te=9.4,club_p=6,invernadero=12,templete=6,
 p_blanca=5.0,p_azul=4.6,p_rosa=5.2,p_amar=4.8,k_menta=5.4,k_arena=5.4,k_coral=5.6,faro=4.4,noria=9,socorrista=2.2,viaducto=10,antena_tv=9)
DP=dict(zen=6.4,c_salvia=6.2,c_ladrillo=6.2,c_malva=6.4,c_crema=6,c_gris=6.2,c_madera=6.4,horno=6.2,deposito=4,ermita=9,cobertizo=2.4,ala=9,principal=10,gimnasio=10,ciencias=8,quiosco=5,quiosco2=5,casa_te=6.6,club_p=6.5,invernadero=6,templete=5.4,p_blanca=6,p_azul=6,p_rosa=6,p_amar=6,k_menta=5.5,k_arena=5.5,k_coral=5.5,faro=4.4,noria=3,socorrista=2,viaducto=3.4,antena_tv=1)
ALTO=dict(ladrillo=7.6,azul=10.6,piedra=8.6,verde=7.2,ocre=10.8,malva=9.2,tienda=7,cine=10.4,torre_a=24,torre_b=30,bloque=16.5,oficina=21,pisos=16.6,pisos2=13.8,hotel=18,banco_ed=9.6,super_=6.4,estacion=7,zen=7,c_salvia=6.6,c_ladrillo=6.8,c_malva=6.6,c_crema=4.2,c_gris=6.6,c_madera=4.2,horno=5.2,deposito=11,ermita=6,cobertizo=2.5,ala=7.2,principal=12,gimnasio=6,ciencias=9.6,quiosco=4.6,quiosco2=4.8,casa_te=5,club_p=6.6,invernadero=5,templete=5,p_blanca=6.6,p_azul=6.6,p_rosa=6.6,p_amar=6.6,k_menta=4.7,k_arena=4.7,k_coral=4.9,faro=11,noria=2,socorrista=3.2,viaducto=7,antena_tv=9)
CAJA=dict(farola=(.3,.26),farol=(.3,.26),banco=(1.7,.42),papelera=(.42,.36),jardinera=(1.4,.5),puesto_y=(2.6,1.1),puesto_m=(2.6,1.1),puesto_s=(2.6,1.1),bocata=(2.6,1.1),puesto_te=(2.6,1.1),zumos=(2.6,1.1),helado=(2.6,1.1),fuentecita=(3,2.7),mesa=(1.9,.9),maquina=(.95,.75),bici=(1.6,.3),valla_b=(3,.12),valla_m=(3,.12),muro_v=(3,.2),muro_i=(3,.36),panel=(1.9,.24),canasta=(.4,.3),semaforo=(.26,.24),parada=(3.2,.8),arbol=(.4,.34),moto=(1.7,.5),buzon=(.42,.36),poste=(.26,.24),hidrante=(.4,.3),contenedor=(1.5,.85),camara=(.5,.5),roca=(1.4,.8),
 tendedero=(2.6,.3),huerto=(3,1.2),pergola=None,gradas=(6,2.4),porteria=(3.6,1),marcador=(4,.4),mastil=(.4,.4),aparcabicis=(2.4,.5),porton=None,cenador=(4.4,4.4),baranda_r=(.14,3),columpio=(3.6,1.2),tobogan=(2.6,1),picnic=(1.7,.8),farolillo=(.7,.6),reloj_p=(1.5,1.4),cartel_m=(1.5,.24),
 sombra_r=(.3,.26),sombra_a=(.3,.26),sombra_m=(.3,.26),tumbona=(.8,1.7),barca=(3.2,1.2),pesquero=None,velero=None,rocas_a=(5,2),rocas_b=(3.4,1.8),bolardo=(.4,.3),baranda_c=(3,.14),baranda_l=(.14,3),tablas=(2.2,.4),red=(4.6,.2),cana=(.9,.3),castillo=(1.4,.8),cajas=(2.4,1.1),seto=(3,.5),mata=None,hortensia=None,rosal=None,juncos=None)
Z={}
class Plano:
    def __init__(s,id,area,suelo,atlas,**k): s.id=id;s.area=area;s.suelo=suelo;s.atlas=atlas;s.B=[];s.O=[];s.G=[];s.calles=[];s.cruces=[];s.trafico=[];s.slots=[];s.cables=[];s.flota=[];s.prop=k; Z[id]=s
    # --- edificios
    def e(s,m,x,y,sx=1,sy=1,t=None,puertas=(),rot=(),**k):
        q=dict(m=m,x=round(x,2),y=round(y,2),sx=round(sx,3),t=t or [1,1,1],w=round(AN[m]*sx,2),d=DP.get(m,8.0),**k)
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
    z=Plano('centro',(-79.5,79.5,-42.2,12.6),(-84,84,-54.6,13.6),['bajos','altos','cosas'],cielo=0,agua_sur=1)
    CR=z.cruces=[-62,-12,14,34,61]
    S=lambda n,c,v=0,k='cafe',dice=None,label='Entrar':dict(sign=n,neon=c,vert=v,puertas=[P(0,k,label,n,dice)])
    T=lambda n,k='tower',dice=None,label='Entrar':dict(rot=[R(n,0,3.28,1.29,None,'#ffe3ae','marq',.5)],puertas=[P(0,k,label,n,dice,.9)])
    por=dict(puertas=[P(0,'casa','Portal')])
    z.fila(-80,-65.2,0,['torre_a','torre_b'],[T('TORRE ALBA'),T('TORRE LUZ')])
    z.fila(-58.8,-42.4,0,['azul','malva','verde'],[S('ORBIT','#7fe3ff',1),S('LIBROS','#c79bff',1,'visita','Librería Éter. En el escaparate, un atlas de faros abierto por la página de Ribera.','Librería'),S('FARMACIA','#7fe0a0',0,'visita','Farmacia Nova. Un cartel recuerda el horario: de 9:00 a 21:00.','Farmacia')])
    z.fila(-24.6,-15.2,0,['piedra','verde'],[S('CAFÉ','#ffd694'),S('PENSIÓN','#ffb25c',1,'visita','Pensión Luna. Habitaciones con vistas al muelle. Hoy está completa.','Pensión')])
    q=S('CINE VELA','#ffd36b',0,'cine',None,'Cine'); q['cine']=1
    z.fila(-8.8,10.8,0,['cine','malva','tienda'],[q,S('FLORA','#ffb0c8',0,'visita','Flora prepara un ramo de hortensias y te saluda desde el mostrador.','Floristería'),S('MIKA 24/7','#8ff0ff',1,'mika',None,'Tienda')])
    z.fila(37.4,48.0,0,['ladrillo','piedra'],[S('SAKURA','#ffb0c8',1),S('BARBERO','#8fd0ff',0,'visita','Barbería Azul. Hay dos clientes esperando y suena la radio del puerto.','Barbería')])
    z.fila(48.0,57.8,0,['malva','verde'],[S('LUMEN','#ff7fd0',1,'cafe',None,'Arcade'),S('KARAOKE','#ff8a6b',0,'visita','Karaoke. Todas las salas están ocupadas y alguien desafina a pleno pulmón.','Karaoke')])
    z.fila(64.4,80,0,['torre_a','torre_b'],[T('TORRE MAR'),T('TORRE CIELO')])
    z.fila(-80,-65.2,-21.6,['pisos2','pisos'],[S('TABERNA','#ffb25c'),S('PAPELERÍA','#9fdcff',0,'visita','Cuadernos, tintas y maquetas de barcos. Reabre después de comer.','Papelería')])
    z.fila(-58.8,-37.6,-21.6,['pisos2','azul','hotel'],[S('SUSHI','#ff9d7a',1),S('VINILOS','#c79bff',1,'visita','Una caja de discos lleva escrito «Estrella del Norte». El dueño no recuerda quién la trajo.','Discos'),T('HOTEL RIBERA','visita','Hotel Ribera. El recepcionista te indica que las visitas son solo para huéspedes.','Hotel')])
    z.fila(-34.2,-15.2,-21.6,['ocre','ladrillo','pisos'],[por,S('BENTO','#ffe08a',1),S('MODA','#ffb0c8',0,'visita','La nueva temporada: chubasqueros y botas de agua. Muy de Ribera.','Tienda de ropa')])
    z.fila(-8.8,10.8,-21.6,['piedra','banco_ed','malva'],[S('RAMEN','#ffb25c',1),dict(rot=[R('BANCO DEL PUERTO',0,6.42,1.0,5.6,'#4a3f2c','grabado',.6)],puertas=[P(0,'visita','Banco','BANCO','Banco del Puerto. Las oficinas atienden por las mañanas, de lunes a viernes.',1.1)]),S('TATAMI','#8fd0ff',1)])
    z.fila(17.2,30.8,-21.6,['azul','pisos2'],[S('TEATRO','#ff9db5',1,'visita','Teatro del Puerto. Ensayan una obra sobre un barco que nunca volvió. Estreno el viernes.','Teatro'),S('BAZAR','#ffe08a',0,'visita','El bazar vende de todo: linternas, cometas y una brújula que siempre apunta al faro.','Bazar')])
    z.fila(37.4,57.8,-21.6,['pisos','ladrillo','pisos2'],[S('LAVADO','#5fe0ff',1,'visita','Lavandería automática. Las máquinas giran en silencio.','Lavandería'),S('CURRY','#ffb25c'),S('SENTO','#8ff0ff',1,'visita','Baños públicos Sento. El vapor empaña los cristales. Abren al atardecer.','Baños')])
    z.fila(64.4,80,-21.6,['super_','azul'],[dict(rot=[R('SUPER RIBERA',0,3.62,.26,5.4,'#fff6e4','limpio',.9)],puertas=[P(0,'visita','Supermercado','SUPER','Super Ribera. Fruta de temporada en la puerta. Hoy hacen inventario.')]),S('TALLER','#ff8a6b',0,'visita','Taller de motos y bicis. Una moto roja espera su turno en el elevador.','Taller')])
    z.fila(-80,-65.2,-42.6,['torre_b','pisos2'],[T('RESIDENCIA NORTE','casa',None,'Portal'),S('IMPRENTA','#ffd694',0,'visita','La imprenta tira los carteles de la fiesta del muelle. Huele a tinta.','Imprenta')])
    z.fila(-58.8,-15.2,-42.6,['oficina','torre_a','estacion','bloque'],[T('OFICINAS RIBERA','visita','Las oficinas del puerto. La portera anota tu nombre, pero hoy no hay visitas.','Oficinas'),T('CORREOS','visita','Correos. Hay una postal sin remitente en el tablón: un faro y una fecha.','Correos'),dict(rot=[R('ESTACIÓN RIBERA',0,4.93,.52,4.6,'#fff0cf','placa',.5)],puertas=[P(0,'visita','Estación','ESTACIÓN','El próximo tren de cercanías pasa en unos minutos por el viaducto.',.9)]),T('PASEO NORTE 12','casa',None,'Portal')])
    z.fila(-8.8,10.8,-42.6,['torre_b','oficina'],[T('TORRE NORTE','casa',None,'Portal'),T('CLÍNICA DEL PUERTO','visita','Clínica del Puerto. En la sala de espera, un acuario y revistas de hace años.','Clínica')])
    z.fila(17.2,30.8,-42.6,['pisos2','piedra'],[por,S('TÉ Y PAN','#ffd694')]); z.fila(37.4,57.8,-42.6,['oficina','torre_a'],[T('RADIO RIBERA','visita','La emisora comercial. Aquí nadie sabe nada de la frecuencia 71.2.','Emisora'),T('ACADEMIA','visita','Academia de idiomas y música. Se oye un piano en la segunda planta.','Academia')]); z.fila(64.4,80,-42.6,['bloque','pisos'],[T('PASEO NORTE 40','casa',None,'Portal'),por])
    # Horizonte: viaducto con trenes, calles que siguen y torres con sentido
    for x in range(-120,121,10): z.e('viaducto',x,-55.8,fondo=1)
    r=random.Random(5); x=-122; j=0
    while x<122:
        for c in CR:
            if abs(x+4.6-c)<7.5: x=c+3.4
        m=['oficina','torre_b','bloque','torre_a','pisos','hotel'][j%6]; w=AN[m]; k=r.uniform(.9,1.03); z.e(m,x+w/2,-66-(j%3)*2.4,1,round(r.uniform(1.0,1.5),2),[round(.95*k,2),round(.97*k,2),k and round(1.02*k,2)],fondo=1); x+=w+r.uniform(.1,1.2); j+=1
    x=-118; j=0
    while x<118: m=['torre_b','torre_a','oficina'][j%3]; z.e(m,x,-92-(j*7%9),1.25,round(1.3+.25*(j*5%4),2),[.9,.96,1.05],fondo=1); x+=13+(j*5%6); j+=1
    z.e('antena_tv',14,-118,1.7,1.5,fondo=1)
    z.flota=[dict(m='tren',x=-60,y=-55.1,z=6.5,v=11,l=170,p=36),]
    puertas=[(b['x']+p['dx'],b['y']) for b in z.B for p in b.get('puertas',[])]; libre=lambda x,y,m=1.5:all(abs(x-a)>m or abs(y-b)>5 for a,b in puertas)
    cerca=lambda x,m=4.2:any(abs(x-c)<m for c in CR); o=z.o
    for y,h in((3.45,1),(-17.95,1),(-12.45,2),(-38.75,1),(-33.25,2)):
        for x in range(-76,80,10):
            x+=(h==2)*5
            x=next((x+d for d in(0,1.4,-1.4,2.4,-2.4) if not cerca(x+d,3.2) and libre(x+d,y)),None)
            if x is not None: o('farola',x,y)
    for x in range(-75,80,10): o('farol',x,12.2) if not cerca(x,1) else None
    A=['verde','oscuro','cerezo','olivo','otono']
    def ar(x,y,i,h=4.6):
        if y>5: return z.arbol(x,y,A[i%5],h)
        # entre edificio y edificio, para no tapar puertas ni rotulos
        juntas=[b['x']+k*b['w']/2 for b in z.B if not b.get('fondo') and 0<y-b['y']<5 for k in(-1,1)]; c=sorted((abs(q-x),q) for q in juntas if libre(q,y) and not cerca(q,3.4) and not any(o_['m']=='arbol' and abs(o_['x']-q)<3 and abs(o_['y']-y)<1 for o_ in z.O))
        if c and c[0][0]<5: return z.arbol(c[0][1],y,A[i%5],h)
    for j,x in enumerate(range(-71,80,10)):
        if not cerca(x): ar(x,3.2,j if j%3 else 2,4.2); ar(x+1,-18.2,j+1,4.4); ar(x,-39,j+3,4.6)
    for j,x in enumerate(range(-78,80,7)): ar(x+(j*31%3),12.3,j*2,4.0) if j%4==1 else o('jardinera',x,12.2) if j%2==0 else z.planta('hortensia',x,12.3,1.0)
    for m,x in(('puesto_y',-38.9),('puesto_m',-35.4),('puesto_s',-31.9)): o(m,x,-6.4,{'y':'Yuzu','m':'Momo','s':'Soba'}[m[-1]],'stand')
    for x,y in((-39.5,-3.6),(-35.6,-4.0),(-31.6,-3.5)): o('mesa',x,y)
    o('canasta',-27.6,-6.6,'Lanzar','hoop'); z.arbol(-41.3,-2.0,'cerezo',5); z.arbol(-41.2,-8.8,'otono',5.2); z.arbol(-25.6,-9.6,'cerezo',5); z.setos(-41,-32,-10.2,.8)
    o('fuentecita',24,-3.2,'Fuente','fuente'); [z.arbol(x,y,A[i],5.0) for i,(x,y) in enumerate(((18.2,-1.2),(29.8,-1.4),(18.6,-6.6),(29.4,-6.8)))]; [o('banco',x,y,'Sentarse','bench') for x,y in((20.6,-1.0),(27.4,-1.0),(21,-6.0),(27,-6.0))]; z.setos(17.6,23,-.1,.8); z.setos(25,30.4,-.1,.8); z.setos(17.6,23,-10.4,.9); z.setos(25,30.4,-10.4,.9); [z.planta(a,x,y) for a,x,y in(('rosal',19.6,-7.6),('hortensia',28.4,-7.8),('rosal',20.2,-2.6),('hortensia',28.0,-2.8),('hortensia',19.2,-8.6),('rosal',26.6,-9.0))]
    q=o('panel',-78.3,1.6,'Camino al parque','panel',to='parque'); q['rot']=[R('PARQUE',0,1.42,.12,1.6,'#fff0cf','placa',.52),R('> > >',0,1.0,.12,1.6,'#ffc857','placa',.4)]; q=o('panel',78.4,1.6,'Paseo a la playa','panel',to='playa'); q['rot']=[R('PLAYA',0,1.42,.12,1.6,'#fff0cf','placa',.52),R('> > >',0,1.0,.12,1.6,'#ffc857','placa',.4)]
    o('banco',36.0,12.4,'Pescar','rod')
    for x in(-54.6,-29,-8.2,4.3,42.6,54.8,65): o('banco',x,2.9,'Sentarse','bench')
    for x in(-46,-18,4,24.0,51,70): o('banco',x,11.8,'Sentarse','bench')
    for x in(-50.2,-23.2,5.9,-6.6,38.8,53.4): o('papelera',x,3.1)
    for x,y in((-53.6,.5),(4.2,.5),(43.2,.5),(-20.8,-21.1),(39.0,-21.1),(-66.2,-42.1)): o('maquina',x,y,'Bebida','vending')
    for x in(-57,-18.6,9.6,52.6): o('jardinera',x,.55)
    o('parada',20.5,3.2); o('parada',-36.0,-18.2); o('parada',21.4,-39)
    for x,y in((-19.9,.7),(56.9,.7),(10.2,-20.9),(-33.6,-20.9),(-29.4,-41.9)): o('bici',x,y)
    for x,y in((77.6,-18.4),(76.2,-18.4),(-47.6,3.1),(27.8,-39.2)): o('moto',x,y)
    for x,y in((-65.0,-20.4),(11.2,-41.4),(-9.4,-41.4)): o('contenedor',x,y)
    for x,y in((-41,3.4),(9.9,-38.9),(31.5,-12.4)): o('hidrante',x,y)
    o('buzon',-49.4,-39)
    for c in CR: o('semaforo',c-3.3,3.45); o('semaforo',c+3.3,-17.95)
    # suelo
    for c in CR: z.r(c-1.96,-60,c-1.8,3.8,'bordillo'); z.r(c+1.8,-60,c+1.96,3.8,'bordillo')
    z.G.insert(0,('r',-84,-54.6,84,13.6,'acera')); 
    for a,b in((3.8,8.4),(-17.6,-12.8),(-38.4,-33.6)): z.calle(a,b,cr=CR)
    for c in CR: z.r(c-1.8,-54.6,c+1.8,3.9,'asfalto')
    for a,b in z.calles: 
        for c in CR: z.r(c-1.8,a,c+1.8,b,'asfalto'); z.paso_h(c-3.9,a,b); z.paso_h(c+2.3,a,b)
    for c in CR: z.paso_v(c,1.5,3.5,3.0); z.paso_v(c,-20.4,-18.2,3.0); z.paso_v(c,-41.4,-39.2,3.0)
    z.r(-42.2,-10.6,-24.8,.2,'adoquin'); z.r(-30.2,-7.2,-25.0,-1.2,'pista')
    for q in((-30.0,-7.0,-25.2,-6.93),(-30.0,-1.4,-25.2,-1.33),(-30.0,-7,-29.93,-1.4),(-25.27,-7,-25.2,-1.4),(-28.6,-4.6,-26.6,-4.53),(-28.6,-7,-28.53,-4.6),(-26.67,-7,-26.6,-4.6)): z.r(*q,'linea')
    z.r(17.2,-10.8,30.8,0,'cesped'); z.r(17.2,-5.6,30.8,-4.2,'camino'); z.r(23.2,-10.8,24.8,0,'camino'); z.el(24,-4.4,2.6,2.4,'camino'); z.r(-84,12.9,84,13.6,'muelle')
    z.trafico=[dict(c=0,n=4),dict(c=1,n=3),dict(c=2,n=2)]; z.slots=[44,90,400,-470,-800,-1260,-1620]; z.guirnaldas=[[-41,-25.5,-7.6,4.5],[-41,-25.5,-5,4.5],[-41,-25.5,-2.2,4.5]]; z.relleno=(-40,-12.0,-34,-10.8); z.dens=0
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
    raya(c-8.6,c+8.6,-7.9,.3); raya(c-2.2,c+2.2,-7.9,-4.6); z.el(c,-3.8,1.7,1.5,'linea'); z.el(c,-3.8,1.6,1.4,'pista'); z.r(c-8.6,-3.85,c+8.6,-3.76,'linea')
    c=39; z.r(c-13,-15.4,c+13,2.4,'tartan'); [z.r(c-12.2+.0,yy,c+12.2,yy+.07,'linea') for yy in(-14.6,-13.8,1.0,1.7)]; z.r(c-11,-13.2,c+11,.7,'futbol'); raya(c-10.6,c+10.6,-12.8,.3); raya(c-4,c+4,-12.8,-8.6); raya(c-2.2,c+2.2,-12.8,-11); z.el(c,.3,3,2.4,'linea'); z.el(c,.3,2.9,2.3,'futbol'); z.r(c-10.6,.3,c+10.6,.7,'futbol'); z.r(c-13,.7,c+13,2.4,'tartan'); z.r(c-12.2,1.0,c+12.2,1.07,'linea'); z.r(c-12.2,1.7,c+12.2,1.77,'linea')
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
    o('canasta',-36.6,-7.9,'Lanzar','hoop'); o('porteria',39,-12.2,'Penalti','goal'); o('gradas',32,-15.8,'Gradas','bench'); o('gradas',46,-15.8,'Gradas','bench'); o('marcador',39,-16.4)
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
    for x in(-49,-37,-25,-13,-1,11,23,49,61): o('banco',x,3.0,'Sentarse','bench'); 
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
ciudad(); afueras(); instituto(); parque(); playa()
if __name__=='__main__':
    for k,z in Z.items(): print(k,len(z.B),'edificios',len(z.O),'objetos',len(z.G),'suelo',sorted({b['m'] for b in z.B}-set(AN)),sorted({q['m'] for q in z.O}-set(CAJA)-{'planta'}))
