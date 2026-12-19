"""Ribera modular sprites. Identity = immutable original head/hair, clothing =
independent body atlas. Native 96x160, 3 directions, 6 idle + 12 walk cels.
School body has a skin-index mask and can be reused with any identity."""
from pathlib import Path
import sys,math,json
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_fill_holes,distance_transform_edt
ROOT=Path(__file__).parent
sys.path.insert(0,str(ROOT.parent/'rutinas'))
from crear import W,H,names,girls,cuts,locks,tones,original,template,head_layer,clean,sources
from perfiles import source_frame
names=list(names)+['Mara']
# Zen is deliberately excluded. All other identities are exact existing artwork.
IDS=[i for i in range(26) if i!=23]
# Original Mara is template column 2, Nara is column 3.
def orig(i,v):return template(2,v) if i==25 else original(i,v)
def blank():return Image.new('RGBA',(W,H))
def move(im,dx=0,dy=0):
 o=blank();o.alpha_composite(im,(round(dx),round(dy)));return o
def mask_polygon(points):
 a=Image.new('L',(W,H));ImageDraw.Draw(a).polygon(points,fill=255);return np.array(a)>0
def isolate(im,m):
 a=np.array(im);a[~m]=0;return Image.fromarray(a)
Y,X=np.indices((H,W))
def rgb(a):return a[:,:,:3].astype(int).transpose(2,0,1)
def shade(im,k):
 a=np.array(im);tag=(a[:,:,0]==250)&(a[:,:,1]==0)&(a[:,:,3]>0);a[:,:,:3]=np.clip(a[:,:,:3].astype(float)*k,0,255);a[tag,0]=250;a[tag,1]=0;return Image.fromarray(a)
def cropfull(im,box):
 o=blank();o.alpha_composite(im.crop(box),box[:2]);return o

# Cut each visible hairstyle at its actual contour. The mask underneath the
# jaw ends at the neck, so ties/scarves/hoods do not get carried into outfits.
def identity(i,v):
 o=orig(i,v);a=np.array(o);r,g,b=rgb(a)
 if i==25:
  cut=[56,63,56][v];m=Y<cut-4
  m|=(Y<cut+1)&(X>=40)&(X<=56)
 else:
  cut=cuts[i][v]
  # Retain exact eyes, nose, jaw, eyebrows and all original hair above seam.
  m=np.array(head_layer(i,v))[:,:,3]>0
  # Restore individual long locks beyond the original rectangular cut.
  if i in (0,10,16,18,24,15,3):
   reg=np.zeros_like(m)
   for poly in locks.get(i,[[],[],[]])[v]:reg|=mask_polygon(poly)
   if i==15 and v==2:reg|=mask_polygon([(36,49),(61,49),(61,58),(57,66),(50,69),(40,64),(35,57)])
   if i==0:
    # Wine-red hair, not brown crossbody bag.
    hair=(r>=g+9)&(b>=g+1)&(r>b+8)
    dark=(np.maximum.reduce([r,g,b])<52)
   elif i==3:
    hair=(r>=g+3)&(b>=g+3)&(r<125);dark=np.maximum.reduce([r,g,b])<57
   elif i==10:
    hair=(b>=r+3)&(b>=g+5);dark=np.maximum.reduce([r,g,b])<57
   elif i==16:
    hair=(r>g+14)&(g>b+10);dark=(r>g+3)&(g>=b)&(r<80)
   elif i==15:
    hair=(r>g+6)&(b>=g-3)&(r>b+4);dark=np.maximum.reduce([r,g,b])<52
   else:
    # Braided dark hair: keep the actual dark strands and gold/pink beads
    # inside the hand-traced braid regions.
    hair=(r<115)&(abs(r-g)<26)&(abs(r-b)<28);dark=np.maximum.reduce([r,g,b])<65
   base=Y<cut-4
   below=(Y>=cut-4)&reg
   m[below]=((hair|dark)&(a[:,:,3]>0))[below]
   # Keep original hair jewelry where intentionally visible on strands.
   if i==18:
    # gold beads in braids, shaded pixels surrounded by dark hair
    gold=(r>120)&(g>75)&(r>g+12)&(g>b+14)&below
    from scipy.ndimage import binary_dilation
    m|=gold&binary_dilation(m,iterations=1)
   if i==24:
    bow=(r>g+15)&(b>g+5)&below
    m|=bow
  if v==1:
   # Keep the actual chin of the profile, including warm shaded edge.
   m|=(Y>=cut-5)&(Y<=cut-1)&(X>=43)&(X<=72)&(r>g+14)&(g>b+7)&(r>104)
  if i==17:
   # Bob ends immediately above scarf; sculpt separate contour.
   if v==2:m=(Y<=52)|((Y<=55)&(X>=29)&(X<=67))
   elif v==1:m=(Y<=50)|((Y<=55)&(X>=28)&(X<=44))|((Y<=54)&(X>=44)&(X<=67))
   else:m=(Y<=51)|((Y<=55)&((X<38)|(X>58)))|((Y<=55)&(X>=42)&(X<=54))
  if i==22 and v==1:m&=~((Y>=49)&(X<40))
  if i==7: # headphones belong to civilian clothing, not the head.
   m&=~((Y>=51)&((X<38)|(X>61)))
  # no old blue jacket below Celia's hair
  if i==16:m&=~((Y>=cut-5)&(b>r+6)&(g>r+3))
 m&=a[:,:,3]>0
 a[~m]=0
 # Holes only inside the silhouette, never gaps between loose locks.
 holes=binary_fill_holes(m)&~m
 lab,n=label(holes);cnt=np.bincount(lab.ravel());small=(lab>0)&(cnt[lab]<=8)
 if m.any() and small.any():
  _,ix=distance_transform_edt(~m,return_indices=True);a[small]=a[ix[0][small],ix[1][small]]
 # keep connected identity; disjoint hair tips linked by real outline only.
 return clean(Image.fromarray(a))

