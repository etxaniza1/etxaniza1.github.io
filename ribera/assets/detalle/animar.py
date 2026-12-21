"""Animation atlas generator at native 96x160; pose dimensions and durations
are identical to original 48x80 assets. The body and face textures come
from the detailed base art, not interpolated enlarged game images.
Run: python assets/detalle/animar.py
"""
from PIL import Image, ImageDraw, ImageEnhance
import math, ast
from pathlib import Path
BASE=Path(__file__).parent
S=2
W,H=48*S,80*S
GROUPS={'nuevos':'animar.py','chicos':'animar103.py','chicas':'animar103.py','chicos2':'animar114.py','chicas2':'animar114.py'}
def configs(group):
    # Reuse the original measured anatomy and anchor data without rewriting it.
    tree=ast.parse((BASE.parent/GROUPS[group]).read_text())
    out={'group':group}
    for st in tree.body:
        if isinstance(st,ast.Assign) and isinstance(st.targets[0],ast.Name) and st.targets[0].id in ('joints','arms'):
            out[st.targets[0].id]=eval(compile(ast.Expression(st.value),'<anchors>','eval'),{'__builtins__':{}},out)
    return out['joints'],out['arms']
def moved(im,dx,dy):
    out=Image.new('RGBA',im.size);out.paste(im,(dx,dy));return out
def segment(im,l,r,top):
    out=Image.new('RGBA',(W,H-top));out.paste(im.crop((l,top,r,78*S)),(l,0));return out
def limb(leg,top,bob,ankle,lift,knee=0,shade=1):
    if shade!=1:
        alpha=leg.getchannel('A');leg=ImageEnhance.Brightness(leg.convert('RGB')).enhance(shade).convert('RGBA');leg.putalpha(alpha)
    out=Image.new('RGBA',(W,H))
    start=top+bob;last=78*S-1-lift;end=max(start+3*S,last-3*S)
    for y in range(start,end+1):
        frac=(y-start)/max(1,end-start)
        sy=min(75*S-1,top+round(frac*(75*S-1-top)))
        dx=round(knee*frac*2 if frac<.5 else knee+(ankle-knee)*(frac-.5)*2)
        out.alpha_composite(leg.crop((0,sy-top,W,sy-top+1)),(dx,y))
    out.alpha_composite(leg.crop((0,75*S-top,W,78*S-top)),(ankle,last-3*S+1))
    return out
def arm_pose(im,polygon,phase,offset):
    mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon([(x*S+offset,y*S) for x,y in polygon],fill=255)
    a=im.copy();fore=Image.new('RGBA',im.size)
    for y in range(30*S,55*S):
        xs=[x for x in range(W) if mask.getpixel((x,y)) and im.getpixel((x,y))[3]]
        if not xs:continue
        l,r=min(xs),max(xs)
        for x in xs:
            fore.putpixel((x,y),im.getpixel((x,y)))
            p=im.getpixel((r+1,y)) if r<W-1 else (0,0,0,0)
            q=im.getpixel((l-1,y)) if l>0 else (0,0,0,0)
            a.putpixel((x,y),p if p[3] else q if q[3] else (0,0,0,0))
    swing=round(-3*S*math.cos(phase*math.pi/6))
    for y in range(30*S,55*S):
        dx=round(swing*min(1,(y-30*S)/(19*S)))
        a.alpha_composite(fore.crop((0,y,W,y+1)),(dx,y))
    return a
def frame(im,top,polygon,v,f,offset,split):
    if f<6:
        if f not in (2,3):return im.copy()
        a=im.copy();a.paste((0,0,0,0),(0,0,W,top))
        a.alpha_composite(im.crop((0,0,W,top)),(0,-S))
        a.alpha_composite(im.crop((0,top-S,W,top)),(0,top-S))
        return a
    t=f-6
    dy=[0,0,-1,-1,0,0][t%6]*S
    if v==1:im=arm_pose(im,polygon,t,offset)
    out=Image.new('RGBA',(W,H))
    stride=[7,6,4,1,-2,-5,-7,-6,-3,1,4,6]
    lifts=[0,0,0,0,0,0,0,2,4,5,4,2]
    for side in [1,-1]:
        phase=(t+(6 if side==1 else 0))%12
        if v==1:
            raw=segment(im,0,W,top)
            dx=stride[phase]*S;lift=lifts[phase]*S
            knee=round(dx*.48+lift*.45)
            result=limb(raw,top,dy,dx,lift,knee,.70 if side==1 else 1)
        else:
            raw=segment(im,0 if side==-1 else split,split if side==-1 else W,top)
            lift=[0,0,0,1,2,3,4,4,3,2,1,0][phase]*S
            dx=round(side*math.sin(phase*math.pi/6)*.8*S)
            result=limb(raw,top,dy,dx,lift)
        out.alpha_composite(result)
    out.alpha_composite(im.crop((0,0,W,top)),(0,dy))
    return out
def animate(group):
    joints,arms=configs(group)
    src=Image.open(BASE/f'{group}-base.png').convert('RGBA')
    low=Image.open(BASE.parent/f'{group}-base.png').convert('RGBA')
    out=Image.new('RGBA',(18*W,12*H))
    for i in range(4):
        for v in range(3):
            im=src.crop((W*i,H*v,W*(i+1),H*(v+1)))
            lo=low.crop((48*i,80*v,48*(i+1),80*(v+1)))
            bounds=lo.crop((0,72,48,78)).getbbox()
            offset=((26 if v==1 else 24)-round((bounds[0]+bounds[2]-1)/2))*S
            im=moved(im,offset,0)
            for f in range(18):
                split=(25 if group=='nuevos' and i==3 and v==0 else 24)*S
                out.alpha_composite(frame(im,joints[i][v]*S,arms[i],v,f,offset,split),(W*f,H*(i*3+v)))
    out.save(BASE/f'{group}.png',optimize=True)
if __name__=='__main__':
    for group in GROUPS:animate(group)
