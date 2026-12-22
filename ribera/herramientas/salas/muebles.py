"""Catalogo de muebles en metros reales. Cada funcion coloca una pieza en la sala."""
import random
W1='#a9744a';W2='#7d5136';W3='#d3a873';WH='#efe7da';INK='#2c2a3a';BR=('#d9b25c','metal');ST=('#aeb6bd','metal');LEAF=['#3f7d4e','#57995a','#2f6547']
BOOKS=['#c8504a','#3d6fa3','#e0ac4e','#4d8a6c','#7a5390','#e6dcc6','#2f4660','#d07a44']
wood=lambda c=W1:(c,'wood')
fab=lambda c:(c,'fabric')
def books(i,x0,x1,y,z,h=.24,d=.17,seed=1,fill=.9):
    r=random.Random(seed);x=x0
    while x<x1-.03:
        if r.random()>fill: x+=.09; continue
        w=r.uniform(.025,.055);hh=h*r.uniform(.72,1); i.box(x+w/2,y,z,w,d,hh,r.choice(BOOKS),.003); x+=w+.003
def leaves(i,x,y,z,r=.22,n=9,seed=1):
    q=random.Random(seed)
    for j in range(n): i.ball(x+q.uniform(-r,r)*.8,y+q.uniform(-r,r)*.6,z+q.uniform(0,r*1.5),r*q.uniform(.42,.62),q.choice(LEAF),1,1,.8,2,.35)
def plant(s,x,y,h=1.1,pot='#c8785a',seed=1):
    i=s.item('plant',.38,.34,x,y); i.cyl(0,0,0,.12,.3,pot,.17); i.cyl(0,0,.28,.15,.02,'#4a3428'); i.cyl(0,0,.3,.018,h-.62,W2); leaves(i,0,0,h-.52,.24,13,seed); return i
def palm(s,x,y,seed=2):
    import math
    i=s.item('plant',.42,.38,x,y); i.cyl(0,0,0,.14,.34,('#e8e0d2','gloss'),.18); r=random.Random(seed)
    for j in range(9):
        a=j*40+r.uniform(-9,9); q=math.radians(a); l=r.uniform(.5,.85)
        for t in range(5): i.box(math.cos(q)*(.04+.075*t),math.sin(q)*(.04+.06*t),.34+l*(t+1)/5-.012*t*t,.09,.035,.2,LEAF[j%3],.01,rz=-a)
    return i
def pots(i,x,y,z,seed=1): i.cyl(x,y,z,.045,.09,'#d98a63',.06); leaves(i,x,y,z+.12,.085,6,seed)
def lamp_floor(s,x,y,col='#ffd08a'):
    i=s.item('lampfloor',.34,.3,x,y); i.cyl(0,0,0,.14,.03,INK); i.cyl(0,0,.03,.014,1.35,BR); i.cyl(0,0,1.34,.2,.27,(col,'emit',None,2.2),.13); i.light(0,.1,1.3,22,col); return i
def lamp_table(i,x,y,z,col='#ffd08a',p=9): i.cyl(x,y,z,.05,.02,W2); i.cyl(x,y,z+.02,.03,.13,'#6d8f98',.015); i.cyl(x,y,z+.14,.095,.14,(col,'emit',None,2.4),.06); i.light(x,y+.12,z+.22,p,col)
def pendant(s,x,y,z=1.85,col='#ffd28c',shade='#c65f4c',p=26,r=.2):
    i=s.deco(.1,.1,x,y+.05); i.cyl(0,0,z,.008,s.H-z,INK); i.cyl(0,0,z,r,.17,shade,.05); i.ball(0,0,z+.0,.055,(col,'emit',None,6)); i.light(0,0,z-.12,p,col)
def rug(s,x,y,w,d,c1,c2,round_=False):
    i=s.deco(w,d,x,y)
    if round_: i.cyl(0,0,.004,w/2,.012,fab(c1),n=48); i.cyl(0,0,.012,w/2-.1,.008,fab(c2),n=48); i.cyl(0,0,.017,w/2-.17,.006,fab(c1),n=48)
    else:
        i.box(0,0,.004,w,d,.012,fab(c1),.004); i.box(0,0,.01,w-.18,d-.18,.01,fab(c2),.004); i.box(0,0,.014,w-.3,d-.3,.009,fab(c1),.004)
        for j in range(int(w/.09)):
            for q in(-1,1): i.box(-w/2+.05+j*.09,q*(d/2+.02),.003,.025,.05,.008,WH,0)
def frame(s,x,z,w,h,bg,fg='#e8c170',kind=0,fr=W2):
    i=s.on_wall(x); i.box(0,.015,z,w,.03,h,wood(fr),.006); i.box(0,.034,z+.04,w-.08,.01,h-.08,bg,0)
    if kind==0: i.cyl(-w*.15,.045,z+h*.5,h*.16,.006,fg,ax='y'); i.box(0,.042,z+.045,w-.09,.01,h*.3,'#4b6f86',0)
    if kind==1:
        for j in range(3): i.box(-w*.24+j*w*.24,.042,z+.05,w*.16,.01,h*(.3+.17*((j*2)%3)),[fg,'#c8635a','#4c8a8a'][j],0)
    if kind==2: i.ball(0,.04,z+h*.5,min(w,h)*.24,fg,1,.05,1.2)
    if kind==3:
        for j in range(4): i.box(0,.042,z+h*.2+j*h*.16,w*.6,.01,h*.05,fg,0)
def shelf_wall(s,x,z,w,stuff='books',seed=3):
    i=s.on_wall(x); i.box(0,.11,z,w,.22,.03,wood(W1)); 
    for q in(-1,1): i.box(q*w*.36,.06,z-.1,.03,.1,.1,wood(W2))
    if stuff=='books': books(i,-w/2+.04,w*.12,.11,z+.03,.22,.15,seed); pots(i,w*.33,.11,z+.03,seed)
    if stuff=='jars':
        for j in range(int(w/.15)): i.cyl(-w/2+.1+j*.15,.11,z+.03,.05,.12+.04*(j%3),([ '#d98f52','#8fb07a','#e9ddc2','#b85b4d'][j%4],'gloss')); 
    if stuff=='plants':
        for j in range(int(w/.26)): pots(i,-w/2+.14+j*.26,.11,z+.03,seed+j)
    if stuff=='cups':
        for j in range(int(w/.13)): i.cyl(-w/2+.09+j*.13,.11,z+.03,.042,.08,(['#e9ddc2','#5a93a0','#d3705c'][j%3],'gloss'))
def clock(s,x,z=2.0): i=s.on_wall(x); i.cyl(0,.05,z,.17,.04,INK,ax='y'); i.cyl(0,.062,z,.145,.03,WH,ax='y'); i.box(0,.068,z,.015,.012,.1,INK,0); i.box(.035,.068,z-.007,.07,.012,.015,INK,0)
# --- Asientos y mesas
def couch(s,x,y,rot=0,w=1.9,c='#3f8583',cs='#e8b45d',label='Sentarse',k='couch',**kw):
    i=s.item(k,w,.86,x,y,rot,label,**kw); q=(w-.36)/max(1,round((w-.36)/.72)); n=max(1,round((w-.36)/.72))
    for a in(-1,1):
        for b in(-1,1): i.cyl(a*(w/2-.1),b*.33,0,.03,.1,W2)
    i.soft(0,0,.1,w-.06,.8,.2,fab(c),.05); i.soft(0,-.31,.2,w-.1,.24,.6,fab(c),.08)
    for a in(-1,1): i.soft(a*(w/2-.1),0,.12,.2,.84,.46,fab(c),.08)
    for j in range(n): u=-(w-.36)/2+q*(j+.5); i.soft(u,.06,.28,q-.02,.6,.16,fab(c),.06); i.soft(u,-.2,.42,q-.03,.17,.4,fab(c),.07,rx=.14)
    if cs: i.soft(-(w/2-.36),-.03,.44,.36,.13,.32,fab(cs),.06,rz=12,rx=.25); i.soft(w/2-.36,-.03,.44,.34,.13,.3,fab(WH),.06,rz=-10,rx=.25)
    return i