def bone(im,p,q,P,Q):
 """Rigid texel transform between two joint anchors; no row shearing."""
 p=np.array(p,float);q=np.array(q,float);P=np.array(P,float);Q=np.array(Q,float)
 u=q-p;v=Q-P;lu=np.linalg.norm(u);lv=np.linalg.norm(v)
 u/=max(.1,lu);v/=max(.1,lv)
 U=np.column_stack(([u[1],-u[0]],u));V=np.column_stack(([v[1],-v[0]],v*lv/lu))
 A=U@np.linalg.inv(V);off=p-A@P
 return im.transform((W,H),Image.Transform.AFFINE,(A[0,0],A[0,1],off[0],A[1,0],A[1,1],off[1]),Image.Resampling.NEAREST)
def rotpoint(p,length,angle):
 a=math.radians(angle);return (p[0]+math.sin(a)*length,p[1]+math.cos(a)*length)
def two_joint_arm(arm,shoulder,elbow,wrist,angle,flex,far=False):
 # Whole sleeve from shoulder through elbow, second pivot for forearm/hand.
 y=int(elbow[1]);upper=cropfull(arm,(0,0,W,y+3));fore=cropfull(arm,(0,y-3,W,H))
 L=math.dist(shoulder,elbow);L2=math.dist(elbow,wrist)
 e=rotpoint(shoulder,L,angle);w=rotpoint(e,L2,angle+flex)
 out=blank();out.alpha_composite(bone(upper,shoulder,elbow,shoulder,e));out.alpha_composite(bone(fore,elbow,wrist,e,w))
 return shade(out,.78) if far else out
def arm_core(im,poly,shoulder,elbow,wrist,bodypoly):
 arm=isolate(im,mask_polygon(poly));a=np.array(im);m=np.array(arm)[:,:,3]>0
 body=mask_polygon(bodypoly);r,g,b=rgb(a)
 # Rebuild covered torso fabric. Nearest non-sleeve garment pixels, with
 # the silhouette manually traced so detached sleeve outlines are impossible.
 valid=(a[:,:,3]>0)&~m&body&(Y>=shoulder[1])&(Y< wrist[1]-3)
 _,ix=distance_transform_edt(~valid,return_indices=True)
 fill=m&body
 a[fill]=a[ix[0][fill],ix[1][fill]]
 a[m&~body]=0
 # Keep core cloth shaded, avoiding repeated buttons in painted-in patch.
 # Copy source from right/left central torso strip on same row.
 for y in range(int(shoulder[1])+6,int(wrist[1])+1):
  xx=np.flatnonzero(fill[y]);cand=np.flatnonzero(valid[y])
  if len(xx) and len(cand):
   for x in xx:
    sel=cand[np.argmin(np.abs(cand-x))]
    a[y,x]=a[y,sel]
 return Image.fromarray(a),arm

