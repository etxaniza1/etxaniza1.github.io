"""Clean, occlusion-independent clothing layers for the existing NPC art.
All coordinates refer to the original 96x160 artwork. No new identities."""
import math
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt, binary_fill_holes, label
W,H=96,160
Y,X=np.indices((H,W))
def blank():return Image.new('RGBA',(W,H))
def poly_mask(points):
 a=Image.new('L',(W,H));ImageDraw.Draw(a).polygon(points,fill=255);return np.array(a)>0
def isolate(im,m):
 a=np.array(im);a[~m]=0;return Image.fromarray(a)
def crop(im,y0,y1):return isolate(im,(Y>=y0)&(Y<y1))
def offset(im,x,y):
 o=blank();o.alpha_composite(im,(round(x),round(y)));return o
def shade(im,k):
 a=np.array(im);tag=(a[:,:,0]==250)&(a[:,:,1]==0)&(a[:,:,3]>0);a[:,:,:3]=np.clip(a[:,:,:3].astype(float)*k,0,255);a[tag,0]=250;a[tag,1]=0
 return Image.fromarray(a)
def warp(im,p,q,P,Q):
 p,q,P,Q=map(lambda x:np.asarray(x,float),(p,q,P,Q));u=q-p;v=Q-P;lu=np.linalg.norm(u);lv=np.linalg.norm(v)
 u/=max(.1,lu);v/=max(.1,lv)
 U=np.column_stack(([u[1],-u[0]],u));V=np.column_stack(([v[1],-v[0]],v*lv/lu));A=U@np.linalg.inv(V);off=p-A@P
 return im.transform((W,H),Image.Transform.AFFINE,(A[0,0],A[0,1],off[0],A[1,0],A[1,1],off[1]),Image.Resampling.NEAREST)
def rotpoint(p,length,angle):
 a=math.radians(angle);return (p[0]+math.sin(a)*length,p[1]+math.cos(a)*length)
# garment waist (not the arm endpoint), length of fixed skirt, if any;
# these seams are measured from each original profile. Shorts have two moving legs.
# index 26/27: school male/female.
SEAMS={
 0:(101,0),1:(94,0),2:(94,0),3:(96,122),4:(101,0),5:(99,0),6:(103,0),7:(102,0),
 8:(91,120),9:(100,0),10:(99,118),11:(101,0),12:(102,0),13:(101,0),14:(101,0),15:(102,0),
 16:(100,125),17:(102,0),18:(101,122),19:(102,0),20:(90,119),21:(96,119),22:(91,119),
 24:(109,132),25:(109,0),26:(105,0),27:(105,123)}
# Hand-drawn sleeve contours for the five classic/family profiles and school.
# Include the hand's outline, not the garment under it.
EXTRA={
 0:[(42,60),(54,62),(56,76),(54,88),(55,98),(55,105),(53,108),(44,108),(42,103),(41,98),(42,86),(40,72)],
 1:[(42,60),(52,60),(54,70),(52,86),(54,98),(55,104),(54,108),(47,109),(43,107),(42,101),(42,88),(40,72)],
 3:[(44,62),(56,64),(58,78),(58,90),(56,100),(55,106),(53,110),(47,110),(44,107),(44,103),(44,88),(42,74)],
 5:[(40,62),(52,62),(54,76),(52,84),(52,96),(53,106),(50,109),(43,109),(40,103),(40,86),(38,72)],
 10:[(46,62),(60,64),(62,78),(62,90),(60,100),(58,108),(49,109),(46,106),(44,101),(44,86),(44,74)],
 20:[(39,66),(45,64),(51,67),(52,82),(51,96),(51,101),(49,106),(45,107),(42,103),(41,98),(38,94),(37,76)],
 21:[(40,61),(47,62),(51,67),(52,80),(52,94),(53,100),(51,107),(47,108),(43,105),(42,100),(39,98),(38,75)],
 22:[(39,64),(46,63),(52,68),(52,79),(49,85),(49,96),(52,101),(51,106),(47,108),(43,105),(43,99),(40,90),(37,77)],
 24:[(41,67),(48,66),(54,72),(55,88),(55,103),(53,111),(54,115),(51,117),(46,116),(44,112),(43,108),(39,106),(37,84)],
 25:[(41,64),(48,63),(55,69),(56,83),(56,103),(54,109),(55,114),(52,117),(47,116),(44,112),(43,109),(38,106),(37,87)],
 26:[(42,65),(48,65),(53,69),(54,84),(55,101),(54,106),(53,111),(50,114),(45,114),(43,111),(42,105),(39,103),(39,80)],
 27:[(43,68),(49,67),(54,71),(55,88),(55,102),(54,107),(53,112),(50,113),(46,113),(43,110),(42,105),(40,102),(40,81)]
}
def _interp(points,y):
 return float(np.interp(y,[p[0] for p in points],[p[1] for p in points]))