def armchair(s,x,y,rot=0,c='#c9694f'): return couch(s,x,y,rot,.92,c,None,'Sentarse','armchair')
def chair(s,x,y,rot=0,c=W1,seat='#d98f5a',label='Sentarse'):
    i=s.item('chair',.42,.44,x,y,rot,label)
    for a in(-1,1):
        for b in(-1,1): i.box(a*.18,b*.18,0,.035,.035,.43,wood(c))
        i.box(a*.18,-.19,.43,.035,.035,.42,wood(c))
    i.box(0,0,.42,.42,.42,.035,wood(c)); i.soft(0,.01,.45,.38,.37,.035,fab(seat),.015); i.box(0,-.19,.68,.36,.025,.17,wood(c)); return i
def stool(s,x,y,h=.62,c='#c75f4e',label=None):
    i=s.item('chair' if label else 'stool',.34,.34,x,y,0,label); i.cyl(0,0,0,.15,.02,INK); i.cyl(0,0,.02,.022,h-.06,ST); i.cyl(0,0,h-.05,.17,.07,fab(c),b=.02); return i
def table(s,x,y,w=1.3,d=.8,c=W1,label='Comer',food=True,rot=0,k='table'):
    i=s.item(k,w,d,x,y,rot,label)
    for a in(-1,1):
        for b in(-1,1): i.box(a*(w/2-.07),b*(d/2-.07),0,.06,.06,.7,wood(c))
    i.box(0,0,.62,w-.12,d-.12,.08,wood(c)); i.box(0,0,.7,w,d,.04,wood(c),.015)
    if food:
        for q in(-1,1): i.cyl(q*w*.27,.06,.74,.11,.015,('#f4efe4','gloss')); i.cyl(q*w*.27,.06,.752,.06,.02,'#d79a55'); i.cyl(q*w*.27+.17,-.1,.74,.035,.09,('#5f9ba5','gloss'))
        pots(i,0,-.08,.74,4)
    return i
def round_table(s,x,y,r=.4,c=W1,label='Merendar',cup=True,h=.74):
    i=s.item('table',2*r,2*r*.9,x,y,0,label); i.cyl(0,0,0,r*.55,.03,INK); i.cyl(0,0,.03,.035,h-.06,INK); i.cyl(0,0,h-.04,r,.04,wood(c),n=32)
    if cup: i.cyl(-.13,.06,h,.075,.01,WH); i.cyl(-.13,.06,h+.01,.04,.06,('#d7705a','gloss')); i.cyl(.15,-.03,h,.09,.012,WH); i.soft(.15,-.03,h+.01,.11,.07,.05,'#d8a05a',.02)
    return i
def coffee(s,x,y,w=1.0,d=.55,c=W2,label='Merendar'):
    i=s.item('coffee',w,d,x,y,0,label)
    for a in(-1,1):
        for b in(-1,1): i.box(a*(w/2-.06),b*(d/2-.06),0,.05,.05,.34,wood(c))
    i.box(0,0,.34,w,d,.045,wood(c),.015); i.box(0,0,.12,w-.1,d-.1,.025,wood(c)); i.box(-.2,.02,.385,.26,.19,.03,'#c8504a'); i.box(-.19,0,.415,.22,.17,.025,'#3d6fa3',rz=14); i.cyl(.22,.05,.385,.045,.08,('#efe7da','gloss')); return i
def desk(s,x,y,w=.7,d=.5,label='Estudiar',seed=0,c='#d9b27c'):
    i=s.item('desk',w,d,x,y,0,label)
    for a in(-1,1):
        i.box(a*(w/2-.04),0,0,.03,d-.08,.03,ST); 
        for b in(-1,1): i.box(a*(w/2-.04),b*(d/2-.06),0,.028,.028,.7,ST)
    i.box(0,0,.52,w-.08,d-.08,.03,ST); i.box(0,0,.7,w,d,.035,wood(c),.012); r=random.Random(seed); j=r.randrange(4)
    if j<3: i.box(-.1,.02,.735,.24,.17,.012,WH,rz=r.uniform(-12,12)); i.box(.16,-.03,.735,.13,.18,.03,r.choice(BOOKS),rz=r.uniform(-10,10))
    if j==1: i.box(.05,.14,.737,.14,.012,.012,'#e0ac4e',rz=20)
    return i
def school_set(s,xs,ys,step=.52,seed=0,seat='#4f7f94'):
    for a,x in enumerate(xs):
        for b,y in enumerate(ys): desk(s,x,y,seed=seed+a*7+b*3); chair(s,x,y+step,180,'#b98852',seat)
def bench(s,x,y,w=1.5,rot=0,c=W1,label='Sentarse'):
    i=s.item('bench',w,.42,x,y,rot,label)
    for a in(-1,1): i.box(a*(w/2-.18),0,0,.06,.36,.4,INK)
    for j in range(3): i.box(0,-.14+j*.14,.4,w,.12,.045,wood(c),.012)
    return i
def seat_row(s,x,y,n=4,c='#a53c4c'):
    w=n*.62+.1; i=s.item('couch',w,.62,x,y,180,'Sentarse',style='cinema',seats=n)
    for j in range(n):
        u=-w/2+.05+.62*(j+.5); i.soft(u,.06,.24,.5,.48,.2,fab(c),.06); i.soft(u,-.22,.3,.5,.16,.72,fab(c),.07); i.box(u,.02,0,.4,.4,.24,INK)
    for j in range(n+1): i.box(-w/2+.05+.62*j,.02,.0,.08,.52,.58,'#3b2433',.02)
    return i
# --- Dormitorio
def bed(s,k,x,y,c='#4a7fae',c2='#eee6d6',w=1.05,label='Cama',pil=1,frame_=W1,rot=0):
    i=s.item(k,w,2.05,x,y,rot,label); i.box(0,-.99,0,w,.07,.95,wood(frame_),.02); i.box(0,.98,0,w,.06,.42,wood(frame_),.02); i.box(0,0,.1,w,1.95,.2,wood(frame_),.02)
    i.soft(0,0,.28,w-.05,1.9,.2,fab(WH),.05); i.soft(0,.25,.35,w+.03,1.42,.17,fab(c),.06); i.soft(0,-.4,.4,w+.03,.26,.14,fab(c2),.05)
    for j in range(pil): i.soft((j-(pil-1)/2)*.62,-.73,.46,.54,.36,.14,fab('#fbf6ea'),.06)
    i.box(0,.55,.515,w+.035,.16,.012,fab(c2),.004); return i
def nightstand(s,x,y,c=W1):
    i=s.item('nightstand',.42,.38,x,y); i.box(0,0,.05,.42,.38,.48,wood(c),.015)
    for z in(.1,.31): i.box(0,.19,z,.36,.02,.18,wood(W3)); i.ball(0,.21,z+.09,.018,BR)
    lamp_table(i,-.06,-.03,.53); i.box(.12,.07,.53,.13,.1,.03,'#c8504a',rz=12); return i
