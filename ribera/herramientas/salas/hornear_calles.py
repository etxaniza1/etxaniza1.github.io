"""python3 hornear_calles.py [zonas]   Hornea exteriores -> assets/calles y src/calles-datos.js
   Con --montar reutiliza los renders ya hechos.
   Con --datos solo reescribe la geometria. SPP ajusta la calidad."""
import sys,os,json,math,cv2,numpy as np; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from zonas import Z,U,FY; from calle import PXE,TILE
OUT=HERE+'/../../assets/calles'; TMP=os.environ.get('CALLES_TMP','/tmp/calles'); os.makedirs(OUT,exist_ok=True); os.makedirs(TMP,exist_ok=True)
def acabado(im,ids):
    a=im.astype(np.float32); rgb=a[:,:,:3]; bl=cv2.GaussianBlur(rgb,(0,0),1.0); rgb=np.clip(rgb+(rgb-bl)*.5,0,255); e=np.zeros(ids.shape,bool)
    for d in((0,1),(0,-1),(1,0),(-1,0)): e|=(ids!=np.roll(ids,d,(0,1)))&(ids>0)
    rgb[e]=rgb[e]*.62+np.array([40,28,34])*.3; return np.dstack([rgb,a[:,:,3]]).astype(np.uint8)
webp=lambda p,i,q=86: cv2.imwrite(p,i,[cv2.IMWRITE_WEBP_QUALITY,q])
args=[a for a in sys.argv[1:] if a[0]!='-']; datos='--datos' in sys.argv
for name in args or list(Z):
    s=Z[name](); old=json.load(open(f'{TMP}/{name}.json')) if datos else {}
    if datos: meta={k:old[k] for k in('W','H','ox','oy','tiles','cut')}
    else:
        meta=s.bake(TMP,name,int(os.environ.get('SPP','12')),1.5,() if '--montar' in sys.argv else ('d','n','i')); W,H,T=meta['W'],meta['H'],meta['tiles']; full={}
        for m in 'dni': full[m]=np.hstack([cv2.resize(cv2.imread(f'{TMP}/{name}_{k}{m}.png',-1),(min(TILE,W-k*TILE),H),interpolation=cv2.INTER_AREA if m!='i' else cv2.INTER_NEAREST) for k in range(T)])
        ids=full['i'][:,:,2].astype(np.int32)+full['i'][:,:,1].astype(np.int32)*256; ed=np.where(ids>=1000,0,ids); D,N=acabado(full['d'],ed),acabado(full['n'],ed)
        if name=='playa':
            r0=int(s.ztop*PXE); f=np.clip((np.arange(H)-r0)/90.,0,1)[:,None]; solid=ids==0
            for q in(D,N): q[:,:,3]=np.where(solid,(q[:,:,3]*f).astype(np.uint8),q[:,:,3])
        for k in range(T):
            for q,im in(('d',D),('n',N)): webp(f'{OUT}/{name}-{k}{q}.webp',im[:,k*TILE:(k+1)*TILE])
        # atlas de objetos sueltos (1000+ marca edificios: no se recortan)
        ids[ids>=1000]=0
        cut={}; box=[]
        for n in np.unique(ids):
            if n: ys,xs=np.where(ids==n); box.append((int(n),xs.min(),ys.min(),xs.max()-xs.min()+1,ys.max()-ys.min()+1))
        box.sort(key=lambda b:-b[4]); AW=2048; x=y=h=0
        for n,bx,by,w,bh in box:
            if x+w>AW: x=0;y+=h+1;h=0
            cut[n]=[int(v) for v in(x,y,w,bh,bx,by)]; x+=w+1; h=max(h,bh)
        A=np.zeros((y+h+1,AW,4),np.uint8); B=A.copy()
        for n,(ax,ay,w,bh,bx,by) in cut.items():
            mk=ids[by:by+bh,bx:bx+w]==n
            for dst,src in((A,D),(B,N)): c=src[by:by+bh,bx:bx+w].copy(); c[~mk]=0; dst[ay:ay+bh,ax:ax+w]=c
        webp(f'{OUT}/{name}-objd.webp',A,88); webp(f'{OUT}/{name}-objn.webp',B,88); meta['cut']=cut
    json.dump(dict(id=name,**meta,items=s.items,blocks=s.blocks,loose=getattr(s,'loose',[])),open(f'{TMP}/{name}.json','w'),ensure_ascii=False,default=lambda o:o.item()); print('OK',name,meta['W'],meta['H'],flush=True)
if all(os.path.exists(f'{TMP}/{k}.json') for k in Z):
    a={k:json.load(open(f'{TMP}/{k}.json')) for k in Z}; open(HERE+'/../../src/calles-datos.js','w').write('/* Generado por herramientas/salas/hornear_calles.py. No editar a mano. */\nconst CALLES='+json.dumps(a,ensure_ascii=False,separators=(',',':'))+';\n'); print('datos escritos')