# School bodies use the source uniform fabric, buttons, skirt and shoes.
# Explicit arm contours, shoulders and garment silhouettes in the source grid.
ARM=[
 ([(43,64),(49,64),(54,69),(54,103),(53,110),(50,114),(45,114),(42,109),(42,104),(39,101),(39,75)],(46,68),(47,88),(48,108),[(44,61),(52,61),(57,70),(60,83),(61,105),(57,107),(39,107),(37,105),(39,81),(40,70)]),
 ([(44,65),(51,65),(56,73),(55,103),(54,110),(51,113),(46,113),(43,110),(43,105),(40,103),(41,75)],(48,70),(48,89),(49,108),[(44,63),(52,63),(57,71),(61,83),(63,105),(57,107),(37,106),(38,90),(40,76)])
]
NECK=[[54,59,54],[52,61,52]]
def skin_tag(im,mask):
 a=np.array(im);r,g,b=rgb(a)
 m=mask&(a[:,:,3]>0)&(r>g+9)&(g>b+5)&(r>95)
 # tag original brightness (no magenta colors used in real art)
 a[m,:3]=np.stack([np.full(m.sum(),250),np.zeros(m.sum()),r[m]],axis=1)
 return Image.fromarray(a)
def side_leg(im,female,k):
 # Source ankle/shoe and pant/sock texture are kept intact in every cel.
 # For girls the proximal thigh begins under the skirt (hidden by design).
 h=(48,114 if female else 103);kn=(48,133 if female else 126);ank=(48,146)
 y0=h[1];y1=kn[1]
 a=np.array(im)
 if not female:
  # replace the region occluded by the resting hand with actual pant cloth.
  for y in range(y0,115):a[y]=a[116]
 if female:
  # fill only hidden thigh with the top visible knee texels
  for y in range(y0,123):a[y]=a[124]
 im=Image.fromarray(a)
 thigh=cropfull(im,(0,y0,W,y1+4));calf=cropfull(im,(0,y1-4,W,148));shoe=cropfull(im,(0,144,W,156))
 # Fractional phase, actual contact frame in each half cycle.
 t=k%12
 if t<=6:dx=13-26*t/6;lift=0;pitch=0
 else:
  u=(t-6)/6;dx=-13+26*u;lift=8*math.sin(math.pi*u);pitch=-12*math.sin(math.pi*u)
 # Knee remains nearly straight through stance; bends forward during swing.
 A=np.array(h,float);B=np.array((48+dx,146-lift),float)
 K=np.array((kn[0]+dx*.5+(lift*.7),kn[1]-lift*.40),float)
 # blend no hard kink between stance and passing; draw exact shoe texture at ankle
 out=blank();out.alpha_composite(bone(thigh,h,kn,A,K));out.alpha_composite(bone(calf,kn,ank,K,B))
 shoe=move(shoe.rotate(-pitch,Image.Resampling.NEAREST,center=ank),B[0]-ank[0],B[1]-ank[1]);out.alpha_composite(shoe)
 return out
