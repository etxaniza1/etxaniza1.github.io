"""python3 hornear.py [ids...]  Hornea salas y escribe ../../assets/salas y ../../src/salas-datos.js"""
import sys,os,json,cv2; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from salas import S,U; from post import post
OUT=os.path.join(HERE,'../../assets/salas'); TMP=os.environ.get('SALAS_TMP','/tmp/salas'); os.makedirs(OUT,exist_ok=True); os.makedirs(TMP,exist_ok=True)
only=sys.argv[1:] or list(S); dj=TMP
for k in only:
    title,f=S[k]; r=f(); meta=r.render(TMP,k,int(os.environ.get('SPP','40'))); img,ids=post(TMP,k)
    cv2.imwrite(f'{OUT}/{k}.webp',img,[cv2.IMWRITE_WEBP_QUALITY,92]); cv2.imwrite(f'{OUT}/{k}-n.webp',post(TMP,k,'n')[0],[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite(f'{OUT}/{k}-id.png',ids,[cv2.IMWRITE_PNG_COMPRESSION,9])
    st=getattr(r,'stairs',None)
    d=dict(id=k,title=title,**{a:round(b,2) for a,b in meta.items()},poly=[[round(x*U,1),round(y*U,1)] for x,y in r.poly],items=r.items,links=r.links,lamps=[[round(x*U),round(y*U),round(z*U),c] for x,y,z,c in r.lamps])
    if st: d['stairs']=[round(st[0]*U),round(st[1]*U),st[2],st[3]]
    json.dump(d,open(f'{dj}/{k}.json','w'),ensure_ascii=False); print('OK',k,meta['W'],meta['H'],flush=True)
if all(os.path.exists(f'{dj}/{k}.json') for k in S):
    a=[json.load(open(f'{dj}/{k}.json')) for k in S]
    open(os.path.join(HERE,'../../src/salas-datos.js'),'w').write('/* Generado por herramientas/salas/hornear.py. No editar a mano. */\nconst SALAS='+json.dumps(a,ensure_ascii=False,separators=(',',':'))+';\n'); print('datos escritos')
