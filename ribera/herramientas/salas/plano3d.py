"""Plano de la ciudad HD-2D en metros. x al este, y al sur. Compartido por el suelo horneado y el juego."""
import random
X=80; SUR=9.4; NORTE=-39.0
CRUCES=[-62,-12,14,34,61]; AC=6.0
CALLES_EO=[(2.3,7.0),(-17.0,-12.2),(-36.6,-31.8)]   # calzadas este-oeste
AN=dict(ladrillo=5.6,azul=6.2,piedra=5.0,verde=4.6,ocre=5.8,malva=5.2,tienda=6.0,cine=7.4,torre_a=7.0,torre_b=7.4,bloque=8.4,oficina=9.0,pisos=7.6,pisos2=6.8)
FONDO=8.0
B=[]
def fila(x0,x1,y,mods,signs=(),seed=0,seg=0):
    """Coloca modelos juntos entre x0 y x1; reparte el hueco sobrante."""
    w=sum(AN[m] for m in mods); assert w*.9<=x1-x0+.01,(x0,x1,w,mods); g=(x1-x0-w)/len(mods); r=random.Random(seed+int(x0*3)); x=x0
    for j,m in enumerate(mods):
        s=signs[j] if j<len(signs) else None; e=dict(m=m,x=round(x+(AN[m]+g)/2,2),y=y,sx=round((AN[m]+g)/AN[m],3),t=[round((k:=r.uniform(.9,1.06))*q,2) for q in(1,r.uniform(.96,1.0),r.uniform(.92,1.0))])
        if s: e.update(zip(('sign','kind','label','neon','vert'),s))
        B.append(e); x+=AN[m]+g
T=lambda n:(n,'tower','Entrar','#ffe3ae',0); C=lambda n,c,v=0:(n,'cafe','Entrar',c,v)
# Primera linea, Gran Via
fila(-80,-65.2,0,['torre_a','torre_b'],[T('TORRE ALBA'),T('TORRE LUZ')])
fila(-58.8,-42.4,0,['azul','malva','verde'],[C('ORBIT','#7fe3ff',1),C('ÉTER','#c79bff',1),C('NOVA','#ff8fb8')])
fila(-24.6,-15.2,0,['piedra','verde'],[C('CAFÉ','#ffd694'),('PENSIÓN','casa','Portal','#ffb25c',1)])
fila(-8.8,10.8,0,['cine','malva','tienda'],[('CINE VELA','cine','Cine','#ffd36b',0),C('FLORA','#ffb0c8'),('MIKA 24/7','mika','Tienda','#8ff0ff',1)])
fila(37.4,48.0,0,['ladrillo','piedra'],[C('SAKURA','#ffb0c8',1),C('AZUL','#8fd0ff')])
fila(48.0,57.8,0,['malva','verde'],[C('LUMEN','#ff7fd0',1),C('KARAOKE','#ff8a6b')])
fila(64.4,80,0,['torre_a','torre_b'],[T('TORRE MAR'),T('TORRE CIELO')])
# Segunda linea, calle del Mercado
fila(-80,-65.2,-19,['pisos2','pisos'],[C('TABERNA','#ffb25c')])
fila(-58.8,-37.6,-19,['pisos2','azul','bloque'],[C('SUSHI','#ff9d7a',1),C('VINILOS','#c79bff',1),None])
fila(-34.2,-15.2,-19,['ocre','ladrillo','pisos'],[None,C('BENTO','#ffe08a',1),C('MODA','#ffb0c8')])
fila(-8.8,10.8,-19,['piedra','bloque','malva'],[C('RAMEN','#ffb25c',1),None,C('TATAMI','#8fd0ff',1)])
fila(17.2,30.8,-19,['azul','pisos2'],[('CLUB','club','Club','#ff9db5',1),C('BAZAR','#ffe08a')])
fila(37.4,57.8,-19,['pisos','ladrillo','pisos2'],[C('NEÓN','#5fe0ff',1),C('CURRY','#ffb25c'),C('SENTO','#8ff0ff',1)])
fila(64.4,80,-19,['bloque','azul'],[None,C('TALLER','#ff8a6b')])
# Tercera linea: torres
fila(-80,-65.2,-38.6,['torre_b','pisos2']); fila(-58.8,-15.2,-38.6,['oficina','torre_a','bloque','pisos','oficina']); fila(-8.8,10.8,-38.6,['torre_b','oficina']); fila(17.2,30.8,-38.6,['pisos2','piedra']); fila(37.4,57.8,-38.6,['oficina','torre_a']); fila(64.4,80,-38.6,['torre_b','pisos'])
# Fondo: solo paisaje, mas alto
for j,x in enumerate(range(-84,90,11)): B.append(dict(m=['torre_b','oficina','torre_a','bloque'][j%4],x=x+(j*37%5)-2,y=-56-(j*53%9),sx=1.15,sy=1.25+.16*(j*29%6),t=[.92,.95,1.02],fondo=1))
O=[]
def o(m,x,y,label=None,k=None,**e): O.append(dict(m=m,x=round(x,2),y=round(y,2),**({'label':label} if label else {}),**({'k':k} if k else {}),**e))
CAJA=dict(farola=(.3,.26),farol=(.3,.26),banco=(1.7,.42),papelera=(.42,.36),jardinera=(1.4,.5),puesto_y=(2.6,1.1),puesto_m=(2.6,1.1),puesto_s=(2.6,1.1),fuentecita=(3,2.7),mesa=(1.9,.9),maquina=(.95,.75),bici=(1.6,.3),valla=(3,.12),panel_p=(1.9,.24),panel_b=(1.9,.24),canasta=(.4,.3),semaforo=(.26,.24),parada=(3.2,.8),arbol=(.4,.34))
cerca=lambda x,m=4.2:any(abs(x-c)<m for c in CRUCES)
for y,h in((1.95,1),(-17.35,1),(-11.85,2),(-37.0,1),(-31.45,2)):
    for x in range(-76,80,10):
        x+=(h==2)*5
        if not cerca(x,3.4): o('farola',x,y)
