/* Goal-directed motion with cached navigation graph, dynamic obstacle avoidance and activities. */
const Living161=(()=>{
 const cache=new WeakMap(),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,17);
 function bounds(g,z){const p=g.worlds[z].plan;return p?[p.x0+6,p.x1-6,p.y0+6,p.y1-4]:limites[z]||[-395,395,-175,180]}
 function graph(g,z){let w=g.worlds[z],a=cache.get(w);if(a)return a;const CELL=w.plan?8:20;let [x0,x1,y0,y1]=bounds(g,z),nx=Math.floor((x1-x0)/CELL)+1,ny=Math.floor((y1-y0)/CELL)+1,n=nx*ny,valid=new Uint8Array(n),coords=i=>[x0+i%nx*CELL,y0+Math.floor(i/nx)*CELL];for(let i=0;i<n;i++){let [x,y]=coords(i);if(g.freeAt(z,x,y))valid[i]=1}const edges=new Uint8Array(n);for(let i=0;i<n;i++)if(valid[i]){let [x,y]=coords(i),gx=i%nx,gy=Math.floor(i/nx);for(let d=0;d<4;d++){let [dx,dy]=dirs[d],xx=gx+dx,yy=gy+dy,j=yy*nx+xx;if(xx>=0&&xx<nx&&yy>=0&&yy<ny&&valid[j]){let [u,v]=coords(j);if(segment(g,z,x,y,u,v))edges[i]|=1<<d}}}a={nx,ny,n,valid,edges,coords,x0,y0,CELL};cache.set(w,a);return a}
 function around(g,z,a,x,y,r=3){const CELL=a.CELL;if(CELL<20)r*=2;let gx=Math.round((x-a.x0)/CELL),gy=Math.round((y-a.y0)/CELL),best=-1,dist=Infinity;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){let xx=gx+dx,yy=gy+dy,i=yy*a.nx+xx;if(xx<0||xx>=a.nx||yy<0||yy>=a.ny||!a.valid[i])continue;let [u,v]=a.coords(i),d=Math.hypot(u-x,v-y);if(d<dist){best=i;dist=d}}return best}
 function segment(g,z,x,y,u,v){let d=Math.hypot(u-x,v-y),n=Math.ceil(d/4);for(let i=1;i<=n;i++)if(!g.freeAt(z,x+(u-x)*i/n,y+(v-y)*i/n))return false;return true}
 function route(g,z,x,y,tx,ty){const a=graph(g,z),s=around(g,z,a,x,y),t=around(g,z,a,tx,ty,5);if(s<0||t<0||s===t)return [];const [sx,sy]=a.coords(s);if(!segment(g,z,x,y,sx,sy))return [];
 const prev=new Int32Array(a.n).fill(-1),q=[s];prev[s]=s;let best=s,dmin=Infinity;for(let j=0;j<q.length&&j<18000;j++){let i=q[j],[u,v]=a.coords(i),[du,dv]=a.coords(t),d=Math.hypot(u-du,v-dv);if(d<dmin){dmin=d;best=i}if(i===t)break;let gx=i%a.nx,gy=Math.floor(i/a.nx);for(let dir=0;dir<4;dir++){if(!(a.edges[i]&(1<<dir)))continue;let [dx,dy]=dirs[dir],k=(gy+dy)*a.nx+gx+dx;if(prev[k]!==-1)continue;prev[k]=i;q.push(k)}}
 if(best===s)return [];let path=[];for(let i=best;i!==s;i=prev[i]){let [x,y]=a.coords(i);path.push({x,y})}path.push({x:sx,y:sy});path.reverse();let simple=[],last={x,y};for(let k=0;k<path.length;){let j=Math.min(path.length-1,k+7);while(j>k&&!segment(g,z,last.x,last.y,path[j].x,path[j].y))j--;simple.push(path[j]);last=path[j];k=j+1}return simple
 }
 const preferences={Jade:['hoop','bench','goal'],Ren:['goal','bench'],Bruno:['hoop','bench'],Coral:['rod','net','bench'],Leire:['net','bench'],Vega:['camera','bench','light'],Sora:['fuente','bench','tree'],Kaito:['books','chair','bench'],Ada:['artdesk','desk','bench'],Hana:['panel','locker','bench'],Tao:['pc','desk','books'],Luan:['guitar','speaker','bench'],Asha:['shell','pier','bench'],Nara:['artdesk','bench'],Mara:['counterStove','table','bench']};
 function destination(g,z,a){let seq=a.wanderSeq=(a.wanderSeq||0)+1,h=hash(a.label)+seq*137+record.day*31;let state=g.routines[a.label]?.activity||'',inClass=state.startsWith('Clase · ');let pref=inClass?['desk','chair','books','bench']:preferences[a.label]||['bench','tree','desk','table','plant'];let items=g.worlds[z].things.filter(o=>!o.skin&&pref.includes(o.k));let other=g.worlds[z].things.filter(o=>o.skin&&o!==a);let [lx,hx,ly,hy]=bounds(g,z);const p=g.worlds[z].plan,range=p?Math.max(p.x1-p.x0,p.y1-p.y0):650;let candidates=[];
 if(!inClass&&seq%4===0&&other.length){let o=other[h%other.length];candidates.push([o.x+45,o.y+32,'charlando con '+o.label]);}
 if(items.length&&(inClass||seq%3!==0)){let o=items[h%items.length];candidates.push([o.x+(h%2?34:-34),o.y+32,'visitando '+(o.label?.toLowerCase()||'un rincón')]);}
 for(let i=0;i<12;i++){let theta=(h%360+i*137.5)*Math.PI/180,r=(p?65:130)+(h+i*79)%Math.max(80,range-60);candidates.push([Math.max(lx,Math.min(hx,a.x+Math.cos(theta)*r)),Math.max(ly,Math.min(hy,a.y+Math.sin(theta)*r)),'paseando'])}
 for(let [x,y,activity] of candidates){if(Math.hypot(x-a.x,y-a.y)<45||g.hd(z)&&Mundo3D.road(z,x,y))continue;let path=route(g,z,a.x,a.y,x,y);if(path.length&&Math.hypot(path.at(-1).x-a.x,path.at(-1).y-a.y)>35){a.aiActivity=activity;return path}}
 return []
 }
 function patrol(g,dt){let z=g.zone;if(!g.worlds[z])return;let active=g.things.filter(x=>x.skin);for(let a of active){a.walk=false;if(a.sit){a.facing=a.sit.turn;continue}if(a.aiZone!==z||a.aiOrigin!==a.home+':'+a.homeY){a.aiZone=z;a.aiOrigin=a.home+':'+a.homeY;a.aiPath=[];a.aiWait=400+hash(a.label)%1800;a.aiStall=0}
 if(g.goal===a||Math.hypot(a.x-g.player.x,a.y-g.player.y)<(g.roomPlan?32:44)){a.facing=0;continue}if(a.aiWait>0){a.aiWait-=dt;continue}
 if(!a.aiPath?.length){a.aiPath=destination(g,z,a);if(!a.aiPath.length){a.aiWait=1200+hash(a.label)%1500;continue}}
 let n=a.aiPath[0],dx=n.x-a.x,dy=n.y-a.y,d=Math.hypot(dx,dy);if(d<2){a.aiPath.shift();if(!a.aiPath.length){a.aiWait=(g.routines[a.label]?.activity?.startsWith('Clase · ')?8500:1800)+(hash(a.label)+a.wanderSeq*1123)%5600;a.facing=0;const r=g.routines[a.label];if(r)r.localActivity=a.aiActivity}continue}
 let step=Math.min(d,Math.min(dt,45)*(g.roomPlan?.6:1)*(.075+(hash(a.label)%35)/1000)),ux=dx/d*step,uy=dy/d*step;let nx=a.x+ux,ny=a.y+uy;
 const blocked=(x,y)=>!g.freeAt(z,x,y)||Math.hypot(x-g.player.x,y-g.player.y)<22||active.some(b=>b!==a&&Math.hypot(b.x-x,b.y-y)<21);
 if(blocked(nx,ny)){a.aiStall+=dt;if(a.aiStall>850){a.aiPath=[];a.aiWait=300+hash(a.label)%500;a.aiStall=0}continue}
 a.aiStall=0;a.walk=true;a.facing=Math.abs(ux)>Math.abs(uy)?1:uy>0?0:2;a.sign=a.lastSign=ux<0?-1:1;a.x=nx;a.y=ny;a.distance=(a.distance||0)+step;
 }}
 return {patrol,route,graph};
})();