def closet(s,x,y,w=1.3,h=2.05,c=W1,label='Armario',rot=0):
    i=s.item('closet',w,.58,x,y,rot,label); i.box(0,-.01,.04,w,.55,h-.04,wood(c),.015); i.box(0,0,h-.02,w+.06,.6,.06,wood(W2)); n=max(2,round(w/.6))
    for j in range(n):
        u=-w/2+w/n*(j+.5); i.box(u,.27,.1,w/n-.03,.025,h-.2,wood(W3)); i.box(u,.285,.2,w/n-.16,.015,h*.38,wood(c)); i.box(u,.285,h*.55,w/n-.16,.015,h*.33,wood(c)); i.cyl(u+(.5-j%2)*(w/n-.12)*(1),.31,h*.48,.014,.12,BR)
    return i
def dresser(s,x,y,w=1.1,label=None,k='cabinet',mirror=False,c=W1):
    i=s.item(k,w,.44,x,y,0,label); i.box(0,0,.08,w,.44,.72,wood(c),.015); i.box(0,0,.8,w+.04,.46,.035,wood(W2))
    for z in(.13,.36,.58):
        for q in(-1,1): i.box(q*w/4,.22,z,w/2-.05,.02,.19,wood(W3)); i.ball(q*w/4,.24,z+.1,.017,BR)
    if mirror: i.cyl(0,-.17,1.32,.34,.03,wood(W2),ax='y',n=32); i.cyl(0,-.15,1.32,.3,.03,('#b9d6e2','gloss'),ax='y',n=32); i.cyl(.3,0,.835,.035,.13,('#d7705a','gloss')); i.cyl(.4,.04,.835,.03,.09,('#8fb7c4','gloss')); lamp_table(i,-w*.36,0,.835)
    else: lamp_table(i,-w*.3,-.03,.835); i.box(w*.18,-.08,.835,.2,.03,.26,wood(W2)); i.box(w*.18,-.06,.865,.15,.02,.2,'#8ab0b8',0); pots(i,w*.36,.04,.835,6)
    return i
def bookcase(s,x,y,w=1.0,h=1.95,label='Leer',seed=1,c=W1,d=.32,rot=0,**kw):
    i=s.item('books',w,d,x,y,rot,label,**kw); i.box(0,-d/2+.012,0,w,.02,h,wood(W2))
    for q in(-1,1): i.box(q*(w/2-.017),0,0,.034,d,h,wood(c))
    n=round(h/.38)
    for j in range(n+1): i.box(0,0,min(j*(h-.05)/n+.02,h-.035),w-.03,d,.034,wood(c))
    for j in range(n):
        z=j*(h-.05)/n+.055; r=random.Random(seed*9+j)
        if r.random()<.75: books(i,-w/2+.05,w/2-.05,.02,z,.27,.19,seed*13+j,.93)
        else: books(i,-w/2+.05,0,.02,z,.25,.19,seed*13+j,1); pots(i,w*.2,.04,z,seed+j); i.box(w*.38,.02,z,.1,.12,.14,'#8ab0b8')
    return i
def workdesk(s,x,y,k='pc',label='Ordenador',w=1.35,c=W3,screen='#69c7cf',kind='pc'):
    i=s.item(k,w,.62,x,y,0,label); i.box(0,0,.71,w,.62,.04,wood(c),.012); i.box(w/2-.22,0,0,.38,.56,.71,wood(c))
    for z in(.06,.28,.5): i.box(w/2-.22,.285,z,.33,.02,.18,wood(W1)); i.box(w/2-.22,.3,z+.09,.1,.02,.015,BR)
    for b in(-1,1): i.box(-w/2+.05,b*.25,0,.05,.05,.71,wood(c))
    if kind=='pc':
        i.box(-.12,-.18,.75,.22,.14,.02,INK); i.box(-.12,-.2,.77,.04,.03,.12,INK); i.box(-.12,-.18,.86,.62,.03,.36,INK,.01); i.box(-.12,-.163,.88,.58,.01,.32,(screen,'emit',None,1.3),0); i.box(-.24,-.156,.98,.2,.006,.14,('#fff2cf','emit',None,1),0); i.box(-.02,-.156,.93,.16,.006,.03,('#e8705a','emit',None,1.2),0)
        i.box(-.14,.1,.75,.42,.13,.02,'#e5e0d6'); i.box(.2,.12,.75,.06,.09,.025,'#e5e0d6'); i.cyl(-.55,.05,.75,.04,.09,('#d7705a','gloss')); lamp_table(i,w/2-.16,-.12,.75)
    if kind=='art':
        i.box(-.15,.05,.75,.5,.34,.015,'#fbf6ea',rz=-6); i.box(-.2,.03,.766,.18,.12,.004,'#7fb7c8',rz=-6); i.box(-.02,.1,.766,.12,.09,.004,'#e58a6b',rz=8)
        for j,q in enumerate(['#c8504a','#e0ac4e','#4d8a6c','#3d6fa3']): i.cyl(-.55+.07*j,-.2,.75,.026,.07,(q,'gloss')); 
        i.cyl(.3,-.15,.75,.045,.11,'#d7705a')
        for j in range(5): i.box(.27+.015*j,-.15,.8,.012,.012,.2,BOOKS[j],0)
        lamp_table(i,w/2-.14,-.12,.75)
    if kind=='write': i.box(-.1,.04,.75,.3,.21,.015,'#fbf6ea',rz=5); i.box(.14,.05,.75,.02,.17,.015,INK,rz=25); books(i,-.55,-.28,-.17,.75,.23,.16,4,1); lamp_table(i,w/2-.16,-.12,.75)
    return i
def guitar(s,x,y,c='#d08643',label=None):
    i=s.item('guitar',.42,.32,x,y,0,label); i.box(0,.02,0,.3,.2,.03,INK); i.cyl(0,-.02,.28,.18,.1,(c,'gloss'),ax='y'); i.cyl(0,-.02,.52,.135,.1,(c,'gloss'),ax='y'); i.box(0,-.05,.36,.2,.09,.12,(c,'gloss')); i.cyl(0,.035,.4,.05,.01,INK,ax='y'); i.box(0,.0,.6,.05,.03,.48,wood(W2)); i.box(0,.0,1.08,.09,.03,.13,INK); return i
def bear(s,x,y,label='Peluche'):
    i=s.item('bear',.36,.3,x,y,0,label); b='#b9794a'; i.ball(0,0,.16,.16,fab(b)); i.ball(0,.02,.39,.13,fab(b)); 
    for q in(-1,1): i.ball(q*.1,0,.5,.045,fab(b)); i.ball(q*.14,.09,.06,.07,fab(b)); i.ball(q*.16,.05,.22,.055,fab(b)); i.ball(q*.045,.14,.42,.015,INK)
    i.ball(0,.13,.36,.05,'#ecc99a'); i.ball(0,.175,.375,.018,INK); i.box(0,.09,.25,.16,.09,.04,'#d2434f'); return i
# --- Bano
def bath(s,x,y,label='Bañera',w=1.6,rot=0):
    i=s.item('bath',w,.74,x,y,rot,label); g=('#f7f4ec','gloss'); i.soft(0,0,.05,w,.74,.1,g,.04)
    for q in(-1,1): i.soft(0,q*.33,.08,w,.09,.5,g,.04); i.soft(q*(w/2-.05),0,.08,.1,.74,.5,g,.04)
    i.box(0,0,.12,w-.14,.6,.33,('#8fd2dc','gloss'),0); 
    r=random.Random(3)
    for j in range(16): i.ball(r.uniform(-.55,.1),r.uniform(-.2,.2),.46,r.uniform(.04,.09),'#ffffff',lvl=2)
    i.box(w/2-.08,-.1,.58,.05,.05,.16,BR); i.box(w/2-.16,-.1,.72,.2,.04,.04,BR); return i
