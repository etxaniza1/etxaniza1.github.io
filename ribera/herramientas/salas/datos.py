"""Exporta src/salas-datos.js (geometria, muebles, puertas y luces) sin renderizar."""
import json,math,os
from salas import S,U,PX,FY
HERE=os.path.dirname(os.path.abspath(__file__)); out=[]
for k,(title,f) in S.items():
    r=f(); xs=[p[0] for p in r.poly]; ys=[p[1] for p in r.poly]; x0,x1=min(xs)-.35,max(xs)+.35; top=min(ys)*FY-r.H-.2; bot=max(ys)*FY+.35
    d=dict(id=k,title=title,W=math.ceil((x1-x0)*PX),H=math.ceil((bot-top)*PX),ox=round(x0*U,2),oy=round(top*PX,2),poly=[[round(x*U,1),round(y*U,1)] for x,y in r.poly],items=r.items,links=r.links,lamps=[[round(x*U),round(y*U),round(z*U),c] for x,y,z,c in r.lamps])
    st=getattr(r,'stairs',None)
    if st: d['stairs']=[round(st[0]*U),round(st[1]*U),st[2],st[3]]
    out.append(d)
open(os.path.join(HERE,'../../src/salas-datos.js'),'w').write('/* Generado por herramientas/salas. No editar a mano. */\nconst SALAS='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'); print(len(out),'salas')
