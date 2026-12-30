"""Generator bodi kendaraan (mesh + tekstur livery). python3 vehicles.py <folder_keluaran> [nama]"""
import sys, json, struct, numpy as np, os
from sdf import *
from PIL import Image, ImageDraw, ImageFont, ImageFilter
def font(name,sz):
    import subprocess
    if name not in font.c: font.c[name]=subprocess.run(['fc-match','-f','%{file}',name],capture_output=True,text=True).stdout
    return ImageFont.truetype(font.c[name],int(sz))
font.c={}
def poly2(q,pts):
    P=np.array(pts,F); d=np.full(len(q),1e9,F); s=np.ones(len(q),F); n=len(P); j=n-1
    for i in range(n):
        e=P[j]-P[i]; w=q-P[i]; b=w-e*np.clip((w@e)/(e@e),0,1)[:,None]; d=np.minimum(d,(b*b).sum(1))
        c1=q[:,1]>=P[i][1];c2=q[:,1]<P[j][1];c3=e[0]*w[:,1]>e[1]*w[:,0]
        fl=(c1&c2&c3)|(~c1&~c2&~c3); s=np.where(fl,-s,s); j=i
    return s*np.sqrt(d)
SPEC={
 'angkot':dict(L=4.1,wf=1.27,wr=-1.24,r=.285,H=1.90,W=.79,roof=.665,belt=.98,
   prof=[(2.00,.27),(2.05,.44),(2.03,.72),(1.96,.95),(1.72,1.07),(1.08,1.78),(.80,1.865),(-.4,1.895),(-1.55,1.88),(-1.88,1.80),(-1.98,1.60),(-2.03,1.0),(-2.03,.42),(-1.98,.29)],tri=3400,noser=.13),
 'mpv':dict(L=4.4,wf=1.36,wr=-1.36,r=.31,H=1.70,W=.84,roof=.62,belt=.98,
   prof=[(2.12,.26),(2.20,.42),(2.18,.70),(2.05,.90),(1.25,1.06),(.42,1.58),(.0,1.68),(-1.1,1.68),(-1.75,1.60),(-2.08,1.15),(-2.18,.92),(-2.18,.42),(-2.12,.28)],tri=2200,noser=.20),
 'hatch':dict(L=3.7,wf=1.18,wr=-1.18,r=.28,H=1.52,W=.80,roof=.57,belt=.92,
   prof=[(1.80,.25),(1.88,.42),(1.85,.68),(1.70,.86),(1.02,1.00),(.32,1.43),(-.1,1.51),(-.9,1.49),(-1.42,1.36),(-1.74,.98),(-1.82,.80),(-1.82,.40),(-1.76,.27)],tri=2000,noser=.20),
 'pickup':dict(L=4.2,wf=1.30,wr=-1.20,r=.285,H=1.80,W=.80,roof=.67,belt=.98,
   prof=[(2.02,.27),(2.08,.44),(2.05,.72),(1.98,.95),(1.74,1.07),(1.12,1.72),(.86,1.79),(.36,1.79),(.22,1.70),(.20,1.0),(.20,.62),(-2.06,.62),(-2.06,.42),(-2.02,.32)],tri=2200,noser=.13,bed=True),
}
class Car:
    def __init__(s,n): s.n=n; s.__dict__.update(SPEC[n]); s.PX=s.prof
    def width(s,p):
        z,y=p[:,2],p[:,1]
        w=s.W-(s.W-s.roof)*np.clip((y-s.belt)/(s.H-s.belt),0,1.1)**1.25-.030*ss(.6,.25,y)
        zf=max(a for a,b in s.prof); zr=min(a for a,b in s.prof)
        w=w-s.noser*np.clip((z-(zf-.75))/.75,0,1)**2.3-.05*np.clip(((zr+.5)-z)/.5,0,1)**2
        return w+.010*np.exp(-((y-s.belt+.06)/.035)**2)
    def f(s,p):
        d1=poly2(p[:,[2,1]],s.prof)+.03; d2=np.abs(p[:,0])-s.width(p)+.03
        d=smax(d1,d2,.13)-.03
        ax=np.abs(p[:,0])
        for zc in(s.wf,s.wr):
            r=np.sqrt((p[:,2]-zc)**2+(p[:,1]-s.r)**2)
            fl=smax(smax(np.abs(r-(s.r+.085))-.028,ax-s.width(p)-.016,.012),-(ax-s.W+.18),.02); d=smin(d,smax(smax(fl,.33-p[:,1],.01),d-.03,.01),.02)
            d=smax(d,-smax(r-(s.r+.062),-(ax-s.W+.26),.01),.012)
        zf=max(a for a,b in s.prof); zr=min(a for a,b in s.prof)
        d=smin(d,smax(box(p,(0,.40,zf-.17),(s.W-.05,.105,.20),.07),d-.035,.02),.012); d=smin(d,smax(box(p,(0,.40,zr+.17),(s.W-.03,.10,.20),.06),d-.035,.02),.012)
        if s.n=='angkot':
            x=p[:,0]; w=s.width(p)
            door=smax(np.abs(x-w-.022)-.014,smax(np.abs(p[:,2]+.86)-.455,np.abs(p[:,1]-1.02)-.655,.05),.012); door=np.where(x>0,door,9.); d=np.minimum(d,door)
            rail=smax(np.abs(x-w-.010)-.012,smax(np.abs(p[:,2]+.70)-.95,np.abs(p[:,1]-1.02)-.014,.005),.005); d=np.minimum(d,np.where(x>0,rail,9.))
        if s.n!='pickup':
            pass
        if getattr(s,'bed',False):
            z,y=p[:,2],p[:,1]
            o=box(p,(0,.80,-.93),(.80,.20,1.12),.02); inn=box(p,(0,.95,-.93),(.755,.28,1.075),.02); d=np.minimum(d,smax(o,-inn,.006))
        # spion
        q=p.copy();q[:,0]=ax; mz=s.PX[4][0]-.18 if s.n in('angkot','pickup') else .92 if s.n=='mpv' else .74; my=s.belt+.12
        d=np.minimum(d,smin(box(q,(s.W+.10,my,mz),(.075,.075 if s.n!='angkot' else .10,.030),.028),cone(q,(s.W-.08,my-.07,mz+.02),(s.W+.07,my-.02,mz),.014,.014),.01))
        return d
