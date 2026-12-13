/* BOUNCE COUNT — Genera js/puzzles.js (modo puzle: «pon tú la pieza»)
 * Cada puzle sale de un nivel del mapa: se quitan 1 o 2 piezas clave y el tiro
 * queda fijo (el de la solución). El jugador debe volver a colocarlas.
 * Comprueba que sin las piezas el tiro falla y que con ellas (en la rejilla de
 * 10 px y 15°, la misma que usa el juego) gana.
 * Uso: node tools/build-puzzles.js
 */
const PICK = [[16, ["platforms1"]], [35, ["platforms3"]], [55, ["platforms5"]], [3, ["platforms1"]], [28, ["platforms1"]], [13, ["platforms1", "platforms2"]], [39, ["platforms3"]], [29, ["platforms0"]], [59, ["platforms5"]], [9, ["platforms2"]], [26, ["platforms2"]], [3, ["platforms1", "platforms2"]], [40, ["platforms4"]], [49, ["bumpers1"]], [69, ["platforms4"]], [50, ["platforms3"]], [57, ["platforms3"]], [28, ["platforms0", "platforms1"]], [78, ["platforms5"]], [79, ["platforms4"]], [10, ["platforms1"]], [64, ["platforms3"]], [99, ["platforms4"]], [49, ["platforms3", "bumpers1"]], [12, ["platforms1"]], [15, ["platforms2"]], [18, ["platforms3"]], [93, ["platforms4"]], [89, ["platforms3"]], [12, ["platforms0", "platforms1"]]];
const path = require('path');
const d = path.join(__dirname, '../js/');
for (const f of ['collisions','physics','levels','solutions']) require(d+f+'.js');
const BC=globalThis.BC;
const OK_TYPES=new Set([undefined,'normal','bouncy','soft','glass']);
function isBoundary(p){ return p.w>=1000||p.h>=500||(p.y>=660&&p.w>=300&&p.h>=40); }
function candidates(L){
  const out=[];
  (L.platforms||[]).forEach((p,i)=>{ if(isBoundary(p)||!OK_TYPES.has(p.type)||p.move||p.spin) return; if(p.w<60&&p.h<60) return; out.push({src:'platforms',i,piece:pieceOf(p)}); });
  (L.bumpers||[]).forEach((u,i)=>out.push({src:'bumpers',i,piece:{kind:'bumper',r:u.r,x:u.x,y:u.y}}));
  return out;
}
function pieceOf(p){ // normaliza a horizontal + ángulo
  let w=p.w,h=p.h,a=p.angle||0;
  if(h>w){ [w,h]=[h,w]; a+=90; }
  a=((a%180)+180)%180; if(a>=90) a-=180; // -90..90
  return {kind:'plank',type:p.type||'normal',w,h,x:p.x,y:p.y,angle:a};
}
function removeFrom(L,cs){ const l=JSON.parse(JSON.stringify(L)); const rm={platforms:new Set(),bumpers:new Set()}; for(const c of cs) rm[c.src].add(c.i);
  l.platforms=(l.platforms||[]).filter((_,i)=>!rm.platforms.has(i)); if(l.bumpers) l.bumpers=l.bumpers.filter((_,i)=>!rm.bumpers.has(i)); return l; }
function withPieces(base,placed){ const l=Object.assign({},base,{platforms:(base.platforms||[]).slice(),bumpers:(base.bumpers||[]).slice()});
  for(const p of placed){ if(p.kind==='bumper') l.bumpers.push({x:p.x,y:p.y,r:p.r}); else l.platforms.push({x:p.x,y:p.y,w:p.w,h:p.h,angle:p.angle,type:p.type==='normal'?undefined:p.type}); }
  return l; }
