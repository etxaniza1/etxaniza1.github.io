// Pinta en pixel art una lista de piezas 3D. g++ -O3 -march=native -ffast-math -shared -fPIC sdf.cpp -o sdf.so
// Pieza: ax ay az bx by bz r1 r2 material grupo (capsula conica). x adelante, y arriba, z hacia la camara; metros.
#include <cmath>
#include <vector>
#include <cstring>
typedef float F; struct P{F a[3],b[3],r1,r2;int m,g;};
static F smin(F a,F b,F k){F h=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-h*h*k*.25f;}
extern "C" void pinta(const F*d,int n,int W,int H,F ppm,F ox,F oy,F elev,F yaw,F k,F*out){ // out: W*3 x H*3 x 6 (mat, nx,ny,nz, prof, grupo)
 std::vector<P> p(n);for(int i=0;i<n;i++){const F*q=d+i*10;P&t=p[i];F cy=cosf(yaw),sy=sinf(yaw),ce=cosf(elev),se=sinf(elev);for(int j=0;j<2;j++){F x=q[j*3],y=q[j*3+1],z=q[j*3+2],X=cy*x+sy*z,Z=-sy*x+cy*z,Y=ce*y-se*Z,ZZ=se*y+ce*Z;F*o=j?t.b:t.a;o[0]=X;o[1]=Y;o[2]=ZZ;}t.r1=q[6];t.r2=q[7];t.m=(int)q[8];t.g=(int)q[9];}
 auto dist=[&](F x,F y,F z,int&mat,int&gr){F D[12];int M[12];F B[12];for(int i=0;i<12;i++)D[i]=B[i]=1e9f,M[i]=0;for(auto&t:p){F ba[3],pa[3],q=0,bb=1e-9f;F v[3]={x,y,z};for(int j=0;j<3;j++){ba[j]=t.b[j]-t.a[j];pa[j]=v[j]-t.a[j];q+=ba[j]*pa[j];bb+=ba[j]*ba[j];}F h=q/bb;h=h<0?0:h>1?1:h;F l=0;for(int j=0;j<3;j++){F e=pa[j]-ba[j]*h;l+=e*e;}F dd=sqrtf(l)-(t.r1+(t.r2-t.r1)*h);D[t.g]=smin(D[t.g],dd,k);if(dd<B[t.g]){B[t.g]=dd;M[t.g]=t.m;}}F m=1e9f;for(int i=0;i<12;i++)if(D[i]<m){m=D[i];mat=M[i];gr=i;}return m;};
 int S=3;for(int py=0;py<H*S;py++)for(int px=0;px<W*S;px++){F x=(px+.5f)/S/ppm-ox,y=oy-(py+.5f)/S/ppm,z=.9f;int m=0,g=0;F*o=out+(py*W*S+px)*6;memset(o,0,24);bool ok=false;for(int i=0;i<70&&z>-.9f;i++){F e=dist(x,y,z,m,g);if(e<.0012f){ok=true;break;}z-=e*.9f;}if(!ok)continue;F e=.004f;int a,b;F nx=dist(x+e,y,z,a,b)-dist(x-e,y,z,a,b),ny=dist(x,y+e,z,a,b)-dist(x,y-e,z,a,b),nz=dist(x,y,z+e,a,b)-dist(x,y,z-e,a,b),l=sqrtf(nx*nx+ny*ny+nz*nz)+1e-9f;o[0]=m;o[1]=nx/l;o[2]=ny/l;o[3]=nz/l;o[4]=z;o[5]=g;}
}