def _row_span(a,y):
 xs=np.flatnonzero(a[y,:,3]);return (int(xs[0]),int(xs[-1])) if len(xs) else (42,55)
def _component_holes(a,limit_y):
 # Repair only tiny enclosed holes in textile above the hip. Never fill
 # the intentional negative space between moving legs or swinging arms.
 solid=a[:,:,3]>0;holes=binary_fill_holes(solid)&~solid&(Y<limit_y)
 if holes.any():
  _,ix=distance_transform_edt(~solid,return_indices=True);a[holes]=a[ix[0][holes],ix[1][holes]]
 return a

def textile_core(im, arm_mask, waist, hem, shoulder, identity_mask=None):
 """Reconstruct torso and pants/skirt as a *complete* underlayer.
  The source arm (including its outline) is completely absent. Rebuild only
  the portion within the measured garment silhouette, using actual cloth
  swatches never sampled from the hand or sleeve."""
 a=np.array(im);solid=a[:,:,3]>0
 hm=np.zeros_like(solid) if identity_mask is None else identity_mask
 # Arm is separated from original transparent art (no inpainted pixels).
 from scipy.ndimage import binary_dilation
 # A one-pixel margin removes outlines and tiny old cuff remnants, while
 # the actual moving arm uses the original authored contour.
 arm_mask=binary_dilation(arm_mask,iterations=1)
 remove=arm_mask&solid
 out=a.copy();out[remove|hm]=0
 sy=int(shoulder[1]);cx=shoulder[0]
 # Lower cloth bounds immediately below the resting hand, not the arm width.
 lower_y=min(hem-3 if hem else 117,122)
 ll,lr=_row_span(a,lower_y)
 wl,wr=_row_span(a,min(waist+5,119))
 # The original profile's edge on the front (right) is already trustworthy.
 # Back edge of the torso is inside the sleeve, taper toward the waist.
 rest_l,rest_r=_row_span(a,max(sy+12,80))
 left_points=[(sy-5,cx-3),(sy+4,cx-6),(sy+17,max(cx-8,rest_l+1)),(waist-5,wl+1),(waist+3,wl),(lower_y,ll)]
 right_points=[(sy-5,cx+5),(sy+12,rest_r),(waist-3,wr),(waist+4,wr),(lower_y,lr)]
 # Exact garment boundaries on the lower region: preserve skirt flare,
 # pocket outline and real silhouette where visible outside the arm.
 for y in range(max(0,sy-6),min(156,max(waist+20,hem,int(np.where(arm_mask)[0].max())+2))):
  l,r=_row_span(a,y)
  if y<waist:
   L=max(l,round(_interp(left_points,y)));R=min(r,max(round(_interp(right_points,y)),r-2))
  else:
   if hem:
    # Full skirt, including pixels currently hidden under a resting hand.
    # No taper/cropping of plaid panels under the hand.
    L=l;R=r
   else:
    # Pant hip is inferred from clean lower rows, not dangling hand.
    L=round(np.interp(y,[waist,lower_y],[wl,ll]));R=round(np.interp(y,[waist,lower_y],[wr,lr]))
    L=max(l,min(L,l+3));R=min(r,max(R,r-2))
  if R<=L:continue
  # Restore under hair only within garment core; no recolouring outside it.
  missing=((remove[y]|hm[y])& (X[y]>=L)&(X[y]<=R))
  if not missing.any():continue
  # Interior cloth pixels (not outlines, arm, hair, background).
  valid=solid[y]&~arm_mask[y]&~hm[y]&(X[y]>=L+1)&(X[y]<=R-1)
  valid&=(a[y,:,0]!=250)|(a[y,:,1]!=0)
  cand=np.flatnonzero(valid)
  # A very narrow side panel may have no sample. Look within SAME textile
  # zone. In pants, sample from the clean thigh below the hand instead.
  sample_y=y
  # Pants: the fabric beneath the wrist is a continuous thigh, not a
  # horizontal stripe cloned from cuff, jacket or hand. Sample the same
  # vertical strip a few pixels below the original hand.
  if not hem and y>=waist+2:
   yy=max(waist+6,int(np.where(arm_mask)[0].max())+3)
   yy=min(yy,126)
   l2,r2=_row_span(a,yy)
   cs=np.flatnonzero(solid[yy]&~arm_mask[yy]&~hm[yy]&(X[yy]>=l2+1)&(X[yy]<=r2-1))
   if len(cs)>2:cand=cs;sample_y=yy
  if len(cand)<2:
   low=max(sy+3,waist if y>=waist else sy+3);high=min(hem-2 if hem else 126,waist-1 if y<waist else 126)
   ys=sorted(range(low,max(low+1,high+1)),key=lambda yy:abs(yy-y))
   for yy in ys:
    l2,r2=_row_span(a,yy)
    good=solid[yy]&~arm_mask[yy]&~hm[yy]&(X[yy]>=l2+2)&(X[yy]<=r2-2)
    good&=(a[yy,:,0]!=250)|(a[yy,:,1]!=0)
    cs=np.flatnonzero(good)
    if len(cs)>=3:
     cand=cs;sample_y=yy;break
  if not len(cand):
   # Fall back to nearest intact textile only inside this garment zone.
   yy=min(hem-3 if hem else 125,max(waist+7,y+6))
   l2,r2=_row_span(a,yy)
   cand=np.flatnonzero(solid[yy]&~arm_mask[yy]&~hm[yy]&(X[yy]>=l2+1)&(X[yy]<=r2-1))
   sample_y=yy
  if not len(cand):continue
  # Copy same-row weave and folds as continuous texture. For checkered 
  # skirts, this preserves horizontal plaid bands rather than cloning skin.
  # Prefer real interior colours over the very dark edge of clothes.
  cols=a[sample_y,cand,:3].astype(int)
  bright=cols.sum(1);keep=bright>=max(14,np.percentile(bright,20))
  if keep.any():cand=cand[keep]
  for x in np.flatnonzero(missing):
   sel=cand[np.argmin(abs(cand-x))]
   # Copy local cloth; one-pixel silhouette contour only at new outer edge.
   pix=a[sample_y,sel].copy()
   if x==L or x==R:
    px=a[y,l if x==L else r]
    if px[3] and not arm_mask[y,l if x==L else r] and not hm[y,l if x==L else r]:pix=px.copy()
    else:
     pix[:3]=(pix[:3].astype(float)*.64).astype(np.uint8)
   out[y,x]=pix
 # Remove disconnected remnants of the old arm outside garment core,
 # but retain all genuine bag straps and accessories from original.
 return Image.fromarray(out)

