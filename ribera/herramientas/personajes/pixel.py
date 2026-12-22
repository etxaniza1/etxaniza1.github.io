"""Convierte la lectura del cuerpo 3D (material, tono, relieve) en pixel art: paletas cortas, contorno, brillos y cara a mano."""
import numpy as np, subprocess, os
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__))+'/'; TMP=os.environ.get('TMP_PJ','/tmp')+'/'
hx=lambda s:[tuple(int(q[i:i+2],16) for i in(1,3,5)) for q in s.split()]
RAMP={1:hx('#4a1f27 #8e4640 #c97a5c #eaa982 #f9cfa6'),2:hx('#260b17 #561a24 #8f2f2a #c14f2c #e4803f'),3:hx('#3b1d1a #7d4520 #b97622 #dfa22e #f5cb57'),4:hx('#0f2530 #1c4550 #2f6c6e #4f978a #86c0a2'),5:hx('#4b3a48 #8a7378 #c0a898 #e6d4b8 #fbf1da'),6:hx('#10112a #1c2247 #2f3b6c #4a5c94 #6d82b8'),7:hx('#0e1228 #1b2646 #2d4069 #46618f #6b88b0'),9:hx('#1d0813 #571222 #96222f #cc3d3a #ef775a'),10:hx('#1f1620 #54474c #a08f80 #d9c9ae #f2e6cc'),11:hx('#0f2530 #1c4550 #2f6c6e #4f978a #86c0a2'),12:hx('#3a2a33 #6d5a5a #b7a48f #f2e6cc #fffaf0')}
CORTE=(.22,.42,.62,.86); CONT=(18,8,16); BRI={2:(255,196,122),9:(255,214,190)}
OJO=[ # ojo de frente: . nada, k pestana, w blanco, s blanco en sombra, d iris oscuro, i iris, c iris claro, l luz, p pupila, b parpado
"...kkkkkkk..",".kkkkkkkkkk.","kkksddddddkk","k.ksldppddsk","..kwllppdiwk","..kwldppiiwk","..kwiippiiwk","..kwiiiiicwk","...wiicccw..","...bccccb..."]
MED=["............","............","............","...kkkkkkk..",".kkkkkkkkkkk","k.ksddppdskk","..kwiippiiwk","..kwiiiccwk.","...bccccb...","............"]
CER=["............","............","............","............","............","............",".kk......kk.","..kkkkkkkk..","....bbbb....","............"]
OJL=["..kkkkk",".kkkkkk",".ksdddk","..sldpk","..wlppk","..wdppk","..wiipk","..wiiik","...wcck","...bcc."]
OLM=[".......",".......",".......","..kkkkk",".kkkkkk","..sdppk","..wiipk","..wiick","...bcc.","......."]
OLC=[".......",".......",".......",".......",".......",".......",".k...kk","..kkkk.","......."," ......".replace(" ",".")]
COL=dict(k=(44,12,24),w=(253,246,232),s=(198,176,180),d=(14,66,84),i=(28,128,132),c=(112,214,186),l=(255,255,255),p=(8,28,44),b=(201,122,92))
def lee(an,f,n,yaw):
    p=TMP+f'c_{an}_{f}_{int(yaw)}.raw'
    subprocess.run([AQUI+'personaje',an,str(f),str(n),str(yaw),p],check=True); a=np.fromfile(p,np.float32); os.remove(p); return a[:-4].reshape(768,480,7),a[-4:]
