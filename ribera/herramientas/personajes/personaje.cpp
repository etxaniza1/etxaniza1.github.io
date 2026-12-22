// Personaje por campos de distancia -> sprite pixel art. Uso: vera anim frame nframes yaw salida.raw
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <algorithm>
using namespace std; typedef float F;
struct V{F x,y,z;}; static inline V v(F x,F y,F z){return{x,y,z};}
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static inline V operator*(V a,F k){return{a.x*k,a.y*k,a.z*k};}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline F len(V a){return sqrtf(dot(a,a));} static inline V norm(V a){return a*(1/(len(a)+1e-9f));} static inline V lerp(V a,V b,F t){return a+(b-a)*t;}
static inline F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static inline F smin(F a,F b,F k){F h=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-h*h*k*.25f;} static inline F smax(F a,F b,F k){return -smin(-a,-b,k);}
static V rY(V p,F a){F c=cosf(a),s=sinf(a);return{c*p.x+s*p.z,p.y,-s*p.x+c*p.z};} static V rX(V p,F a){F c=cosf(a),s=sinf(a);return{p.x,c*p.y-s*p.z,s*p.y+c*p.z};} static V rZ(V p,F a){F c=cosf(a),s=sinf(a);return{c*p.x-s*p.y,s*p.x+c*p.y,p.z};}
static inline F cono(V p,V a,V b,F r1,F r2,F*tt=0){V ba=b-a,pa=p-a;F h=cl(dot(pa,ba)/dot(ba,ba),0,1);if(tt)*tt=h;return len(pa-ba*h)-(r1+(r2-r1)*h);}
static inline F elip(V p,V r){V q=v(p.x/r.x,p.y/r.y,p.z/r.z);F k0=len(q),k1=len(v(q.x/r.x,q.y/r.y,q.z/r.z));return k0*(k0-1)/(k1+1e-6f);}
static inline F caja(V p,V b,F r){V q=v(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);return len(v(fmaxf(q.x,0),fmaxf(q.y,0),fmaxf(q.z,0)))+fminf(fmaxf(q.x,fmaxf(q.y,q.z)),0)-r;}
enum{PIEL=1,PELO,ABRIGO,FORRO,CREMA,MARINO,VAQUERO,VUELTA,BOTA,SUELA,GOMA,BOTON,BOCA};
const F PI=3.14159265f,TAU=2*PI;
struct Mechon{V p[7];F r[7];int n;V c;F R;};
struct Pose{V pel,pec,cab;F pelY,pelZ,pecY,pecX,pecZ,cabY,cabX,cabZ;V cad[2],rod[2],tob[2];F pie[2];V hom[2],cod[2],mun[2],pal[2];F caida;V faldon;F resp,parp;}P;
vector<Mechon> pelo;
static V aPec(V p){p=p-P.pec;p=rY(p,-P.pecY);p=rX(p,-P.pecX);p=rZ(p,-P.pecZ);return p;} static V dPec(V p){p=rZ(p,P.pecZ);p=rX(p,P.pecX);p=rY(p,P.pecY);return p+P.pec;}
static V aCab(V p){p=p-P.cab;p=rY(p,-P.cabY);p=rX(p,-P.cabX);p=rZ(p,-P.cabZ);return p;} static V dCab(V p){p=rZ(p,P.cabZ);p=rX(p,P.cabX);p=rY(p,P.cabY);return p+P.cab;}
static V aPel(V p){p=p-P.pel;p=rY(p,-P.pelY);p=rZ(p,-P.pelZ);return p;} static V dPel(V p){p=rZ(p,P.pelZ);p=rY(p,P.pelY);return p+P.pel;}
static void rodilla(V a,V c,F l1,F l2,V dir,V&b){V d=c-a;F L=len(d);if(L>l1+l2-.3f)L=l1+l2-.3f;V u=norm(d);F x=(l1*l1-l2*l2+L*L)/(2*L),h=sqrtf(fmaxf(0,l1*l1-x*x));V n=norm(dir-u*dot(dir,u));b=a+u*x+n*h;}
static void mecha(vector<V> q,F r0,F rm,F r1,bool cab=true){Mechon m;m.n=7;for(int i=0;i<7;i++){F t=i/6.f;V a;if(q.size()==3)a=lerp(lerp(q[0],q[1],t),lerp(q[1],q[2],t),t);else{V A=lerp(q[0],q[1],t),B=lerp(q[1],q[2],t),C=lerp(q[2],q[3],t);a=lerp(lerp(A,B,t),lerp(B,C,t),t);}m.p[i]=cab?dCab(a):a;m.r[i]=t<.4f?r0+(rm-r0)*t/.4f:rm+(r1-rm)*powf((t-.4f)/.6f,1.25f);}m.c=v(0,0,0);for(int i=0;i<7;i++)m.c=m.c+m.p[i]*(1/7.f);m.R=0;for(int i=0;i<7;i++)m.R=fmaxf(m.R,len(m.p[i]-m.c)+m.r[i]);pelo.push_back(m);}
// ---------------- animacion
static V pasoPie(F f,F zan,F alza,F apoyo,F&ang){ // f 0..1; contacto de talon en 0
 if(f<apoyo){F t=f/apoyo;ang=t<.16f?.36f*(1-t/.16f):t>.62f?-.95f*powf((t-.62f)/.38f,1.5f):0;F sube=t>.62f?6.5f*powf((t-.62f)/.38f,1.4f):t<.16f?1.4f*(1-t/.16f):0;return v(0,sube,zan*(1-2*t));}
 F t=(f-apoyo)/(1-apoyo),s=t*t*(3-2*t);ang=t<.45f?-.95f+(.95f+.05f)*(t/.45f):.05f+.31f*(t-.45f)/.55f;return v(0,6.5f*(1-t)*(1-t)+alza*sinf(PI*powf(t,.85f))+1.4f*t,zan*(-1+2*s));}