def shower(s,x,y,label='Lavarse'):
    i=s.item('shower',.95,.9,x,y,0,label); i.box(0,0,0,.95,.9,.06,('#e9eceb','gloss'),.02); i.box(0,-.36,.9,.05,.04,1.15,ST); i.cyl(0,-.22,1.98,.11,.025,ST); i.box(0,-.3,2.0,.03,.18,.03,ST); i.box(-.47,0,.06,.02,.88,1.9,('#cfeaf0','glass')); i.box(-.47,0,1.95,.03,.9,.03,ST); i.box(-.47,.43,.06,.03,.03,1.9,ST); i.box(.25,-.4,1.1,.3,.09,.02,ST); i.cyl(.17,-.4,1.12,.03,.14,'#d7705a'); i.cyl(.28,-.4,1.12,.03,.17,'#5f9ba5'); return i
def wc(s,x,y,label='Cisterna'):
    i=s.item('wc',.4,.66,x,y,0,label); g=('#f7f4ec','gloss'); i.cyl(0,.1,0,.12,.36,g,.17); i.ball(0,.1,.36,.2,g,1,1.2,.35); i.cyl(0,.1,.41,.19,.035,('#e2ddd2','gloss')); i.soft(0,-.23,.36,.4,.18,.4,g,.03); i.box(0,-.23,.76,.42,.2,.035,g); i.cyl(0,-.23,.79,.03,.015,ST); return i
def vanity_sink(s,x,y,w=1.0,label='Lavarse',c='#5d8b8a',two=False):
    i=s.item('sink',w,.5,x,y,0,label); i.box(0,0,.08,w,.48,.7,(c,'wood'),.012); i.box(0,.01,.78,w+.04,.52,.05,('#f4efe4','gloss'),.015); n=2
    for j in range(n): i.box((j-.5)*w/2,.245,.14,w/2-.06,.02,.56,(c,'wood')); i.ball((j-.5)*.12,.27,.45,.016,BR)
    for u in((-w/4,w/4) if two else (0,)): i.cyl(u,.03,.81,.17,.035,('#ffffff','gloss')); i.cyl(u,.03,.842,.135,.006,('#a9d5dc','gloss')); i.box(u,-.17,.83,.03,.03,.16,ST); i.box(u,-.1,.96,.03,.16,.025,ST)
    i.cyl(w*.38,-.08,.83,.03,.13,'#d7705a'); m=s.on_wall(x); m.box(0,.02,1.15,w*.85,.03,.8,wood(W3)); m.box(0,.04,1.19,w*.85-.08,.01,.72,('#bcdbe4','gloss'),0); m.box(0,.08,2.02,w*.6,.08,.06,('#fff0cc','emit',None,2)); m.light(0,.3,2.0,4,'#fff0cc'); return i
def hamper(s,x,y): i=s.item('hamper',.4,.36,x,y); i.cyl(0,0,0,.17,.5,wood(W3),.2); i.soft(0,0,.47,.3,.26,.1,fab('#e8705a'),.04); return i
def towel_rack(s,x,z=1.35,c='#e8705a'): i=s.on_wall(x); i.box(0,.08,z,.6,.02,.02,ST); i.box(-.12,.09,z-.5,.26,.03,.52,fab(c)); i.box(.16,.09,z-.38,.22,.03,.4,fab(WH))
# --- Cocina
def counter(s,x,y,w=1.2,k='counter',label=None,kind='',c='#6f9a8c',top='#e9dcc4',d=.62):
    i=s.item(k,w,d,x,y,0,label); i.box(0,-.01,.09,w,d-.04,.78,(c,'wood'),.01); i.box(0,-.03,0,w-.04,d-.1,.09,INK); i.box(0,.0,.87,w+.01,d,.045,(top,'gloss'),.012); n=max(1,round(w/.55))
    if kind!='stove':
        for j in range(n): u=-w/2+w/n*(j+.5); i.box(u,d/2-.025,.14,w/n-.05,.02,.5,(c,'wood')); i.box(u,d/2-.025,.68,w/n-.05,.02,.15,(c,'wood')); i.box(u,d/2,.75,.14,.02,.016,BR); i.box(u,d/2,.56,.14,.02,.016,BR)
    if kind=='sink': i.box(0,.02,.905,.5,.36,.014,ST); i.box(0,.02,.915,.42,.29,.006,'#6f7c84'); i.cyl(0,-.2,.91,.02,.24,ST); i.box(0,-.11,1.14,.03,.2,.025,ST); i.cyl(.4,-.1,.915,.035,.15,('#79b77c','gloss')) if w>.95 else 0
    if kind=='stove':
        i.box(0,d/2-.03,.12,w-.06,.03,.55,('#3a3f4c','gloss')); i.box(0,d/2-.01,.28,w-.24,.02,.3,('#ffb25e','emit',None,.7),0); i.box(0,d/2,.63,w-.16,.03,.025,ST)
        for j in range(4): i.cyl(-w*.3+j*w*.2,d/2-.02,.78,.025,.03,ST,ax='y')
        for a in(-1,1):
            for b in(-1,1): i.cyl(a*w*.23,b*.13,.915,.1,.012,INK)
        i.cyl(-w*.23,.12,.93,.115,.13,('#d7553f','gloss')); i.cyl(-w*.23,.12,1.06,.12,.02,('#d7553f','gloss')); i.cyl(w*.23,-.12,.93,.1,.09,ST)
    if kind=='prep': i.box(-w*.18,.03,.915,.36,.24,.025,wood(W3)); i.soft(-w*.18,.03,.94,.18,.1,.08,'#d79a55',.035); i.cyl(w*.24,-.05,.915,.1,.07,('#5f9ba5','gloss'),.14); i.ball(w*.21,-.05,1.0,.05,'#d2434f'); i.ball(w*.28,-.03,1.0,.05,'#e9a63f')
    if kind=='coffee': i.box(0,-.05,.915,.48,.4,.42,('#c04f43','gloss')); i.box(0,.12,.98,.4,.12,.2,INK); i.box(0,-.02,1.335,.5,.42,.03,ST); [i.cyl(-.15+.1*j,-.02,1.365,.035,.07,WH) for j in range(4)]; i.cyl(-.08,.13,.96,.035,.06,WH)
    return i
def uppers(s,x,w,c='#6f9a8c',z=1.45):
    i=s.on_wall(x); i.box(0,.17,z,w,.34,.65,(c,'wood'),.01); n=max(1,round(w/.5))
    for j in range(n): u=-w/2+w/n*(j+.5); i.box(u,.345,z+.03,w/n-.04,.02,.59,(c,'wood')); i.box(u,.36,z+.09,.1,.02,.016,BR)
def hood(s,x,c='#aeb6bd'): i=s.on_wall(x); i.box(0,.22,1.55,.65,.44,.12,ST); i.box(0,.14,1.67,.3,.26,.9,ST)
def backsplash(s,x,w,c='#dfeae2'): i=s.on_wall(x); i.box(0,.008,.92,w,.014,.52,(c,'tiles',None,.32),0)
def fridge(s,x,y,label='Nevera',c='#dfe7e4'):
    i=s.item('fridge',.72,.68,x,y,0,label); i.box(0,0,.03,.72,.64,1.82,(c,'gloss'),.03); i.box(0,.33,.06,.7,.03,1.08,(c,'gloss'),.015); i.box(0,.33,1.17,.7,.03,.66,(c,'gloss'),.015); i.box(-.28,.36,.7,.025,.03,.36,ST); i.box(-.28,.36,1.25,.025,.03,.36,ST)
    for u,z,q in((.1,1.45,'#e8705a'),(.2,1.36,'#e0ac4e'),(.02,.95,'#5f9ba5')): i.box(u,.35,z,.1,.01,.1,q,0)
    return i
