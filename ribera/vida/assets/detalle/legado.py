"""Preserve original four actors' motion; restore their original hand/face art
at twice the texture grid, with dedicated iris pixels for Zen."""
from PIL import Image,ImageDraw
import numpy as np
from pathlib import Path
BASE=Path(__file__).parent
LOW=BASE.parents[2]/'motion.png'
W,H=96,160
def scale2x(im):
    x=np.array(im.convert('RGBA')); a=np.pad(x,((1,1),(1,1),(0,0)),mode='edge')
    b=a[:-2,1:-1];d=a[1:-1,:-2];e=a[1:-1,1:-1];f=a[1:-1,2:];h=a[2:,1:-1]
    same=lambda p,q:np.all(p==q,axis=2)
    edge=~same(b,h)&~same(d,f)
    out=np.zeros((H,W,4),dtype=np.uint8)
    for yy,xx,p,q in [(0,0,d,b),(0,1,b,f),(1,0,d,h),(1,1,h,f)]:
        out[yy::2,xx::2]=np.where((edge&same(p,q))[:,:,None],p,e)
    return Image.fromarray(out)
def zen_eyes(im,side,lean,bob):
    # 8x6 iris/whites in the original eye footprint. No new facial proportions.
    palette={'D':'#201527','P':'#561c74','M':'#9636bd','V':'#c36af0','L':'#e6b1ff','W':'#fff0d9','S':'#bc7659','H':'#e59c73'}
    front=['DDDDDDDD','WPPPPWWS','WPMMPWWS','WPLMPWWS','WMVVVWWH','HWWVVWHS']
    profile=['DDDDDDDH','WWPPPDHS','WWPMMDHS','WWPLMDHS','HWMVVDHS','HHWVVWHS']
    draw=ImageDraw.Draw(im)
    for xx in ([29] if side else [18,26]):
        for y,line in enumerate(profile if side else front):
            for x,ch in enumerate(line):
                draw.point(((xx+lean)*2+x,(20+bob)*2+y),fill=palette[ch])
def run():
    old=Image.open(LOW).convert('RGBA')
    heads=Image.open(BASE/'cabezas.png').convert('RGBA')
    whole=Image.new('RGBA',(W*18,H*12))
    for k in range(4):
        for v in range(3):
            cut=[33,32,32][k] if k<3 else 0
            for f in range(18):
                frame=old.crop((f*48,(k*3+v)*80,(f+1)*48,(k*3+v+1)*80))
                im=scale2x(frame)
                walk=f>=6;t=(f-6)%12
                bob=([0,1,1,0,-1,-1]*2)[t] if walk else [0,-1,-1,-1,0,0][f]
                lean=0 if v==1 or not walk else [-1,-1,-1,-1,0,0,1,1,1,1,0,0][t]
                if k<3:
                    # Only restore the original top/head region; animated clothing stays.
                    height=(cut-3)*2
                    end=height+2*bob
                    im.paste((0,0,0,0),(0,0,W,end))
                    head=heads.crop((v*W,k*H,(v+1)*W,k*H+height))
                    im.alpha_composite(head,(lean*2,bob*2))
                    if f==5 and v!=2:
                        eyes=([[(19,22),(26,22)],[(18,20),(26,20)],[(20,20),(27,20)]][k] if v==0 else [[(29,21)],[(28,19)],[(30,19)]][k])
                        blink=scale2x(frame)
                        for x,y in eyes:
                            r=(x*2,y*2,(x+4)*2,(y+4)*2)
                            im.paste(blink.crop(r),r[:2])
                elif v!=2 and f!=5:zen_eyes(im,v==1,lean,bob)
                whole.alpha_composite(im,(f*W,(k*3+v)*H))
    whole.save(BASE/'personas.png',optimize=True)
if __name__=='__main__':run()
