"""Marcadoras laser en pixel art, de perfil y apuntando a la derecha. python3 armas.py -> assets/mundo/armas.webp y src/armas-datos.js
Cada pieza es un poligono con su paleta; el tono sale del borde (luz arriba a la izquierda) y el contorno se anade al final."""
import os,json,numpy as np; from PIL import Image,ImageDraw
A=os.path.dirname(os.path.abspath(__file__)); hx=lambda s:[tuple(int(q[i:i+2],16) for i in(1,3,5)) for q in s.split()]
R=dict(neg=hx('#17161f #262633 #383a4c #545870'),gri=hx('#3c4152 #5f677c #8a93a6 #bcc4d0'),bla=hx('#8f8a96 #c4bfc4 #e9e4e0 #ffffff'),mad=hx('#4a2a1c #744630 #9c6644 #c48d60'),goma=hx('#101018 #1b1b26 #292a38 #3a3c4e'),
 cian=hx('#157a94 #25b4c8 #66e6ee #d4fffb'),rosa=hx('#8e2352 #d8447a #ff86a8 #ffd2dc'),verde=hx('#2b7a34 #58b84a #a0e66a #e6ffb8'),ambar=hx('#a04a12 #e8822a #ffbe54 #fff0b0'),viol=hx('#4a2f96 #7c58dc #b295ff #e8dcff'),rojo=hx('#8a2020 #d8412e #ff7f5a #ffd0b0'),
 azul=hx('#1c3a64 #2c5c92 #4a88c0 #86bce0'),coral=hx('#7e2f2c #b84c3c #e0705a #f6a68c'),mos=hx('#5e4a16 #967420 #cfa534 #f2d673'),oli=hx('#2e3b2c #465a3e #647c54 #90a878'),lila=hx('#3e3560 #5e5290 #867abf #b6aee0'))
def caja(x,y,w,h,k=0): return [(x+k,y),(x+w-1-k,y),(x+w-1,y+k),(x+w-1,y+h-1-k),(x+w-1-k,y+h-1),(x+k,y+h-1),(x,y+h-1-k),(x,y+k)] if k else [(x,y),(x+w-1,y),(x+w-1,y+h-1),(x,y+h-1)]
def pinta(W,H,P):
    im=np.zeros((H,W,4),np.uint8)
    for pts,pal,*o in P:
        m=Image.new('1',(W,H)); d=ImageDraw.Draw(m)
        if isinstance(pts,tuple) and pts[0]=='o': _,x,y,r=pts; d.ellipse((x-r,y-r,x+r,y+r),fill=1)
        else: d.polygon(pts,fill=1,outline=1)
        a=np.array(m); up=lambda k:np.pad(a,((k,0),(0,0)))[:H]; dn=lambda k:np.pad(a,((0,k),(0,0)))[k:]; q=np.full((H,W),2); hh=a.sum(0)
        q[a&~up(1)]=3; q[a&~dn(1)]=0; q[a&dn(1)&~dn(2)&(hh[None]>4)]=1; 
        if o and o[0]=='luz': q=np.where(a&up(1)&dn(1),3,2)
        if o and o[0]=='plano': q=np.full((H,W),1)
        im[a,:3]=np.array(R[pal],np.uint8)[q[a]]; im[a,3]=255
    al=im[...,3]>0; b=np.zeros_like(al); b[1:]|=al[:-1]; b[:-1]|=al[1:]; b[:,1:]|=al[:,:-1]; b[:,:-1]|=al[:,1:]; b&=~al; im[b]=(20,14,26,255); return im