for x in range(-75,80,10): o('farol',x,8.9) if not cerca(x,1) else None
A=['verde','oscuro','cerezo','olivo','otono']
def arbol(x,y,i,h=4.6): o('arbol',x,y,a=A[i%5],h=h)
for j,x in enumerate(range(-71,80,10)):
    if not cerca(x): arbol(x,1.75,j if j%3 else 2,4.2); arbol(x+1,-17.5,j+1,4.4)
    arbol(x,-37.1,j+3,4.6) if not cerca(x) else None
for j,x in enumerate(range(-78,80,7)): arbol(x+(j*31%3),9.15,j*2,4.3) if j%2 else o('jardinera',x,8.95)
# Plaza del mercado (-42,-25)
for m,x in(('puesto_y',-38.9),('puesto_m',-35.4),('puesto_s',-31.9)): o(m,x,-6.4,{'y':'Yuzu','m':'Momo','s':'Soba'}[m[-1]],'stand')
for x,y in((-39.5,-3.6),(-35.6,-4.0),(-31.6,-3.5)): o('mesa',x,y)
o('canasta',-27.6,-6.6,'Lanzar','hoop'); arbol(-41.3,-2.0,2,5); arbol(-41.2,-8.2,4,5.2); arbol(-25.6,-9.4,2,5)
# Jardin (17,31)
o('fuentecita',24,-3.2,'Fuente','fuente'); [arbol(x,y,i,5.0) for i,(x,y) in enumerate(((18.2,-1.2),(29.8,-1.4),(18.6,-6.6),(29.4,-6.8),(23.8,-8.8)))]; [o('banco',x,y,'Sentarse','bench') for x,y in((20.6,-1.0),(27.4,-1.0),(21,-6.0),(27,-6.0))]; [o('jardinera',x,-.2) for x in(18.8,21.4,26.6,29.2)]
# Paseo del muelle
o('panel_p',-78,1.0,'Camino al parque','panel',to='parque'); o('panel_b',78.4,1.0,'Paseo a la playa','panel',to='playa')
o('banco',36.0,8.6,'Pescar','rod')
for x in(-55,-29,-4,6,43,54): o('banco',x,1.5,'Sentarse','bench')
for x in(-46,-18,24.0,51,70): o('banco',x,8.7,'Sentarse','bench')
for x in(-48,-21,7,-3.8,41,56): o('papelera',x-2.2,1.7)
for x,y in((-53.6,.5),(3.4,.5),(46,.5),(-20.0,-18.5),(39.6,-18.5)): o('maquina',x,y,'Bebida','vending')
for x in(-57,-18.6,9.6,52.6): o('jardinera',x,.55)
o('parada',20.5,1.6); o('parada',-44,-17.4)
for x,y in((-16.8,1.6),(56.6,1.6),(8.8,-17.9),(-32.8,-17.9)): o('bici',x,y)
for c in CRUCES: o('semaforo',c-3.3,1.95); o('semaforo',c+3.3,-17.25)