def _arm(im,mask,shoulder,elbow,wrist,phase,far=False):
 # Fix the elbow and wrist seams: a short overlap joins the transform pieces.
 # Trim the cuff/hand mask against the original outline. In the lower
 # arm, a narrow tapered contour cannot grab the skirt/trouser beside it.
 src=np.array(im);x0,y0=elbow; x1,y1=wrist
 mask=mask.copy()
 for y in range(int(y1)-5,min(H,int(y1)+8)):
  xs=np.flatnonzero(mask[y]&(src[y,:,3]>0))
  if not len(xs):continue
  # The hand's own skin (including tagged uniform skin) locates the
  # fingers; keep the adjacent one-pixel outline and no garment tail.
  pix=src[y,xs,:3].astype(int)
  ss=(pix[:,0]>pix[:,1]+12)&(pix[:,1]>pix[:,2]+5)&(pix[:,0]>85)
  ss|=(pix[:,0]==250)&(pix[:,1]==0)
  hs=xs[ss]
  if len(hs):
   mask[y,:max(0,int(hs.min())-1)]=False
   mask[y,min(W,int(hs.max())+2):]=False
  elif y>y1+2:
   mask[y]=False
 a=isolate(im,mask);angle=9.0*math.cos(phase*math.pi/6)
 flex=1+4*max(0,math.cos(phase*math.pi/6))
 e=rotpoint(shoulder,math.dist(shoulder,elbow),angle)
 w=rotpoint(e,math.dist(elbow,wrist),angle+flex)
 out=blank();out.alpha_composite(warp(crop(a,0,int(elbow[1])+3),shoulder,elbow,shoulder,e))
 out.alpha_composite(warp(crop(a,int(elbow[1])-3,H),elbow,wrist,e,w))
 return shade(out,.75) if far else out