def tv(s,x,y,w=1.6,rot=0,label=None):
    i=s.item('tv',w,.42,x,y,rot,label); i.box(0,0,.08,w,.42,.38,wood(W1),.015); i.box(0,.0,.46,w+.03,.44,.03,wood(W2))
    for q in(-1,1): i.box(q*w*.33,.205,.13,w*.29,.02,.28,wood(W3))
    i.box(0,-.05,.49,.34,.2,.02,INK); i.box(0,-.08,.51,.06,.04,.1,INK); i.box(0,-.08,.58,1.15,.045,.66,INK,.012); i.box(0,-.055,.61,1.09,.01,.6,('#4f93b0','emit',None,1.1),0); i.box(0,-.048,.61,1.09,.004,.2,('#e9a878','emit',None,1),0); i.cyl(.28,-.05,.98,.09,.006,('#ffe3a0','emit',None,1.5),ax='y'); pots(i,-w*.42,0,.49,3); return i
def radio(s,x,y,label='Receptor'):
    i=s.item('radio',.62,.42,x,y,0,label)
    for a in(-1,1):
        for b in(-1,1): i.box(a*.26,b*.16,0,.04,.04,.56,wood(W2))
    i.box(0,0,.56,.62,.42,.04,wood(W1)); i.box(0,0,.6,.46,.2,.3,wood('#a5522f'),.03); i.box(-.1,.105,.65,.2,.01,.2,fab('#e9cf9a'),0); i.box(.12,.105,.76,.16,.01,.08,('#ffdf90','emit',None,2.5),0); [i.cyl(.07+.09*j,.12,.68,.025,.03,BR,ax='y') for j in range(2)]; i.box(.2,-.06,.9,.008,.008,.42,ST,0); return i
def shoe(s,x,y): i=s.item('shoeRack',.95,.34,x,y); [i.box(0,0,z,.95,.34,.025,wood(W1)) for z in(.08,.3,.52)]; [i.box(q*.46,0,0,.03,.34,.55,wood(W1)) for q in(-1,1)]; [i.soft(-.35+.115*j,.03,(.105 if j<6 else .325),.085,.24,.09,BOOKS[j%8],.03) for j in range(6)]; [i.soft(-.33+.12*j,.03,.325,.085,.24,.09,BOOKS[(j+3)%8],.03) for j in range(5)]; i.soft(0,0,.545,.88,.3,.07,fab('#d98f5a'),.03); return i
def coat(s,x,z=1.65,cs=('#c8504a','#3d6fa3','#e0ac4e')):
    i=s.on_wall(x); i.box(0,.02,z,.9,.04,.09,wood(W2))
    for j,c in enumerate(cs): i.box(-.3+.3*j,.09,z,.02,.1,.02,BR); i.soft(-.3+.3*j,.1,z-.66,.25,.12,.68,fab(c),.05)
def stairs_up(s,x,y,label='Subir',n=11):
    """Escalera lateral pegada a la pared del fondo; sube hacia la derecha."""
    w=n*.25; i=s.item('stairs',w,.95,x,y,0,None)
    for j in range(n):
        h=(j+1)*.19; i.box(-w/2+.25*(j+.5),0,0,.25,.92,h-.03,'#efe2cb',.0); i.box(-w/2+.25*(j+.5)-.015,0,h-.03,.28,.95,.035,wood(W1)); i.box(-w/2+.25*(j+.5),.43,h,.025,.025,.8,WH,.004)
    import math
    L=math.hypot(w,n*.19); o=i.box(0,.43,n*.19/2+.88,L,.05,.05,wood(W2),.012); o.rotation_euler[1]=-math.atan2(n*.19,w); i.box(-w/2-.06,.43,0,.09,.09,1.12,wood(W2)); i.ball(-w/2-.06,.43,1.16,.06,wood(W1)); return i
def stairs_down(s,x,y,n=8):
    w=2.0; i=s.item('stairsDown',w,1.0,x,y,0,None); i.box(0,0,.002,w,.96,.006,'#1d1826',0)
    for j in range(n): i.box(-w/2+w/n*(j+.5),0,.006,w/n-.02,.92,.004,wood([W1,'#8d6040','#744e35','#5c3e2c','#48312a','#372727','#2a2028','#201a26'][j]),0)
    for u in range(9): i.box(-w/2+.0+u*w/8,-.46,0,.03,.03,.85,WH,.004); 
    i.box(0,-.46,.85,w+.06,.06,.05,wood(W2)); i.box(w/2,0,.85,.06,.95,.05,wood(W2)); [i.box(w/2,-.46+.23*u,0,.03,.03,.85,WH,.004) for u in range(5)]; i.box(-w/2,-.46,0,.09,.09,1.0,wood(W2)); return i
# --- Instituto, tiendas y ocio
def lockers(s,x,y,n=4,label='Taquilla',c='#4f8a93'):
    w=n*.38; i=s.item('locker',w,.45,x,y,0,label); i.box(0,0,.06,w,.44,1.78,(c,'gloss'),.01); i.box(0,0,0,w,.4,.06,INK)
    for j in range(n):
        u=-w/2+.38*(j+.5)
        for z in(.1,.98): i.box(u,.225,z,.34,.015,.82,(c,'gloss'),.008); [i.box(u,.236,z+.64+.045*q,.2,.008,.015,INK,0) for q in range(3)]; i.box(u+.12,.236,z+.38,.02,.02,.08,ST)
    if n>2: i.box(-w*.3,.24,1.3,.1,.006,.12,'#f0c65f',0); i.box(w*.18,.24,.5,.11,.006,.09,'#e8705a',0)
    return i
def blackboard(s,x,w=3.4,z=.95,h=1.15,c='#2f5b4c',txt=True):
    i=s.on_wall(x); i.box(0,.02,z-.05,w+.1,.04,h+.1,wood(W1)); i.box(0,.045,z,w,.01,h,c,0); i.box(0,.09,z-.06,w*.9,.1,.025,wood(W2)); r=random.Random(4)
    if txt:
        for j in range(5): i.box(-w*.32+r.uniform(-.02,.02)+r.uniform(0,.05),.052,z+h*.8-j*.17,w*.22*r.uniform(.6,1),.003,.018,'#dce9d6',0)
        i.cyl(w*.12,.053,z+h*.5,.24,.003,'#dce9d6',ax='y',n=32); i.cyl(w*.12,.054,z+h*.5,.225,.004,c,ax='y',n=32); i.box(w*.12,.056,z+h*.5,.23,.003,.014,'#f0c65f',0)
        for j in range(4): i.box(w*.27,.052,z+h*.75-j*.2,w*.16*r.uniform(.5,1),.003,.018,'#f3d9a0' if j==0 else '#dce9d6',0)
        for j,q in enumerate(('#fff','#f0c65f','#e8705a')): i.box(-.4+j*.09,.1,z-.035,.07,.018,.018,q if len(q)>4 else '#ffffff',0)
def teacher(s,x,y):
    i=s.item('teacherDesk',1.5,.68,x,y); i.box(0,0,.72,1.5,.68,.045,wood(W1),.015); i.box(0,.28,.18,1.36,.03,.54,wood(W2)); [i.box(q*.6,-.03,0,.22,.58,.72,wood(W1)) for q in(-1,1)]; books(i,-.62,-.3,-.12,.765,.24,.17,8,1); i.box(.1,-.05,.765,.34,.23,.02,INK); i.box(.1,-.17,.78,.34,.02,.22,INK); i.ball(.5,.05,.82,.055,'#d2434f'); i.box(-.12,.12,.765,.24,.17,.015,WH,rz=8); return i
