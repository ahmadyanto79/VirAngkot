"""Alat bantu SDF -> mesh low-poly halus. Semua model manusia & kendaraan dibuat dari sini."""
import numpy as np, ctypes, os
from skimage.measure import marching_cubes
_l=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'qem.so'))
_l.simplify.restype=ctypes.c_int
F=np.float32
def v(*a): return np.array(a,dtype=F)
def ell(p,c,r):
    q=(p-v(*c)); r=v(*r)
    k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)+1e-9
    return k0*(k0-1)/k1
def sph(p,c,r): return np.linalg.norm(p-v(*c),axis=-1)-r
def seg(p,a,b):
    a=v(*a);b=v(*b);ab=b-a;pa=p-a
    t=np.clip((pa@ab)/(ab@ab),0,1)
    return t,pa-t[...,None]*ab
def cone(p,a,b,ra,rb,sc=None):
    t,q=seg(p,a,b)
    if sc is not None:
        s=v(*sc); q=q*s
        return (np.linalg.norm(q,axis=-1)-(ra+(rb-ra)*t))/max(sc)
    return np.linalg.norm(q,axis=-1)-(ra+(rb-ra)*t)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def box(p,c,h,r=0.0):
    q=np.abs(p-v(*c))-v(*h)+r
    return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def grid(lo,hi,h):
    ax=[np.arange(lo[i],hi[i]+h,h,dtype=F) for i in range(3)]
    return ax
def evalgrid(f,lo,hi,h,chunk=24):
    ax=grid(lo,hi,h); out=np.empty([len(a) for a in ax],dtype=F)
    Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij')
    for i in range(0,len(ax[0]),chunk):
        xs=ax[0][i:i+chunk]
        P=np.empty((len(xs),)+Y.shape+(3,),dtype=F)
        P[...,0]=xs[:,None,None];P[...,1]=Y;P[...,2]=Z
        out[i:i+chunk]=f(P.reshape(-1,3)).reshape(P.shape[:-1])
    return ax,out
def simplify(V,T,target,W=None):
    V=np.ascontiguousarray(V,dtype=np.float64).copy();T=np.ascontiguousarray(T,dtype=np.int32).copy()
    W=np.ones(len(V)) if W is None else np.ascontiguousarray(W,dtype=np.float64)
    n=_l.simplify(V.ctypes.data_as(ctypes.c_void_p),len(V),T.ctypes.data_as(ctypes.c_void_p),len(T),W.ctypes.data_as(ctypes.c_void_p),target)
    T=T[:n];u,inv=np.unique(T,return_inverse=True)
    return V[u].astype(F),inv.reshape(-1,3).astype(np.int32)
def grad(f,p,e=0.002):
    g=np.zeros_like(p)
    for i in range(3):
        d=np.zeros(3,F);d[i]=e; g[:,i]=f(p+d)-f(p-d)
    return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
def mesh(f,lo,hi,h,target,wf=None,proj=2):
    ax,G=evalgrid(f,lo,hi,h)
    V,T,_,_=marching_cubes(G,0,spacing=(h,h,h)); V=V+v(*lo)
    T=T[:,::-1].copy()  # normal keluar
    W=None if wf is None else wf(V)
    V,T=simplify(V,T,target,W)
    for _ in range(proj):
        g=grad(f,V,h*.5); d=np.clip(f(V),-h,h); V=V-g*d[:,None]*.8
    # pastikan orientasi
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);c=V[T].mean(1)
    if (n*grad(f,c.astype(F),h)).sum(1).mean()<0: T=T[:,::-1].copy()
    return V.astype(F),T
# --- noise
_rng=np.random.RandomState(7);_N=_rng.rand(64,64,64).astype(F)
def noise(p,s=1.0):
    q=p*s;i=np.floor(q).astype(int);f=q-i;f=f*f*(3-2*f);i&=63;j=(i+1)&63
    def g(a,b,c):return _N[a,b,c]
    x0,y0,z0=i[...,0],i[...,1],i[...,2];x1,y1,z1=j[...,0],j[...,1],j[...,2]
    fx,fy,fz=f[...,0],f[...,1],f[...,2]
    return ((g(x0,y0,z0)*(1-fx)+g(x1,y0,z0)*fx)*(1-fy)+(g(x0,y1,z0)*(1-fx)+g(x1,y1,z0)*fx)*fy)*(1-fz)+((g(x0,y0,z1)*(1-fx)+g(x1,y0,z1)*fx)*(1-fy)+(g(x0,y1,z1)*(1-fx)+g(x1,y1,z1)*fx)*fy)*fz
def fbm(p,s,o=3):
    a=.5;r=0
    for k in range(o): r=r+a*noise(p+k*7.3,s*2**k);a*=.5
    return r/(1-.5**o)