PXM=243.8 # piksel per meter di atlas 2048
U0,Y1=2.1,1.95
def bake_uv(V,T,N,W=2048,H=1024):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    c=V[T].mean(1); a=np.abs(n); a[:,1]*=.80; a[:,2]*=1.0; k=a.argmax(1)
    # kaca depan & belakang masuk proyeksi depan/belakang
    ws=(n[:,2]>.30)&(np.abs(n[:,0])<.62); k[ws]=2; ws=(n[:,2]<-.35)&(np.abs(n[:,0])<.62); k[ws]=2
    top=(n[:,1]>.93); k[top]=1
    reg=np.where(k==0,np.where(n[:,0]>0,0,1),np.where(k==2,np.where(n[:,2]>0,2,3),4))
    key=T*5+reg[:,None]; uq,inv=np.unique(key,return_inverse=True); vi=uq//5;r=uq%5; P=V[vi]
    x,y,z=P[:,0],P[:,1],P[:,2]; vy=(Y1-y)*PXM
    zz=np.clip(z,-2.08,2.08)
    u=np.select([r==0,r==1,r==2,r==3],[(U0-zz)*PXM,(zz+U0)*PXM,1024+(x+.9025)*PXM,1464+(.9025-x)*PXM],1024+(zz+U0)*PXM)
    v_=np.select([r==0,r==1,r==2,r==3],[vy,440+vy,vy,vy],440+(x+.9025)*PXM)
    return vi,np.stack([u/W,v_/H],-1).astype(F),inv.reshape(-1,3)
def writemesh(path,P,N,UV,C,T,extra=None):
    a=np.zeros(len(P),dtype=[('p','<f4',3),('n','i1',4),('uv','<f4',2),('c','u1',4)]); a['p']=P;a['n'][:,:3]=np.round(N*127);a['uv']=UV;a['c']=np.round(np.clip(C,0,1)*255)
    h=dict(nv=len(P),ni=int(T.size)); h.update(extra or {}); h=json.dumps(h).encode(); h+=b' '*((-len(h))%4); open(path,'wb').write(struct.pack('<I',len(h))+h+a.tobytes()+T.astype('<u2').tobytes())