def bob(f):return -1 if f in (2,3) or f>=6 and (f-6)%6 in (2,3) else 0
def school_body(female,v,f):
 im=template(female,v);top=NECK[female][v]
 # remove head and retain real neck and collar, tag only skin zones.
 # no face/hair included; body begins at the collar's upper skin edge.
 a=np.array(im);a[Y<top]=0
 # source template has hair near collar in the top two rows; restrict neck
 a[(Y<top+3)&((X<42)|(X>55))]=0
 im=Image.fromarray(a)
 skin=((Y<=top+7)&(X>40)&(X<57))|((Y>=97)&(Y<=114)&((X<38)|(X>59) if v!=1 else (X>39)&(X<56)))
 if female:skin|=(Y>=121)&(Y<=132)
 im=skin_tag(im,skin)
 if f<6:return move(im,0,bob(f))
 k=f-6
 if v==1:
  poly,shoulder,elbow,wrist,bpoly=ARM[female]
  # jacket/skirt above hip, arm cut entirely independent.
  legtop=123 if female else 106
  torso=cropfull(im,(0,0,W,legtop+1))
  torso,arm=arm_core(torso,poly,shoulder,elbow,wrist,bpoly)
  if female:
   # The resting hand overlaps the skirt. Restore the hidden textile before
   # the arm swings; never leave its old silhouette punched into the fabric.
   ta=np.array(torso);src=np.array(im)
   for yy in range(106,122):
    for xx in range(42,56):
     if src[yy,xx,3] and not ta[yy,xx,3]:
      sx=40 if xx<49 else 57
      if src[yy,sx,3]:ta[yy,xx]=src[yy,sx]
   torso=Image.fromarray(ta)

  # for male the hand extends past the jacket hem; recover complete piece.
  arm=isolate(im,mask_polygon(poly))
  # Draw far leg, far arm, torso, near leg (hidden under skirt/jacket), near arm.
  angle=15*math.cos(k*math.pi/6)
  front=two_joint_arm(arm,shoulder,elbow,wrist,angle,5+7*max(0,math.cos(k*math.pi/6)))
  far=two_joint_arm(arm,shoulder,elbow,wrist,-angle,4+4*max(0,-math.cos(k*math.pi/6)),True)
  o=blank();o.alpha_composite(shade(side_leg(im,female,(k+6)%12),.76));o.alpha_composite(side_leg(im,female,k));o.alpha_composite(move(far,-2,-1));o.alpha_composite(torso);o.alpha_composite(front)
  return move(o,0,bob(f))
 # front/back: shorter projected leg on swing phase, distinct arm foreshortening.
 # sleeve is split at inner seam, not through torso line.
 legtop=122 if female else 105
 torso=cropfull(im,(0,0,W,legtop))
 o=blank()
 for side in (-1,1):
  t=(k+(6 if side==1 else 0))%12;lift=round(4*max(0,math.sin((t-6)*math.pi/6)))
  limb=cropfull(im,(0 if side==-1 else 48,legtop-2,48 if side==-1 else W,156))
  height=156-(legtop-2)-lift
  p=limb.crop((0,legtop-2,W,156)).resize((W,height),Image.Resampling.NEAREST)
  o.alpha_composite(p,(0,legtop-2))
 o.alpha_composite(torso)
 # Mild opposed arm shortening/swing in depth, no shoulder disconnect.
 # use the actual outer sleeves, mask at their visible seams.
 for side in (-1,1):
  anchor=(34 if side==-1 else 62,65)
  points=([(31,62),(37,66),(36,89),(36,101),(35,111),(26,112),(23,98),(26,78)] if side==-1 else [(65,62),(59,66),(60,89),(60,101),(61,111),(70,112),(73,98),(70,78)])
  m=mask_polygon(points);arm=isolate(im,m)
  # clear only exterior arm pixels, preserve central jacket and skirt.
  aa=np.array(o);remove=m&((X<34) if side==-1 else (X>62))&(Y>=74)&(Y<=112)
  aa[remove]=0;o=Image.fromarray(aa)
  t=k+(6 if side==1 else 0);swing=math.cos(t*math.pi/6)
  angle=side*(1.5+2.2*max(0,swing));end=rotpoint(anchor,43-4*max(0,swing),angle)
  # source lower hand lives at ~107, same anchor for front and back.
  o.alpha_composite(bone(arm,anchor,(anchor[0],108),anchor,end))
 return move(o,0,bob(f))

def decode_skin(im):
 a=np.array(im);m=(a[:,:,0]==250)&(a[:,:,1]==0)&(a[:,:,3]>0)
 mask=np.zeros_like(a);mask[m,:3]=a[m,2,None];mask[m,3]=255
 # show natural template hue in plain PNG as well
 s=a[m,2].astype(int);a[m,:3]=np.clip(np.stack([s,s-43,s-74],axis=1),0,255)
 return Image.fromarray(a),Image.fromarray(mask)

