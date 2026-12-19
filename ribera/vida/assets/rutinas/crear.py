"""School costumes, native 96x160. Hand-delineated hair masks and anchored
body animation: no resampling of faces, no duplicated skirt, no cut sleeves.
18 frames per direction (6 idle, 12 walk).
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import label
import math
ROOT=Path(__file__).parent
W,H=96,160
P=Image.open(ROOT/'plantillas.png').convert('RGBA')
groups=['nuevos','chicos','chicas','chicos2','chicas2','personas']
names=['Vega','Jade','Coral','Sora','Ren','Kaito','Bruno','Iker','Ada','Leire','Hana','Nami','Darío','Elian','Tao','Luan','Celia','Yuna','Asha','Mina','Alba','Iris','Noa','Zen','Nara']
girls={0,1,2,3,8,9,10,11,16,17,18,19,20,21,22,24}
# Last row of head/neck; individually measured on the original art.
cuts=[(57,56,57),(60,56,57),(61,56,60),(59,58,58),
(58,56,56),(59,57,58),(59,57,57),(54,53,54),
(58,58,57),(59,57,56),(59,56,57),(59,56,57),
(58,56,57),(55,54,55),(58,56,57),(58,57,58),
(58,56,58),(54,54,54),(58,56,58),(58,56,55),
(61,62,64),(60,59,61),(60,59,59),(58,57,59),(54,60,54)]
# Hair contours, below the face. Each explicitly traces one lock or group
# of locks, rather than choosing RGB pixels which can confuse clothes and hair.
locks={
0:[
[[(10,49),(37,50),(35,61),(31,64),(28,72),(26,82),(22,86),(10,91)],[(60,50),(82,48),(86,90),(69,90),(64,78),(64,66)]],
[[(9,44),(48,49),(48,60),(42,66),(38,77),(37,91),(26,98),(10,98)]],
[[(10,47),(85,47),(85,81),(73,84),(66,75),(56,82),(50,89),(46,85),(39,81),(32,76),(22,84),(10,84)]]],
2:[[],[[(10,42),(43,41),(35,64),(29,65),(19,60),(12,61)]],[]],
3:[
[[(20,50),(40,53),(37,59),(32,73),(29,76),(20,76)],[(58,52),(77,51),(76,77),(65,76),(63,64)]],
[[(23,49),(44,48),(45,60),(39,69),(39,76),(32,78),(25,74)]],
[[(24,51),(41,52),(40,60),(34,72),(30,77),(24,75)],[(56,51),(72,50),(75,77),(63,75),(60,63)]]],
10:[
[[(58,49),(71,49),(72,91),(65,92),(59,86),(62,76),(60,64)]],
[[(28,48),(45,47),(43,62),(42,76),(38,88),(41,96),(35,103),(25,103),(25,92),(31,84)]],
[[(30,49),(67,49),(60,62),(56,72),(55,83),(49,90),(54,99),(44,101),(42,91),(47,85),(43,74),(37,62)]]],
15:[[],[[(18,48),(38,49),(39,59),(34,63),(26,64),(18,58)]],[]],
17:[
[[(13,43),(83,43),(82,56),(72,62),(60,62),(60,55),(36,55),(36,62),(23,62),(12,57)]],
[[(14,43),(66,43),(65,58),(51,58),(45,64),(21,64),(14,58)]],
[[(14,44),(82,44),(82,60),(70,63),(26,63),(14,60)]]],
16:[
[[(10,35),(39,43),(35,56),(33,68),(28,75),(29,82),(17,84),(10,77)]],
[[(9,33),(40,32),(41,54),(37,62),(38,71),(34,78),(35,84),(28,89),(12,88)]],
[[(40,45),(66,43),(74,55),(69,66),(61,71),(60,78),(59,82),(50,84),(51,75),(45,69),(47,61),(37,55)]]],
18:[
[[(19,45),(35,48),(34,61),(31,73),(31,85),(25,87),(21,80)],[(60,46),(73,46),(79,84),(70,86),(65,72),(62,61)]],
[[(20,41),(52,44),(50,54),(45,62),(43,76),(43,84),(34,93),(21,92)]],
[[(24,47),(70,46),(71,63),(66,72),(63,86),(56,82),(51,89),(46,87),(41,88),(35,81),(31,86),(25,77),(22,65)]]],
23:[
[[(13,42),(35,44),(35,54),(28,61),(26,70),(21,84),(12,85)],[(61,44),(78,45),(79,82),(69,83),(65,69)]],
[[(9,40),(48,42),(48,53),(38,58),(30,71),(28,82),(19,87),(7,87)]],
[[(14,46),(79,45),(80,88),(69,89),(60,85),(53,91),(42,88),(29,93),(17,88),(12,82)]]],
24:[
[[(21,43),(37,46),(37,56),(34,63),(32,76),(29,81),(25,78),(24,63)],[(56,44),(72,44),(70,63),(69,78),(66,81),(61,75),(61,63)]],
[[(28,47),(51,48),(51,60),(47,65),(47,73),(51,80),(48,85),(43,82),(39,73),(34,67)]],
[[(24,44),(39,45),(38,60),(35,72),(32,81),(27,77)],[(56,45),(72,44),(70,61),(69,76),(66,81),(62,73),(60,59)]]]
}
tones=[(225,164,137),(166,106,77),(232,168,139),(226,168,142),(222,167,139),(235,184,147),(174,115,86),(232,178,151),(241,193,166),(177,115,91),(226,169,143),(233,178,153),(236,173,136),(143,94,69),(229,175,145),(212,149,123),(233,179,143),(230,173,147),(158,104,75),(232,177,150),(240,177,148),(236,170,147),(241,174,149),(169,107,86),(202,145,112)]
def clean(im):
 a=np.array(im);lab,n=label(a[:,:,3]>0,structure=np.ones((3,3)));counts=np.bincount(lab.ravel());counts[0]=0
 if len(counts)>1:a[lab!=counts.argmax(),:]=0
 return Image.fromarray(a)
def template(i,v):return clean(P.crop((i*W,v*H,(i+1)*W,(v+1)*H)))
sources=[Image.open(ROOT.parent/'detalle'/f'{g}.png').convert('RGBA') for g in groups]
def original(i,v):
 if i==24:return template(3,v)
 return sources[i//4].crop((0,(i%4*3+v)*H,W,(i%4*3+v+1)*H))
def head_layer(i,v):
 a=np.array(original(i,v));cut=cuts[i][v];mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
 # Last few rows are restricted to the neck, so collars from the old attire
 # never form floating strips. Hair masks below override only actual locks.
 d.rectangle((0,0,W-1,cut-4),fill=255)
 cx=49 if v==1 else 48
 if i==20 or i==21: # original bob hair extends almost to collar
  d.rectangle((0,cut-3,W-1,cut-2),fill=255)
 d.polygon([(cx-11,cut-5),(cx+12,cut-5),(cx+8,cut),(cx-8,cut)],fill=255)
 if i in locks:
  for points in locks[i][v]:d.polygon(points,fill=255)
 m=np.array(mask)
 # Reject the old garment only inside the individually traced lock extension.
 # Face pixels above the cut are unchanged. Keep hair outlines, no colour
 # fragments from the orange jacket, striped sweater, or bag.
 rr,gg,bb=[a[:,:,i].astype(int) for i in range(3)]
 yy,xx=np.indices((H,W))
 ext=yy>=cut-4
 if i==10:bad=(rr>bb+9)&(rr>80)
 elif i==18:bad=(rr>gg+16)&(rr>99)
 elif i==24:bad=(np.maximum.reduce([rr,gg,bb])>105)|((rr>gg+18)&(rr>bb+9)&(rr>78))
 elif i==16:bad=(bb>rr+5)&(gg>rr+3)
 elif i==0:bad=(rr>gg+28)&(gg>bb+11)&(rr>100)
 elif i==3:bad=(rr>gg+20)&(rr>bb+15)&(rr>90)
 elif i==17:bad=(rr>gg+28)&(rr>bb+18)&(rr>88)
 else:bad=np.zeros((H,W),bool)
 # Restrict to off-neck portions or long lower locks.
 m[bad&ext&((yy>cut+2)|(xx<37)|(xx>60))]=0
 a[:,:,3]=np.minimum(a[:,:,3],m);a[a[:,:,3]==0]=0
 return clean(Image.fromarray(a))
def compose(i,v):
 cut=cuts[i][v];tid=int(i in girls);t=template(tid,v)
 tc=([53,58,53] if tid else [53,57,53])[v]
 # Body begins slightly under actual head, avoiding a transparent collar seam.
 y0=cut-3
 body=t.crop((0,tc,W,156)).resize((W,156-y0),Image.Resampling.NEAREST)
 q=np.array(body);rgb=q[:,:,:3].astype(int);r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2];yy,xx=np.indices(r.shape)
 sm=(r>g+13)&(g>b+7)&(r>110)&(q[:,:,3]>0)
 sm&=((yy>34)&((xx<33)|(xx>62)|(yy>sm.shape[0]*.57)|((v==1)&(yy<56))))|((yy<7)&(xx>40)&(xx<60))
 q[sm,:3]=np.clip(rgb[sm]+np.array(tones[i])-np.array([225,174,141]),0,255).astype('uint8')
 body=Image.fromarray(q)
 out=Image.new('RGBA',(W,H));out.alpha_composite(body,(0,y0));out.alpha_composite(head_layer(i,v))
 # Retain exact original head/eye pixels and only join at the neck.
 return clean(out),y0+round(((123 if tid else 110)-tc)*(156-y0)/(156-tc))
def zen_civil(v):
 im=original(23,v);q=np.array(im);rgb=q[:,:,:3].astype(int)
 rr,gg,bb=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2];yy,xx=np.indices((H,W))
 # Original long hair and skin untouched. Jacket hue differs from hair.
 m=(q[:,:,3]>0)&(yy>=58)&(bb>rr+9)&(gg>rr+4)&(rr>30)
 if v==2:m &= yy>=88
 q[m,:3]=np.clip(rgb[m]*.75+np.array([8,8,12]),0,255).astype('uint8')
 # Cover the tie and white shirt with a charcoal inner layer, then zipper.
 # Mask is restricted to their actual coloured pixels; no new silhouette.
 if v==0:
  zone=(yy>=59)&(yy<=82)&(xx>=39)&(xx<=57)
 elif v==1:
  zone=(yy>=58)&(yy<=81)&(xx>=47)&(xx<=62)
 else:zone=np.zeros((H,W),bool)
 shirt=zone&(q[:,:,3]>0)&((rr>155)|((rr>gg+22)&(rr>bb+15)&(rr>85)))
 q[shirt,:3]=np.where((rr[shirt]>155)[:,None],np.array([72,73,87]),np.array([48,49,60]))
 if v==0:
  for y in range(63,80):
   if q[y,48,3]:q[y,48,:3]=[111,112,124]
 return Image.fromarray(q),112

def move(im,dx,dy):
 o=Image.new('RGBA',(W,H));o.alpha_composite(im,(dx,dy));return o
def leg(im,top,x0,x1,dx,dy,lift,shade=1):
 """Anchor upper leg; progress to foot with row translation. Preserve actual
 shoe silhouette and ankle. No per-frame y stretching across garment."""
 a=np.array(im);out=Image.new('RGBA',(W,H))
 # At the hip/hem, translation is zero; the shoe moves as one block.
 for y in range(top,156):
  row=a[y:y+1].copy();row[:,:x0]=0;row[:,x1:]=0
  if y>=146:p=1
  else:p=min(1,max(0,(y-top)/max(1,146-top)))
  shift=round(dx*p);up=round(lift*p)
  if shade!=1:row[:,:,:3]=(row[:,:,:3].astype(float)*shade).astype('uint8')
  out.alpha_composite(Image.fromarray(row),(shift,y+dy-up))
 return out
def animate(im,top,v,f):
 # Movement only below opaque garment hem/hip. Upper body, hair, cuffs,
 # hands and facial expression remain one unmodified layer.
 if f<6:
  return move(im,0,-1 if f in (2,3) else 0)
 k=f-6;phase=k*math.pi/6;dy=-1 if k%6 in (2,3) else 0
 out=Image.new('RGBA',(W,H))
 # Carry the root under the torso and preserve an overlap of 3 pixels.
 root=top-3
 if v==1:
  # side: two legs, far one shaded, no duplicate skirt or waist.
  for offset,shade in [(6,.82),(0,1)]:
   t=(k+offset)%12;dx=round(8*math.cos(t*math.pi/6));lift=round(max(0,-math.sin(t*math.pi/6))*4)
   out.alpha_composite(leg(im,root,0,W,dx,dy,lift,shade))
 else:
  # front/back: split only the already-separated legs, no skirt division.
  for s in [0,1]:
   t=(k+6*s)%12;lift=round(max(0,-math.sin(t*math.pi/6))*4)
   dx=round((1 if s else -1)*.9*math.sin(t*math.pi/6))
   out.alpha_composite(leg(im,root,0 if s==0 else 48,48 if s==0 else W,dx,dy,lift))
 out.alpha_composite(im.crop((0,0,W,top+1)),(0,dy))
 return clean(out)
def align_height(im,top,target=12):
 # The family source sheet had different scale in its profiles. Normalize
 # to the same floor and crown height as the front before animating.
 l,t,r,b=im.getbbox()
 if t<=target+2:return im,top
 factor=(156-target)/(b-t)
 new_w=round((r-l)*factor)
 img=im.crop((l,t,r,b)).resize((new_w,156-target),Image.Resampling.NEAREST)
 out=Image.new('RGBA',(W,H));out.alpha_composite(img,(round((l+r-new_w)/2),target))
 return out,target+round((top-t)*factor)

def pose_atlas(ims):
 atlas=Image.new('RGBA',(W*18,H*3))
 for v,(im,top) in enumerate(ims):
  for f in range(18):atlas.alpha_composite(animate(im,top,v,f),(f*W,v*H))
 return atlas
def main():
 all_ims=[]
 for i in range(len(names)):all_ims.append([compose(i,v) for v in range(3)])
 # Zen's original navy school suit is already a finished, purpose-made sprite.
 # Restore its entire approved artwork; don't paste a second collar over it.
 all_ims[23]=[(original(23,v),112) for v in range(3)]
 all_ims[24][1]=align_height(*all_ims[24][1])
 for j in range(7):
  out=Image.new('RGBA',(1728,1920))
  for k,i in enumerate(range(j*4,min(len(names),j*4+4))):out.alpha_composite(pose_atlas(all_ims[i]),(0,k*480))
  out.save(ROOT/f'uniformes{j}.png',optimize=True)
 fam=Image.new('RGBA',(1728,960))
 for i,k in enumerate([2,3]):
  fam.alpha_composite(pose_atlas([align_height(template(k,v),112 if k==2 else 134) for v in range(3)]),(0,i*480))
 fam.save(ROOT/'familia.png',optimize=True)
 pose_atlas([zen_civil(v) for v in range(3)]).save(ROOT/'zen-civil.png',optimize=True)
if __name__=='__main__':
 main()
 from perfiles import main as rebuild_profiles
 rebuild_profiles()
