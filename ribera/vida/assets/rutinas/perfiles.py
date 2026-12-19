"""Rebuild side/back movements from the original native-pixel gait cels.
School jackets/skirts retain the v137 design. The front row is untouched."""
from crear import *
from scipy.ndimage import binary_fill_holes, distance_transform_edt, binary_dilation
import shutil
def source_frame(i,v,f):
 if i==24:return original(i,v)
 return sources[i//4].crop((f*W,(i%4*3+v)*H,(f+1)*W,(i%4*3+v+1)*H))
def heal(i,v,im):
 a=np.array(im); orig=np.array(original(i,v)); r,g,b=orig[:,:,:3].astype(int).transpose(2,0,1)
 y,x=np.indices((H,W))
 # Remove collars of civilian outfits that survived the head cut.
 body=np.array(compose_body(i,v))
 if i==17:
  # Burgundy scarf is not hair. Retain the actual rounded bob silhouette.
  m=(y>=52)&(y<=66)&(r>g+19)&(r>b+8)&(r<130)&(x>27)&(x<72)
  m &= ((y>=58) | ((v==1)&(x>48)&(y>=53)))
  a[m]=body[m]
  if v==2:
   # The scarf is a horizontal band immediately below the bob.
   m=(y>=54)&(y<=63)&(x>=26)&(x<=70)&(r>g+15)&(r>b+8)
   a[m]=body[m]
 if i==22 and v==1:
  m=(y>=49)&(y<=58)&(x<40)&(orig[:,:,3]>0)
  a[m]=body[m]
 if i==17:
  # Blue shirt seam, visible under scarf in the rear profile.
  m=(y>=52)&(y<=71)&(b>r+8)&(g>r+5)&(x>27)&(x<70)&(np.all(a==orig,axis=2))
  a[m]=body[m]
 if i==16:
  m=(y>=49)&(y<72)&(b>r+6)&(g>r+5)&(x>28)&(x<65)
  a[m]=body[m]
 if i==0:
  m=(y>=66)&(y<96)&(r>g+18)&(g>b+9)&(r>100)
  a[m]=body[m]
 # Restore the complete genuine ponytail/braid from source. Its silhouette
 # is extracted from the source palette, not the old jacket.
 if i in (0,10,16,18,24):
  h=np.array(head_layer(i,v));rr,gg,bb=h[:,:,:3].astype(int).transpose(2,0,1)
  region=np.zeros((H,W),bool)
  for poly in locks[i][v]:
   mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon(poly,fill=255);region|=np.array(mask)>0
  # Each hair cluster may contain tiny 1–3px gaps from the old colour key.
  # Heal only enclosed holes, using adjacent hair texels rather than black.
  hm=(h[:,:,3]>0)&region
  holes=binary_fill_holes(hm)&~hm&region
  lab,n=label(holes)
  counts=np.bincount(lab.ravel());small=(lab>0)&(counts[lab]<=8)
  if hm.any():
   # Residual civilian orange/brown threads on dark braids and bag strap
   # on Vega: recolour only original texels within the hair mask.
   same=np.all(a==orig,axis=2)
   if i in (10,18,24):
    bad=(r>g+8)&(r>b+9)&(r>55)&(y>cuts[i][v]+1)&region&same
    good=hm&~((rr>gg+8)&(rr>bb+9)&(rr>55))
   elif i==0:
    bad=(r>g+20)&(g>b+5)&(r>75)&(y>65)&region&same
    good=hm&~((rr>gg+20)&(gg>bb+5)&(rr>75))
   else:bad=np.zeros_like(hm);good=hm
   if good.any():
    _,ix=distance_transform_edt(~good,return_indices=True)
    a[bad]=h[ix[0][bad],ix[1][bad]]
   _,ix=distance_transform_edt(~hm,return_indices=True)
   a[small]=h[ix[0][small],ix[1][small]]
 # Remove stray old pale shirt/skin below the chin on profile and at nape,
 # except where it genuinely belongs to the neck itself.
 # Small enclosed alpha holes at seams are not intentional scenery.
 if i in (0,10,16,18,24):
  opaque=a[:,:,3]>0;holes=binary_fill_holes(opaque)&~opaque&(y<110)
  labs,_=label(holes);counts=np.bincount(labs.ravel());small=(labs>0)&(counts[labs]<=14)
  if small.any():
   _,ix=distance_transform_edt(~opaque,return_indices=True);a[small]=a[ix[0][small],ix[1][small]]
 return clean(Image.fromarray(a))
def compose_body(i,v):
 tid=int(i in girls);cut=cuts[i][v];t=template(tid,v)
 tc=([53,58,53] if tid else [53,57,53])[v]
 y0=cut-3;z=Image.new('RGBA',(W,H));z.alpha_composite(t.crop((0,tc,W,156)).resize((W,156-y0),Image.Resampling.NEAREST),(0,y0))
 return z
def lower(i,v,f,top,dy):
 girl=i in girls; donor=22 if girl else 23
 src=np.array(source_frame(donor,v,f))
 rr,gg,bb=src[:,:,:3].astype(int).transpose(2,0,1)
 yy,xx=np.indices((H,W))
 start=115 if girl else 104
 if girl:
  skin=(rr>gg+25)&(gg>bb+10)&(rr>120)&(yy>=113)&(yy<=137)
  # Only the knee/leg region; no pixels of the animated donor skirt.
  near=binary_dilation(skin,iterations=3)
  src[(yy>=start)&(yy<125)&~near,3]=0
  src[skin,:3]=np.clip(np.array(tones[i])+np.where((rr[skin]>230)[:,None], [14,12,10],[-35,-29,-23]),0,255)
  fabric=(bb>rr+4)&(src[:,:,3]>0)&(yy>=start)&~skin
  src[fabric,:3]=np.clip(src[fabric,:3].astype(int)*.78+[10,10,8],0,255)
 else:
  fabric=(bb>rr+4)&(src[:,:,3]>0)&(yy>=start)
  src[fabric,:3]=np.clip(src[fabric,:3].astype(int)*.78+np.array([8,8,7]),0,255)
 crop=Image.fromarray(src).crop((0,start,W,156))
 # Fit the donor gait to the actual uniform hem, not the head.
 y0=top-(4 if girl else 5)
 h=156-y0
 crop=crop.resize((W,h),Image.Resampling.NEAREST)
 return crop,y0
def render(i,v,f,im,top):
 if i==23:return clean(source_frame(i,v,f)) # original Zen cels: no synthetic gait
 dy=-1 if f in (2,3) or f>=6 and (f-6)%6 in (2,3) else 0
 if f<6:return move(im,0,dy)
 # Original lower-body cels have the correct alternating silhouette.
 legs,y0=lower(i,v,f,top,dy)
 out=Image.new('RGBA',(W,H));out.alpha_composite(legs,(0,y0))
 # Preserve the actual plaid hem over the donor skirt transition.
 upper=im.crop((0,0,W,top+1))
 out.alpha_composite(upper)
 return clean(move(out,0,dy))
def main():
 for j in range(7):
  path=ROOT/f'uniformes{j}.png';atlas=Image.open(path).convert('RGBA')
  for k,i in enumerate(range(j*4,min(len(names),j*4+4))):
   for v in (1,2):
    if i==23:im,top=original(i,v),112
    else:
     im,top=compose(i,v);im=heal(i,v,im)
     if i==24 and v==1:im,top=align_height(im,top)
    for f in range(18):
     pos=(W*f,H*(k*3+v));atlas.paste(render(i,v,f,im,top),pos)
  atlas.save(path,optimize=True)
 # Civil Zen uses same original cels as school, with the original
 # recolouring applied to each pose (including walking arm movement).
 # Keep existing civil front, correct side/back using original exact gait.
 path=ROOT/'zen-civil.png';atlas=Image.open(path).convert('RGBA')
 for v in (1,2):
  for f in range(18):
   im=source_frame(23,v,f)
   a=np.array(im);r,g,b=a[:,:,:3].astype(int).transpose(2,0,1);y,x=np.indices((H,W))
   m=(a[:,:,3]>0)&(y>=58)&(b>r+9)&(g>r+4)&(r>30)
   if v==2:m&=y>=88
   a[m,:3]=np.clip(a[m,:3].astype(int)*.75+[8,8,12],0,255)
   if v==1:
    zone=(y>=58)&(y<=81)&(x>=47)&(x<=62)
    shirt=zone&(a[:,:,3]>0)&((r>155)|((r>g+22)&(r>b+15)&(r>85)))
    a[shirt,:3]=np.where((r[shirt]>155)[:,None],[72,73,87],[48,49,60])
   atlas.paste(clean(Image.fromarray(a)),(f*W,v*H))
 atlas.save(path,optimize=True)
if __name__=='__main__':main()
