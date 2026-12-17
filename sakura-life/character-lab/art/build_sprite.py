"""Generate native-resolution RGBA sprite atlas layers from an original turnaround.
No interpolation at runtime; each layer is independently replaceable and recolorable."""
from PIL import Image, ImageDraw
from collections import Counter
import os, math, colorsys, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
src=Image.open(sys.argv[1]).convert('RGB')
W,H=40,64
# Source has four poses on a uniform cool lavender field. Separate foreground by hue.
def background(c):
 r,g,b=c
 return b>r+9 and b>g+13 and r>135 and g>120
ranges=[(100,480),(480,870),(870,1300),(1300,1700)]
palette={
 'ink':[(34,22,30),(52,35,39)],
 'hair':[(48,29,30),(76,45,38),(105,65,49),(137,87,63),(166,112,83)],
 'skin':[(134,69,55),(180,103,71),(218,144,90),(247,183,120),(255,212,159)],
 'jacket':[(76,53,22),(116,86,28),(162,123,42),(190,150,62),(220,179,93)],
 'shirt':[(116,88,66),(189,164,117),(239,218,170),(255,239,203)],
 'pants':[(43,35,44),(58,49,60),(79,69,81),(105,94,105)],
 'shoe':[(48,33,38),(70,53,52),(158,125,94),(234,208,158),(255,236,198)],
 'eye':[(46,33,30),(92,58,43),(250,224,182)]}
def closest(c,p):
 return min(p,key=lambda q:sum((a-b)**2 for a,b in zip(c,q)))
def segment(c,y,x,d):
 r,g,b=c
 if y<19:
  if y<10:return 'hair'
  if r>g+27 and g>b+13 and r>135 and r-g>(g-b)*.72:return 'skin'
  if 11<=y<=15 and (r+g+b)>625 and d!=2:return 'eye'
  if d in [0,1,3] and 11<=y<=15 and (abs(x-20)<7) and r<105 and abs(r-g)<45 and b<100:return 'eye'
  return 'hair'
 if 19<=y<=24 and r>g+30 and g>b+13 and r>135 and r-g>(g-b)*.72:return 'skin'
 if y>=57:return 'shoe'
 if y>=36 and r>g+29 and g>b+13 and r>135:return 'skin'
 if y>=40:return 'pants'
 if y<42 and r>g and g>b+23 and r>90 and (r-g)<65:
  return 'shirt' if (r+g+b)>520 and b>110 else 'jacket'
 if y<=42 and r>160 and g>130 and b>95:return 'shirt'
 return 'jacket'
