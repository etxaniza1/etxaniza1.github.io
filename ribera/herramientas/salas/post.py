"""Postproceso: reduce a pixel de arte, contornea cada objeto y ajusta el color."""
import numpy as np, cv2
def post(src,name,pase='c'):
    c=cv2.imread(f'{src}/{name}_{pase}.png',cv2.IMREAD_UNCHANGED); ids=cv2.imread(f'{src}/{name}_i.png',cv2.IMREAD_UNCHANGED)[:,:,2].astype(np.int32)
    h,w=ids.shape; a=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
    rgb=a[:,:,:3]; al=a[:,:,3]
    blur=cv2.GaussianBlur(rgb,(0,0),1.1); rgb=np.clip(rgb+(rgb-blur)*.55,0,255)
    # contorno: el pixel exterior de cada pieza se oscurece hacia un tono frio
    edge=np.zeros((h,w),bool)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        q=np.roll(ids,(dy,dx),(0,1)); edge|=(ids!=q)&(ids>0)
    ink=np.array([46,30,38],np.float32); rgb[edge]=rgb[edge]*.42+ink*.45
    hsv=cv2.cvtColor(rgb.astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); hsv[:,:,1]=np.clip(hsv[:,:,1]*1.02,0,255); rgb=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
    # rampas de color cortas, como en pixel art
    rgb=np.clip(np.round(rgb/7)*7,0,255)
    out=np.dstack([rgb,np.where(al>127,255,0)]).astype(np.uint8); return out,ids.astype(np.uint8)
