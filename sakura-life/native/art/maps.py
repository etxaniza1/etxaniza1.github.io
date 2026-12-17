from pathlib import Path
import json,random
from PIL import Image
root=Path(__file__).resolve().parents[1]
tiles=json.loads((root/'assets/environment/tiles.json').read_text())
R=random.Random(32)
class Map:
 def __init__(self,name,w,h,floor):
  self.name=name;self.w=w;self.h=h;self.floor=[tiles[R.choice(floor)] for _ in range(w*h)];self.decor=[];self.coll=[];self.inter=[];self.spawn=[];self.npc=[];self.id=1
 def tile(self,x,y,n):self.floor[y*self.w+x]=tiles[n]
 def fill(self,x,y,w,h,n):
  for j in range(y,y+h):
   for i in range(x,x+w):self.tile(i,j,n)
 def O(self,layer,x,y,w,h,name='',typ='',**props):
  o=dict(id=self.id,name=name,type=typ,x=x,y=y,width=w,height=h,rotation=0,visible=True,properties=[dict(name=k,type='int' if isinstance(v,int) else 'string',value=v) for k,v in props.items()]);self.id+=1;layer.append(o);return o
 def prop(self,a,x,y,solid=None,depth=None):
  w,h=Image.open(root/'assets/environment'/f'{a}.png').size;self.O(self.decor,x,y,w,h,a,'asset',depth=y+h if depth is None else depth)
  if solid:self.block(x+solid[0],y+solid[1],solid[2],solid[3])
 def block(self,x,y,w,h):self.O(self.coll,x,y,w,h)
 def action(self,x,y,label,typ,target='',entry='entry',speech=''):self.O(self.inter,x,y,0,0,label,typ,target=target,entry=entry,speech=speech)
 def start(self,x,y,name='entry'):self.O(self.spawn,x,y,0,0,name)
 def person(self,name,points,look):self.O(self.npc,points[0][0],points[0][1],0,0,name,'npc',points=json.dumps(points),look=look)
 def borders(self):
  self.fill(0,0,self.w,3,'wall');self.fill(0,3,1,self.h-3,'dark');self.fill(self.w-1,3,1,self.h-3,'dark');self.fill(0,self.h-1,self.w,1,'dark')
  self.block(0,0,self.w*16,48);self.block(0,48,16,self.h*16-48);self.block((self.w-1)*16,48,16,self.h*16-48);self.block(0,(self.h-1)*16,self.w*16,16)
 def save(self):
  ls=[dict(id=1,name='Floor',type='tilelayer',width=self.w,height=self.h,x=0,y=0,opacity=1,visible=True,data=self.floor)]
  for i,(name,obs) in enumerate([('Decor',self.decor),('Collisions',self.coll),('Interactions',self.inter),('Spawn',self.spawn),('NPCs',self.npc)],2):ls.append(dict(id=i,name=name,type='objectgroup',draworder='topdown',objects=obs,opacity=1,visible=True,x=0,y=0))
  obj=dict(compressionlevel=-1,height=self.h,width=self.w,infinite=False,layers=ls,nextlayerid=7,nextobjectid=self.id,orientation='orthogonal',renderorder='right-down',tiledversion='1.11.0',tileheight=16,tilewidth=16,type='map',version='1.10',tilesets=[dict(firstgid=1,name='tiles',tilewidth=16,tileheight=16,tilecount=len(tiles),columns=len(tiles),image='../assets/environment/tiles.png',imagewidth=len(tiles)*16,imageheight=16)])
  (root/'maps'/f'{self.name}.json').write_text(json.dumps(obj,separators=(',',':')))
m=Map('home',28,18,['wood0','wood1','wood2']);m.borders()
m.fill(14,3,1,6,'wall');m.block(224,48,16,96)
for a,x,y,c in [('window',89,17,None),('window',320,17,None),('poster',151,22,None),('bed',40,65,(0,0,28,43)),('wardrobe',180,55,(0,0,29,41)),('bookcase',32,131,(0,0,25,41)),('desk',124,63,(0,0,34,26)),('chair',133,93,(3,0,11,16)),('plant',184,111,(4,13,12,10)),('rug',94,135,None),('sofa',277,61,(0,0,44,28)),('table',319,137,(3,4,22,17)),('chair',323,164,(3,0,11,16)),('rug',269,104,None),('plant',405,102,(4,13,12,10)),('door',214,241,None)]:
 m.prop(a,x,y,c,depth=-2 if a in ('rug','window','poster','door') else None)
