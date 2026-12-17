from collections import deque
from pathlib import Path
import json
from PIL import Image
root=Path(__file__).resolve().parents[1]
maps={p.stem:json.loads(p.read_text()) for p in (root/'maps').glob('*.json')}
for name,m in maps.items():
 layers={l['name']:l for l in m['layers']}
 w,h=m['width']*16,m['height']*16
 solids=layers['Collisions']['objects']
 def coll(x,y):
  return x<6 or y<8 or x>w-6 or y>h-6 or any(x+5>o['x'] and x-5<o['x']+o['width'] and y+4>o['y'] and y-4<o['y']+o['height'] for o in solids)
 for o in layers['Decor']['objects']:
  assert (root/'assets/environment'/f"{o['name']}.png").exists(),o
 portals=[o for o in layers['Interactions']['objects'] if o['type']=='portal']
 for o in portals:
  p={v['name']:v['value'] for v in o['properties']}
  target=maps[p['target']]
  assert any(sp['name']==p['entry'] for l in target['layers'] if l['name']=='Spawn' for sp in l['objects']),o
 for s in layers['Spawn']['objects']:
  x,y=s['x'],s['y'];assert not coll(x,y),(name,s)
  q=deque([(x,y)]);seen={(x,y)}
  while q:
   x,y=q.popleft()
   for dx,dy in [(4,0),(-4,0),(0,4),(0,-4)]:
    pt=x+dx,y+dy
    if pt not in seen and not coll(*pt):seen.add(pt);q.append(pt)
  for o in portals:assert any((x-o['x'])**2+(y-o['y'])**2<28**2 for x,y in seen),(name,s,o)
  print(name,s['name'],'reachable portals:',len(portals))
for p in (root/'assets/characters').glob('*.png'):
 im=Image.open(p);assert im.size==(144,160) and im.mode=='RGBA',p
print('All character atlases and maps passed')