# nombre: ancho, alto, empunadura, mano delantera, boca, piezas
ARMAS=dict(
 chispa=(34,24,(10,14),(12,15),(31,8),[([(7,12),(13,12),(11,21),(5,21)],'goma'),(caja(4,5,22,7,1),'azul'),(caja(24,6,7,4),'neg'),(caja(8,3,12,2),'neg'),(caja(8,8,12,2),'cian','luz'),([(13,12),(18,12),(16,15),(13,15)],'neg','plano'),(caja(27,7,3,2),'cian','luz')]),
 avispa=(48,28,(17,15),(33,14),(45,9),[([(2,8),(9,7),(9,12),(3,15)],'neg'),([(15,13),(21,13),(19,23),(13,23)],'goma'),([(24,13),(30,13),(31,25),(26,25)],'neg'),(caja(8,5,30,8,1),'mos'),(caja(37,7,8,4),'neg'),(caja(12,3,16,2),'neg'),(caja(13,8,14,2),'ambar','luz'),(caja(30,12,9,3),'neg'),([(30,7),(36,7),(34,10),(30,10)],'neg','plano'),(caja(42,8,2,2),'ambar','luz')]),
 marea=(72,30,(24,17),(50,14),(69,10),[([(1,8),(15,7),(15,14),(8,15),(1,19)],'bla'),([(22,15),(28,15),(26,26),(20,26)],'goma'),([(33,15),(41,15),(43,27),(36,27)],'gri'),(caja(13,5,38,10,2),'bla'),(caja(44,8,18,6,1),'azul'),(caja(60,9,9,3),'neg'),(caja(20,2,18,3,1),'neg'),(caja(24,0,8,2),'gri'),(caja(18,9,22,2),'cian','luz'),(caja(47,10,12,1),'cian','luz'),([(4,10),(12,9),(12,11),(4,13)],'azul'),(caja(64,8,3,5),'gri')]),
 trueno=(66,28,(22,16),(46,15),(63,8),[([(1,8),(14,8),(16,12),(12,15),(2,19)],'mad'),([(20,13),(26,13),(23,23),(17,23)],'mad'),(caja(13,5,24,9,1),'coral'),(caja(35,5,27,4),'neg'),(caja(35,10,24,3),'gri'),(caja(40,10,14,6,1),'mad'),(caja(59,3,4,7),'gri'),(caja(16,8,14,2),'rojo','luz'),(caja(36,6,20,1),'rojo','luz')]),
 faro=(88,32,(28,20),(54,18),(85,12),[([(1,11),(18,9),(18,15),(9,17),(1,21)],'oli'),([(26,17),(32,17),(29,28),(23,28)],'goma'),(caja(16,8,36,9,2),'oli'),(caja(50,10,32,4),'neg'),(caja(48,14,16,4,1),'oli'),(caja(80,9,6,6,1),'gri'),(caja(24,2,24,5,1),'neg'),(caja(21,1,5,7,1),'gri'),(caja(46,1,5,7,1),'gri'),(caja(49,3,2,3),'viol','luz'),(caja(22,12,20,2),'viol','luz'),([(60,17),(63,17),(66,27),(63,27)],'gri'),(caja(54,11,20,1),'viol','luz')]),
 burbuja=(62,34,(20,20),(42,18),(59,13),[([(1,11),(12,10),(12,16),(2,20)],'neg'),([(18,17),(24,17),(21,28),(15,28)],'goma'),(caja(10,8,24,9,2),'lila'),(('o',31,17,9),'gri'),(('o',31,17,6),'lila'),(('o',31,17,3),'verde','luz'),(caja(39,8,20,10,2),'lila'),(caja(56,6,4,14,1),'neg'),(caja(41,16,9,4,1),'neg'),(caja(14,11,10,2),'verde','luz'),(caja(42,12,11,2),'verde','luz')]))
if __name__=='__main__':
    x=0; W=sum(v[0]+2 for v in ARMAS.values()); H=36; at=np.zeros((H,W,4),np.uint8); D={}
    for k,(w,h,g,f,b,P) in ARMAS.items(): at[:h,x:x+w]=pinta(w,h,P); D[k]=dict(x=x,y=0,w=w,h=h,g=g,f=f,b=b); x+=w+2
    O=A+'/../../'; Image.fromarray(at).save(O+'assets/mundo/armas.webp',lossless=True); open(O+'src/armas-datos.js','w').write('/* Generado por herramientas/armas/armas.py. g: empunadura, f: mano delantera, b: boca. */\nconst ARMAS_ATLAS='+json.dumps(dict(w=W,h=H,a=D),separators=(',',':'))+';\n')
    b=Image.new('RGBA',(W,H),(140,160,130,255)); b.alpha_composite(Image.fromarray(at)); b.convert('RGB').resize((W*4,H*4),0).save('/tmp/t/armas.png')
