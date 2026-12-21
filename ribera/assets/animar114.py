"""Generate 54 frames per character from the approved original pixel sheet.
The neutral sprite is never redrawn. All leg textures come from the corresponding
character/view. Feet remain on a common ground plane; far leg is shaded.
"""
from PIL import Image, ImageEnhance, ImageDraw
import math
from pathlib import Path
base=Path(__file__).parent
import sys
group=sys.argv[1]
src=Image.open(base/(group+'-base.png')).convert('RGBA')
sheet=Image.new('RGBA',(864,960))
# Per-pose garment hems and leg articulation anchors measured on each sprite.
joints=([[55,54,55],[55,54,55],[55,54,55],[55,54,55]]
       if group=='chicos2' else [[65,63,64],[55,54,55],[61,60,61],[55,54,55]])
def seg(im, x0, x1, top):
    a=Image.new('RGBA',(48,80-top))
    a.paste(im.crop((x0,top,x1,78)),(x0,0))
    return a
def shift(im,dx,dy):
    canvas=Image.new('RGBA',im.size)
    canvas.paste(im,(dx,dy))
    return canvas
def tone(im,f):
    a=ImageEnhance.Brightness(im.convert('RGB')).enhance(f).convert('RGBA')
    a.putalpha(im.getchannel('A'))
    return a
def limb(leg,top,hipbob,ankle,footlift,knee=0,shade=1):
    """Integer-pixel, piecewise hip/knee/ankle motion with rigid shoe segment."""
    if shade!=1:leg=tone(leg,shade)
    out=Image.new('RGBA',(48,80))
    last=77-footlift
    start=top+hipbob
    # Toe silhouette moves as one part, rather than stretching with the shin.
    length=74-top
    end=max(start+3,last-3)
    for y in range(start,end+1):
        frac=(y-start)/max(1,end-start)
        ysrc=min(74,top+round(frac*length))
        dx=round((knee*frac*2) if frac<.5 else (knee+(ankle-knee)*(frac-.5)*2))
        row=leg.crop((0,ysrc-top,48,ysrc-top+1))
        out.alpha_composite(row,(dx,y))
    out.alpha_composite(leg.crop((0,75-top,48,78-top)),(ankle,last-2))
    return out
# Near arm polygons in the unshifted profile source, from shoulder to fingertips.
arms=(
 [
 [(21,30),(26,30),(27,38),(27,45),(27,50),(26,54),(22,54),(20,51),(19,44),(20,36)],
 [(20,30),(27,30),(28,38),(28,44),(28,49),(26,54),(22,54),(20,50),(19,43),(19,36)],
 [(20,32),(27,32),(28,39),(28,44),(27,49),(26,54),(22,54),(21,50),(19,44),(19,37)],
 [(20,31),(27,31),(28,38),(28,45),(27,49),(26,54),(22,54),(20,50),(19,44),(19,37)]
 ] if group=='chicos2' else [
 [(23,31),(29,31),(32,38),(32,46),(30,50),(29,55),(24,55),(23,51),(22,43),(22,37)],
 [(20,32),(27,32),(29,38),(29,46),(27,50),(27,55),(22,55),(21,51),(19,46),(19,36)],
 [(23,30),(29,30),(31,38),(31,44),(29,49),(28,55),(23,55),(22,50),(21,43),(22,36)],
 [(22,31),(28,31),(29,39),(29,45),(27,51),(26,55),(22,55),(20,51),(19,44),(20,36)]
 ])
def arm_pose(im,i,v,t,offset):
    if v!=1:return im
    # Mask preserves the original sleeve, wrist and fingers. Swing progresses
    # from zero at the shoulder to 3 pixels at the hand.
    mask=Image.new('L',im.size)
    ImageDraw.Draw(mask).polygon([(x+offset,y) for x,y in arms[i]],fill=255)
    a=im.copy(); fore=Image.new('RGBA',im.size)
    for y in range(30,55):
        xs=[x for x in range(48) if mask.getpixel((x,y)) and im.getpixel((x,y))[3]]
        if not xs:continue
        l,r=min(xs),max(xs)
        for x in xs:
            fore.putpixel((x,y),im.getpixel((x,y)))
            # The torso under the sleeve takes its texture from the nearest
            # untouched column at the same height.
            p=im.getpixel((r+1,y)) if r<47 else (0,0,0,0)
            q=im.getpixel((l-1,y)) if l>0 else (0,0,0,0)
            if p[3]:a.putpixel((x,y),p)
            elif q[3]:a.putpixel((x,y),q)
            else:a.putpixel((x,y),(0,0,0,0))
    swing=round(-3*math.cos(t*math.pi/6))
    for y in range(30,55):
        dx=round(swing*min(1,(y-30)/19))
        a.alpha_composite(fore.crop((0,y,48,y+1)),(dx,y))
    return a
def render(im,i,v,f,offset):
    if f<6:
        # Breath is expressed only in the upper torso; both feet stay fixed.
        if f not in (2,3):return im.copy()
        top=joints[i][v]
        a=im.copy()
        a.paste((0,0,0,0),(0,0,48,top))
        a.alpha_composite(im.crop((0,0,48,top)),(0,-1))
        # Fill the one-row seam using the garment texture.
        a.alpha_composite(im.crop((0,top-1,48,top)),(0,top-1))
        return a
    t=f-6
    top=joints[i][v]
    bob=[0,0,-1,-1,0,0]*2
    dy=bob[t]
    im=arm_pose(im,i,v,t,offset)
    out=Image.new('RGBA',(48,80))
    stride=[7,6,4,1,-2,-5,-7,-6,-3,1,4,6]
    lifts=[0,0,0,0,0,0,0,2,4,5,4,2]
    near=[]
    for s in [1,-1]:
        phase=(t+(6 if s==1 else 0))%12
        if v==1:
            raw=seg(im,0,48,top)
            dx=stride[phase]
            lift=lifts[phase]
            # Knee bends on the forward swing of the airborne foot.
            knee=round(dx*.48)+round(lift*.45)
            near.append(limb(raw,top,dy,dx,lift,knee,.70 if s==1 else 1))
        else:
            # Distinct left/right pants, socks and shoes remain textured.
            split=24
            raw=seg(im,0 if s==-1 else split,split if s==-1 else 48,top)
            lift=[0,0,0,1,2,3,4,4,3,2,1,0][phase]
            dx=round(s*math.sin(phase*math.pi/6)*.8)
            near.append(limb(raw,top,dy,dx,lift,0))
    for a in near:out.alpha_composite(a)
    out.alpha_composite(im.crop((0,0,48,top)),(0,dy))
    return out
for i in range(4):
    for v in range(3):
        im=src.crop((i*48,v*80,i*48+48,v*80+80))
        # Align the shoes in profile; account for the longer hair at the back.
        if v==1:
            bounds=im.crop((0,72,48,78)).getbbox()
            offset=26-round((bounds[0]+bounds[2]-1)/2)
            im=shift(im,offset,0)
        else:
            bounds=im.crop((0,72,48,78)).getbbox()
            offset=24-round((bounds[0]+bounds[2]-1)/2)
            im=shift(im,offset,0)
        for f in range(18):
            sheet.alpha_composite(render(im,i,v,f,offset),(48*f,80*(3*i+v)))
sheet.save(base/(group+'.png'),optimize=True)