// ---- solapes (OBB SAT) ----
function corners(r){ const a=(r.angle||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),hw=r.w/2,hh=r.h/2; return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([x,y])=>[r.x+x*c-y*s,r.y+x*s+y*c]); }
function sat(A,B){ const ca=corners(A),cb=corners(B); for(const P of [ca,cb]) for(let i=0;i<4;i++){ const [x1,y1]=P[i],[x2,y2]=P[(i+1)%4]; const nx=y2-y1,ny=x1-x2; let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9; for(const [x,y] of ca){const v=x*nx+y*ny;a0=Math.min(a0,v);a1=Math.max(a1,v);} for(const [x,y] of cb){const v=x*nx+y*ny;b0=Math.min(b0,v);b1=Math.max(b1,v);} if(a1<b0||b1<a0) return false; } return true; }
function pieceRect(p,pad){ pad=pad||0; return p.kind==='bumper'?{x:p.x,y:p.y,w:p.r*2+pad*2,h:p.r*2+pad*2,angle:0}:{x:p.x,y:p.y,w:p.w+pad*2,h:p.h+pad*2,angle:p.angle}; }
function blockers(base){ const out=[]; for(const p of base.platforms||[]) out.push({x:p.x,y:p.y,w:p.w,h:p.h,angle:p.angle||0});
  for(const h of base.hazards||[]) out.push({x:h.x,y:h.y,w:h.w,h:h.h,angle:h.angle||0});
  for(const u of base.bumpers||[]) out.push({x:u.x,y:u.y,w:u.r*2,h:u.r*2,angle:0});
  const b=base.ball; out.push({x:b.x,y:b.y,w:90,h:90,angle:0});
  const t=base.target; out.push({x:t.x,y:t.y+10,w:(t.w||110)+50,h:(t.depth||80)+60,angle:0});
  for(const p of base.portals||[]) for(const q of [p.a,p.b]) out.push({x:q.x,y:q.y,w:70,h:70,angle:0});
  for(const c of base.cannons||[]) out.push({x:c.x,y:c.y,w:80,h:80,angle:0});
  return out; }
function valid(base,placed,blk){ blk=blk||blockers(base);
  for(const p of placed){ const r=pieceRect(p,2); for(const [x,y] of corners(r)) if(x<35||x>1245||y<75||y>658) return false;
    for(const b of blk) if(sat(r,b)) return false; }
  for(let i=0;i<placed.length;i++) for(let j=i+1;j<placed.length;j++) if(sat(pieceRect(placed[i],2),pieceRect(placed[j],2))) return false;
  return true; }
function wins(base,placed,shot){ const v=BC.shotVelocity(shot.angle,shot.power); return BC.Simulation.simulate(withPieces(base,placed),v.vx,v.vy).win; }
const snap=(p)=>Object.assign({},p,{x:Math.round(p.x/10)*10,y:Math.round(p.y/10)*10},p.kind==='plank'?{angle:Math.round(p.angle/15)*15}:{});
function rng(seed){ let s=seed>>>0||1; return ()=>((s=Math.imul(s^(s>>>15),2246822519)+0x9e3779b9>>>0)/4294967296); }
function randPlace(p,r){ const q=Object.assign({},p,{x:Math.round((60+r()*1160)/10)*10,y:Math.round((100+r()*540)/10)*10}); if(p.kind==='plank') q.angle=Math.round((r()*180-90)/15)*15; return q; }
const KEEP = ['bounces', 'ball', 'target', 'platforms', 'hazards', 'bumpers', 'fans', 'portals', 'geysers', 'magnets', 'cannons', 'balloons', 'flips', 'gravity', 'drag', 'world'];
const out = [];
let bad = 0;
PICK.forEach(([id, rm], n) => {
  const L = BC.LEVELS[id - 1];
  const shot = BC.SOLUTIONS[L.name];
  const cs = rm.map((k) => { const src = k.replace(/\d+$/, ''); const i = +k.slice(src.length); return candidates(L).find((c) => c.src === src && c.i === i); });
  if (cs.some((c) => !c)) { console.error('pieza no válida', id, rm); bad++; return; }
  const base0 = removeFrom(L, cs);
  const sol = cs.map((c) => snap(c.piece));
  const ok = valid(base0, sol) && wins(base0, sol, shot) && !wins(base0, [], shot);
  if (!ok) { console.error('FALLA', n + 1, L.name); bad++; }
  const base = {};
  for (const k of KEEP) if (base0[k] != null && !(Array.isArray(base0[k]) && !base0[k].length)) base[k] = base0[k];
  base.name = 'Puzle ' + (n + 1);
  base.from = L.name;
  base.shot = { angle: shot.angle, power: shot.power };
  base.pieces = sol.map((p) => (p.kind === 'bumper' ? { kind: 'bumper', r: p.r } : { kind: 'plank', type: p.type, w: p.w, h: p.h }));
  base.sol = sol.map((p) => (p.kind === 'bumper' ? { x: p.x, y: p.y } : { x: p.x, y: p.y, angle: p.angle }));
  out.push(base);
});
const fs = require('fs');
const txt = '/* BOUNCE COUNT — Puzles «pon tú la pieza».\n * GENERADO por tools/build-puzzles.js: no editar a mano.\n */\n(function (root) {\n  (root.BC = root.BC || {}).PUZZLES = ' + JSON.stringify(out) + ';\n})(typeof window !== "undefined" ? window : globalThis);\n';
fs.writeFileSync(path.join(__dirname, '../js/puzzles.js'), txt);
console.log(out.length + ' puzles' + (bad ? ', ' + bad + ' con problemas' : ', todos verificados'));
process.exit(bad ? 1 : 0);
