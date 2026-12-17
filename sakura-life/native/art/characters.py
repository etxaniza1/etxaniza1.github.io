"""Original 24×40 pixel artwork, independent layers, four directions and six frames."""
from PIL import Image,ImageDraw
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets/characters'
W,H=24,40
P={'ink':'#302634','deep':'#4d3436','hair':'#805147','hairlit':'#a66b51','skinshade':'#bb795e','skin':'#e9ad80','skinlit':'#f6c995','white':'#f5e8cf','eye':'#343341','jacket':'#5c7972','jacketshadow':'#405750','jacketlight':'#87a58b','pants':'#4a4b60','pantlight':'#6c6d80','shoe':'#42343d','sole':'#c6af98','bag':'#a76348','baglight':'#cc885d'}
names=['bagback','legs','shoes','body','shirt','face','eyes','hair','bagfront']
def make(dir,frame,style):
 # Front/back and side views drawn on the native grid. A deliberate stance and lift per foot.
 L={n:Image.new('RGBA',(W,H)) for n in names}
 def draw(n): 
  d=ImageDraw.Draw(L[n])
  def poly(p,c):d.polygon(p,fill=P[c])
  def rect(b,c):d.rectangle(b,fill=P[c])
  def line(p,c):d.line(p,fill=P[c],width=1)
  def dot(x,y,c):d.point((x,y),fill=P[c])
  return poly,rect,line,dot
 side=dir in (1,3);back=dir==2
 step=[0,1,2,0,-1,-2][frame];bob=1 if frame in (2,5) else 0
 # profile west drawn once, mirrored east
 p,r,l,t=draw('bagback')
 if side:p([(14,17-bob),(18,18-bob),(19,20-bob),(19,27-bob),(16,28-bob),(14,26-bob)],'ink');r((15,19-bob,18,26-bob),'bag');l([(15,19-bob),(17,19-bob)],'baglight')
 p,r,l,t=draw('legs')
 if side:
  for i,offset in enumerate([-step,step]):
   x=10+offset;lift=1 if frame in (2,5) and i==0 else 0
   p([(10,27),(14,27),(14+offset,33),(x+3,36-lift),(x,36-lift),(8+offset,33)],'ink')
   p([(11,28),(13,28),(13+offset,33),(x+2,35-lift),(x+1,35-lift),(9+offset,33)],'pants')
   l([(11,29),(11+offset,33)],'pantlight')
 else:
  for x,sgn in [(7,-1),(12,1)]:
   lift=max(0,sgn*step);off=sgn*(1 if abs(step)==2 else 0)
   p([(x,27),(x+4,27),(x+4,32),(x+4+off,36-lift),(x+off,36-lift),(x-1,33)],'ink')
   p([(x+1,28),(x+3,28),(x+3,32),(x+3+off,35-lift),(x+1+off,35-lift),(x,32)],'pants')
   l([(x+1,29),(x+1+off,34-lift)],'pantlight')
 p,r,l,t=draw('shoes')
 if side:
  for i,off in enumerate([-step,step]):
   lift=1 if frame in (2,5) and i==0 else 0
   p([(10+off,35-lift),(13+off,35-lift),(14+off,37-lift),(9+off,37-lift),(8+off,36-lift)],'ink');r((9+off,36-lift,13+off,36-lift),'shoe');r((9+off,37-lift,13+off,37-lift),'sole')
 else:
  for x,sgn in [(6,-1),(12,1)]:
   lift=max(0,sgn*step);off=sgn*(1 if abs(step)==2 else 0)
   r((x+off,36-lift,x+4+off,39-lift),'ink');r((x+off,37-lift,x+4+off,38-lift),'sole');r((x+off,37-lift,x+3+off,37-lift),'shoe');t(x+off+1,37-lift,'white')
 # body and sleeves. Arms travel opposite to legs in profile.
 p,r,l,t=draw('body')
 if side:
  p([(10,15-bob),(14,15-bob),(16,17-bob),(17,22-bob),(16,27-bob),(9,27-bob),(8,25-bob),(8,18-bob)],'ink')
  p([(10,16-bob),(13,16-bob),(15,18-bob),(16,22-bob),(15,26-bob),(10,26-bob),(9,24-bob),(9,18-bob)],'jacket')
  l([(14,18-bob),(15,21-bob),(14,24-bob)],'jacketlight')
  arm=-step//2
  p([(11,18-bob),(14,19-bob),(14+arm,25-bob),(13+arm,28-bob),(10+arm,27-bob),(10,21-bob)],'ink')
  p([(11,19-bob),(13,20-bob),(13+arm,25-bob),(11+arm,25-bob),(11,21-bob)],'jacketshadow')
  r((11+arm,26-bob,12+arm,27-bob),'skin')
 else:
  p([(9,15-bob),(14,15-bob),(18,17-bob),(19,20-bob),(20,25-bob),(19,28-bob),(17,29-bob),(16,27-bob),(8,27-bob),(7,29-bob),(5,28-bob),(4,25-bob),(5,20-bob),(6,17-bob)],'ink')
  if back:
   p([(8,16-bob),(15,16-bob),(18,19-bob),(18,25-bob),(16,26-bob),(8,26-bob),(6,25-bob),(6,20-bob)],'jacket')
   l([(8,18-bob),(15,18-bob)],'jacketlight');l([(8,25-bob),(16,25-bob)],'jacketshadow')
  else:
   p([(8,16-bob),(10,17-bob),(11,19-bob),(11,26-bob),(8,27-bob),(6,25-bob),(6,20-bob),(7,18-bob)],'jacket')
   p([(15,16-bob),(13,17-bob),(12,19-bob),(12,26-bob),(16,27-bob),(18,25-bob),(18,20-bob),(17,18-bob)],'jacket')
   l([(8,20-bob),(8,25-bob),(10,26-bob)],'jacketshadow');l([(15,20-bob),(15,25-bob),(13,26-bob)],'jacketshadow')
  l([(7,18-bob),(7,22-bob),(6,24-bob)],'jacketlight');l([(17,19-bob),(17,23-bob),(18,25-bob)],'jacketshadow')
  r((6,26-bob-max(0,step//2),7,27-bob-max(0,step//2)),'skin')
  r((17,26-bob-max(0,-step//2),18,27-bob-max(0,-step//2)),'skin')
  if not back:t(10,22-bob,'white');t(10,25-bob,'white')
 p,r,l,t=draw('shirt')
 if not back:
  if side:l([(9,18-bob),(8,23-bob),(9,25-bob)],'white')
  else:r((11,18-bob,12,25-bob),'white')
 # head and visible face
 p,r,l,t=draw('face')
 if back:
  r((10,13-bob,13,16-bob),'ink');r((11,13-bob,12,15-bob),'skinshade')
 elif side:
  p([(7,7-bob),(12,6-bob),(15,8-bob),(16,12-bob),(14,14-bob),(13,16-bob),(10,16-bob),(9,14-bob),(6,13-bob),(5,12-bob),(6,10-bob)],'ink')
  p([(7,9-bob),(8,7-bob),(12,7-bob),(14,9-bob),(14,12-bob),(12,14-bob),(10,14-bob),(8,13-bob),(6,12-bob),(7,10-bob)],'skin')
  r((7,10-bob,10,12-bob),'skinlit');r((12,10-bob,13,12-bob),'skinshade');t(7,13-bob,'skinshade')
 else:
  p([(7,7-bob),(10,7-bob),(11,8-bob),(12,7-bob),(16,7-bob),(17,9-bob),(18,10-bob),(18,12-bob),(16,14-bob),(14,15-bob),(10,15-bob),(7,14-bob),(6,12-bob),(5,11-bob),(5,10-bob),(7,9-bob)],'ink')
  p([(7,9-bob),(7,8-bob),(10,8-bob),(11,9-bob),(12,8-bob),(15,8-bob),(16,9-bob),(16,10-bob),(17,10-bob),(17,12-bob),(15,13-bob),(14,14-bob),(10,14-bob),(8,13-bob),(7,12-bob),(6,11-bob),(6,10-bob)],'skin')
  r((8,9-bob,15,12-bob),'skinlit');r((7,11-bob,7,12-bob),'skinshade');r((16,11-bob,16,12-bob),'skinshade');t(12,13-bob,'skinshade');r((10,15-bob,13,16-bob),'skinshade');r((10,16-bob,13,17-bob),'skin')
 p,r,l,t=draw('eyes')
 if not back:
  if side:r((8,9-bob,8,10-bob),'eye');t(9,10-bob,'white')
  else:r((9,10-bob,9,11-bob),'eye');r((14,10-bob,14,11-bob),'eye');t(10,11-bob,'white');t(15,11-bob,'white')
 # hair, angular original silhouettes; explicit front/side/back variants
 p,r,l,t=draw('hair')
 def shift(q):return [(x,y-bob) for x,y in q]
 if style==0:
  q=[(6,4),(7,2),(10,2),(11,0),(13,1),(14,2),(17,2),(18,4),(20,5),(18,7),(19,9),(17,9),(16,7),(12,8),(10,7),(8,9),(5,9),(5,7),(4,6)]
  if back:q=[(6,4),(7,2),(10,2),(11,0),(13,1),(14,2),(17,2),(18,4),(20,5),(18,7),(19,10),(17,12),(15,14),(9,14),(6,12),(5,10),(5,7),(4,6)]
 elif style==1:
  q=[(5,4),(6,2),(8,2),(9,1),(11,2),(13,1),(15,2),(17,2),(19,4),(19,7),(17,9),(15,8),(13,9),(11,8),(9,9),(7,8),(5,9),(4,7)]
  if back:q=[(5,4),(6,2),(8,2),(9,1),(11,2),(13,1),(15,2),(17,2),(19,4),(19,8),(18,11),(16,14),(8,14),(5,11),(4,7)]
 else:
  q=[(5,5),(7,2),(10,1),(14,1),(17,2),(19,4),(19,8),(16,9),(14,7),(12,7),(9,9),(7,8),(5,9),(4,8)]
  if back:q=[(5,5),(7,2),(10,1),(14,1),(17,2),(19,4),(19,8),(18,11),(15,14),(8,14),(5,11),(4,8)]
 if side:q=[(6,5),(7,2),(11,1),(14,2),(16,3),(18,5),(18,9),(16,13),(13,14),(11,12),(10,8),(7,9),(6,8),(5,7)]
 p(shift(q),'ink')
 if side:
  p(shift([(7,5),(8,3),(11,2),(14,3),(16,4),(17,6),(17,9),(15,12),(13,13),(12,11),(11,7),(8,8),(6,7)]),'hair')
  l(shift([(8,4),(11,3),(14,4),(15,6)]),'hairlit');l(shift([(13,7),(15,8),(15,11)]),'deep')
 elif back:
  p(shift([(6,5),(8,3),(11,2),(15,3),(18,5),(17,10),(15,13),(9,13),(7,11),(6,8)]),'hair')
  l(shift([(8,4),(11,3),(14,4),(16,6)]),'hairlit');l(shift([(9,8),(10,11),(14,12),(16,9)]),'deep')
 else:
  p(shift([(7,4),(9,3),(11,3),(11,2),(13,3),(16,3),(17,5),(18,5),(17,8),(16,7),(12,7),(11,8),(10,7),(8,8),(6,7)]),'hair')
  l(shift([(8,5),(10,4),(12,4)]),'hairlit');l(shift([(14,4),(16,5),(16,6)]),'hairlit')
  if style==1:
   for x,y in [(7,4),(10,3),(14,4),(16,5),(8,6),(12,6)]:r((x,y-bob,x+1,y+1-bob),'hairlit')
  if style==2:l(shift([(8,5),(11,3),(14,4),(16,6)]),'hairlit')
 # optional backpack straps and bag
 p,r,l,t=draw('bagfront')
 if back:
  p([(8,17-bob),(15,17-bob),(17,19-bob),(17,27-bob),(15,29-bob),(8,29-bob),(6,27-bob),(6,19-bob)],'ink')
  r((7,19-bob,16,27-bob),'bag');r((8,20-bob,15,21-bob),'baglight');l([(8,25-bob),(15,25-bob)],'deep')
 elif not side:
  l([(8,17-bob),(8,23-bob)],'bag');l([(15,17-bob),(15,23-bob)],'bag');t(8,21-bob,'baglight');t(15,21-bob,'baglight')
 if dir==3:L={k:v.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for k,v in L.items()}
 return L
for style in range(3):
 atl={k:Image.new('RGBA',(W*6,H*4)) for k in names if style==0 or k=='hair'}
 for d in range(4):
  for f in range(6):
   a=make(d,f,style)
   for k,v in atl.items():v.alpha_composite(a[k],(f*W,d*H))
 for k,v in atl.items():v.save(out/(f'hair{style}.png' if k=='hair' else k+'.png'))