def _leg_pose(leg,hip,knee,ankle,phase,far=False):
 # Plant one foot at a time; the lifted foot bends at the knee, not at a
 # horizontal crop boundary. All upper thigh pixels attach at fixed hip.
 t=phase%12
 if t<=6:dx=11.5-23*t/6;lift=0
 else:
  u=(t-6)/6;dx=-11.5+23*u;lift=6.5*math.sin(math.pi*u)
 h=np.asarray(hip,float);k=np.asarray(knee,float);a=np.asarray(ankle,float)
 K=(k[0]+dx*.45+lift*.36,k[1]-lift*.40)
 A=(a[0]+dx,a[1]-lift)
 out=blank()
 # Layer lower then upper at a 5px joint overlap. No separate duplicated
 # trouser waistband or skirt is present in any moving component.
 out.alpha_composite(warp(crop(leg,int(k[1])-3,int(a[1])+2),k,a,K,A))
 out.alpha_composite(warp(crop(leg,int(h[1])-2,int(k[1])+3),h,k,h,K))
 foot=crop(leg,int(a[1])-2,156)
 out.alpha_composite(offset(foot,dx,-lift))
 return shade(out,.73) if far else out

def side_walk(im,index,mask,shoulder,elbow,wrist,phase,identity_mask=None):
 waist,hem=SEAMS[index]
 core=textile_core(im,mask,waist,hem,shoulder,identity_mask)
 a=np.array(core);src=np.array(im)
 # Leg root: pants rotate from pelvis; skirts retain entire immutable hem,
 # including the lower fold. Hidden thighs extend UP into that fixed hem.
 start=hem-5 if hem else waist+3
 visible=hem+2 if hem else max(start+4,waist+8)
 leg=crop(core,start,156)
 b=np.array(leg)
 if hem:
  # Source just below the skirt is one visible leg. Reconstruct the
  # hidden thigh with the same width, exact skin/sock pixels.
  sample=b[visible].copy()
  if not sample[:,3].any():sample=b[visible+2].copy()
  for y in range(start,visible): b[y]=sample
 # For the 3 original 48x80-based girls, profile rest art shows BOTH
 # legs offset. Isolate the near leg and its own shoe before duplicating.
 if index in (20,21,22):
  for y in range(visible,156):
   b[y,52 if y<146 else 53:]=0
   # outline the near calf on its original dividing line if necessary.
   xs=np.flatnonzero(b[y,:,3])
   if len(xs)>2:b[y,xs[-1],:3]=(b[y,xs[-1],:3].astype(float)*.75).astype(np.uint8)
 leg=Image.fromarray(b)
 lx,rx=_row_span(b,min(visible+5,139))
 hip=(round((lx+rx)/2),start+1)
 ky=round((start+144)/2)
 ax=(round(sum(_row_span(b,144))/2),145)
 knee=(hip[0],ky)
 # Independent far arm, far leg, pelvis/skirt, near leg and near arm.
 # The fixed body overlaps both leg roots by several native pixels.
 o=blank();o.alpha_composite(_leg_pose(leg,hip,knee,ax,phase+6,True))
 o.alpha_composite(_leg_pose(leg,hip,knee,ax,phase))
 o.alpha_composite(offset(_arm(im,mask,shoulder,elbow,wrist,phase+6,True),-1,-1))
 torso=crop(core,0,hem+1 if hem else start+6)
 o.alpha_composite(torso);o.alpha_composite(_arm(im,mask,shoulder,elbow,wrist,phase))
 return o

