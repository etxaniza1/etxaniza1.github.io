"""Busca superficies negras que se ven de frente o de lado en los modelos ya horneados (metros cuadrados por modelo).
Uso: python3 auditar.py [modelos]. Lee los intermedios de CIUDAD_TMP."""
import bpy,sys,os,glob,numpy as np,cv2
from mathutils.bvhtree import BVHTree; from mathutils import Vector
T=os.environ.get('CIUDAD_TMP','/tmp/ciudad'); R=[]; r=np.random.default_rng(2)
for k in sys.argv[1:] or [os.path.basename(f)[:-4] for f in glob.glob(T+'/*.npz')]:
    z=np.load(f'{T}/{k}.npz'); v=z['v']; ix=z['i'].reshape(-1,3).astype(int); P=np.round(v[:,:3]*400)/400; d=cv2.imread(f'{T}/{k}_d.png').max(2); H,W=d.shape
    A=P[ix]; n=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); a=np.linalg.norm(n,axis=1)/2; t=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(i) for i in ix]); N=4000; q=r.choice(len(ix),N,p=a/a.sum()); w=r.dirichlet((1,1,1),N); p=(A[q]*w[:,:,None]).sum(1); u=(v[:,3:5][ix][q]*w[:,:,None]).sum(1); neg=d[(u[:,1]*H).astype(int).clip(0,H-1),(u[:,0]*W).astype(int).clip(0,W-1)]<12
    m=0; L_=[]
    # ejes del juego: x este, y arriba, z hacia la camara
    for j in np.flatnonzero(neg):
        o=n[q[j]]/(2*a[q[j]]); 
        for D in((0,.05,1),(.6,0,.8),(-.6,0,.8)):
            if abs(np.dot(o,D))<.05: continue
            if t.ray_cast(Vector(p[j])+Vector(D)*.004,Vector(D))[0] is None: m+=1; L_.append(p[j].round(1)); break
    R.append((m/N*a.sum(),m/N,k))
for x in sorted(R,reverse=True): 
    if x[0]>.2 or x[1]>.01: print('%6.2f m2 %.3f %s'%x)
    # con un solo modelo, tambien dice donde (x, y, z)
    if len(R)==1: print(*sorted(map(tuple,np.unique(np.array(L_),axis=0).tolist())),sep='\n')