def panel_board(s,x,w=1.5,z=1.0,label='Horarios'):
    b,y=s.nw(x); i=s.item('panel',w,.12,x,y+.14,0,label); i.box(0,-.03,z,w,.05,.95,wood(W1)); i.box(0,0,z+.05,w-.1,.01,.85,fab('#c99a62'),0); r=random.Random(9)
    for j in range(int(w/.24)):
        for q in range(3):
            if r.random()<.86: i.box(-w/2+.2+j*.23,.01,z+.1+q*.27,.17,.004,.2,r.choice(['#fbf6ea','#f0c65f','#9fd0cf','#f2a488','#fbf6ea']),0,rz=0); i.ball(-w/2+.2+j*.23,.02,z+.29+q*.27,.012,'#d2434f',lvl=1)
    return i
def speaker(s,x,y,label='Ensayar'):
    i=s.item('speaker',.56,.46,x,y,0,label); i.box(0,0,.04,.56,.46,1.05,'#2f2c3d',.02); [i.cyl(0,.235,z,r,.02,'#565069',ax='y') or i.cyl(0,.245,z,r*.55,.02,'#8c84a5',ax='y') for z,r in((.38,.2),(.82,.13))]; i.box(0,.236,1.01,.3,.01,.03,('#6ee0d0','emit',None,2.5),0); return i
def drums(s,x,y):
    i=s.item('drums',1.5,1.1,x,y,0,'Ensayar'); c=('#c04f43','gloss'); i.cyl(0,.1,.3,.28,.4,c,ax='y',n=28); i.cyl(0,.12,.3,.25,.4,WH,ax='y',n=28)
    for a,b,z,r in((-.24,-.12,.62,.15),(.24,-.12,.62,.15),(-.5,.16,.42,.19),(.52,.12,.3,.22)): i.cyl(a,b,z-.0,r,.2,c); i.cyl(a,b,z+.2,r,.015,WH)
    for a,b in((-.62,-.25),(.62,-.28)): i.cyl(a,b,0,.012,1.05,ST); i.cyl(a,b,1.05,.23,.012,BR,.05)
    i.cyl(0,-.42,0,.05,.42,ST); i.cyl(0,-.42,.42,.17,.07,INK); return i
def keyboard(s,x,y,label='Ensayar'): i=s.item('piano',1.3,.4,x,y,0,label); [i.box(q*.45,0,0,.05,.34,.75,INK) for q in(-1,1)]; i.box(0,0,.75,1.3,.36,.1,INK,.015); i.box(0,.07,.85,1.2,.17,.02,WH,0); [i.box(-.55+.085*j,.03,.87,.035,.1,.015,INK,0) for j in range(14) if j%7 not in(2,6)]; i.box(0,-.12,.85,.5,.05,.02,('#6ee0d0','emit',None,1.5),0); return i
def mixer(s,x,y,label='Mezclar',k='pc'):
    i=s.item(k,1.7,.7,x,y,0,label); [i.box(q*.7,0,0,.1,.6,.7,wood(W2)) for q in(-1,1)]; i.box(0,0,.7,1.7,.7,.05,wood(W2),.015); i.box(0,.05,.75,1.0,.42,.07,'#3b3950',.015); r=random.Random(2)
    for a in range(12): i.box(-.44+.08*a,.05+r.uniform(-.1,.12),.82,.035,.03,.025,r.choice(['#e8705a','#f0c65f','#6ee0d0',WH])); 
    for q in(-1,1): i.box(q*.34,-.24,.86,.56,.03,.34,INK,.01); i.box(q*.34,-.222,.88,.52,.01,.3,('#58b7c4' if q<0 else '#c78bd0','emit',None,1.1),0); i.box(q*.34,-.25,.75,.05,.05,.12,INK); i.box(q*.74,-.18,.75,.18,.2,.32,'#2f2c3d',.015); i.cyl(q*.74,-.075,.88,.06,.01,'#8c84a5',ax='y')
    return i
def mic(s,x,y,label='Emitir'): i=s.item('radio',1.3,.75,x,y,0,label); i.box(0,0,.7,1.3,.75,.05,wood(W1),.03); i.cyl(0,0,0,.26,.7,INK,.09); i.cyl(-.25,0,.75,.05,.02,INK); i.cyl(-.25,0,.77,.012,.22,ST); i.ball(-.25,.03,1.04,.065,('#8f98a5','metal'),1,1,1.3); i.box(.25,.02,.75,.26,.19,.012,WH,rz=-8); i.cyl(.48,-.12,.75,.04,.09,('#d7705a','gloss')); s2=s.on_wall(x); s2.box(0,.05,2.0,.62,.08,.22,INK); s2.box(0,.095,2.03,.56,.01,.16,('#ff5a48','emit',None,2.6),0); return i
def hoop(s,x,label='Entrenar'):
    b,y=s.nw(x); i=s.item('hoop',.5,.3,x,y+.3,0,label,solid=False); i.box(0,-.1,2.45,1.8,.05,1.1,('#f7f4ec','gloss'),.01); i.box(0,-.07,2.62,.6,.01,.45,'#e8705a',0); i.box(0,-.065,2.67,.5,.012,.35,WH,0)
    import math
    for a in range(20): q=math.radians(a*18); i.box(math.cos(q)*.23,.2+math.sin(q)*.23,2.52,.08,.02,.025,'#e8602f',0,rz=-a*18-90); i.box(math.cos(q)*.17,.2+math.sin(q)*.17,2.16,.012,.012,.36,WH,0)
    return i
def bleacher(s,x,y,w=4,rot=0,label='Gradas'):
    i=s.item('bench',w,1.3,x,y,rot,label)
    for j in range(3): i.box(0,.43-.43*j,0,w,.43,.36*(j+1)-.04,'#58626f',0); i.box(0,.43-.43*j,.36*(j+1)-.04,w,.42,.045,wood('#d29a5b'),.012)
    return i
def rack(s,x,y): 
    i=s.item('rack',1.3,.5,x,y); [i.box(q*.62,0,0,.04,.46,.95,ST) for q in(-1,1)]; [i.box(0,0,z,1.26,.46,.03,ST) for z in(.12,.52)]
    for z in(.27,.67): [i.ball(-.48+.24*j,.02,z,.115,['#d9742f','#e9e3d6','#d9742f','#e0b040','#4a86b5'][(j+int(z*3))%5]) for j in range(5)]
    return i
def serving(s,x,y,w=3.2,label='Comer'):
    i=s.item('stand',w,.8,x,y,0,label); i.box(0,0,.06,w,.76,.8,('#d6dcd8','gloss'),.01); i.box(0,.39,.2,w-.1,.01,.5,'#e0785a',0); i.box(0,0,.86,w,.8,.04,ST); n=int(w/.42); r=random.Random(3)
    for j in range(n): u=-w/2+w/n*(j+.5); i.box(u,-.05,.9,.34,.42,.05,ST); i.box(u,-.05,.93,.29,.37,.045,['#d79a55','#7fae5c','#d2553f','#ecd9a0','#b9713f'][j%5],.02); 
    i.box(0,.18,1.28,w,.3,.02,('#d3eef2','glass')); [i.box(q*(w/2-.03),.18,.9,.03,.03,.4,ST) for q in(-1,0,1)]; i.box(0,-.05,1.9,w,.12,.05,INK); [i.box(-w/2+w/n*(j+.5),-.05,1.86,.2,.1,.04,('#ffcf85','emit',None,4),0) for j in range(n)]; i.light(0,.1,1.7,30,'#ffcf85',.3); return i
