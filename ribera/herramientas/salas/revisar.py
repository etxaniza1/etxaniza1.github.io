"""Comprueba sin renderizar: solapes, muebles fuera de planta y acceso a cada accion (paso 12)."""
import sys,math; from salas import S,U
def inside(P,x,y):
    c=False
    for i in range(len(P)):
        (a,b),(u,v)=P[i],P[i-1]
        if (b>y)!=(v>y) and x<(u-a)*(y-b)/(v-b)+a: c=not c
    return c
for k,(t,f) in S.items():
    r=f(); P=[(x*U,y*U) for x,y in r.poly]; I=[i for i in r.items if i['solid']]; e=[]
    def free(x,y):
        if not inside(P,x,y): return False
        for i in range(len(P)):
            (a,b),(c,d)=P[i],P[(i+1)%len(P)]; L=(c-a)**2+(d-b)**2; q=max(0,min(1,((x-a)*(c-a)+(y-b)*(d-b))/L)); m=11 if abs(c-a)<1 else 5 if c>a else 4
            if math.hypot(x-a-q*(c-a),y-b-q*(d-b))<m: return False
        return not any(i['x']-i['w']/2-6<x<i['x']+i['w']/2+6 and i['y']-i['d']-3<y<i['y']+5 for i in I)
    def settle(x,y):
        if free(x,y): return (x,y)
        for R in range(4,160,4):
            for a in range(24):
                u,v=x+R*math.cos(a*math.pi/12),y+R*math.sin(a*math.pi/12)
                if free(u,v): return (round(u),round(v))
    for i in I:
        for sx in(-1,1):
            for yy in(i['y']-1,i['y']-i['d']+1.5):
                if not inside(P,i['x']+sx*(i['w']/2-1.5),yy): e.append(f"fuera {i['k']} {i['x']/U:.2f},{i['y']/U:.2f}"); break
        for j in I:
            if i['n']<j['n']:
                ox=min(i['x']+i['w']/2,j['x']+j['w']/2)-max(i['x']-i['w']/2,j['x']-j['w']/2); oy=min(i['y'],j['y'])-max(i['y']-i['d'],j['y']-j['d'])
                if ox>3 and oy>3 and not {'chair','stool'}&{i['k'],j['k']}: e.append(f"solape {i['k']}/{j['k']} {i['x']/U:.2f},{i['y']/U:.2f}")
    ls=[(l['x'],l['y'],l['label'],settle(l['x'],l['y']-12 if l.get('side') else l['y']+8)) for l in r.links]
    if getattr(r,'stairs',None): ls.append((r.stairs[0]*U,r.stairs[1]*U,'escalera',settle(r.stairs[0]*U-14,r.stairs[1]*U+6)))
    st=ls[0][3]; q=[st]; seen={st}
    if st is None: print(k,'SIN SUELO'); continue
    for x,y in q:
        for dx,dy in((6,0),(-6,0),(0,6),(0,-6)):
            n=(x+dx,y+dy)
            if n not in seen and free(*n): seen.add(n); q.append(n)
    near=lambda x,y,d:any(math.hypot(a-x,b-y)<d for a,b in q)
    for x,y,l,z in ls:
        if not near(x,y,36): e.append('puerta sin acceso '+l)
        if z is None or not near(z[0],z[1],9): e.append('llegada aislada '+l)
    for i in r.items:
        if i.get('label') and not near(i['x'],i['y'],38): e.append(f"sin acceso {i['label']} {i['k']} {i['x']/U:.2f},{i['y']/U:.2f}")
    print(k,'OK' if not e else e)
