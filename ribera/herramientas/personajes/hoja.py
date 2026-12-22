"""Hoja de sprites completa. Compilar antes: g++ -O3 -march=native -ffast-math personaje.cpp -o personaje"""
import json; from pixel import *; from concurrent.futures import ThreadPoolExecutor as T
F=[('anda',12,y) for y in(0,90,180,270)]+[('corre',10,y) for y in(0,90,180,270)]+[('quieta',16,y) for y in(0,90,180,270)]+[('saluda',16,0)]
J=[(a,f,n,y,r) for r,(a,n,y) in enumerate(F) for f in range(n)]
with T(2) as e: R=list(e.map(lambda q:cuadro(*q[:4]),J))
o=Image.new('RGBA',(160*16,256*len(F)))
for (a,f,n,y,r),i in zip(J,R): o.paste(i,(f*160,r*256))
o.save(AQUI+'vera-atlas.png',optimize=False); json.dump(dict(celda=[160,256],base=240,filas=[dict(anim=a,fotogramas=n,direccion={0:'frente',90:'derecha',180:'espalda',270:'izquierda'}[y]) for a,n,y in F]),open(AQUI+'vera-atlas.json','w'),ensure_ascii=False)
import numpy as np; q=np.array(o); print(o.size,'colores',len(np.unique(q[q[...,3]>0][:,:3],axis=0)))
