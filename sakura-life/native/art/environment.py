"""Original 16px tiles and modular props drawn directly on a pixel grid."""
from PIL import Image,ImageDraw
from pathlib import Path
import random,json
OUT=Path(__file__).resolve().parents[1]/'assets/environment';OUT.mkdir(exist_ok=True)
R=random.Random(44); ink='#46323a'; shadow='#72515a'
def tile(c):return Image.new('RGBA',(16,16),c)
def save(im,n):im.save(OUT/(n+'.png'));return im
def new(w,h):return Image.new('RGBA',(w,h))
tiles=[]
def T(name,im):tiles.append((name,im));save(im,name)
for i in range(3):
 im=tile('#b68155');d=ImageDraw.Draw(im);d.line((0,0,15,0),fill='#88563e');d.line((0,8,15,8),fill='#986145');d.line((0,1,15,1),fill='#c99560');d.line((0,9,15,9),fill='#c99560');x=(i*5+5)%16;d.line((x,1,x,7),fill='#88563e');d.line(((x+8)%16,9,(x+8)%16,15),fill='#88563e');d.line((2,4,6,4),fill='#c18d5c');d.line((9,13,13,13),fill='#c18d5c');T('wood'+str(i),im)
for i in range(3):
 im=tile('#87975e');d=ImageDraw.Draw(im)
 for j in range(6):
  x=R.randrange(1,14);y=R.randrange(1,14);d.point((x,y),fill=R.choice(['#738650','#a1b76a','#809154']))
  if j==0:d.line((x,y,x+1,y-1),fill='#a1b76a')
 T('grass'+str(i),im)
for i in range(2):
 im=tile('#c9b396');d=ImageDraw.Draw(im);d.line((0,0,15,0),fill='#a18b77');d.line((0,15,15,15),fill='#e2ccaa');d.line((0,0,0,15),fill='#a18b77');d.point((5+i*4,5),fill='#b9a58c');d.point((12-i*4,10),fill='#d6c3a2');T('pave'+str(i),im)
im=tile('#666479');d=ImageDraw.Draw(im)
for _ in range(5):x=R.randrange(16);y=R.randrange(16);d.point((x,y),fill='#777386')
T('road',im)
im=tile('#666479');d=ImageDraw.Draw(im);d.rectangle((2,7,13,8),fill='#e3c88a');T('roadline',im)
im=tile('#666479');d=ImageDraw.Draw(im);d.rectangle((0,0,15,2),fill='#938995');d.rectangle((0,0,15,0),fill='#b9a99f');T('curb',im)
im=tile('#666479');d=ImageDraw.Draw(im);d.rectangle((3,1,6,14),fill='#eee0bb');d.rectangle((10,1,13,14),fill='#eee0bb');T('crosswalk',im)
im=tile('#d5c0a3');d=ImageDraw.Draw(im);d.line((0,0,15,0),fill='#aa8e79');d.line((0,15,15,15),fill='#ead7b7');d.line((0,0,0,15),fill='#aa8e79');T('floorcream',im)
im=tile('#ad7971');d=ImageDraw.Draw(im);d.line((0,0,15,0),fill='#87575b');d.line((0,8,15,8),fill='#87575b');d.line((8,0,8,7),fill='#87575b');d.line((3,9,3,15),fill='#87575b');T('brick',im)
im=tile('#d4b68f');d=ImageDraw.Draw(im);d.line((0,0,15,0),fill='#b2987d');d.line((0,15,15,15),fill='#ecce9f');T('plaster',im)
im=tile('#7f6d79');d=ImageDraw.Draw(im);d.line((0,1,15,1),fill='#a09194');d.line((0,8,15,8),fill='#564954');T('roof',im)
im=tile('#c5a68c');d=ImageDraw.Draw(im);d.rectangle((0,0,15,2),fill='#e1c4a4');d.rectangle((0,11,15,15),fill='#87645c');d.line((0,11,15,11),fill='#e2b88b');T('wall',im)
im=tile('#435453');d=ImageDraw.Draw(im);d.line((0,0,15,0),fill='#5c6e65');T('dark',im)
atlas=new(16*len(tiles),16)
for i,(n,im) in enumerate(tiles):atlas.alpha_composite(im,(16*i,0))
save(atlas,'tiles');(OUT/'tiles.json').write_text(json.dumps({n:i+1 for i,(n,im) in enumerate(tiles)}))
# Suite of unique furniture sprites
def obj(name,w,h,fn):
 im=new(w,h);d=ImageDraw.Draw(im);fn(d,w,h);save(im,name)