names=['hair','skin','eye','jacket','shirt','pants','shoe']
# Layer order preserved by exact disjoint pixel membership.
poses=[]
for d,(lo,hi) in enumerate(ranges):
 crop=src.crop((lo,0,hi,src.height))
 mask=Image.new('L',crop.size);mask.putdata([0 if background(c) else 255 for c in crop.getdata()])
 box=mask.getbbox();crop=crop.crop(box);mask=mask.crop(box)
 crop.putalpha(mask)
 # sample direct to a single native pixel per cell, preserving each view's silhouette.
 nh=59; nw=round(crop.width/crop.height*nh*1.12)
 crop=crop.resize((nw,nh),Image.Resampling.NEAREST)
 sprite=Image.new('RGBA',(W,H));sprite.alpha_composite(crop,((W-nw)//2,2))
 layers={n:Image.new('RGBA',(W,H)) for n in names}
 for y in range(H):
  for x in range(W):
   r,g,b,a=sprite.getpixel((x,y))
   if not a:continue
   n=segment((r,g,b),y,x,d)
   if max(r,g,b)<65:
    color=closest((r,g,b),palette['ink'])
   else:color=closest((r,g,b),palette[n])
   layers[n].putpixel((x,y),(*color,255))
 poses.append(layers)
# One atlas per component, 6 animation frames × 4 view rows (S,W,N,E).
# Footfall cycles reuse the reference-defined upper body and offset independent leg pixels.
def motion(img,part,d,frame):
 if frame==0:return img.copy()
 phase=(frame-1)%5;step=[0,1,0,-1,0][phase];lift=[0,1,1,0,0][phase]
 out=Image.new('RGBA',(W,H))
 for y in range(H):
  for x in range(W):
   p=img.getpixel((x,y))
   if p[3]==0:continue
   nx,ny=x,y
   if part in ('pants','shoe') and y>=42:
    if d%2==0:
     side=-1 if x<W//2 else 1
     if part=='shoe' or y>48:
      ny-=max(0,side*step)*2
      nx+=side*int((y-42)/12)*abs(step)
    else:
     nx+=round((y-42)/9)*step
     ny-=lift if y>54 else 0
   elif part in ('hair','skin','eye','jacket','shirt'):
    ny-=lift
   if 0<=nx<W and 0<=ny<H:out.putpixel((nx,ny),p)
 return out
for part in names:
 atlas=Image.new('RGBA',(W*6,H*4))
 for d,ls in enumerate(poses):
  for f in range(6):
   atlas.alpha_composite(motion(ls[part],part,d,f),(f*W,d*H))
 atlas.save(ROOT/'assets'/f'{part}.png')
# Hair options: alternate native shapes; trim top spikes and sides for cropped hair,
# and add a precise fringe for swept hair, keeping face pixels separate.
base=Image.open(ROOT/'assets/hair.png')
for style in ['short','swept']:
 atlas=base.copy()
 for d in range(4):
  for f in range(6):
   x0,y0=f*W,d*H
   cell=atlas.crop((x0,y0,x0+W,y0+H))
   if style=='short':
    p=cell.load()
    for y in range(9):
     for x in range(W):
      if y<4 or (y<8 and abs(x-W//2)>7):p[x,y]=(0,0,0,0)
    # compress upward strokes downward with a rounded cropped silhouette.
    dr=ImageDraw.Draw(cell);dr.polygon([(14,7),(16,5),(23,5),(26,8),(27,11),(13,11)],fill=palette['hair'][1]);dr.line([(16,6),(22,6),(25,8)],fill=palette['hair'][3],width=1)
   else:
    dr=ImageDraw.Draw(cell);dr.polygon([(13,10),(17,6),(23,5),(27,8),(27,12),(21,9),(16,12)],fill=palette['hair'][2]);dr.line([(16,9),(20,6),(24,7)],fill=palette['hair'][3])
   atlas.paste(cell,(x0,y0))
 atlas.save(ROOT/'assets'/f'hair-{style}.png')
# Separate school backpack, shared pivot and native resolution.
bag=Image.new('RGBA',(W*6,H*4))
for d in range(4):
 for f in range(6):
  c=Image.new('RGBA',(W,H));dr=ImageDraw.Draw(c);y=28-(1 if f in (2,3) else 0)
  ink=(47,31,37,255);mid=(126,50,53,255);hi=(167,72,66,255);shade=(90,37,48,255)
  if d==2:
   dr.rounded_rectangle((13,y,26,y+16),radius=3,fill=ink);dr.rectangle((14,y+3,25,y+14),fill=mid);dr.rectangle((15,y+4,24,y+6),fill=hi);dr.rectangle((15,y+10,24,y+14),fill=shade);dr.line((15,y+10,24,y+10),fill=hi)
  elif d==0:
   dr.line((13,y,13,y+10),fill=ink,width=3);dr.line((26,y,26,y+10),fill=ink,width=3);dr.line((13,y,13,y+9),fill=hi,width=1);dr.line((26,y,26,y+9),fill=hi,width=1)
  elif d==1:
   dr.rounded_rectangle((24,y,30,y+14),radius=2,fill=ink);dr.rectangle((25,y+2,29,y+12),fill=mid);dr.line((25,y+3,29,y+3),fill=hi)
  else:
   dr.rounded_rectangle((9,y,15,y+14),radius=2,fill=ink);dr.rectangle((10,y+2,14,y+12),fill=mid);dr.line((10,y+3,14,y+3),fill=hi)
  bag.alpha_composite(c,(f*W,d*H))
bag.save(ROOT/'assets/bag.png')
# Preview composed from exported layers, not a mock rendering.
out=Image.new('RGBA',(W*4,H),(0,0,0,0))
for d,l in enumerate(poses):
 for n in names:out.alpha_composite(l[n],(d*W,0))
out.resize((W*4*5,H*5),Image.Resampling.NEAREST).save(ROOT/'art/turnaround-preview.png')