# ---------- lukis
S=2
class Art:
    def __init__(s,base,W=2048,H=1024):
        s.c=Image.new('RGB',(W*S,H*S),base); s.a=Image.new('L',(W*S,H*S),255); s.d=ImageDraw.Draw(s.c); s.m=ImageDraw.Draw(s.a); s.o=(0,0,1); s.W=W;s.H=H
    def reg(s,k,mir=False): s.k=k
    def xy(s,h,y):
        k=s.k
        if k=='L': u,v_=(U0-h)*PXM,(Y1-y)*PXM
        elif k=='R': u,v_=(h+U0)*PXM,440+(Y1-y)*PXM
        elif k=='F': u,v_=1024+(h+.9025)*PXM,(Y1-y)*PXM
        elif k=='B': u,v_=1464+(.9025-h)*PXM,(Y1-y)*PXM
        elif k=='T': u,v_=1024+(h+U0)*PXM,440+(y+.9025)*PXM
        return (u*S,v_*S)
    def poly(s,pts,col=None,al=None,r=0):
        P=[s.xy(*p) for p in pts]
        if r>0: P=roundpoly(P,r*PXM*S)
        if col is not None: s.d.polygon(P,fill=col)
        if al is not None: s.m.polygon(P,fill=al)
    def line(s,pts,col,w=.008,al=None):
        P=[s.xy(*p) for p in pts]; s.d.line(P,fill=col,width=max(1,int(w*PXM*S)),joint='curve')
        if al is not None: s.m.line(P,fill=al,width=max(1,int(w*PXM*S)))
    def rect(s,h0,y0,h1,y1,col=None,al=None,r=0): s.poly([(h0,y0),(h1,y0),(h1,y1),(h0,y1)],col,al,r)
    def ell(s,h,y,rh,ry,col=None,al=None):
        a=s.xy(h,y); b=[a[0]-rh*PXM*S,a[1]-ry*PXM*S,a[0]+rh*PXM*S,a[1]+ry*PXM*S]
        if col is not None: s.d.ellipse(b,fill=col)
        if al is not None: s.m.ellipse(b,fill=al)
    def text(s,h,y,t,sz,col,fn='Archivo Black',anchor='mm',sp=0): s.d.text(s.xy(h,y),t,font=font(fn,sz*PXM*S),fill=col,anchor=anchor)
    def save(s,path,W,H,noise=3):
        c=np.asarray(s.c.resize((W,H),Image.LANCZOS)).astype(F); a=np.asarray(s.a.resize((W,H),Image.BOX)); g=np.random.RandomState(1).randn(H,W,1)*noise; c=np.clip(c+g,0,255).astype(np.uint8)
        Image.fromarray(np.dstack([c,a]),'RGBA').save(path,'WEBP',quality=88,alpha_quality=100,exact=True,method=6)
def roundpoly(P,r):
    out=[];n=len(P);P=[np.array(p,float) for p in P]
    for i in range(n):
        a,b,c=P[i-1],P[i],P[(i+1)%n]; u=a-b;w=c-b;lu=np.linalg.norm(u);lw=np.linalg.norm(w);k=min(r,lu*.48,lw*.48);p0=b+u/lu*k;p1=b+w/lw*k
        for t in np.linspace(0,1,7): out.append(tuple((1-t)**2*p0+2*t*(1-t)*b+t*t*p1))
    return out
GL='#141a1e'
def window(A,pts,al,rub='#101213',fr=.022,r=.05,col=GL):
    c=np.mean(np.array(pts),0); big=[tuple(np.array(p)+(np.array(p)-c)/np.linalg.norm(np.array(p)-c)*fr*1.35) for p in pts]
    A.poly(big,rub,None,r+.01); A.poly(pts,col,al,r)
def grime(A,k,h0,h1,base):
    pass