def bed(d,w,h):
 d.rectangle((1,1,w-2,h-2),fill=ink);d.rectangle((3,3,w-4,h-4),fill='#9d6949');d.rectangle((3,4,w-4,9),fill='#c89966');d.rectangle((4,11,w-5,h-5),fill='#e2c6a2');d.rectangle((5,11,w-6,17),fill='#f5e6c6');d.rectangle((4,19,w-5,h-6),fill='#7c946e');d.rectangle((4,19,w-5,21),fill='#a3b17d');d.line((6,23,6,h-8),fill='#677d60');d.rectangle((3,h-5,w-4,h-2),fill='#82543e')
obj('bed',28,43,bed)
def shelf(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-3),fill='#a77651');d.rectangle((3,4,w-4,h-5),fill='#624548')
 for yy in (5,17,29):
  for x in range(4,w-4,4):
   col=R.choice(['#a95f54','#e1b976','#628881','#9b8fab','#c8ae8a']);d.rectangle((x,yy,x+2,yy+7),fill=col);d.point((x+1,yy+1),fill='#ecd4a0')
  d.rectangle((2,yy+8,w-3,yy+9),fill='#b7895b')
obj('bookcase',25,41,shelf)
def desk(d,w,h):
 d.rectangle((1,4,w-2,h-1),fill=ink);d.rectangle((3,6,w-4,h-3),fill='#97694b');d.rectangle((3,1,w-4,13),fill='#c79861');d.rectangle((3,13,w-4,15),fill='#81523f');d.rectangle((4,17,6,h-2),fill='#6f4a40');d.rectangle((w-7,17,w-5,h-2),fill='#6f4a40');d.rectangle((6,4,14,10),fill='#e4d6aa');d.line((7,6,13,6),fill='#81786a');d.line((7,8,11,8),fill='#81786a');d.rectangle((w-13,3,w-6,10),fill='#4e4b59');d.rectangle((w-12,4,w-7,8),fill='#91b6a8')
obj('desk',34,26,desk)
def chair(d,w,h):
 d.rectangle((3,0,w-4,h-1),fill=ink);d.rectangle((4,1,w-5,8),fill='#996746');d.rectangle((4,9,w-5,13),fill='#c59a63');d.rectangle((4,13,5,h-2),fill='#6b4840');d.rectangle((w-6,13,w-5,h-2),fill='#6b4840')