static void posar(const char*an,F t){memset(&P,0,sizeof P);bool anda=!strcmp(an,"anda"),corre=!strcmp(an,"corre"),saluda=!strcmp(an,"saluda");F w=TAU*t;
 F zan=anda?19:corre?27:0,alza=anda?6:corre?15:0,ap=anda?.6f:.42f;F bot=anda?1.7f*cosf(2*w+PI*.08f):corre?3.6f*cosf(2*w-PI*.55f):0;F y0=anda?84.6f:corre?82.f:87.7f;
 F res=(anda||corre)?0:sinf(w);P.resp=res;P.pel=v(anda?1.6f*sinf(w):corre?.8f*sinf(w):.0f,y0-bot*1.f,corre?3:0);if(!anda&&!corre)P.pel.y+=.25f*res;
 P.pelY=anda?-.16f*cosf(w):corre?-.26f*cosf(w):.0f;P.pelZ=anda?.045f*sinf(w):corre?.05f*sinf(w):.0f;P.pecY=anda?.20f*cosf(w):corre?.34f*cosf(w):.0f;P.pecX=anda?.045f:corre?.20f:-.01f;P.pecZ=anda?-.03f*sinf(w):0;
 P.pec=P.pel+v(0,30+.55f*res,corre?5:anda?1:0);P.cab=P.pec+v(0,56-(corre?1.5f:0)+.35f*res,corre?9:anda?2.4f:.8f);P.cabX=corre?.05f:anda?.03f+.02f*cosf(2*w):.012f*sinf(w-.6f);P.cabY=anda?.03f*cosf(w):0;P.cabZ=anda?.022f*sinf(w-.5f):saluda?.09f:.012f*sinf(w-.9f);
 for(int k=0;k<2;k++){F s=k?1:-1;P.cad[k]=dPel(v(s*8.6f,-2,0));F ang=0;V p=v(0,0,0);if(anda||corre){F f=t+(k?.5f:0);f-=floorf(f);p=pasoPie(f,zan,alza,ap,ang);if(corre)p.z-=2;}P.pie[k]=ang;if(anda||corre){F ca=cosf(ang),sa=sinf(ang);F baja=fmaxf(11.2f*ca+sa*9.5f,11.2f*ca-sa*20.f)-11.2f;F f=t+(k?.5f:0);f-=floorf(f);if(f<ap)p.y=baja;else{F q=(f-ap)/(1-ap);p.y=baja*(1-.25f*sinf(PI*q))+alza*sinf(PI*powf(q,.85f));}}P.tob[k]=v(s*((anda||corre)?7.3f:8.6f),11+p.y,p.z);
  V dir=v(s*((anda||corre)?.06f:.16f),0,1);rodilla(P.cad[k],P.tob[k],37.5f,37.5f,dir,P.rod[k]);
  // brazo contrario a la pierna del mismo lado
  F sw=(anda||corre)?-cosf(w+(k?PI:0)):0;P.hom[k]=dPec(v(s*15.6f,15.2f,-1));F a=anda?.50f*sw:corre?.85f*sw:.02f+.02f*sinf(w-.4f),abre=s*(anda?.17f:corre?.24f:.20f+.012f*res),e=anda?.30f+.30f*fmaxf(0,sw):corre?1.45f+.2f*sw:.17f;
  V up=rZ(rX(v(0,-26,0),-a),abre),fo=rZ(rX(v(0,-23.5f,0),-(a+e)),abre*(corre?-.9f:.25f));
  if(saluda&&k==1){F q=t<.18f?t/.18f:t>.84f?(1-t)/.16f:1;q=q*q*(3-2*q);F m=.42f*sinf(TAU*3*(t-.18f)/.66f)*q;V u2=v(20,8,6),f2=rZ(v(3,23,3),-m);up=norm(lerp(up,u2,q))*26;fo=norm(lerp(fo,f2,q))*23.5f;}
  P.cod[k]=P.hom[k]+rY(up,P.pecY*.6f);P.mun[k]=P.cod[k]+rY(fo,P.pecY*.6f);P.pal[k]=norm(P.mun[k]-P.cod[k]);}
 F iner=(anda||corre)?1:0;P.faldon=v(iner*-1.8f*sinf(w-.7f)+(1-iner)*.4f*sinf(w-.8f),0,anda?-2.4f:corre?-9.f:0);P.caida=anda?1.2f*cosf(2*w-1.1f):corre?2.6f*cosf(2*w-1.4f):.2f*res;
 P.parp=0;if(!anda&&!corre){F q=fabsf(t-.72f);P.parp=q<.035f?1:q<.075f?.5f:0;}
 // ---- pelo (cabeza en local, centro del craneo = 0)
 pelo.clear();F lag=.9f;auto osc=[&](F r,F ax,F ay){F a=anda?1:corre?1.7f:.32f;return v(a*ax*sinf(w-lag-r)+(anda||corre?0:.2f*ax*sinf(w-r)),a*ay*cosf(2*w-lag-r*1.6f),corre?-3.2f*r*ax*.25f:anda?-.9f*r*ax*.2f:0);};
 // flequillo: raiz alta, cae hacia un lado
 struct B{F x0,x1,y1,x2,y2,z2,r;};B b[]={{3,-14,17,-23.5f,-4.f,12.f,7.2f},{4,-10,20,-17.f,.5f,20.f,7.4f},{5,-4,22,-9.f,2.5f,23.f,6.4f},{6,2,23,-3.f,-10.f,25.2f,7.2f},{8,10,22,6.f,1.5f,24.f,6.2f},{9,16,20,13.5f,3.f,21.5f,6.2f},{9,21,16,23.f,-3.5f,12.f,6.8f}};
 int i=0;for(auto&q:b){V o=osc(.5f+.12f*i,.55f,.5f);mecha({v(q.x0,27,8),v(q.x1,q.y1+4.5f,21),v(q.x2+o.x,q.y2+o.y,q.z2)},5.5f,q.r,.5f);i++;}
 for(int k=0;k<2;k++){F s=k?1:-1;V o=osc(1.1f,1.5f,.9f),o2=osc(1.9f,2.6f,1.2f);mecha({v(s*20,14,5),v(s*28.5f,2,3),v(s*27.5f+o.x,-16+o.y,1.5f+o.z),v(s*24.5f+o2.x,-37+o2.y,4+o2.z)},5.5f,4.7f,.4f);mecha({v(s*23,12,-2),v(s*29.5f,2,-1),v(s*30+o.x,-9+o.y,-2+o.z),v(s*(k?27.5f:30.5f)+o2.x,-17+o2.y,-4+o2.z)},7,5.6f,.4f);mecha({v(s*18,12,-12),v(s*24,-6,-15),v(s*20+o.x*.6f,-19+o.y,-13+o.z),v(s*10+o2.x*.6f,-27+o2.y,-14)},8,8.6f,.7f);}
 mecha({v(0,8,-20),v(2,-8,-25),v(2+osc(1,.8f,.6f).x,-19,-19),v(0,-29,-14)},11,11,1.f); mecha({v(-3,26,4),v(-9,34,-2),v(-14+osc(.8f,.8f,.6f).x,33,-8)},2.4f,1.9f,.4f);
 // coleta alta: cadena de mechones que llega tarde al movimiento
 V n[4];F rx[4]={8,19,33,31.f},ry[4]={26,37,2,-52},rz[4]={-21,-40,-46,-31};for(int j=0;j<4;j++){F l=.35f+.75f*j;V o=osc(l,j==0?0:1.3f+2.7f*j*.8f,j==0?0:.8f+.9f*j);n[j]=v(rx[j]+o.x,ry[j]+o.y+(corre?j*3.5f:0),rz[j]+(corre?-j*4.f:0)+o.z*.4f);}
 struct C{F dx,dz,ex,ey,r;};C c[]={{0,0,0,0,9.8f},{6,3,8,11,7.8f},{-6,-2,-9,8,8.f},{2,-6,3,19,7.4f},{-1,6,-4,24,6.8f},{8,-3,14,29,5.4f}};int j=0;for(auto&q:c){F ph=.5f*j;V o=osc(2.8f+ph*.4f,2.2f,1.6f);mecha({n[0],n[1]+v(q.dx*.8f,q.dx*.2f,q.dz),n[2]+v(q.dx*1.35f,0,q.dz*1.3f),n[3]+v(q.ex+o.x,q.ey+o.y,q.dz)},4.2f,q.r,.5f);j++;}
}
// ---------------- cuerpo
struct H{F d;int id;int s;};static inline void u(H&h,F d,int id,int s=0){if(d<h.d){h.d=d;h.id=id;h.s=s;}}
static H mapa(V p,bool detalle){H h={1e9f,0,0};
 // piernas y botas
 F mu=1e9f;for(int k=0;k<2;k++){V a=P.cad[k],r=P.rod[k],t=P.tob[k];F bb=fminf(cono(p,a,r,13,13),cono(p,r,t,16,20));if(bb>6){mu=fminf(mu,bb);u(h,bb,VAQUERO,k);continue;}
  F h1,h2;F th=cono(p,a,r,10.2f,8.1f,&h1),sh=cono(p,r,t+norm(r-t)*18,8.0f,7.2f,&h2);F q=smin(th,sh,4.5f);if(detalle)q+=.55f*sinf(h1*9+p.x*.35f)*(h1>.55f)+.6f*sinf(h2*15+p.x*.25f+k)*(h2<.4f||h2>.75f);u(h,q,VAQUERO,k);
  // bota de agua: cana, pie y suela; gira con el pie
  V l=rX(p-t,P.pie[k]);l=rY(l,-(k?1:-1)*((P.pie[k]!=0)?.05f:.16f));V eje=norm(r-t);F ca=cono(p,t+v(0,1,0),t+eje*17,7.6f,9.f);V fo=t+eje*18;F tapa=dot(p-fo,eje);ca=smax(ca,tapa,1.f);F borde=fabsf(tapa+1.6f)-1.5f;borde=fmaxf(borde,cono(p,t,t+eje*24,10.2f,10.2f));
  F pi=smin(elip(l-v(0,-4.2f,7.5f),v(7.6f,6.4f,12.5f)),elip(l-v(0,-2.5f,-1.5f),v(7.4f,8.0f,8.f)),5);pi=smax(pi,-(l.y+11.f),1.5f);F bo=smin(ca,pi,4);u(h,bo,BOTA,k);u(h,borde,CREMA,2+k);F su=fmaxf(smin(elip(l-v(0,-7.5f,7.8f),v(8.4f,6,13.2f)),elip(l-v(0,-7.5f,-2),v(7.8f,6,8.4f)),4),fabsf(l.y+9.4f)-1.7f);u(h,su,SUELA,k);}
 // torso: jersey de rayas
 {V l=aPec(p);F r=P.resp*.35f;F j=smin(elip(l-v(0,6,0),v(15.5f+r,17,11.2f+r)),elip(l-v(0,-15,0),v(14.2f,18,10.6f)),8);if(j<h.d){F yy=l.y+.03f*l.x*l.x;F m=yy+40;m-=9.f*floorf(m/9.f);u(h,j,m<3.6f?MARINO:CREMA,0);}F cu=elip(l-v(0,21.5f,-.5f),v(9.8f,4.2f,9.f));u(h,cu,CREMA,1);}
 // cuello y cabeza
 {V q=aCab(p);F n=cono(p,P.pec+v(0,18,-1),P.cab+v(0,-17,-2),7.2f,7.2f);F cr=elip(q,v(23.5f,24,23));F ma=elip(q-v(0,-13,4.5f),v(17.0f,13.5f,17.f));F ba=elip(q-v(0,-23,9.5f),v(6.6f,6.0f,8.5f));F ca=smin(smin(cr,ma,9),ba,7);ca=smin(ca,elip(q-v(0,-11.5f,23.0f),v(1.4f,1.5f,2.3f)),2.4f);u(h,ca,PIEL,1);u(h,n,PIEL,0);
  for(int k=0;k<2;k++){F s=k?1:-1;F o=elip(q-v(s*23.6f,-8,-1.5f),v(3.2f,6.2f,4.4f));u(h,o,PIEL,3);u(h,len(q-v(s*25.f,-15.5f,-1))-1.5f,CREMA,9);}
  // casquete del pelo
  F sup=len(q)-42;if(sup<8){F c=elip(q-v(0,4,-3),v(28.6f,27.5f,27.5f));F rec=caja(q-v(0,-14,26),v(21,22.f,27),8);c=smax(c,-rec,3);c=smax(c,-(q.y+13+(q.z<0?fminf(13,-q.z*1.6f):0)),4);if(detalle){F a=atan2f(q.x-3,q.y-22+.0f);c+=.45f*sinf(a*17+q.z*.12f);}u(h,c,PELO,1);}else u(h,sup,PELO,1);
  int i=2;for(auto&m:pelo){F bb=len(p-m.c)-m.R;if(bb>4){u(h,bb,PELO,i++);continue;}F d=1e9f;for(int j=0;j<6;j++)d=fminf(d,cono(p,m.p[j],m.p[j+1],m.r[j],m.r[j+1]));u(h,d*.95f,PELO,i++);}
  V g=q-v(7,26,-23);u(h,elip(g,v(6.4f,5.2f,5.4f)),GOMA,0);}
 // brazos: manga ancha, puno vuelto, mano
 for(int k=0;k<2;k++){V a=P.hom[k],c=P.cod[k],m=P.mun[k],d=P.pal[k];F bb=fminf(cono(p,a,c,12,12),cono(p,c,m+d*12,12,12));if(bb>5){u(h,bb,ABRIGO,3+k);continue;}F h1,h2;F s=smin(cono(p,a,c,8.0f,7.0f,&h1),cono(p,c,m-d*2,7.0f,7.8f,&h2),4);if(detalle)s+=.5f*sinf(h1*11+k)*(h1>.6f)+.55f*sinf(h2*12+p.y*.1f)*(h2<.5f);F co=dot(p-(m-d*1.5f),d);s=smax(s,co,1);u(h,s,ABRIGO,3+k);F pu=smax(cono(p,c,m,8.6f,8.8f),fabsf(co+2.8f)-2.6f,1);u(h,pu,FORRO,3+k);V mc=m+d*4.6f;F ma=elip(p-mc,v(4.7f,6.2f,5.f));V pul=mc+v((k?-1:1)*2.4f,1,3.6f);ma=smin(ma,cono(p,pul,pul+d*2.4f,1.9f,1.5f),2.f);u(h,ma,PIEL,5+k);}
 // chubasquero abierto con vuelo
 {V l=aPec(p);F y=l.y;F bajo=-48+P.caida;F k=cl((20-y)/68,0,1);V o=P.faldon;F kk=k*k;V q=v(l.x-o.x*kk*2.2f,y,l.z-o.z*kk*1.5f);F ang=atan2f(q.x,q.z);F on=1.5f*kk*sinf(ang*5+P.faldon.x*.35f)+.7f*kk*sinf(ang*9+1);F Rx=15.6f+8.8f*k+on,Rz=12.6f+7.6f*k+on;F e=len(v(q.x/Rx,0,q.z/Rz));F S=(e-1)*fminf(Rx,Rz)*.92f;
  F hom=elip(l-v(0,12.5f,-.5f),v(19.2f,10.0f,13.2f));S=smin(smax(S,y-15,6),hom,6);for(int j=0;j<2;j++){F mz=cono(p,P.cad[j],lerp(P.cad[j],P.rod[j],.72f),13.4f,12.4f);S=smin(S,mz,7);}
  if(S<9){F g=3.2f+7.5f*k*k+(y>10?(y-10)*.55f:0);F lado=fabsf(l.x-.4f*o.x*kk)-g;F ab=q.z>0?-lado:-50.f;F tela=smax(S,-(S+2.4f),.8f);tela=smax(tela,ab,.8f);tela=smax(tela,bajo-y,1);tela=smax(tela,y-23.5f,2);bool dentro=S<-1.15f;bool ribete=q.z>0&&lado<2.0f;bool baj=y-bajo<2.6f;u(h,tela*.85f,dentro?FORRO:(ribete||baj)?FORRO+100:ABRIGO,1);
   if(q.z>0){for(int j=0;j<3;j++){V b=v(-(g+4.6f)+0,6-15.f*j,0);F bz=Rz*sqrtf(fmaxf(.05f,1-(b.x/Rx)*(b.x/Rx)));u(h,elip(l-v(b.x,b.y,bz+.6f),v(1.9f,1.9f,1.6f)),BOTON,j);}
    for(int s=-1;s<=1;s+=2){V b=v(s*(g+10.5f),-25,0);F bz=Rz*sqrtf(fmaxf(.05f,1-cl((b.x/Rx)*(b.x/Rx),0,1)));V z=l-v(b.x+o.x*.5f,b.y,bz-1);u(h,caja(rY(z,-s*.55f),v(6.2f,1.7f,2.4f),1.2f),ABRIGO,8);}}
  }else u(h,S,ABRIGO,1);
  // capucha caida a la espalda
  V c=l-v(0,18.5f,-11.5f);F cp=elip(c,v(15.5f,8.5f,8.5f));cp=smax(cp,-elip(c-v(0,7,3),v(11.5f,8,7.5f)),2);u(h,cp,ABRIGO,9);F t=fabsf(len(v(l.x/14.8f,0,(l.z+1)/12.4f))-1)*12-1.9f;t=smax(t,fabsf(y-19.5f-.10f*l.z*-1)-4.f,1.5f);t=smax(t,l.z>0?-(fabsf(l.x)-7.5f):-50,1);u(h,t,ABRIGO,10);}
 return h;}
