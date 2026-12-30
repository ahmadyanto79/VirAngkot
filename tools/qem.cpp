// Penyederhana mesh (quadric error metric) - dipanggil dari Python lewat ctypes.
#include <vector>
#include <queue>
#include <cmath>
#include <algorithm>
#include <cstring>
using namespace std;
struct Q{double a[10];Q(){memset(a,0,sizeof a);}void add(const Q&o){for(int i=0;i<10;i++)a[i]+=o.a[i];}
 void plane(double x,double y,double z,double w,double s){a[0]+=s*x*x;a[1]+=s*x*y;a[2]+=s*x*z;a[3]+=s*x*w;a[4]+=s*y*y;a[5]+=s*y*z;a[6]+=s*y*w;a[7]+=s*z*z;a[8]+=s*z*w;a[9]+=s*w*w;}
 double err(const double*p)const{double x=p[0],y=p[1],z=p[2];return a[0]*x*x+2*a[1]*x*y+2*a[2]*x*z+2*a[3]*x+a[4]*y*y+2*a[5]*y*z+2*a[6]*y+a[7]*z*z+2*a[8]*z+a[9];}
 bool opt(double*p)const{double d=a[0]*(a[4]*a[7]-a[5]*a[5])-a[1]*(a[1]*a[7]-a[5]*a[2])+a[2]*(a[1]*a[5]-a[4]*a[2]);
  double tr=a[0]+a[4]+a[7];if(fabs(d)<1e-5*tr*tr*tr)return false;double b0=-a[3],b1=-a[6],b2=-a[8];
  p[0]=(b0*(a[4]*a[7]-a[5]*a[5])-a[1]*(b1*a[7]-a[5]*b2)+a[2]*(b1*a[5]-a[4]*b2))/d;
  p[1]=(a[0]*(b1*a[7]-a[5]*b2)-b0*(a[1]*a[7]-a[5]*a[2])+a[2]*(a[1]*b2-b1*a[2]))/d;
  p[2]=(a[0]*(a[4]*b2-b1*a[5])-a[1]*(a[1]*b2-b1*a[2])+b0*(a[1]*a[5]-a[4]*a[2]))/d;return true;}};