# Hand endpoints in the original frontal view, measured against the
# resting cuffs. Back uses the same outfit; its shoulder is independently
# located from its visible garment rows.
HANDS={0:108,1:110,2:110,3:109,4:110,5:109,6:110,7:109,8:108,9:109,
10:108,11:108,12:110,13:108,14:110,15:110,16:109,17:110,18:109,19:110,
20:106,21:108,22:107,24:111,25:111,26:114,27:113}
def front_back_walk(im,index,v,phase):
 """Projected walk on fully separated arms, core and independently
 rooted legs. Retain the original sleeve/hand texels; never drag trousers
 or the skirt from the original occluded pose."""
 waist,hem=SEAMS[index];a=np.array(im);solid=a[:,:,3]>0
 cnt=solid.sum(axis=1)
 if hem:
  candidates=range(max(95,hem-6),min(139,hem+6))
  hem=max(candidates,key=lambda y:int(cnt[y])-int(cnt[y+2]))+1
 end=HANDS[index];sy=max(62,min(72,waist-30))
 # Rest silhouette has hands at each side beyond the hip. The clean row
 # below fingers provides the actual width of the concealed garment.
 ref=min(hem-2 if hem else 124,max(end+4,waist+6))
 L,R=_row_span(a,ref)
 core=a.copy();arms=[]
 for side in (-1,1):
  mask=np.zeros_like(solid)
  for y in range(sy,end+1):
   l,r=_row_span(a,y);edge=l if side<0 else r
   # amount of sleeve: thicker at biceps, narrower at cuff and palm.
   width=round(np.interp(y,[sy,sy+8,waist-6,waist+3,end],[8,11,10,8,7]))
   seam=(edge+width if side<0 else edge-width)
   if y>=waist+2:
    # Preserve the lower garment and exclude any pants pixels alongside
    # a hand. When skin is visible, tighten the contour to the real fingers.
    rr=a[y,:,:3].astype(int)
    skin=((rr[:,0]>rr[:,1]+13)&(rr[:,1]>rr[:,2]+5)&(rr[:,0]>95))|((rr[:,0]==250)&(rr[:,1]==0))
    zone=(X[y]<48 if side<0 else X[y]>=48)&(abs(X[y]-edge)<13)
    hs=np.flatnonzero(skin&zone&solid[y])
    if len(hs):
     seam=int(hs.max()+1 if side<0 else hs.min()-1)
    else:
     seam=min(seam,L) if side<0 else max(seam,R)
   mask[y]=solid[y]&((X[y]<=seam) if side<0 else (X[y]>=seam))
  arm=isolate(im,mask)
  # Reconstruct the garment behind the sleeve only up to the true torso
  # edge. Use same-row original texture, never skin or a cuff.
  for y in range(sy,end+1):
   l,r=_row_span(a,y)
   if y<waist:
    gl=max(l,L-1);gr=min(r,R+1)
    # upper taper: at shoulder the sleeve is naturally joined to body.
    if y<sy+7:gl=l;gr=r
   else:gl=L;gr=R
   row=mask[y];core[y,row]=0
   fill=row&(X[y]>=gl)&(X[y]<=gr)
   valid=solid[y]&~row&(X[y]>=gl+1)&(X[y]<=gr-1)
   cs=np.flatnonzero(valid)
   if not len(cs):continue
   for x in np.flatnonzero(fill):
    xx=cs[np.argmin(abs(cs-x))]
    px=a[y,xx].copy()
    if x==gl or x==gr:px[:3]=(px[:3].astype(float)*.72).astype(np.uint8)
    core[y,x]=px
  # Pin the shoulder while the elbow and hand alternately project
  # forward/back. Small lateral displacement keeps a relaxed pose.
  shoulder=(int(np.where(mask[sy:sy+5])[1].mean()) if mask[sy:sy+5].any() else 48+side*15,sy)
  wrist=(shoulder[0]+side*3,end-3)
  t=2*math.pi*(phase+(6 if side<0 else 0))/12
  lift=round(6*math.sin(t));drift=side*round(2.2*math.cos(t))
  moved=warp(arm,shoulder,wrist,shoulder,(wrist[0]+drift,wrist[1]-lift))
  arms.append((lift,moved))
 # Legs retain the complete original shoe at a stable ankle. The knee
 # moves upward with the forward step; the other foot stays planted.
 core=Image.fromarray(core);b=np.array(core);start=hem-3 if hem else max(waist+4,end+1)
 o=blank()
 for side in (-1,1):
  mask=((X<48) if side<0 else (X>=48))&(Y>=start)&(Y<156)
  leg=isolate(core,mask);z=np.array(leg)
  if hem:
   sample=z[min(hem+3,139)].copy()
   for y in range(start,hem+2):z[y]=sample
  leg=Image.fromarray(z)
  xs=np.flatnonzero(z[min(start+7,138),:,3])
  hx=int(xs.mean()) if len(xs) else 48+side*6
  ax=145; h=(hx,start+1);k=(hx,round((start+ax)/2));ank=(hx,ax)
  t=(phase+(6 if side==1 else 0))%12
  lift=round(8*max(0,math.sin((t-6)*math.pi/6)))
  dx=side*round(1.5*math.sin(t*math.pi/6))
  K=(hx+dx*.5,k[1]-lift*.45);A=(hx+dx,ax-lift)
  o.alpha_composite(warp(crop(leg,start,k[1]+3),h,k,h,K))
  o.alpha_composite(warp(crop(leg,k[1]-3,ax+2),k,ank,K,A))
  o.alpha_composite(offset(crop(leg,ax-2,156),dx,-lift))
 o.alpha_composite(crop(core,0,hem+1 if hem else start+3))
 for _,arm in sorted(arms,key=lambda x:x[0]):o.alpha_composite(arm)
 return o