int main(int c,char**a){const char*an=a[1];F t=atof(a[2])/atof(a[3]),yaw=atof(a[4])*PI/180;posar(an,t);const int W=160,HH=256,S=3;F cy=cosf(yaw),sy=sinf(yaw);auto mundo=[&](V p){return v(cy*p.x-sy*p.z,p.y,sy*p.x+cy*p.z);};
 // salida por muestra: id, sub, tono, prof, nx, ny
 vector<F> o(W*S*HH*S*7,0);V L=norm(v(-.48f,.74f,.52f));
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<HH*S;j++)for(int i=0;i<W*S;i++){F x=(i+.5f)/S-80,y=240.5f-(j+.5f)/S;F z=85;H h;bool ok=false;for(int k=0;k<110&&z>-85;k++){h=mapa(mundo(v(x,y,z)),false);if(h.d<.35f){ok=true;break;}z-=fmaxf(h.d*.8f,.25f);}F*q=&o[(j*W*S+i)*7];if(!ok)continue;
  V p=v(x,y,z);for(int k=0;k<3;k++){h=mapa(mundo(p),true);p.z-=h.d*.7f;}h=mapa(mundo(p),true);F e=.7f;auto D=[&](V r){return mapa(mundo(p+r),true).d;};V n=norm(v(D(v(e,0,0))-D(v(-e,0,0)),D(v(0,e,0))-D(v(0,-e,0)),D(v(0,0,e))-D(v(0,0,-e))));
  F s=1;{F r=2.5f;for(int k=0;k<16&&r<46;k++){F d=mapa(mundo(p+n*1.5f+L*r),false).d;s=fminf(s,cl(.5f+d*1.1f/ (r*.12f+1),0,1));if(s<=0)break;r+=fmaxf(d*.9f,1.6f);}}
  F ao=1;for(int k=1;k<=3;k++){F r=k*3.f;ao-=cl((r-mapa(mundo(p+n*r),false).d)/r,0,1)*.17f;}
  F lam=dot(n,L);F tono=.50f+.46f*lam;if(lam>0)tono-=(1-s)*.30f*fminf(1,lam*2.2f);tono*=.55f+.45f*ao;tono+=.05f*n.y;q[0]=h.id;q[1]=h.s;q[2]=tono;q[3]=p.z;q[4]=n.x;q[5]=n.y;q[6]=n.z;}
 FILE*f=fopen(a[5],"wb");fwrite(o.data(),4,o.size(),f);V cc=P.cab;F X=cy*cc.x+sy*cc.z,Z=-sy*cc.x+cy*cc.z;F ex[4]={X,cc.y,P.parp,P.cabZ};fwrite(ex,4,4,f);fclose(f);return 0;}