def paint_angkot(path):
    C1='#3b8fa5';C2='#f3f0e6';C3='#e08a2c';DK='#0e1214'
    A=Art(C1)
    for k in 'LR':
        A.k=k; A.rect(-2.2,1.02,2.2,2.0,C2); 
        A.poly([(2.2,.92),(1.2,.92),(.2,.92),(-2.2,.92),(-2.2,1.02),(2.2,1.02)],'#1f5f76'); A.rect(-2.2,.885,2.2,.905,C3)
        A.poly([(-.95,.40),(-1.40,.885),(-1.62,.885),(-1.17,.40)],C3); A.poly([(-1.25,.40),(-1.70,.885),(-1.80,.885),(-1.35,.40)],C2)
        A.rect(-2.2,.20,2.2,.36,'#2a3136'); 
        A.rect(1.74,.20,2.2,.50,'#2a3136'); A.rect(-2.2,.20,-1.78,.50,'#2a3136')
        # lengkung roda
        for zc in(1.27,-1.24): A.ell(zc,.285,.40,.40,'#1b2023')
        # kaca
        window(A,[(1.42,1.10),(.72,1.10),(.72,1.66),(.98,1.66)],128)
        window(A,[(1.62,1.09),(1.49,1.09),(1.49,1.19)],128,r=.01)
        if k=='R':
            window(A,[(.56,1.10),(-.36,1.10),(-.36,1.66),(.56,1.66)],128); window(A,[(-.46,1.10),(-1.28,1.10),(-1.28,1.66),(-.46,1.66)],128)
            A.line([(.10,1.10),(.10,1.66)],DK,.022,255); A.line([(-.87,1.10),(-.87,1.66)],DK,.022,255)
            A.rect(-.36,1.40,.56,1.415,'#8a8f92',255)
        else:
            A.rect(-1.60,1.0,-.0,1.045,'#23292d')
            window(A,[(-.52,1.12),(-1.22,1.12),(-1.22,1.62),(-.52,1.62)],128)
            A.rect(.60,.395,-.37,1.665,DK); A.rect(.575,.42,-.345,1.64,None,0,.05)
            A.line([(-.40,.36),(-1.32,.36),(-1.32,1.68),(-.40,1.68),(-.40,.36)],'#1d5264',.008)
            A.rect(-.44,.92,-.56,.955,'#15191b')
            A.rect(.64,.36,-.42,.405,'#8d9295')
        window(A,[(-1.40,1.10),(-1.78,1.10),(-1.70,1.64),(-1.40,1.64)],128)
        # garis pintu depan
        A.line([(1.50,1.05),(1.38,.42),(.66,.42),(.64,1.70)],'#1d5264',.008); A.rect(.72,.955,.86,.99,'#15191b')
        A.text(.10 if k=='R' else -.80,.66 if k=='R' else .72,'AngkotVir',.20 if k=='R' else .122,C2)
        if k=='R': A.text(.10,.49,'J A K A R T A',.070,C2,'Archivo Black')
        A.text(1.02,.74,'V',.17,C3,'Archivo Black')
        A.line([(1.99,.78),(1.80,.80)],C3,.03); 
    A.k='F'; A.rect(-1,.98,1,2,C2); A.rect(-1,.20,1,.50,'#2a3136')
    window(A,[(-.66,1.12),(.66,1.12),(.55,1.72),(-.55,1.72)],128,r=.06)
    A.rect(-.44,1.62,.44,1.73,'#101315',255)
    A.line([(-.05,1.10),(-.42,1.18)],DK,.014,255);A.line([(.30,1.10),(-.02,1.18)],DK,.014,255)
    A.rect(-.40,.66,.40,.83,'#14181a',None,.03)
    for i in range(5): A.rect(-.38,.675+i*.030,.38,.687+i*.030,'#4d565b')
    for q in(-1,1):
        A.poly([(q*.44,.64),(q*.72,.66),(q*.735,.86),(q*.46,.84)],'#22282b',None,.03); A.poly([(q*.46,.66),(q*.70,.675),(q*.715,.845),(q*.475,.825)],'#cfd6d8',None,.03)
        A.ell(q*.575,.752,.075,.075,'#8e989c');A.ell(q*.575,.752,.058,.058,'#f6f7f2');A.ell(q*.575,.752,.022,.022,'#b9c2c5'); A.poly([(q*.665,.69),(q*.705,.70),(q*.712,.83),(q*.668,.825)],'#e39a3a')
        A.ell(q*.55,.40,.05,.04,'#0d1011');A.ell(q*.55,.40,.038,.030,'#d9dcd2')
    A.rect(-.25,.33,.25,.45,'#0c0d0e'); A.rect(-.24,.34,.24,.44,'#e9e7df'); A.text(0,.397,'B 1945 VIR',.075,'#111'); 
    A.text(0,.915,'AngkotVir',.095,C2)
    A.k='B'; A.rect(-1,1.02,1,2,C2); A.rect(-1,.92,1,1.02,'#1f5f76'); A.rect(-1,.885,1,.905,C3); A.rect(-1,.20,1,.50,'#2a3136')
    window(A,[(-.56,1.12),(.56,1.12),(.50,1.66),(-.50,1.66)],128,r=.05); A.line([(-.66,.52),(-.66,1.72),(.66,1.72),(.66,.52),(-.66,.52)],'#1d5264',.008)
    for q in(-1,1):
        A.rect(q*.64,.60,q*.765,.98,'#1a1112',None,.02); A.rect(q*.65,.80,q*.755,.97,'#a31a1c',None,.015);A.rect(q*.65,.71,q*.755,.79,'#d9822b');A.rect(q*.65,.61,q*.755,.70,'#dcdcd4')
    A.rect(-.25,.56,.25,.68,'#0c0d0e');A.rect(-.24,.57,.24,.67,'#e9e7df');A.text(0,.627,'B 1945 VIR',.075,'#111')
    A.text(0,.775,'AngkotVir',.115,C2); A.rect(-.10,.850,.10,.87,'#15191b')
    A.text(0,1.70,'UTAMAKAN KESELAMATAN',.052,'#1f5f76'); 
    A.text(0,1.17,'doa ibu di setiap jalan',.062,'#f3f0e6','Lobster')
    A.k='T'; A.rect(-2.2,-1,2.2,1,C2)
    for i in range(6): A.line([(1.0-.45*i,-.55),(1.0-.45*i,.55)],'#cfcbbf',.012)
    A.poly([(1.92,-1),(2.2,-1),(2.2,1),(1.92,1)],C1); A.poly([(1.72,-1),(1.95,-1),(1.95,1),(1.72,1)],C1)
    A.save(path,2048,1024)