def civil_body(i,v,f,head):
 # Civil wardrobe remains the character's own original art. Strip identity
 # from every native animation cel; keep clothes & original varied silhouettes.
 cut=([56,63,56] if i==25 else cuts[i])[v]
 # Base torso/neck and head share original anchors; movement only body cels.
 origim=orig(i,v);a=np.array(origim);hm=np.array(head)[:,:,3]>0
 # remove all head/neck visual pixels and long locks, reconstruct occluded cloth.
 a[hm]=0
 a[Y<cut-4]=0
 # body silhouette hidden by hair: fill only internal holes with nearby fabric.
 solid=a[:,:,3]>0
 target=binary_fill_holes(solid)&~solid&(Y>=cut-1)
 if solid.any():
  _,ix=distance_transform_edt(~solid,return_indices=True)
  a[target]=a[ix[0][target],ix[1][target]]
 base=Image.fromarray(a)
 if f<6:return move(base,0,bob(f))
 # Reuse the approved civilian motion cels from the original sprite set,
 # attaching only below waist, with same head/body root. Family was not
 # in original detail atlas: use its existing separate family cels.
 if i in (24,25):
  fam=Image.open(ROOT.parent/'rutinas'/'familia.png').convert('RGBA')
  src=fam.crop((f*W,((0 if i==25 else 1)*3+v)*H,(f+1)*W,((0 if i==25 else 1)*3+v+1)*H))
 else:src=source_frame(i,v,f)
 # waist/hem anchors from original outfit, preserve all original garments.
 waist=[108,110,122,122,110,110,112,110,122,110,120,110,110,110,110,110,128,110,122,110,118,118,118,112,134,112][i]
 if v==1:waist-=2
 out=blank();out.alpha_composite(cropfull(src,(0,waist,W,H)));out.alpha_composite(move(cropfull(base,(0,0,W,waist+1)),0,bob(f)))
 # Profile sleeve with authentic texture: derive contour from original
 # authored anchor table and transform the arm with two joints.
 if v==1 and i<=19:
  # stored per-character profile contour (from original sprite source)
  from importlib.machinery import SourceFileLoader
  # local module's anchor tables, not procedural generic recolours
  group=['nuevos','chicos','chicas','chicos2','chicas2'][i//4]
  sys.path.insert(0,str(ROOT.parent/'detalle'))
  from animar import configs
  _,polys=configs(group)
  raw=polys[i%4]
  # offsets based on static original shoe anchor (original animar.py)
  lo=Image.open(ROOT.parent/f'{group}-base.png').convert('RGBA').crop((48*(i%4),80,48*(i%4+1),160))
  bb=lo.crop((0,72,48,78)).getbbox();offset=(26-round((bb[0]+bb[2]-1)/2))*2
  poly=[(2*x+offset,2*y) for x,y in raw]
  sh=(round((poly[0][0]+poly[1][0])/2),poly[0][1]+5);el=(sh[0],sh[1]+19);wr=(sh[0]+1,sh[1]+39)
  # Limit torso reconstruction to natural profile contour around central core.
  bp=[(sh[0]-8,sh[1]-6),(sh[0]+10,sh[1]-6),(sh[0]+14,sh[1]+20),(sh[0]+14,waist+2),(sh[0]-9,waist+2),(sh[0]-9,sh[1]+15)]
  core,arm=arm_core(base,poly,sh,el,wr,bp)
  # A small swing for heavy garments; exact hand texture travels with sleeve.
  angle=12*math.cos((f-6)*math.pi/6)
  o=blank();o.alpha_composite(cropfull(src,(0,waist,W,H)))
  o.alpha_composite(move(cropfull(core,(0,0,W,waist+1)),0,bob(f)))
  o.alpha_composite(move(two_joint_arm(arm,sh,el,wr,angle,3+5*max(0,math.cos((f-6)*math.pi/6))),0,bob(f)))
  out=o
 return out

def main():
 heads=Image.new('RGBA',(W*len(IDS),H*3));manifest=[]
 for j,i in enumerate(IDS):
  entry={'name':names[i],'index':j,'female':i in girls or i==25,'school':i!=25,'skin':list(tones[i] if i<25 else (193,140,110)),'anchors':list(cuts[i] if i<25 else (56,63,56))}
  manifest.append(entry)
  for v in range(3):heads.alpha_composite(identity(i,v),(j*W,v*H))
 heads.save(ROOT/'identidades.png',optimize=True)
 school=Image.new('RGBA',(W*18,H*6));masks=school.copy()
 for female in (0,1):
  for v in range(3):
   for f in range(18):
    b,m=decode_skin(school_body(female,v,f));pos=(f*W,(female*3+v)*H);school.alpha_composite(b,pos);masks.alpha_composite(m,pos)
 school.save(ROOT/'colegio.png',optimize=True);masks.save(ROOT/'piel.png',optimize=True)
 for j in range((len(IDS)+3)//4):
  atlas=Image.new('RGBA',(W*18,H*12))
  for k,i in enumerate(IDS[j*4:j*4+4]):
   for v in range(3):
    hd=identity(i,v)
    for f in range(18):atlas.alpha_composite(civil_body(i,v,f,hd),(f*W,(k*3+v)*H))
  atlas.save(ROOT/f'civil{j}.png',optimize=True)
 (ROOT/'identidades.json').write_text(json.dumps({'identities':manifest,'neck':NECK},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