def till(s,x,y,label='Pedir',w=1.1,c='#c56a4d'): 
    i=s.item('till',w,.62,x,y,0,label); i.box(0,0,0,w,.58,.95,(c,'wood'),.015); i.box(0,.295,.12,w-.14,.012,.7,wood(W3)); i.box(0,0,.95,w+.05,.64,.045,wood(W2),.015); i.box(.2,-.05,.995,.34,.32,.12,'#e5e0d6',.02); i.box(.2,-.13,1.1,.3,.05,.22,INK,.01); i.box(-.3,.1,.995,.2,.14,.06,'#5f9ba5'); i.cyl(-.36,-.12,.995,.05,.12,'#e9cf9a'); return i
def display(s,x,y,label='Bollo',w=1.4,seed=1):
    i=s.item('bakery',w,.66,x,y,0,label); i.box(0,0,0,w,.62,.6,wood(W1),.015); i.box(0,.315,.1,w-.12,.01,.4,wood(W3)); r=random.Random(seed)
    for z in(.6,.92): 
        i.box(0,0,z,w-.04,.58,.02,WH,0); n=int(w/.17)
        for j in range(n):
            for q in(-.12,.13): i.soft(-w/2+.12+j*.17,q,z+.02,.12,.13,.075,r.choice(['#d8924a','#c97a3a','#ecc27a','#8a4b30','#f2d9c2','#e79aa5']),.035)
    i.box(0,.3,.6,w,.015,.62,('#dff3f6','glass'),0); i.box(0,0,1.22,w+.02,.64,.03,wood(W2)); i.box(0,.1,1.19,w-.1,.04,.025,('#ffdba0','emit',None,5),0); i.light(0,.1,1.12,9,'#ffdba0'); return i
def shelf_shop(s,x,y,w=1.8,label='Pan',seed=1,h=1.5):
    i=s.item('shelf',w,.5,x,y,0,label); i.box(0,-.2,0,w,.03,h,('#e9ece8','gloss')); r=random.Random(seed)
    for z in(.1,.46,.82,1.18):
        i.box(0,0,z,w,.46,.03,('#e9ece8','gloss')); i.box(0,.232,z,w,.01,.035,'#e8705a' if z<1 else '#f0c65f',0); u=-w/2+.08
        while u<w/2-.06:
            q=r.uniform(.08,.14); c=r.choice(BOOKS+['#f2a488','#9fd0cf']); [i.box(u,b,z+.03,q*.9,.13,r.uniform(.14,.25),c,.012) for b in(.12,-.06)]; u+=q
    return i
def cooler(s,x,y,label='Bebida',w=1.5,seed=1):
    i=s.item('fridge',w,.66,x,y,0,label); i.box(0,-.05,.05,w,.52,1.95,('#dfe7ea','gloss'),.015); i.box(0,.22,.2,w-.1,.01,1.6,('#a9d3dd','emit',None,.55),0); r=random.Random(seed)
    for z in(.24,.6,.96,1.32): i.box(0,.25,z-.02,w-.1,.1,.02,ST,0); [i.cyl(-w/2+.13+.1*j,.26,z,.035,r.uniform(.2,.27),(r.choice(BOOKS+['#6fc3b8','#f2a488']),'gloss')) for j in range(int((w-.2)/.1)+1)]
    i.box(0,.32,.12,w,.015,1.75,('#dff6ff','glass'),0); [i.box(q,.325,.1,.04,.03,1.8,ST) for q in(-w/2+.02,0,w/2-.02)]; i.box(0,.24,1.84,w,.12,.16,('#5bb9c9','emit',None,1.2)); i.light(0,.6,1.2,10,'#c8f2ff'); return i
def game(s,x,y,label='Jugar',c='#d2434f',sc='#69d7e0',rot=0):
    i=s.item('game',.72,.8,x,y,rot,label); i.box(0,-.05,0,.7,.62,.86,c,.02); i.box(0,-.2,.86,.7,.4,.95,c,.02); i.box(0,.12,.84,.7,.36,.08,INK,.015); i.box(0,.01,1.0,.6,.02,.5,INK,0,rx=-.12); i.box(0,.025,1.03,.54,.01,.43,(sc,'emit',None,2),0,rx=-.12); i.box(-.1,.045,1.12,.12,.008,.12,('#fff2a8','emit',None,3),0); i.box(.12,.035,1.26,.16,.008,.05,('#ff6f91','emit',None,3),0); i.box(0,.03,1.58,.66,.02,.2,('#ffd36b','emit',None,3),0); i.cyl(-.16,.16,.92,.012,.1,ST); i.ball(-.16,.16,1.04,.032,'#e8302f'); [i.cyl(.05+.09*j,.15+.03*(j%2),.92,.03,.02,(q,'gloss')) for j,q in enumerate(('#f0c65f','#6ee0d0','#e8705a'))]; [i.box(q*.355,-.1,.3,.01,.4,1.1,('#ffd36b','emit',None,1.2),0) for q in(-1,1)]; i.light(0,.4,1.2,9,sc); return i
def claw(s,x,y): i=s.item('game',.85,.8,x,y,0,'Jugar'); i.box(0,0,0,.85,.78,.75,'#e88bb0',.02); i.box(0,0,1.75,.85,.78,.22,('#ffd36b','emit',None,1.6),.02); [i.box(a*.4,b*.36,.75,.04,.04,1.0,ST) for a in(-1,1) for b in(-1,1)]; r=random.Random(5); [i.ball(r.uniform(-.3,.3),r.uniform(-.25,.28),r.uniform(.82,.98),r.uniform(.07,.1),fab(r.choice(['#6fc3b8','#f0c65f','#e8705a','#8c7bd0','#f7f4ec']))) for _ in range(22)]; i.box(0,0,1.4,.02,.02,.35,ST); i.cyl(0,0,1.32,.07,.08,ST,.02); i.box(0,.39,.75,.8,.01,1.0,('#dff6ff','glass'),0); i.light(0,.1,1.6,9,'#ffb8d8'); return i
def camera(s,x,y,label='Proyectar',k='camera'): i=s.item(k,.55,.6,x,y,0,label); i.cyl(0,0,0,.03,.95,INK); [i.box(a*.16,b*.14,0,.03,.03,.5,INK) for a,b in((-1,1),(1,1),(0,-1))]; i.box(0,0,.95,.4,.5,.26,'#51607c',.02); i.cyl(0,-.36,1.08,.09,.14,INK,ax='y'); [i.cyl(.0,-.12+.28*j,1.36,.13,.05,'#c8d0da',ax='x') for j in range(2)]; return i
def telescope(s,x,y,label='Observar'):
    i=s.item('camera',.7,.8,x,y,0,label); [i.box(a*.2,b*.2,0,.035,.035,.95,wood(W2)) for a,b in((-1,1),(1,1),(0,-1))]; o=i.cyl(-.38,.05,.98,.075,.85,BR,.12); o.rotation_euler=(0,1.15,0); i.cyl(-.42,.05,.95,.05,.12,INK,ax='x'); return i
def lamp_big(s,x,y): i=s.item('cabinet',1.3,1.15,x,y); i.cyl(0,0,0,.6,.5,wood(W2),n=28); i.cyl(0,0,.5,.5,.08,BR,n=28); i.cyl(0,0,.58,.36,.85,('#ffe39a','emit',None,2.2),n=24); [i.cyl(0,0,.66+.17*j,.44-.02*abs(j-2),.05,('#fff8df','glass'),n=24) for j in range(5)]; i.cyl(0,0,1.45,.5,.07,BR,n=28); i.cyl(0,0,1.52,.45,.3,'#b5493f',.05,n=28); i.light(0,.8,1.1,60,'#ffd884',.3); return i
def oven(s,x,y,w=1.5): i=s.item('counterStove',w,.85,x,y); i.box(0,0,0,w,.82,1.25,('#a5543f','bricks','#8d4334',.7),.02); i.cyl(0,.4,.72,.36,.03,INK,ax='y',n=28); i.cyl(0,.415,.7,.28,.03,('#ff9a3d','emit',None,4),ax='y',n=28); i.box(0,.42,.4,.8,.12,.05,('#d8c9ae','plain')); i.box(0,-.1,1.25,w*.7,.55,.3,('#a5543f','bricks','#8d4334',.7),.05); i.box(0,-.2,1.5,.45,.4,1.1,('#a5543f','bricks','#8d4334',.7),.02); i.light(0,.75,.7,28,'#ff9a4a',.15); return i
def breadrack(s,x,y,label='Pan'): 
    i=s.item('rack',1.1,.5,x,y,0,label); [i.box(q*.53,0,0,.04,.46,1.75,wood(W2)) for q in(-1,1)]; r=random.Random(7)
    for z in(.2,.6,1.0,1.4): i.box(0,0,z,1.05,.46,.03,wood(W1)); [i.soft(-.42+.17*j,.05,z+.03,.14,.32,.11,r.choice(['#d8924a','#c97a3a','#b9692f','#ecc27a']),.05) for j in range(6)]
    return i
