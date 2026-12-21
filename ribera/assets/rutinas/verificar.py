"""Audit every actual runtime frame, including the school/civil variations."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label
ROOT=Path(__file__).parent
files=[(f'uniformes{i}.png',4 if i<6 else 1) for i in range(7)]+[('familia.png',2),('zen-civil.png',1)]
total=0
for name,count in files:
 a=np.array(Image.open(ROOT/name).convert('RGBA'))
 for i in range(count):
  for v in range(3):
   row=a[(i*3+v)*160:(i*3+v+1)*160]
   ref=row[:,:96];ref_count=np.count_nonzero(ref[:,:,3])
   for f in range(18):
    b=row[:,96*f:96*(f+1)];al=b[:,:,3]>0
    _,n=label(al,structure=np.ones((3,3)));assert n==1,(name,i,v,f,'disconnected',n)
    assert not al[:,0].any() and not al[:,-1].any() and not al[0].any() and not al[-1].any(),(name,i,v,f,'clipping')
    assert .83<al.sum()/ref_count<1.25,(name,i,v,f,'missing or duplicated body',al.sum()/ref_count)
    dy=-1 if (f in (2,3) or f>=6 and (f-6)%6 in (2,3)) else 0
    # Nothing above the waist, including eyes, hair and torso, may warp.
    if v==0 or name=='familia.png':
     assert np.array_equal(b[12+dy:95+dy],ref[12:95]),(name,i,v,f,'upper body changed')
    total+=1
print(total,'frames: connected silhouette, no clipping, stable upper body and consistent area')