# More lived-in zones: kitchen flooring, appliances, wall notes, television and belongings.
m.fill(21,3,6,5,'floorcream')
for a,x,y,c in [('calendar',207,18,None),('boxes',43,190,(1,1,16,15)),('slippers',70,115,None),('fridge',411,51,(0,0,21,36)),('sink',360,56,(0,0,26,24)),('stove',385,56,(0,0,22,28)),('tv',278,176,(1,0,30,24)),('cushion',283,67,None),('plant',246,181,(4,13,12,10)),('rug',53,216,None),('poster',54,23,None)]:m.prop(a,x,y,c,depth=-2 if a in ('rug','calendar','slippers','poster') else None)
m.action(65,118,'Cama','text',speech='Tu cama. Hoy empieza el primer día de clase.');m.action(195,106,'Armario','creator');m.action(141,109,'Escritorio','text',speech='Has preparado los libros y el horario de clase.');m.action(370,93,'Cocina','text',speech='Desayunas y preparas la mochila.');m.action(224,258,'Salir de casa','portal','street','home');m.start(145,185);m.start(224,222,'return');m.save()
m=Map('street',48,28,['grass0','grass1','grass2'])
m.fill(0,10,48,3,'pave0');m.fill(0,13,48,5,'road');m.fill(0,13,48,1,'curb');m.fill(0,15,48,1,'roadline');m.fill(0,18,48,2,'pave1');m.fill(23,13,2,5,'crosswalk')
for a,x,y,c in [('home',40,63,(2,21,100,71)),('bakery',240,53,(2,27,116,75)),('school',490,47,(2,24,164,85)),('tree',157,103,(20,35,12,12)),('tree',374,103,(20,35,12,12)),('tree',680,99,(20,35,12,12)),('flowers',32,150,(1,6,27,8)),('flowers',365,145,(1,6,27,8)),('lamp',16,167,(4,32,5,6)),('lamp',218,167,(4,32,5,6)),('lamp',465,167,(4,32,5,6)),('lamp',738,167,(4,32,5,6)),('tree',65,325,(20,35,12,12)),('tree',245,354,(20,35,12,12)),('tree',560,321,(20,35,12,12)),('bench',138,335,(2,7,33,12)),('bench',442,341,(2,7,33,12)),('flowers',208,326,(1,6,27,8)),('flowers',510,334,(1,6,27,8))]:m.prop(a,x,y,c)
# Garden paths
m.fill(3,21,42,1,'pave0');m.fill(23,20,2,7,'pave1')
for a,x,y,c in [('fence',34,35,None),('hedge',98,40,None),('tree',177,38,(20,35,12,12)),('fence',244,27,None),('hedge',311,29,None),('fence',487,25,None),('hedge',554,23,None),('fence',611,25,None),('tree',704,31,(20,35,12,12)),('vending',664,125,(0,0,20,29)),('bicycle',340,169,(1,12,29,12)),('umbrella',274,325,(16,17,8,18)),('table',279,348,(3,4,22,17)),('chair',283,371,(3,0,11,16)),('umbrella',315,325,(16,17,8,18)),('table',320,348,(3,4,22,17)),('chair',324,371,(3,0,11,16)),('car',130,223,(3,10,42,15)),('car',600,250,(3,10,42,15)),('hedge',24,397,(1,7,39,9)),('hedge',65,397,(1,7,39,9)),('hedge',104,397,(1,7,39,9)),('fence',535,398,None),('fence',592,398,None),('hedge',655,400,(1,7,39,9))]:m.prop(a,x,y,c)
for x in [45,64,145,164,246,265,366,385,490,509,640,659]:
 m.prop('stone',x,320,depth=-2)
m.action(92,163,'Casa','portal','home','return');m.action(300,165,'Panadería','portal','cafe','entry');m.action(574,164,'Instituto','portal','school','entry')
m.start(92,189,'home');m.start(300,189,'cafe');m.start(574,188,'school')
m.person('Mika',[(140,184),(220,184),(220,204),(140,204)],1);m.person('Ren',[(431,193),(520,193),(540,200),(575,200)],2);m.person('Nora',[(329,335),(382,335),(382,365),(329,365)],3);m.save()
m=Map('cafe',24,17,['floorcream']);m.borders()
for a,x,y,c in [('window',54,19,None),('window',279,19,None),('counter',56,60,(0,0,71,24)),('bookcase',35,52,(0,0,25,41)),('plant',324,61,(4,13,12,10)),('table',216,105,(3,4,22,17)),('chair',222,133,(3,0,11,16)),('table',114,160,(3,4,22,17)),('chair',120,186,(3,0,11,16)),('door',176,224,None)]:m.prop(a,x,y,c,depth=-2 if a in ('window','door') else None)
m.action(91,96,'Comprar merienda','food');m.action(185,241,'Salir','portal','street','cafe');m.start(185,203);m.person('Isa',[(145,87),(163,87)],2);m.save()
m=Map('school',28,18,['floorcream']);m.borders()
for x in [55,143,231,319]:m.prop('window',x,18,depth=-2)
for y in [117,179]:
 for x in [58,146,234,322]:m.prop('desk',x,y,(0,0,34,25));m.prop('chair',x+8,y+28,(3,0,11,16))
m.prop('desk',202,63,(0,0,34,25));m.prop('bookcase',36,54,(0,0,25,41));m.prop('plant',389,66,(4,13,12,10));m.prop('door',214,241,depth=-2)
m.action(219,99,'Profesora Vega','lesson');m.action(224,258,'Salir','portal','street','school');m.start(225,233)
m.person('Kai',[(113,95),(170,95)],1);m.person('Luna',[(279,238),(325,238)],3);m.save()