obj('chair',17,20,chair)
def wardrobe(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-3),fill='#af8059');d.rectangle((3,5,w-4,h-6),fill='#99694f');d.line((w//2,5,w//2,h-6),fill='#624448');d.rectangle((5,7,w//2-2,h-9),outline='#be8b61');d.rectangle((w//2+2,7,w-6,h-9),outline='#be8b61');d.point((w//2-3,20),fill='#e8ca85');d.point((w//2+3,20),fill='#e8ca85');d.rectangle((2,2,w-3,4),fill='#c19162')
obj('wardrobe',29,41,wardrobe)
def rug(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill='#7b4e56');d.rectangle((2,2,w-3,h-3),fill='#b37266');d.rectangle((4,4,w-5,h-5),outline='#e3b477');d.rectangle((8,7,w-9,h-8),outline='#835764')
 for x in range(4,w-4,8):d.point((x,3),fill='#f1c48b');d.point((x,h-4),fill='#f1c48b')
obj('rug',47,32,rug)
def window(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-3),fill='#7c8e9b');d.rectangle((3,3,w-4,h-5),fill='#9fb7ad');d.line((3,6,w-4,6),fill='#d7cfaf');d.line((w//2,2,w//2,h-2),fill='#565161');d.line((2,h//2,w-3,h//2),fill='#565161');d.rectangle((0,h-4,w-1,h-2),fill='#c29872')
obj('window',27,23,window)
def plant(d,w,h):
 d.polygon([(2,13),(w-3,13),(w-5,h-1),(4,h-1)],fill=ink);d.polygon([(4,14),(w-5,14),(w-6,h-2),(5,h-2)],fill='#ad7250');d.line((4,15,w-5,15),fill='#e0aa71');d.line((w//2,6,w//2,15),fill='#4a674b')
 for x,y in [(2,5),(8,1),(12,5),(6,9)]:d.ellipse((x,y,x+6,y+5),fill='#496b4d');d.ellipse((x+1,y,x+5,y+2),fill='#8ca56a')
obj('plant',22,24,plant)
def tree(d,w,h):
 d.ellipse((8,h-12,w-3,h-2),fill='#6f7853');d.polygon([(22,23),(29,23),(31,h-6),(35,h-4),(22,h-4),(19,h-7),(23,34)],fill='#6b473d');d.line((25,31,25,h-7),fill='#a4754a')
 # chunky deliberate clusters, not noisy gradient
 pts=[(6,17),(5,11),(12,6),(17,4),(24,1),(32,3),(39,7),(45,8),(50,15),(49,24),(44,30),(38,34),(28,35),(18,33),(10,31),(4,24)]
 d.polygon(pts,fill='#445b49')
 for x,y,ww,hh in [(7,13,20,15),(17,7,18,17),(30,8,19,17),(12,22,18,9),(30,22,14,9),(1,19,14,8)]:
  d.polygon([(x,y+3),(x+4,y),(x+ww-4,y),(x+ww,y+5),(x+ww-2,y+hh-2),(x+3,y+hh)],fill='#7d914f')
  d.line((x+5,y+2,x+ww-6,y+2),fill='#a5af62')
 for x,y in [(11,14),(24,8),(33,16),(40,22),(19,25)]:d.rectangle((x,y,x+3,y+2),fill='#c1aa63')
obj('tree',54,53,tree)
def bench(d,w,h):
 d.rectangle((1,2,w-2,14),fill=ink);d.rectangle((2,3,w-3,9),fill='#a57550');d.line((3,5,w-4,5),fill='#d2a06b');d.rectangle((2,10,w-3,12),fill='#c09161');d.rectangle((4,14,6,h-1),fill=ink);d.rectangle((w-7,14,w-5,h-1),fill=ink)
obj('bench',37,20,bench)
def lamp(d,w,h):
 d.rectangle((5,13,7,h-4),fill='#4a4350');d.rectangle((4,h-4,8,h-2),fill='#4a4350');d.polygon([(2,4),(6,0),(10,4),(10,12),(2,12)],fill='#4a4350');d.rectangle((4,5,8,10),fill='#f2d89a');d.line((6,5,6,10),fill='#b78d65')
obj('lamp',13,39,lamp)
def flower(d,w,h):
 d.rectangle((0,6,w-1,h-1),fill=ink);d.rectangle((2,8,w-3,h-3),fill='#b17653');d.line((2,8,w-3,8),fill='#dead74')
 for x,y,c in [(4,2,'#d7b85b'),(10,0,'#be6c73'),(16,3,'#e4b979'),(22,0,'#bd7587')]:d.line((x+1,7,x+1,y+2),fill='#648654');d.rectangle((x,y,x+3,y+2),fill=c)
obj('flowers',29,14,flower)
def door(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-2),fill='#967154');d.rectangle((4,4,w-5,13),fill='#9eb5ad');d.line((4,9,w-5,9),fill='#5b7777');d.rectangle((4,16,w-5,h-4),outline='#c09565');d.point((w-5,18),fill='#f1c885')
obj('door',19,28,door)
def furniture_counter(d,w,h):
 d.rectangle((0,1,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,10),fill='#e0bb83');d.rectangle((2,11,w-3,h-3),fill='#9d785b');d.line((3,12,w-4,12),fill='#c49a6d')
 for x in range(5,w-5,12):d.rectangle((x,15,x+7,h-5),outline='#6c5350')
obj('counter',71,24,furniture_counter)
def sofa(d,w,h):
 d.rectangle((0,1,w-1,h-1),fill=ink);d.rectangle((2,3,w-3,12),fill='#a86264');d.rectangle((3,12,w-4,h-5),fill='#c78a79');d.rectangle((1,9,5,h-4),fill='#904b59');d.rectangle((w-6,9,w-2,h-4),fill='#904b59');d.line((w//2,13,w//2,h-6),fill='#93535e')
obj('sofa',44,28,sofa)
def table(d,w,h):
 d.ellipse((1,1,w-2,h-2),fill=ink);d.ellipse((3,2,w-4,h-6),fill='#c49b67');d.arc((4,3,w-5,h-7),0,180,fill='#9b704d');d.line((w//2,h-7,w//2,h-2),fill='#704d40')
obj('table',28,23,table)
def poster(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill='#543e46');d.rectangle((1,1,w-2,h-2),fill='#ddba89');d.polygon([(2,h-4),(6,4),(11,h-4)],fill='#6c8c79');d.ellipse((10,3,13,6),fill='#bd7066')
obj('poster',16,20,poster)
# Buildings made from individual wall, roof, door, window, awning & sign modules.
def facade(name,w,h,wall,roofc,trim,kind):
 im=new(w,h);d=ImageDraw.Draw(im);base=h-4;roofh=28 if kind!='school' else 24
 d.polygon([(2,roofh-1),(w-3,roofh-1),(w-3,base),(2,base)],fill=ink)
 d.rectangle((4,roofh,w-5,base-2),fill=wall)
 for y in range(roofh+5,base-5,8):
  for x in range(5+(y%3)*3,w-7,17):d.line((x,y,x+6,y),fill=trim)
 if kind=='home':
  d.polygon([(0,28),(14,7),(w//2,0),(w-15,7),(w-1,28)],fill=ink);d.polygon([(3,26),(16,8),(w//2,3),(w-17,8),(w-4,26)],fill=roofc)
  for y in range(11,26,6):d.line((18 if y<16 else 7,y,w-19 if y<16 else w-8,y),fill='#a76a63')
  d.rectangle((w-23,2,w-15,15),fill=ink);d.rectangle((w-21,3,w-17,14),fill='#a97c6c')
 else:
  d.rectangle((0,3,w-1,roofh+2),fill=ink);d.rectangle((3,6,w-4,roofh-1),fill=roofc);d.rectangle((6,8,w-7,11),fill=trim)
  for x in range(9,w-9,15):d.line((x,12,x,roofh-3),fill='#685561')
  d.rectangle((0,roofh-2,w-1,roofh+2),fill=trim)
 for x in ([9,w-36] if kind!='school' else [12,47,w-72,w-37]):
  im.alpha_composite(Image.open(OUT/'window.png'),(x,roofh+9))
 if kind=='bakery':
  d.rectangle((4,roofh+29,w-5,roofh+31),fill=ink)
  for x in range(4,w-5,8):d.rectangle((x,roofh+32,min(x+7,w-5),roofh+40),fill='#c86f64' if (x//8)%2 else '#efd2a1')
  d.rectangle((4,roofh+40,w-5,roofh+42),fill='#93515b')
  d.rectangle((9,roofh+6,w-10,roofh+18),fill='#76534a');d.rectangle((10,roofh+7,w-11,roofh+17),fill='#d3b480')
  # small loaf icon
  d.ellipse((w//2-6,roofh+9,w//2+6,roofh+15),fill='#a76a3d');d.line((w//2-3,roofh+9,w//2-2,roofh+13),fill='#edc688')
 if kind=='school':
  d.ellipse((w//2-10,roofh+5,w//2+10,roofh+25),fill=ink);d.ellipse((w//2-8,roofh+7,w//2+8,roofh+23),fill='#e6d49e');d.line((w//2,roofh+15,w//2,roofh+9),fill=ink);d.line((w//2,roofh+15,w//2+5,roofh+17),fill=ink)
 im.alpha_composite(Image.open(OUT/'door.png'),(w//2-9,base-29))
 d.rectangle((1,base,w-2,base+2),fill='#85736c');d.line((3,base,w-4,base),fill='#c4ab90')
 save(im,name)
facade('home',104,94,'#d5b08b','#86575b','#b18f78','home')
facade('bakery',120,104,'#b67e64','#667a72','#d2a783','bakery')
facade('school',168,110,'#b77771','#6c6374','#98605e','school')
# Architectural embellishments are separate overlays, reusable in Tiled.
def porch(d,w,h):
 d.rectangle((0,5,w-1,h-1),fill='#72585a');d.rectangle((1,5,w-2,8),fill='#c9a981');d.rectangle((3,9,w-4,12),fill='#b38d70');d.line((3,12,w-4,12),fill='#e5c199')
 for x in (4,w-6):d.rectangle((x,0,x+2,7),fill='#f0cca0');d.rectangle((x-1,0,x+3,1),fill=ink)
obj('porch',38,16,porch)
def hedge(d,w,h):
 d.polygon([(0,8),(3,3),(8,1),(15,3),(21,0),(27,3),(32,1),(w-2,5),(w-1,h-2),(0,h-2)],fill='#4c684b')
 for x in range(3,w-3,6):d.rectangle((x,4,x+4,7),fill='#86965c');d.point((x+1,3),fill='#b0b772')
obj('hedge',41,16,hedge)
def fence(d,w,h):
 d.rectangle((0,6,w-1,8),fill='#735e5a');d.rectangle((0,12,w-1,13),fill='#735e5a')
 for x in range(2,w-1,8):d.polygon([(x,3),(x+1,0),(x+3,3),(x+3,h-1),(x,h-1)],fill='#d3b189');d.line((x+1,4,x+1,h-2),fill='#e4c39c')
obj('fence',57,17,fence)
def car(d,w,h):
 d.ellipse((4,h-11,w-3,h-2),fill='#514a5a');d.polygon([(2,13),(6,10),(10,4),(27,4),(33,10),(w-2,13),(w-2,24),(3,24)],fill=ink)
 d.polygon([(4,14),(8,11),(12,6),(26,6),(32,12),(w-4,14),(w-4,21),(4,21)],fill='#71948d')
 d.polygon([(12,7),(25,7),(30,12),(9,12)],fill='#465b68');d.line((18,7,18,12),fill='#b5b4aa')
 d.rectangle((5,14,w-5,16),fill='#98b8a3');d.line((7,19,w-7,19),fill='#4b7971')
 for x in (8,w-12):d.rectangle((x,21,x+5,25),fill='#332c3d');d.rectangle((x+1,22,x+4,24),fill='#80757d')
 d.rectangle((w-6,16,w-4,18),fill='#f2d794');d.rectangle((4,16,5,18),fill='#bb6b6c')
obj('car',48,28,car)
def bicycle(d,w,h):
 d.ellipse((1,12,11,22),outline=ink,width=2);d.ellipse((19,12,29,22),outline=ink,width=2)
 d.line([(6,17),(14,7),(21,17),(6,17),(14,7),(23,7),(24,17)],fill='#ad655e',width=2)
 d.line((14,6,14,2),fill=ink);d.line((12,2,17,2),fill=ink);d.line((23,7,20,2),fill=ink);d.line((20,2,25,2),fill=ink)
obj('bicycle',31,24,bicycle)
def umbrella(d,w,h):
 d.polygon([(1,12),(4,6),(13,1),(21,0),(30,4),(36,12),(35,15),(2,15)],fill=ink)
 d.polygon([(3,12),(7,7),(15,2),(21,1),(30,6),(34,12),(34,13),(3,13)],fill='#e0b46f')
 d.polygon([(10,13),(14,4),(21,1),(20,13)],fill='#eee0b8');d.polygon([(26,13),(24,2),(30,6),(34,13)],fill='#eee0b8')
 d.rectangle((18,15,20,h-4),fill='#836a55');d.rectangle((14,h-4,24,h-3),fill='#6f5c55')
obj('umbrella',38,36,umbrella)
def vending(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-3),fill='#a95d5d');d.rectangle((3,4,w-4,19),fill='#50636b');d.rectangle((4,5,w-5,7),fill='#a2b7a3')
 for y in (9,14):
  for x in (4,8,12):d.rectangle((x,y,x+2,y+3),fill=R.choice(['#dabb7d','#bd7472','#83a28c']))
 d.rectangle((5,22,w-5,25),fill='#513c4b');d.point((w-4,21),fill='#f0c77e')
obj('vending',20,29,vending)
def pathstone(d,w,h):
 d.ellipse((1,2,w-2,h-1),fill='#a59c80');d.ellipse((2,1,w-3,h-3),fill='#d6c5a1');d.line((4,4,w-6,4),fill='#c1ad8c')
obj('stone',18,12,pathstone)
def cafe_window(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-3),fill='#5b666c');d.rectangle((3,3,w-4,5),fill='#9caf9f');d.rectangle((3,h-8,w-4,h-4),fill='#a77a57')
 for x in range(4,w-4,8):d.ellipse((x,h-12,x+5,h-8),fill='#deb175');d.line((x+2,h-12,x+2,h-10),fill='#b68b55')
 d.line((w//2,2,w//2,h-3),fill='#a99879');d.rectangle((0,h-3,w-1,h-1),fill='#b28c65')
obj('display',36,24,cafe_window)
# Overlay registration for original façade styles; asset dimensions unchanged.
for name in ['home','bakery','school']:
 im=Image.open(OUT/(name+'.png'));d=ImageDraw.Draw(im);w,h=im.size
 if name=='home':
  d.rectangle((6,52,10,75),fill='#b38a72');d.rectangle((w-11,52,w-7,75),fill='#b38a72')
  im.alpha_composite(Image.open(OUT/'porch.png'),(w//2-19,h-21))
 elif name=='bakery':
  im.alpha_composite(Image.open(OUT/'display.png'),(6,h-30));im.alpha_composite(Image.open(OUT/'display.png'),(w-42,h-30))
  d.rectangle((8,5,28,10),fill='#a29583');d.line((10,6,24,6),fill='#c6b89a')
 else:
  d.rectangle((w//2-19,51,w//2+19,h-5),outline='#a77b70',width=2)
  im.alpha_composite(Image.open(OUT/'door.png'),(w//2-9,h-33))
  for x in (7,w-12):d.rectangle((x,30,x+3,h-6),fill='#d1a287')
 save(im,name)
def fridge(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,h-3),fill='#b5b4aa');d.rectangle((3,3,w-4,9),fill='#ddd8bd');d.rectangle((3,12,w-4,h-4),fill='#d3c9b2');d.line((2,10,w-3,10),fill='#786e73');d.rectangle((w-6,5,w-5,8),fill='#73646c');d.rectangle((w-6,15,w-5,21),fill='#73646c');d.rectangle((5,15,9,20),fill='#c18d6a');d.point((6,16),fill='#e8cc96')
obj('fridge',21,36,fridge)
def stove(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,10),fill='#aaa99e');d.rectangle((2,12,w-3,h-3),fill='#918b87');d.rectangle((4,14,w-5,h-5),fill='#514a59')
 for x in (4,13):d.ellipse((x,3,x+4,7),fill='#4c4a55');d.point((x+1,4),fill='#957e79')
 d.line((4,12,w-5,12),fill='#dbceb1');d.rectangle((6,17,w-7,h-8),fill='#6b7176')
obj('stove',22,28,stove)
def sink(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((2,2,w-3,11),fill='#cbb68d');d.rectangle((2,12,w-3,h-3),fill='#9d785b');d.ellipse((4,3,w-5,9),fill='#747e7d');d.ellipse((6,4,w-7,8),fill='#aeb8a9');d.line((w//2,2,w//2,5),fill='#56646b');d.rectangle((4,14,w-5,h-5),outline='#6c5350')
obj('sink',26,24,sink)
def tv(d,w,h):
 d.rectangle((1,12,w-2,h-1),fill=ink);d.rectangle((3,14,w-4,h-3),fill='#ad8058');d.rectangle((3,1,w-4,14),fill=ink);d.rectangle((5,3,w-6,11),fill='#526570');d.line((6,4,w-7,4),fill='#77938e');d.point((w-6,12),fill='#cc9975')
obj('tv',32,25,tv)
def boxes(d,w,h):
 d.rectangle((0,1,w-1,h-1),fill=ink);d.rectangle((2,3,w-3,h-3),fill='#b38d65');d.rectangle((4,0,w-5,3),fill='#cfa879');d.line((w//2,4,w//2,h-3),fill='#87654f');d.rectangle((4,7,9,11),fill='#e4c799')
obj('boxes',18,17,boxes)
def slippers(d,w,h):
 d.rectangle((0,2,6,9),fill='#51414d');d.rectangle((1,3,5,8),fill='#bf8e78');d.rectangle((9,1,15,8),fill='#51414d');d.rectangle((10,2,14,7),fill='#bf8e78');d.line((2,3,4,3),fill='#e8c1a0');d.line((11,2,13,2),fill='#e8c1a0')
obj('slippers',16,10,slippers)
def calendar(d,w,h):
 d.rectangle((0,0,w-1,h-1),fill=ink);d.rectangle((1,2,w-2,4),fill='#b36367');d.rectangle((1,5,w-2,h-2),fill='#e4cca4')
 for y in range(7,h-2,3):
  for x in range(2,w-2,3):d.point((x,y),fill='#88736c')
 d.point((5,10),fill='#b36367')
obj('calendar',13,17,calendar)
def cushion(d,w,h):
 d.rounded_rectangle((0,0,w-1,h-1),radius=2,fill=ink);d.rounded_rectangle((1,1,w-2,h-2),radius=2,fill='#d0a469');d.line((2,2,w-3,2),fill='#efcb92')
obj('cushion',13,11,cushion)