struct E{double c;int u,v,su,sv;bool operator<(const E&o)const{return c>o.c;}};
static void nrm(const double*a,const double*b,const double*c,double*n){double ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];n[0]=uy*vz-uz*vy;n[1]=uz*vx-ux*vz;n[2]=ux*vy-uy*vx;}
extern "C" int simplify(double*V,int nv,int*F,int nf,double*W,int target){
 vector<Q> q(nv);vector<vector<int>> vt(nv);vector<char> dead(nf,0),vdead(nv,0);vector<int> st(nv,0);
 auto P=[&](int i){return V+3*i;};
 for(int f=0;f<nf;f++){double n[3];nrm(P(F[3*f]),P(F[3*f+1]),P(F[3*f+2]),n);double l=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(l<1e-18){l=1e-18;}
  double x=n[0]/l,y=n[1]/l,z=n[2]/l;double*a=P(F[3*f]);double w=-(x*a[0]+y*a[1]+z*a[2]);
  for(int k=0;k<3;k++){int v=F[3*f+k];q[v].plane(x,y,z,w,l*W[v]);vt[v].push_back(f);}}
 // tepi terbuka
 {vector<pair<pair<int,int>,int>> es;for(int f=0;f<nf;f++)for(int k=0;k<3;k++){int a=F[3*f+k],b=F[3*f+(k+1)%3];es.push_back({{min(a,b),max(a,b)},f});}sort(es.begin(),es.end());
  for(size_t i=0;i<es.size();){size_t j=i;while(j<es.size()&&es[j].first==es[i].first)j++;if(j-i==1){int a=es[i].first.first,b=es[i].first.second,f=es[i].second;double n[3];nrm(P(F[3*f]),P(F[3*f+1]),P(F[3*f+2]),n);
   double e[3]={P(b)[0]-P(a)[0],P(b)[1]-P(a)[1],P(b)[2]-P(a)[2]};double m[3]={e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]};double l=sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])+1e-20;double el=e[0]*e[0]+e[1]*e[1]+e[2]*e[2];
   for(int k=0;k<3;k++)m[k]/=l;double w=-(m[0]*P(a)[0]+m[1]*P(a)[1]+m[2]*P(a)[2]);q[a].plane(m[0],m[1],m[2],w,el*20);q[b].plane(m[0],m[1],m[2],w,el*20);}i=j;}}
 priority_queue<E> h;
 auto best=[&](int u,int v,double*p){Q s=q[u];s.add(q[v]);double*a=P(u),*b=P(v);double L=(a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1])+(a[2]-b[2])*(a[2]-b[2]);
  double o[3];double bc=1e300;double c[3][3];for(int k=0;k<3;k++){c[0][k]=a[k];c[1][k]=b[k];c[2][k]=(a[k]+b[k])/2;}for(int i=0;i<3;i++){double e=s.err(c[i]);if(e<bc){bc=e;memcpy(p,c[i],24);}}
  if(s.opt(o)){double m[3]={o[0]-c[2][0],o[1]-c[2][1],o[2]-c[2][2]};if(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]<L*1.5){double e=s.err(o);if(e<bc){bc=e;memcpy(p,o,24);}}}
  return max(bc,0.0)+1e-9*L*L;};
 auto push=[&](int u,int v){double p[3];h.push({best(u,v,p),u,v,st[u],st[v]});};
 for(int f=0;f<nf;f++)for(int k=0;k<3;k++){int a=F[3*f+k],b=F[3*f+(k+1)%3];if(a<b)push(a,b);}
 int live=nf;
 while(live>target&&!h.empty()){E e=h.top();h.pop();int u=e.u,v=e.v;if(vdead[u]||vdead[v]||st[u]!=e.su||st[v]!=e.sv)continue;double p[3];best(u,v,p);
  // cek link condition & flip
  vector<int> nu,nvv;for(int f:vt[u])if(!dead[f])for(int k=0;k<3;k++)nu.push_back(F[3*f+k]);for(int f:vt[v])if(!dead[f])for(int k=0;k<3;k++)nvv.push_back(F[3*f+k]);
  sort(nu.begin(),nu.end());nu.erase(unique(nu.begin(),nu.end()),nu.end());sort(nvv.begin(),nvv.end());nvv.erase(unique(nvv.begin(),nvv.end()),nvv.end());
  vector<int> cm;set_intersection(nu.begin(),nu.end(),nvv.begin(),nvv.end(),back_inserter(cm));if((int)cm.size()>4)continue;
  bool bad=false;for(int s=0;s<2&&!bad;s++){int a=s?v:u,o=s?u:v;for(int f:vt[a]){if(dead[f])continue;int*t=F+3*f;if(t[0]==o||t[1]==o||t[2]==o)continue;double n0[3],n1[3];nrm(P(t[0]),P(t[1]),P(t[2]),n0);const double*c[3];for(int k=0;k<3;k++)c[k]=t[k]==a?p:P(t[k]);nrm(c[0],c[1],c[2],n1);
   double d=n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2],l0=sqrt(n0[0]*n0[0]+n0[1]*n0[1]+n0[2]*n0[2]),l1=sqrt(n1[0]*n1[0]+n1[1]*n1[1]+n1[2]*n1[2]);if(d<0.25*l0*l1||l1<1e-14){bad=true;break;}}}
  if(bad)continue;
  memcpy(P(u),p,24);q[u].add(q[v]);vdead[v]=1;st[u]++;
  for(int f:vt[v]){if(dead[f])continue;int*t=F+3*f;if(t[0]==u||t[1]==u||t[2]==u){dead[f]=1;live--;continue;}for(int k=0;k<3;k++)if(t[k]==v)t[k]=u;vt[u].push_back(f);}
  vector<int> keep;for(int f:vt[u])if(!dead[f])keep.push_back(f);vt[u].swap(keep);
  vector<int> nb;for(int f:vt[u])for(int k=0;k<3;k++)if(F[3*f+k]!=u)nb.push_back(F[3*f+k]);sort(nb.begin(),nb.end());nb.erase(unique(nb.begin(),nb.end()),nb.end());for(int n:nb)push(u,n);
 }
 int w=0;for(int f=0;f<nf;f++)if(!dead[f]){for(int k=0;k<3;k++)F[3*w+k]=F[3*f+k];w++;}return w;}