def paint_car(path,n):
    """Cat putih (diwarnai lewat tint), alpha: 255 cat, 150 lampu/plastik, 50 kaca"""
    A=Art('#ffffff'); TR='#15181a'; ln='#9aa0a4'
    c=SPEC[n]; zf=max(a for a,b in c['prof']); zr=min(a for a,b in c['prof']); b=c['belt']; pr=c['prof']
    ws0,ws1=(pr[4],pr[5]); H=c['H']
    for k in 'LR':
        A.k=k; A.rect(-2.2,.18,2.2,.34,TR,150)
        for zc in(c['wf'],c['wr']): A.ell(zc,c['r'],c['r']+.115,c['r']+.115,TR,150) if n!='hatch' else A.ell(zc,c['r'],c['r']+.085,c['r']+.085,TR,150)
        wy0=b+.07; wy1=H-.17
        fz=lambda y: ws0[0]+(ws1[0]-ws0[0])*(y-ws0[1])/(ws1[1]-ws0[1])
        if n in('mpv','hatch'):
            bz=-1.78 if n=='mpv' else -1.42; bz1=bz+.24
            pts=[(fz(wy0)-.34,wy0),(bz,wy0+.03),(bz1,wy1),(fz(wy1)-.16,wy1)]
            window(A,pts,50,fr=.03); A.m.polygon([A.xy(*p) for p in pts],fill=50)
            for zz in ([.02,-.92] if n=='mpv' else [-.02,-.88]): A.rect(zz-.035,wy0-.03,zz+.035,wy1+.03,TR,50)
            for zz in ([.02,-.92] if n=='mpv' else [-.02,-.88]): A.line([(zz,wy0-.03),(zz,.40)],ln,.009)
            A.line([(fz(wy0)-.30,wy0-.02),(fz(wy0)-.42,.42),(zz-.02,.42)],ln,.009)
            for zz in ([.14,-.80] if n=='mpv' else [.10,-.76]): A.rect(zz,b-.10,zz+.16,b-.065,'#c9cdd0',150)
            A.line([(1.5,.70),(-1.6,.74)],'#d5d9dc',.018)
        else:
            window(A,[(fz(wy0)-.32,wy0),(.34,wy0),(.34,wy1),(fz(wy1)-.12,wy1)],50,fr=.028); A.line([(1.42,b),(1.34,.42),(.30,.42),(.28,1.68)],ln,.009); A.rect(.38,b-.08,.54,b-.045,TR,150)
            for i in range(9): zz=.10-i*.25; A.line([(zz,.64),(zz,.98)],'#c4c8cb',.012)
        A.poly([(zf+.05,.72),(zf-.38,.84),(zf-.41,.71),(zf-.12,.55),(zf+.05,.55)],'#1b1f21',150); A.poly([(zf+.05,.69),(zf-.34,.80),(zf-.36,.72),(zf-.10,.58),(zf+.05,.58)],'#c3cbce',150)
        if n!='pickup': A.poly([(zr-.05,.72),(zr+.30,.86),(zr+.24,1.02),(zr-.05,1.02)],'#8e1719',150)
    A.k='F'; 
    lo=pr[4][1]+.05; hi=pr[5][1]-.03; tw=c['roof']-.05
    window(A,[(-c['W']+.10,lo),(c['W']-.10,lo),(tw,hi),(-tw,hi)],50,fr=.03,r=.08)
    A.rect(-1,.18,1,.34,TR,150); A.rect(-.52,.36,.52,.50,TR,150,.05); A.rect(-.50,.60,.50,.74,TR,150,.04)
    for i in range(3): A.rect(-.47,.625+i*.038,.47,.637+i*.038,'#8c9296',150)
    for q in(-1,1):
        A.poly([(q*.49,.60),(q*.83,.57),(q*.83,.83),(q*.54,.79)],'#1b1f21',150,.03); A.poly([(q*.52,.62),(q*.80,.60),(q*.80,.80),(q*.56,.76)],'#c3cbce',150,.03); A.ell(q*.64,.69,.05,.05,'#f8f8f2',150); A.ell(q*.64,.69,.022,.022,'#9aa3a6',150); A.ell(q*.62,.43,.045,.038,'#e6e6dc',150)
    A.rect(-.24,.40,.24,.50,'#0c0d0e',150); A.text(0,.452,{'mpv':'B 2041 TKA','hatch':'B 1388 SMP','pickup':'B 9012 KRG'}[n],.07,'#eee')
    A.k='B'
    if n!='pickup':
        window(A,[(-c['W']+.17,b+.12),(c['W']-.17,b+.12),(tw-.04,H-.20),(-tw+.04,H-.20)],50,fr=.03,r=.06)
        for q in(-1,1): A.poly([(q*.56,.78),(q*.82,.74),(q*.82,1.04),(q*.62,1.02)],'#8e1719',150,.03); A.poly([(q*.60,.79),(q*.80,.77),(q*.80,.85),(q*.60,.86)],'#d9d6cc',150)
        A.line([(-.6,.56),(.6,.56)],ln,.009)
    else:
        window(A,[(-.55,1.12),(.55,1.12),(.50,1.62),(-.50,1.62)],50,fr=.028)
        for q in(-1,1): A.rect(q*.62,.45,q*.78,.56,'#9a1a1c',150)
        A.rect(-.76,.62,.76,.98,'#f2f2f2'); A.text(0,.80,'SUMBER REJEKI',.13,'#c9ccce','Archivo Black')
    A.rect(-1,.18,1,.36,TR,150); A.rect(-.24,.62,.24,.72,'#0c0d0e',150) if n!='pickup' else A.rect(-.24,.44,.24,.54,'#0c0d0e',150); A.text(0,.672 if n!='pickup' else .492,{'mpv':'B 2041 TKA','hatch':'B 1388 SMP','pickup':'B 9012 KRG'}[n],.07,'#eee')
    A.k='T'
    z0,z1=ws0[0]-.05,ws1[0]+.05
    if n in('mpv','hatch'):
        A.poly([(z0,-.68),(z0,.68),(z1,.56),(z1,-.56)],GL,50); A.line([(zf-.15,-.45),(z0+.1,-.5)],ln,.008);A.line([(zf-.15,.45),(z0+.1,.5)],ln,.008)
        for q in(-1,1): A.line([(z1-.25,q*.50),(-1.5,q*.50)],TR,.02,150)
    else: A.rect(-2.02,-.76,.16,.76,'#5b5f62',150); 
    A.save(path,1024,512,2)