def island(s,x,y,w=1.6,d=.8,label=None,k='counter',c='#8a5a3c'): i=s.item(k,w,d,x,y,0,label); i.box(0,0,.05,w-.1,d-.1,.8,wood(c),.012); i.box(0,0,.85,w,d,.05,wood(W3),.015); i.soft(-.3,.05,.9,.3,.2,.1,'#ecd9b4',.05); i.box(.25,.05,.9,.4,.28,.02,wood(W1)); [i.soft(.13+.12*j,.05,.92,.1,.1,.06,'#d8924a',.03) for j in range(3)]; i.cyl(.6,-.15,.9,.07,.17,WH); return i
def lab_bench(s,x,y,w=1.7,label='Estudiar'):
    i=s.item('desk',w,.7,x,y,0,label); i.box(0,0,.06,w-.1,.6,.78,('#8fb0ac','wood'),.01); i.box(0,0,.84,w,.7,.05,('#36424d','gloss'),.012); i.cyl(-.55,-.05,.89,.06,.13,('#7fd1c8','gloss'),.02); i.cyl(-.36,.05,.89,.045,.1,('#f0a24e','gloss')); i.cyl(-.55,-.05,1.02,.02,.06,('#e9f6f6','gloss')); i.box(.4,-.05,.89,.16,.2,.03,INK); i.box(.4,-.13,.92,.05,.05,.26,WH); i.cyl(.4,-.03,1.08,.03,.18,WH); i.box(.08,.08,.89,.24,.17,.015,WH,rz=10); return i
def easel(s,x,y,c='#7fb7c8',c2='#e58a6b',label='Dibujar',k='artdesk'): i=s.item(k,.7,.6,x,y,0,label); [i.box(q*.24,.1,0,.035,.035,1.5,wood(W1)) for q in(-1,1)]; i.box(0,-.2,0,.035,.035,1.4,wood(W1)); i.box(0,.12,.62,.62,.08,.03,wood(W2)); i.box(0,.14,.66,.58,.025,.72,'#fbf6ea',.004); i.box(0,.155,.7,.5,.004,.26,c,0); i.ball(.05,.155,1.12,.12,c2,1,.05,1); i.box(-.12,.156,.94,.2,.004,.1,'#4d8a6c',0); return i
def pottery(s,x,y): i=s.item('cabinet',1.2,.42,x,y); [i.box(0,0,z,1.2,.4,.03,wood(W1)) for z in(.1,.55,1.0,1.45)]; [i.box(q*.58,0,0,.03,.4,1.48,wood(W2)) for q in(-1,1)]; r=random.Random(8); [i.cyl(-.44+.22*j,.02,z+.03,r.uniform(.05,.085),r.uniform(.12,.28),(r.choice(['#d98a63','#5f9ba5','#ecd9b4','#8c5a7a','#7fae5c']),'gloss'),r.uniform(.04,.08)) for z in(.1,.55,1.0) for j in range(5)]; return i
def vend(s,x,y,c='#d2434f'): i=s.item('vending',.95,.75,x,y,0,'Bebida'); i.box(0,0,.05,.95,.72,1.8,(c,'gloss'),.02); i.box(-.1,.365,.75,.66,.01,.98,('#fff6e0','emit',None,1.3),0); r=random.Random(1); [i.cyl(-.36+.105*j,.385,z,.036,.2,(r.choice(BOOKS),'gloss')) for z in(.8,1.12,1.44) for j in range(6)]; i.box(.36,.37,1.0,.14,.012,.4,INK,0); i.box(-.1,.37,.2,.6,.015,.25,INK,.01); i.light(0,.7,1.3,12,'#fff0d0'); return i
def reception(s,x,y,label='Recepción',w=2.0): i=s.item('till',w,.75,x,y,0,label); i.box(0,.1,0,w,.5,1.05,wood(W2),.02); i.box(0,.36,.1,w-.1,.015,.85,wood(W3)); i.box(0,.1,1.05,w+.06,.6,.05,('#efe9dd','gloss'),.015); i.box(.3,-.05,1.1,.45,.04,.3,INK); lamp_table(i,-w*.36,.08,1.1); pots(i,w*.4,.1,1.1,5); i.cyl(0,.2,1.1,.045,.03,BR); return i
def mirrorwall(s,x,w,z=.6,h=1.5): i=s.on_wall(x); i.box(0,.02,z,w,.03,h,wood(W3)); i.box(0,.04,z+.05,w-.1,.01,h-.1,('#bcdbe4','gloss'),0)
def neon(s,x,z,w,col='#ff6f91',h=.07): i=s.on_wall(x); i.box(0,.06,z,w,.05,h,(col,'emit',None,5),.02); i.light(0,.35,z,14,col,.2)
def screen(s,x,w=4.2,z=.7,h=1.9): i=s.on_wall(x); i.box(0,.02,z-.08,w+.16,.04,h+.16,INK); i.box(0,.05,z,w,.01,h,('#dfe9f2','emit',None,1.5),0); i.box(0,.056,z,w,.004,h*.36,('#5f8fb5','emit',None,1.2),0); i.cyl(w*.2,.058,z+h*.62,.3,.004,('#ffd99a','emit',None,2.2),ax='y',n=32); [i.box(-w*.3+j*.4,.06,z+h*.3,.34,.004,.2+.12*((j*5)%3),('#33506f','emit',None,1),0) for j in range(4)]; i.light(0,1.2,z+h*.5,60,'#bcd6f0',.6); [i.box(q*(w/2+.35),.1,z-.4,.5,.12,h+.75,fab('#8e2f3f'),.04) for q in(-1,1)]
def glasswall(s,x,y,w,d=.08): i=s.item('partition',w,d,x,y); i.box(0,0,0,w,d,.85,wood(W2)); i.box(0,0,.85,w,.03,1.15,('#bfe3ea','glass'),0); i.box(0,0,2.0,w,d,.06,wood(W2)); [i.box(-w/2+w*j/3,0,.85,.05,d,1.15,wood(W2)) for j in range(4)]; return i
def divider(s,x,y,w,h=1.0,c=W1,top=True): i=s.item('partition',w,.3,x,y); i.box(0,0,0,w,.3,h,wood(c),.015); [pots(i,-w/2+.15+.26*j,0,h,j) for j in range(int(w/.26))] if top else 0; return i
def railing(s,x,y,w): i=s.item('partition',w,.08,x,y); i.box(0,0,1.0,w,.07,.05,ST); i.box(0,0,.1,w,.03,.85,('#cfeaf0','glass'),0); [i.box(-w/2+.02+(w-.04)*j/max(1,round(w/1.2)),0,0,.04,.05,1.0,ST) for j in range(round(w/1.2)+1)]; return i
