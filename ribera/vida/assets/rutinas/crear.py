"""Compose school outfits using original sprite heads and a shared school pattern.
Native 96x160 frames; no external art. 18 frames x 3 directions per character.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import label
import sys
ROOT=Path(__file__).parent
sys.path.insert(0,str(ROOT.parent/'detalle'))
from animar import frame
W,H=96,160
P=Image.open(ROOT/'plantillas.png').convert('RGBA')
groups=['nuevos','chicos','chicas','chicos2','chicas2','personas']
names=['Vega','Jade','Coral','Sora','Ren','Kaito','Bruno','Iker','Ada','Leire','Hana','Nami','Darío','Elian','Tao','Luan','Celia','Yuna','Asha','Mina','Alba','Iris','Noa','Zen','Nara']
girls=set([0,1,2,3,8,9,10,11,16,17,18,19,20,21,22,24])
# Collar position measured separately for every view.
cuts=[
(61,62,60),(59,59,57),(60,62,59),(61,63,59),
(60,61,59),(60,62,60),(60,62,57),(61,63,59),
(61,61,60),(61,62,59),(60,62,59),(59,61,59),
(60,62,59),(60,62,59),(60,62,59),(60,63,59),
(61,62,59),(60,63,59),(61,63,59),(61,62,60),
(62,64,61),(60,61,59),(61,63,59),(61,63,59),
(55,58,56)]
# Longer locks: retain only the matching hair palette in the indicated region.
long={0:([94,95,85],[(17,31,66,79),(16,44,0,0),(15,80,0,0)]),
3:([88,85,83],[(21,36,61,75),(25,45,0,0),(26,65,0,0)]),
10:([91,91,100],[(53,79,0,0),(18,48,0,0),(32,64,0,0)]),
16:([85,90,93],[(16,36,0,0),(15,43,0,0),(25,70,0,0)]),
18:([91,95,96],[(15,34,61,80),(18,43,0,0),(22,74,0,0)]),
23:([95,94,100],[(14,32,63,77),(13,42,0,0),(18,78,0,0)]),
24:([84,85,85],[(21,42,52,75),(25,52,0,0),(20,76,0,0)])}
# isolate largest connected object (removes stray edges from adjacent source cells).
def clean(im):
 a=np.array(im);lab,n=label(a[:,:,3]>0);counts=np.bincount(lab.ravel());counts[0]=0
 a[lab!=counts.argmax(),3]=0
 return Image.fromarray(a)
def template(i,v):return clean(P.crop((i*W,v*H,(i+1)*W,(v+1)*H)))
def original(i,v):
 if i==24:return template(3,v)
 g=groups[i//4];s=Image.open(ROOT.parent/'detalle'/f'{g}.png').convert('RGBA')
 return s.crop((0,(i%4*3+v)*H,W,(i%4*3+v+1)*H))
def compose(i,v,civil=False):
 o=original(i,v);a=np.array(o);cut=(56 if v==1 and i!=24 else cuts[i][v]);tid=int(i in girls)
 t=template(tid,v);b=np.array(t);tc=([54,58,54] if tid else [54,57,54])[v]
 # Body is shifted to match head centre, and scaled to the original neck height.
 # Keep actual trouser/skirt/limb pixels, no interpolated blur.
 body=t.crop((0,tc,W,156)).resize((W,156-cut),Image.Resampling.NEAREST)
 if civil:
  # Zen's casual charcoal hoodie, with a different fabric palette and no tie.
  q=np.array(body);rgb=q[:,:,:3].astype(int);m=(q[:,:,3]>0)
  rr,gg,bb=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2];cl=(bb>=rr-3)&(bb>=gg-5)&(rr<145)&m
  q[cl,:3]=np.clip(rgb[cl]+[9,7,5],0,255)
  if v==0:
   d=Image.fromarray(q);dd=ImageDraw.Draw(d);dd.polygon([(43,1),(53,1),(55,20),(51,31),(45,27),(41,19)],fill='#32323e');dd.line((48,2,48,28),fill='#777687',width=1);dd.line((44,3,43,14),fill='#aaa2a0');dd.line((52,3,53,14),fill='#aaa2a0');body=d
  else:body=Image.fromarray(q)
 # Map exposed skin in template to the student's own complexion.
 q=np.array(body);rgb=q[:,:,:3].astype(int);r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
 sm=(r>g+13)&(g>b+7)&(r>110)&(q[:,:,3]>0)
 # avoid gold buttons/tie; only below sleeves or in the exposed neck.
 yy,xx=np.indices(sm.shape);sm &= ((yy>31)&((xx<33)|(xx>62)|(yy>sm.shape[0]*.57) | ((v==1)&(yy>37)&(yy<53)))) | ((yy<5)&(xx>40)&(xx<57))
 # Stable complexion from front cheek tones, shared across every direction.
 tones=[(225,164,137),(166,106,77),(232,168,139),(226,168,142),
 (222,167,139),(235,184,147),(174,115,86),(232,178,151),
 (241,193,166),(177,115,91),(226,169,143),(233,178,153),
 (236,173,136),(143,94,69),(229,175,145),(212,149,123),
 (233,179,143),(230,173,147),(158,104,75),(232,177,150),
 (240,177,148),(236,170,147),(241,174,149),(169,107,86),(202,145,112)]
 if sm.any():
  target=np.array(tones[i]);base=np.array([225,174,141]);q[sm,:3]=np.clip(rgb[sm]+target-base,0,255).astype('uint8')
 body=Image.fromarray(q)
 out=Image.new('RGBA',(W,H));out.alpha_composite(body,(0,cut))
 head=a.copy();head[cut:,:,3]=0
 if i in long:
  limits,regions=long[i];l,r,l2,r2=regions[v]
  # take the hair's palette from the upper left/right edges; constrain by location.
  seed=a[15:42,:];rgb=seed[:,:,:3].astype(int)
  if i in (0,16):m=(seed[:,:,3]>0)&(rgb[:,:,0]>rgb[:,:,1]+12)&(rgb[:,:,1]<155)&(rgb[:,:,0]<220)
  else:m=(seed[:,:,3]>0)&(rgb.max(2)<143)
  pal=np.unique(rgb[m],axis=0)
  for y in range(cut,limits[v]):
   for x in range(W):
    if not (l<=x<=r or l2<=x<=r2) or not a[y,x,3]:continue
    c=a[y,x,:3].astype(int)
    if len(pal) and np.min(np.sum((pal-c)**2,axis=1))<300:head[y,x]=a[y,x]
 out.alpha_composite(Image.fromarray(head))
 return clean(out)
def pose_atlas(ims):
 atlas=Image.new('RGBA',(W*18,H*3))
 for v,im in enumerate(ims):
  # skirt hem or trouser hip: adjusted for perspective
  top=111 if v!=1 else 112
  if im is None:continue
  # Different arm masks per direction with neutral hand at y100.
  poly=[(17,30),(28,30),(29,47),(29,53),(20,54),(17,48)]
  for f in range(18):atlas.alpha_composite(frame(im,top,poly,v,f,0,48),(f*W,v*H))
 return atlas
def main():
 all_ims=[]
 for i in range(len(names)):
  ims=[compose(i,v) for v in range(3)];all_ims.append(ims)
 for j in range(7):
  out=Image.new('RGBA',(1728,1920))
  for k,i in enumerate(range(j*4,min(len(names),j*4+4))):out.alpha_composite(pose_atlas(all_ims[i]),(0,k*480))
  out.save(ROOT/f'uniformes{j}.png',optimize=True)
 fam=Image.new('RGBA',(1728,960))
 for i,k in enumerate([2,3]):fam.alpha_composite(pose_atlas([template(k,v) for v in range(3)]),(0,i*480))
 fam.save(ROOT/'familia.png',optimize=True)
 pose_atlas([compose(23,v,True) for v in range(3)]).save(ROOT/'zen-civil.png',optimize=True)
 # Visual QA grid, exact neutral frames.
 out=Image.new('RGB',(16*W,7*180),'#c9c4bb');d=ImageDraw.Draw(out)
 for i,ims in enumerate(all_ims):
  for v,im in enumerate(ims):
   x=(i%4*4+v)*W;y=i//4*180;out.paste(im,(x,y),im);d.text((x+4,y+160),names[i],fill='#282937')
 out.save('/tmp/uniformes.png')
if __name__=='__main__':main()