def build(n,out):
    c=Car(n); V,T=mesh(c.f,(-1.0,.15,-2.35),(1.0,2.0,2.35),.026,c.tri); N=grad(c.f,V,.010)
    vi,uv,T2=bake_uv(V,T,N); P=V[vi];Nn=N[vi]
    ao=np.clip(.45+(P[:,1]-.2)*1.1,.45,1); C=np.ones((len(P),4),F); C[:,3]=ao
    writemesh(f'{out}/v_{n}.bin',P,Nn,uv,C,T2,dict(wf=c.wf,wr=c.wr,r=c.r,W=c.W,L=c.L,H=c.H))
    (paint_angkot(f'{out}/v_{n}.webp') if n=='angkot' else paint_car(f'{out}/v_{n}.webp',n)); print(n,len(P),len(T2))
# ---------- motor matic
def fmotor(p,parts=False):
    q=p.copy();q[:,0]=np.abs(q[:,0])
    leg=smax(ell(p,(0,.70,.40),(.20,.36,.09)),-ell(p,(0,.70,.25),(.17,.36,.10)),.02); front=ell(p,(0,.86,.44),(.125,.20,.085)); front=smin(leg,front,.04)
    head=ell(p,(0,1.02,.40),(.135,.095,.12))
    floor=box(p,(0,.33,.08),(.135,.045,.27),.03); under=smin(cone(p,(0,.42,-.16),(0,.62,-.62),.13,.095,(1,1,1)),ell(p,(0,.60,-.40),(.125,.15,.34)),.05); tail=cone(p,(0,.70,-.55),(0,.80,-.92),.085,.030)
    body=smin(smin(front,floor,.05),smin(under,tail,.06),.05)
    fend=smax(smax(np.abs(np.sqrt((p[:,1]-.27)**2+(p[:,2]-.66)**2)-.325)-.010,np.abs(p[:,0])-.055,.012),-(p[:,1]-.40+(p[:,2]-.66)*.35),.01); body=np.minimum(body,fend)
    seat=smin(ell(p,(0,.765,-.22),(.125,.055,.24)),ell(p,(0,.815,-.56),(.115,.055,.24)),.05)
    bar=smin(cone(q,(0,1.05,.32),(.30,1.04,.22),.018,.016),cone(q,(.22,1.04,.245),(.335,1.035,.20),.021,.021),.01)
    mir=smin(cone(q,(.17,1.05,.28),(.27,1.24,.24),.007,.007),ell(q,(.29,1.27,.235),(.060,.040,.014)),.005)
    fork=cone(q,(.062,.60,.50),(.070,.27,.66),.022,.024)
    eng=smin(cone(p,(.095,.30,-.25),(.095,.28,-.62),.075,.055),ell(p,(0,.33,-.28),(.11,.11,.16)),.04)
    exh=cone(p,(-.13,.28,-.35),(-.155,.38,-.80),.040,.058); rack=cone(q,(.07,.80,-.62),(.055,.86,-.95),.011,.011)
    lamp=ell(p,(0,1.02,.475),(.088,.052,.055)); rl=ell(p,(0,.78,-.935),(.060,.032,.030)); plate=np.minimum(box(p,(0,.60,-.955),(.115,.060,.004)),cone(p,(0,.70,-.88),(0,.62,-.95),.02,.02)); 
    D=[smin(body,head,.03),seat,np.minimum(bar,mir),np.minimum(fork,np.minimum(eng,rack)),exh,lamp,rl,plate]
    return np.stack(D,-1) if parts else np.min(D,0)
def build_motor(out):
    col=np.array([[1,1,1],[.035,.035,.04],[.05,.05,.055],[.16,.165,.17],[.30,.30,.31],[1,1,.97],[.55,.02,.02],[.03,.03,.03]],F)
    for nm,tri in(('motor',2800),('motorl',760)):
        V,T=mesh(fmotor,(-.45,.1,-1.05),(.45,1.4,1.05),.011,tri); N=grad(fmotor,V,.006); m=fmotor(V,True).argmin(-1)
        C=np.ones((len(V),4),F); C[:,:3]=col[m]; C[:,3]=np.where(m==0,1.,.45)
        writemesh(f'{out}/v_{nm}.bin',V,N,np.zeros((len(V),2),F),C,T,dict(wf=.66,wr=-.62,r=.27,W=.33,L=1.95,H=1.1)); print(nm,len(V),len(T))
if __name__=='__main__':
    out=sys.argv[1]; pk=sys.argv[2:] or ['angkot','mpv','hatch','pickup','motor']
    for n in pk: build_motor(out) if n=='motor' else build(n,out)