def pixela(d,ex,yaw,dep=False):
    H,W=256,160; g=d.reshape(H,3,W,3,7).transpose(0,2,1,3,4).reshape(H,W,9,7); ide=g[...,0].astype(int); sub=g[...,1].astype(int); key=ide*100+sub; op=(ide>0).sum(2)>=5
    out=np.zeros((H,W),int); K=np.zeros((H,W),int)
    s=np.sort(key,2); best=np.zeros((H,W),int); bc=np.zeros((H,W),int)
    for k in range(9):
        c=(key==s[:,:,k:k+1]).sum(2)*(s[:,:,k]>0); m=c>bc; best[m]=s[:,:,k][m]; bc[m]=c[m]
    K=np.where(op,best,0); w=(key==K[:,:,None])&(ide>0); n=np.maximum(w.sum(2),1); av=lambda j:(g[...,j]*w).sum(2)/n; T,Z,NX,NY,NZ=av(2),av(3),av(4),av(5),av(6); I=K//100; S=K%100
    rib=(I==104); I=np.where(rib,4,I)
    # tono -> escalon, con limpieza de pixeles sueltos dentro de cada pieza
    Q=np.zeros((H,W),int)
    aj={1:.10,5:.07,2:.0,9:.02,3:.03}
    TT=T+np.vectorize(lambda q:aj.get(q,0.))(I)
    for c in CORTE: Q+=(TT>c)
    cara=(I==1)&(S==1); Q=np.where(cara,np.where(TT>.80,3,np.where(TT>.46,3,np.where(TT>.26,2,1))),Q)
    for _ in range(2):
        P=np.pad(Q,1,mode='edge'); KK=np.pad(K,1); nb=[(P[1+a:H+1+a,1+b:W+1+b],KK[1+a:H+1+a,1+b:W+1+b]==K) for a,b in((0,1),(0,-1),(1,0),(-1,0))]; ig=sum(((q==Q)&m).astype(int) for q,m in nb); alt=nb[0][0]; 
        for q,m in nb: alt=np.where(m,q,alt)
        Q=np.where((ig==0)&(K>0),alt,Q)
    # lineas interiores: donde una pieza tapa a otra, la de detras lleva la linea
    lin=np.zeros((H,W),int)
    for a,b in((0,1),(0,-1),(1,0),(-1,0)):
        KN=np.zeros_like(K); ZN=np.full_like(Z,-99); sy=slice(max(0,-a),H-max(0,a)); ty=slice(max(0,a),H-max(0,-a)); sx=slice(max(0,-b),W-max(0,b)); tx=slice(max(0,b),W-max(0,-b)); KN[sy,sx]=K[ty,tx]; ZN[sy,sx]=Z[ty,tx]
        dif=(KN>0)&(K>0)&(KN!=K); mismo=(KN//100==I); lin=np.maximum(lin,np.where(dif&(ZN-Z>(1.6 if 1 else 0)),np.where(mismo,1,2),0))
    out=np.zeros((H,W,4),np.uint8)
    for i,r in RAMP.items():
        m=I==i; q=Q.copy()
        if i==2: q=np.where(lin==1,np.minimum(q,1),q)
        else: q=np.where(lin==1,np.minimum(q,1),q)
        q=np.where(lin==2,0,q); R=np.array(r,np.uint8); out[m,:3]=R[q[m]]; out[m,3]=255
    # brillo del pelo: anillo quebrado; brillo de las botas
    yy,xx=np.mgrid[0:H,0:W]; cx,cy=80+ex[0],240-ex[1]; pic=np.array([0,1,2,3,3,2,0,1,3,2,1,0,2,3,1,0])[(xx+S*5)%16]
    al=(I==2)&(lin==0)&(NY>.50+pic*.03)&(NY<.74+pic*.012)&(T>.60)&(NZ>.18)&(yy<cy-4); out[al,:3]=BRI[2]; al2=(I==2)&(lin==0)&~al&(NY>.42)&(NY<.82)&(T>.55)&(yy<cy-2); out[al2,:3]=RAMP[2][4]
    bt=(I==9)&(NX<-.35)&(NX>-.72)&(NY>-.1)&(NY<.45)&(NZ>.55)&(lin==0); out[bt,:3]=BRI[9]
    # cara
    lado=0 if yaw==0 else 1 if yaw==90 else -1 if yaw==270 else None
    if lado is not None:
        piel=(I==1)&(S==1); par=ex[2]
        def pinta(M,x0,y0,fl=False):
            for j,r in enumerate(M):
                r=r[::-1] if fl else r
                for i,ch in enumerate(r):
                    if ch=='.': continue
                    x,y=x0+i,y0+j
                    if 0<=x<W and 0<=y<H and piel[y,x]: out[y,x,:3]=COL[ch]
        X,Y=int(round(cx)),int(round(cy)); E,L_=(OJO,OJL) if par<.4 else (MED,OLM) if par<.9 else (CER,OLC)
        ro=(236,132,110)
        def pon(x,y,c):
            if 0<=x<W and 0<=y<H and piel[y,x]: out[y,x,:3]=c
        if lado==0:
            pinta(E,X-18,Y+3,False); pinta(E,X+7,Y+3,True)
            for k in(-1,1):
                for i in range(7): pon(X+k*(8+i),Y-1+(0 if i>2 else 1),COL['k'])
                for i in range(4): pon(X+k*(12+i),Y+15,ro); pon(X+k*(13+i),Y+16,ro)
                for a,b in((9,14),(12,17),(7,16)): pon(X+k*a,Y+b,(201,122,92))
            pon(X,Y+13,(201,122,92)); pon(X+1,Y+13,(201,122,92))
            for i in(-2,-1,0,1,2): pon(X+i,Y+19-(abs(i)==2),(150,72,64))
        else:
            x0=X+14 if lado>0 else X-20; pinta(L_,x0,Y+3,lado<0)
            for i in range(6): pon(X+lado*(13+i),Y+(0 if i>1 else 1),COL['k'])
            for i in range(4): pon(X+lado*(11+i),Y+15,ro)
            for a,b in((13,17),(16,14)): pon(X+lado*a,Y+b,(201,122,92))
            for i in range(3): pon(X+lado*(17+i),Y+19,(142,70,64))
    # contorno exterior de 1 px
    a=out[...,3]>0; b=np.pad(a,1); fu=(b[2:,1:-1]|b[:-2,1:-1]|b[1:-1,2:]|b[1:-1,:-2])&~a; out[fu]=(*CONT,255)
    return Image.fromarray(out,'RGBA')
def cuadro(an,f,n,yaw): return pixela(*lee(an,f,n,yaw),yaw)
def fondo(i,z=1,c=(150,160,175,255)): b=Image.new('RGBA',i.size,c); b.alpha_composite(i); return b.resize((i.width*z,i.height*z),0).convert('RGB')
