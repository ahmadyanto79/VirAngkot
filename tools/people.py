"""Generator karakter manusia berproporsi nyata. Jalankan: python3 people.py <folder_keluaran>"""
import sys, json, struct, numpy as np
from sdf import *
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],dtype=F)/255
S42,C42=np.float32(.643),np.float32(.766)
class Person:
    def __init__(s,**k):
        d=dict(name='x',female=False,belly=0.,build=1.,height=1.68,skin='#a9764f',hair='short',hairc='#17120f',
          top='shirt',sleeve=.55,topc='#d9dde0',topc2='#8fa3b5',pat=None,bottom='pants',botc='#2b2f38',shoe='shoe',shoec='#1d1a18',
          hem=.84,hijabc=None,cap=None,beard=0.,age=0.,collar=True,seed=1,apron=None,mask=False)
        d.update(k); s.__dict__.update(d)
        f=s.female
        s.shx=.146 if f else .163; s.hipx=.092 if f else .090
        s.sh=np.array([s.shx,1.395,-.012]); s.el=s.sh+np.array([S42,-C42,0])*.285; s.wr=s.el+np.array([S42,-C42,.06])*.245
        s.hd=s.wr+np.array([S42,-C42,.05])*.09
        s.hip=np.array([s.hipx,.90,0]); s.kn=np.array([s.hipx+.004,.485,.008]); s.an=np.array([s.hipx+.008,.085,-.018])
        s.armr=.86 if f else 1.; s.armr*=s.build**.5; s.fk=1.
    # ---------- badan
    def torso(s,p):
        b=s.build; f=s.female
        chest=ell(p,(0,1.265,-.005),((.142 if f else .158)*b,.185,(.100 if f else .112)*b))
        belly=ell(p,(0,1.07,.012+s.belly*.35),((.122 if f else .138)*b+s.belly*.5,.17,.098*b+s.belly))
        pelv=ell(p,(0,.93,-.008),((.162 if f else .150)*b,.13,.112*b))
        t=smin(smin(chest,belly,.08),pelv,.08)
        q=p.copy();q[:,0]=np.abs(q[:,0])
        t=smin(t,cone(q,(.05,1.405,-.02),(s.shx-.012,1.395,-.014),.052,.055),.06)
        t=smin(t,cone(q,(.0,1.50,-.03),(s.shx-.05,1.425,-.028),.045,.030),.05)
        t=smin(t,ell(q,(.075,.905,-.062),(.088,.098,.078)),.05)
        if f: t=smin(t,ell(q,(.068,1.245,.075),(.058,.062,.048)),.035)
        else: t=smin(t,ell(q,(.072,1.29,.066),(.075,.062,.040)),.05)
        return t
    def arm(s,q,gr=0.):
        a=s.armr
        d=cone(q,s.sh,s.el,(.056*a)+gr,(.041*a)+gr)
        d=smin(d,ell(q,tuple(s.sh+np.array([.012,-.012,0])),(.060*a+gr,.070*a+gr,.060*a+gr)),.03)
        d=smin(d,cone(q,s.el,s.el+(s.wr-s.el)*.35,.041*a+gr,.042*a+gr),.02)
        return smin(d,cone(q,s.el+(s.wr-s.el)*.3,s.wr,.042*a+gr,.026*a+gr,),.02)
    def hand(s,q):
        ax=s.hd-s.wr;ax=ax/np.linalg.norm(ax); th=np.array([0,0,1.]);nn=np.cross(ax,th);nn/=np.linalg.norm(nn);th=np.cross(nn,ax)
        # koordinat lokal: ax=arah jari, th=arah lebar telapak, nn=tebal
        o=s.wr+ax*.006; r=q-o.astype(F); L=np.stack([r@ax.astype(F),r@th.astype(F),r@nn.astype(F)],-1)
        k=.92 if s.female else 1.; L=L/F(k)
        d=ell(L,(.048,0,0),(.052,.040,.0155))
        for i,(w,l,b) in enumerate([(.029,.066,.085),(.010,.074,.090),(-.010,.070,.088),(-.028,.054,.080)]):
            m=(b+l*.5,w*1.02,-.006); e=(b+l*.92,w*1.0,-.022)
            d=smin(d,smin(cone(L,(b-.012,w*.98,.0),m,.0088,.0082),cone(L,m,e,.0082,.0066),.004),.0045)
        d=smin(d,smin(cone(L,(.022,.030,-.004),(.060,.052,-.014),.0135,.0105),cone(L,(.060,.052,-.014),(.088,.054,-.024),.0102,.0078),.006),.010)
        return smin(d*F(k),cone(q,s.wr-ax*.03,s.wr+ax*.02,.027*s.armr,.025*s.armr,),.02)
    def legsk(s,q):
        d=cone(q,s.hip,s.kn,.082,.054); d=smin(d,ell(q,(s.kn[0],.335,-.022),(.050,.13,.056)),.04)
        return smin(d,cone(q,s.kn,s.an,.050,.034),.03)
    def foot(s,q,g=0.):
        x=s.an[0]+.006
        d=smin(ell(q,(x,.045,-.035),(.036+g,.044+g,.045+g)),ell(q,(x+.006,.030,.085),(.045+g,.030+g,.088+g)),.045)
        d=smin(d,cone(q,(x,.10,-.02),(x+.003,.045,.06),.036+g,.026+g),.03)
        return smax(d,-(q[:,1]-.002),.008)
    def folds(s,p,amp=1.):
        a=fbm(p*v(1.6,.55,1.6),13,2)-.5; b=noise(p*v(1,2.6,1),21)-.5
        return (a*.011+b*.0035)*amp*s.fk
    def parts(s,p):
        """kembalikan jarak per bahan: kulit, atasan, bawahan, sepatu, aksesoris"""
        q=p.copy();q[:,0]=np.abs(q[:,0]); y=p[:,1]
        tor=s.torso(p); arm=s.arm(q); hand=s.hand(q); leg=s.legsk(q)
        neck=cone(p,(0,1.40,-.022),(0,1.56,-.004),(.050 if s.female else .058),(.047 if s.female else .055))
        skin=smin(smin(tor,neck,.03),smin(arm,hand,.012),.02)
        big=F(9.)
        fo=s.folds(p)
        # bawahan
        ax=(s.el-s.sh);ax=ax/np.linalg.norm(ax)
        if s.bottom in('pants','jeans'):
            w=.012; loose=1.06 if s.bottom=='pants' else 1.
            l=cone(q,s.hip,s.kn,.091*s.build,.071*loose); l=smin(l,cone(q,s.kn,s.an-np.array([0,.02,0]),.071*loose,.066*loose),.03)
            l=smin(l,ell(q,(s.kn[0],.335,-.012),(.062,.13,.066)),.04)
            bo=smin(tor-w,l,.03)+s.folds(p,1.15)*ss(1.0,.75,y)+np.sin(y*95+p[:,2]*20)*.0022*ss(.26,.1,y)
            bo=smax(smax(bo,y-1.03,.004),.052-y,.004)
        elif s.bottom in('skirt','sarung','gamis'):
            hemy=.10 if s.bottom!='skirt' else .16
            t=ss(1.02,hemy,y); th=np.arctan2(p[:,0],p[:,2])
            fl=1+t*(.055*np.sin(th*9+y*2)+.035*np.sin(th*5+1.7)) if s.bottom!='sarung' else 1+t*.02*np.sin(th*6)
            rx=(.158*s.build+t*(.105 if s.bottom!='sarung' else .055))*fl; rz=(.120*s.build+t*(.095 if s.bottom!='sarung' else .05))*fl
            k=np.sqrt((p[:,0]/rx)**2+((p[:,2]+.004)/rz)**2)+1e-6
            bo=(k-1)*np.minimum(rx,rz)*.85+fo*.5
            bo=smax(smax(bo,y-1.05,.004),hemy-y,.004)
        elif s.bottom=='shorts':
            l=cone(q,s.hip,s.kn,.094*s.build,.088); bo=smin(tor-.012,l,.03)+fo*.8; bo=smax(smax(bo,y-1.03,.004),.53-y,.004)
        # atasan
        g=.013
        drape=1.0
        t=ss(1.30,s.hem,y)
        hx=(.132 if s.female else .143)*s.build+.012+s.belly*.45+t*.020; hz=(.106 if s.female else .116)*s.build+.012+s.belly*.75*ss(1.35,1.1,y)+t*.012
        k=np.sqrt((p[:,0]/hx)**2+((p[:,2]-.002-s.belly*.3)/hz)**2)+1e-6
        tube=(k-1)*np.minimum(hx,hz)*.9
        tube=np.maximum(tube,y-1.30)
        tt=smin(tor-g,tube,.05)
        sl=s.arm(q,.013 if s.sleeve>1 else .017)
        sl=smin(sl,cone(q,s.sh,s.el,.068*s.armr**.7,.063*s.armr**.7),.02) if s.sleeve<1 else sl
        along=(q-s.sh.astype(F))@ax.astype(F); cut=.285*s.sleeve if s.sleeve<1 else .285+.245*min(s.sleeve-1,.97)
        sl=smax(sl,along-cut,.003)
        tp=smin(tt,sl,.035)+fo*(1.1 if s.top!='tee' else .8)
        tp=tp+np.sin(along*150)*.0016*np.exp(-((along-.285)/.05)**2)*(s.sleeve>1)
        tp=smax(tp,s.hem-y,.004)
        tp=smax(tp,-cone(p,(0,1.43 if s.collar else 1.41,-.014),(0,1.62,.0),.066 if s.collar else .074,.070 if s.collar else .080),.005)
        # lubang leher V kecil
        tp=smax(tp,-ell(p,(0,1.455,.075),(.030,.062 if s.collar else .040,.06)),.004)
        if s.collar and s.top!='gamis':
            r=np.sqrt(p[:,0]**2+(p[:,2]+.012)**2); hgt=1.462-p[:,2]*.34
            rr=.0705+np.maximum(hgt+.021-y,0)*.62
            col=smax(np.abs(r-rr)-.0040,np.abs(y-hgt)-.022,.004)
            col=np.where(p[:,2]>0,smax(col,.006+np.maximum(0,hgt+.022-y)*.55-np.abs(p[:,0]),.003),col)
            tp=np.minimum(tp,col)
        if s.top=='gamis': tp=smin(tp,bo,.05); bo=tp+0
        # sepatu
        g=.006
        sh=s.foot(q,g) if s.shoe!='sandal' else np.minimum(smax(np.abs(q[:,1]-.010)-.010,ell(q*v(1,.0,1),(s.an[0]+.01,0,.028),(.052,.05,.135)),.003),
              smax(s.foot(q,.004),np.abs(q[:,2]-.095+.2*(q[:,1]-.05))-.016,.003))
        if s.shoe!='sandal':
            sh=smax(sh,y-.092,.004); sole=smax(np.abs(q[:,1]-.010)-.011,smin(ell(q*v(1,0,1),(s.an[0]+.012,0,.085),(.056,.04,.100)),ell(q*v(1,0,1),(s.an[0]+.006,0,-.035),(.046,.04,.056)),.05),.003)
            sh=smin(sh,sole,.004); skin2=smin(leg,s.foot(q,-.004),.02)
        else: skin2=smin(leg,s.foot(q),.02)
        skin=smin(skin,smax(skin2,y-.8,.01),.01)
        ac=np.full(len(p),big)
        if s.apron: 
            ac=smax(smax(np.minimum(tp,bo)-.006,-(p[:,2]-.02),.004),smax(np.abs(p[:,0])-.155,smax(y-1.30,.62-y,.004),.01),.004)
        if s.bottom in('pants','jeans','shorts') and s.hem>.95:
            belt=smax(np.abs(tor-.014)-.006,np.abs(y-1.0)-.018,.003); ac=np.minimum(ac,belt)
        return np.stack([skin,tp,bo,sh,ac],-1)
    def fbody(s,p): return s.parts(p).min(-1)
    # ---------- kepala
    def hparts(s,p):
        f=s.female; q=p.copy();q[:,0]=np.abs(q[:,0]); y=p[:,1]; z=p[:,2]
        w=.965 if f else 1.
        d=ell(p,(0,1.628,-.014),(.0755*w,.088,.094))
        d=smin(d,ell(p,(0,1.585,.022),(.060*w,.080,.064)),.03)                       # muka
        d=smin(d,ell(q,(.030,1.548,.022),(.034*w,.034,.046)),.025)                    # rahang
        d=smin(d,sph(p,(0,1.519,.062),.019 if f else .022),.03)                       # dagu
        d=smin(d,ell(q,(.041*w,1.588,.052),(.022,.020,.022)),.02)                     # pipi
        d=smin(d,cone(q,(.0,1.628,.078),(.040,1.630,.062),.0085 if not f else .007,.007),.02)  # alis
        d=smax(d,-ell(q,(.031,1.610,.094),(.0205,.0125,.021)),.013)                    # rongga mata
        eye=sph(q,(.0312,1.6095,.0655),.0132); d=np.minimum(d,smax(eye-.0008,-(np.abs(q[:,1]-1.6092)-.0052+((q[:,0]-.031)/.0165)**2*.0052),.0012))
        d=smin(d,eye+.0004,.0008)
        d=smin(d,cone(p,(0,1.622,.079),(0,1.583,.0975),.0062,.0095 if not f else .0085),.010)         # batang hidung
        d=smin(d,sph(p,(0,1.5795,.0965),.0112 if not f else .0100),.006)
        d=smin(d,ell(q,(.0125,1.5775,.0875),(.0085,.0078,.0100)),.005)                # cuping
        d=smax(d,-ell(q,(.0062,1.5705,.0935),(.0032,.0030,.0050)),.003)
        d=smin(d,ell(p,(0,1.5505,.0735),(.027,.018,.016)),.012)                        # area mulut
        lipw=.0215
        up=1.5548-.9*q[:,0]**2/.03+.0012*np.cos(q[:,0]*420)*np.exp(-(q[:,0]/.008)**2)
        cx=np.clip(q[:,0]/lipw,0,1)
        lz=.0868-cx**2*.012
        d=smin(d,np.sqrt(((y-(1.5552-cx**2*.0022))/1.0)**2+(z-lz)**2+np.maximum(q[:,0]-lipw,0)**2)-.0052*(1-cx**2*.6),.003)
        d=smin(d,np.sqrt(((y-(1.5462+cx**2*.0035))/1.0)**2+(z-lz+.0008)**2+np.maximum(q[:,0]-lipw*.9,0)**2)-.0062*(1-cx**2*.6),.003)
        d=smax(d,-(np.sqrt(((y-1.5508-cx**2*.0006)*1.0)**2+(z-lz-.0035)**2+np.maximum(q[:,0]-lipw*1.05,0)**2)-.0014),.002)
        ear=ell(np.stack([q[:,0]-(z+.006)*-.25,q[:,1]-z*.12,z],-1),(.0755*w,1.598,-.008),(.0085,.031,.0175))
        ear=ear+(9. if s.hijabc else 0.); ear=smax(ear,-ell(q,(.0845*w,1.600,-.004),(.006,.018,.009)),.004); d=smin(d,ear,.006)
        neck=cone(p,(0,1.38,-.024),(0,1.56,-.012),(.049 if f else .057),(.047 if f else .054),(1,1,.95))
        if not f: neck=smin(neck,sph(p,(0,1.487,.030),.012),.02)
        d=smin(d,neck,.022)
        big=np.full(len(p),F(9.)); hair=big; ac=big
        n1=(noise(p*v(1,.35,1),260)-.5); n2=noise(p,38)-.5
        cr=ell(p,(0,1.632,-.016),(.0805*w,.094,.099))
        hl=1.655+.012*np.cos(p[:,0]*30)   # garis rambut depan
        th=np.arctan2(p[:,0],z)
        at=np.abs(th)
        lim=hl-ss(.75,1.15,at)*.052-ss(1.55,1.9,at)*(.055 if s.hair in('short','thin') else .09)
        if s.hair in('short','thin','crew','bun','side'):
            thick={'short':.010,'side':.013,'thin':.003,'crew':.004,'bun':.007}[s.hair]
            tp=ss(1.62,1.72,y)
            hair=cr-thick*(.45+.75*tp)+n1*.0045+n2*.006*tp
            if s.hair=='side': hair=hair-.006*tp*ss(-.02,.05,p[:,0]+.02*np.sin(z*40))
            edge=lim+(noise(p,300)-.5)*.010
            hair=smax(hair,(edge-y)*.7,.006)
            if s.hair=='thin': hair=smax(hair,-(ell(p,(0,1.735,.01),(.055,.05,.075))),.01)
            if s.hair=='bun':
                hair=smin(hair,ell(p,(0,1.655,-.120),(.040,.040,.034))+n1*.004,.008)
        if s.hair=='long':
            hair=cr-.011*(.5+.6*ss(1.62,1.72,y))+n1*.005
            lim2=np.where(at<1.25,lim,-9)
            back=ell(p,(0,1.555,-.050),(.092,.150,.072))+n1*.006
            back=smax(back,-(ell(p,(0,1.57,.055),(.078,.12,.078))),.01)
            hair=smin(smax(hair,(np.where(at<1.2,hl-ss(.7,1.2,at)*.02,1.50)-y)*.7,.006),back,.02)
        if s.hijabc is not None:
            fo=(noise(p*v(1.2,.5,1.2),30)-.5)
            hj=ell(p,(0,1.630,-.018),(.0885*w,.102,.108))
            hj=smin(hj,ell(p,(0,1.545,.004),(.077,.075,.086)),.03)
            # kain leher sampai dada
            yy=ss(1.53,1.33,y)
            rx=.076+yy*.098;rz=.080+yy*.052;zc=.004
            k=np.sqrt((p[:,0]/rx)**2+((z-zc)/rz)**2)+1e-6
            dr=(k-1)*np.minimum(rx,rz)*.85+fo*.016*(.3+yy)+np.sin(p[:,0]*55+y*70)*.0028*yy
            hem=1.27+np.abs(p[:,0])*.35-np.where(z<0,.02,0)
            dr=smax(smax(dr,hem-y,.006),y-1.53,.02)
            hj=smin(hj,dr,.03)+fo*.006
            face=ell(p,(0,1.601,.085),(.0565,.0725,.085))
            hj=smax(hj,-face,.006); ac=hj; hair=big
        if s.cap=='peci':
            pc=ell(p*v(1,0,1),(0,0,-.012),(.0865,.1,.106)); tilt=y-z*.10
            ac=smax(smax(pc,1.668-tilt,.004),tilt-1.752,.006)
            ac=np.minimum(ac,big)
        if s.cap=='helmet':
            h=ell(p,(0,1.638,-.012),(.122,.128,.140)); h=smax(h,-ell(p,(0,1.592,.12),(.086,.066,.13)),.012); h=smax(h,1.545-y+np.where(z<0,-.01,0),.01)
            ac=h
            vis=smax(np.abs(ell(p,(0,1.638,-.010),(.121,.127,.141)))-.002,-smax(ell(p,(0,1.600,.12),(.092,.054,.14)),-(y-1.585),.004)*-1*-1,.002)
        if s.cap=='topi':
            c=smax(cr-.012,1.660-y+z*.05,.005); brim=smax(np.abs(y-1.664+(z-.08)*.28+p[:,0]**2*3.5)-.0035,ell(p*v(1,0,1),(0,0,.095),(.075,.1,.085)),.003); brim=smax(brim,-(z-.05),.004)
            ac=smin(c,brim,.006); hair=np.where(y>1.665,9.,hair)
        return np.stack([d,hair,ac],-1)
    def fhead(s,p): return s.hparts(p).min(-1)
    # ---------- warna
    def cloth_color(s,p,which):
        y=p[:,1];x=p[:,0];z=p[:,2]
        c1,c2=hexc(s.topc),hexc(s.topc2)
        if which==1:
            c=np.tile(c1,(len(p),1)); pt=s.pat
            u=x;w=y
            along=(np.abs(x)-s.shx)*S42-(y-1.395)*C42
            if pt=='batik':
                a=np.sin((u+w)*150)*np.sin((u-w)*150); b=np.sin((u*1.0+w*1.7)*62+np.sin((u-w)*40)*1.4)
                m=ss(-.05,.12,a*.7+b*.55); c=c1*(1-m[:,None])+c2*m[:,None]
                dots=ss(.80,.93,np.sin(u*230)*np.sin(w*230)); c=c*(1-dots[:,None]*.6)+hexc('#e9d9b0')*dots[:,None]*.6
            elif pt=='kotak':
                fx=np.abs(((u/.055)%1)-.5)*2; fy=np.abs(((w/.055)%1)-.5)*2; m=.45*(fx>.55)+.45*(fy>.55)
                c=c1*(1-m[:,None])+c2*m[:,None]; ln=((np.abs(fx-.25)<.05)|(np.abs(fy-.25)<.05)); c[ln]=c[ln]*.7+.3
            elif pt=='garis':
                m=((w/.030)%1>.5); c[m]=c2
            elif pt=='bunga':
                for cs,rad,col,sd in((.062,.0125,c2,0),(.047,.0065,hexc('#efe0c4'),5),(.055,.0060,c1*.55,9)):
                    gx=np.floor(u/cs+sd*.37);gy=np.floor(w/cs+sd*.61+.5*(gx%2)); h1=np.sin(gx*127.1+gy*311.7+sd)*43758.5;h1=h1-np.floor(h1);h2=np.sin(gx*269.5+gy*183.3+sd)*43758.5;h2=h2-np.floor(h2)
                    dx=(u/cs+sd*.37-gx-.5-(h1-.5)*.5)*cs;dy=(w/cs+sd*.61+.5*(gx%2)-gy-.5-(h2-.5)*.5)*cs; r=np.sqrt(dx*dx+dy*dy);t=np.arctan2(dy,dx)+h1*6
                    pe=rad*(.72+.28*np.cos(t*5))*(.8+.4*h2); m=ss(pe+.0012,pe-.0006,r)[:,None]; c=c*(1-m)+col*m
                    if sd==0: m=ss(.0036,.0026,r)[:,None]; c=c*(1-m)+hexc('#d9a441')*m
            elif pt=='panel':
                m=(np.abs(x)>.125+.03*np.sin(y*3))|(y>1.36); c[m]=c2
            elif pt=='dada':
                m=np.abs(y-1.245)<.035; c[m]=c2; m2=np.abs(np.abs(y-1.245)-.042)<.003; c[m2]=c2
            if s.collar and s.top in('shirt','jacket'):
                fr=z>.02
                if s.top=='shirt':
                    pl=(np.abs(np.abs(x)-.013)<.0011)&fr&(y<1.43); c[pl]*=.72
                    for by in np.arange(s.hem+.06,1.42,.078):
                        r=np.sqrt(x**2+(y-by)**2); b=(r<.0058)&fr; c[b]=hexc('#efeae0')*.95; b=(np.abs(r-.0058)<.0012)&fr; c[b]*=.6
                    pk=fr&(x>.045)&(x<.125)&(y>1.20)&(y<1.30); e=pk&((x<.0475)|(x>.1225)|(y<1.2025)|((y>1.284)&(y<1.2865))); c[e]*=.70
                else:
                    zp=(np.abs(x)<.004)&fr; c[zp]=hexc('#3a3d40'); 
            if s.top=='tee': 
                r=np.sqrt(x**2+(y-1.475)**2); m=(np.abs(r-.068)<.007)&(z>-.02); c[m]*=.8
            if s.name.startswith('sma'):
                m=(z>.02)&(np.abs(x-.085)<.017)&(np.abs(y-1.262)<.020); c[m]=hexc('#7a4a2e')
            c=c*(1-.10*ss(s.hem+.018,s.hem+.012,y)*ss(s.hem+.008,s.hem+.012,y))[:,None]
            return c
        c=np.tile(hexc(s.botc),(len(p),1))
        if s.bottom=='jeans':
            c=c*(.86+.42*fbm(p,16))[:,None]; f=np.exp(-((np.abs(x)-s.hipx)/.045)**2)*(z>0)*np.exp(-((y-.62)/.20)**2); c=c+f[:,None]*np.array([.12,.13,.14],F)
            sm=np.abs(np.abs(x)-(.155-ss(.95,.5,y)*.012))<.0014; c[sm]=hexc('#a07a45')*.8
            c=c*(.94+.12*((np.sin((x+y)*2600)>0)))[:,None]
        if s.bottom=='sarung':
            fx=((np.arctan2(x,z)*3.2)%1);fy=((y/.075)%1); m=.5*(fx>.6)+.5*(fy>.6); c=c*(1-m[:,None])+hexc('#d8cfb8')*m[:,None]*.8; ln=(np.abs(fx-.3)<.03)|(np.abs(fy-.3)<.03); c[ln]=hexc('#c9a24a')*.8
        if s.bottom=='pants':
            cr=(np.abs(np.abs(x)-s.hipx-.004)<.002)&(y<.8); c[cr]*=.82
        if s.bottom in('gamis',): 
            c=s.cloth_color(p,1)*1.0 if s.pat=='bunga' else c
        return c
    def body_color(s,p,n,m):
        sk=hexc(s.skin); c=np.zeros((len(p),3),F)
        N=fbm(p,60)[:,None]
        c[:]=sk*(.92+.16*N)
        # telapak & buku jari sedikit lebih terang/merah
        hdist=np.linalg.norm(np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1)-s.hd.astype(F),axis=1); h=ss(.10,.03,hdist)[:,None]; c=c*(1-h*.25)+c*np.array([1.05,.93,.90],F)*h*.25
        k=m==1; c[k]=s.cloth_color(p[k],1)
        k=m==2; c[k]=s.cloth_color(p[k],2)
        k=m==3; sc=np.tile(hexc(s.shoec),(k.sum(),1)); lo=p[k][:,1]<.020; sc[lo]=hexc('#c9c4ba') if s.shoe=='sneaker' else hexc('#0f0e0d')
        if s.shoe=='sneaker':
            pp=p[k]; la=(np.abs(((pp[:,2]*70)%1)-.5)<.17)&(np.abs(np.abs(pp[:,0])-s.an[0]-.006)<.016)&(pp[:,1]>.055)&(pp[:,2]>.02); sc[la]=hexc('#f1f0ec')
        c[k]=sc
        k=m==4; c[k]=hexc(s.apron) if s.apron else hexc('#2a1c12')
        if s.apron is None and k.any():
            pp=p[k]; b=(np.abs(pp[:,0])<.020)&(pp[:,2]>0); cc=c[k]; cc[b]=hexc('#b9b4a6'); c[k]=cc
        fab=(m>0)&(m!=3)
        c[fab]*=(.95+.10*noise(p[fab],700))[:,None]
        return c
    def head_color(s,p,n,m):
        x=np.abs(p[:,0]);xs=p[:,0];y=p[:,1];z=p[:,2]; sk=hexc(s.skin); f=s.female
        c=np.tile(sk,(len(p),1)); N=fbm(p,70); c*=(.93+.14*N)[:,None]
        c*=(1+ (noise(p,900)-.5)*.10)[:,None]
        def mix(col,a): 
            nonlocal c; c=c*(1-a[:,None])+np.asarray(col,F)*a[:,None]
        red=np.exp(-(((x-.040)/.020)**2+((y-1.582)/.020)**2))*(z>.02); mix(sk*np.array([1.08,.82,.78],F),red*(.45 if f else .28))
        ns=np.exp(-((x/.016)**2+((y-1.580)/.012)**2))*(z>.07); mix(sk*np.array([1.05,.83,.78],F),ns*.35)
        # kantung mata
        ue=np.exp(-(((x-.031)/.015)**2+((y-1.5985)/.0055)**2))*(z>.04); mix(sk*np.array([.72,.62,.60],F),ue*(.35+.4*s.age))
        # bibir
        cx=np.clip(x/.0215,0,1); u=1.5552+.0045*(1-cx**2)*(1-.25*np.exp(-(x/.0035)**2)); l=1.5462-.0060*(1-cx**1.8); mid=1.5508+cx**2*.0004
        lp=ss(l-.0012,l+.0008,y)*ss(u+.0010,u-.0008,y)*ss(.0232,.0205,x)*(z>.05)
        lipc=hexc('#a34f4a') if f else sk*np.array([.92,.68,.66],F); mix(lipc,lp*(.85 if f else .72)); ml=np.exp(-((y-mid)/.0009)**2)*ss(.0225,.019,x)*(z>.05); mix(sk*.22,ml*.85)
        # lubang hidung
        nh=np.exp(-(((x-.0062)/.0030)**2+((y-1.5712)/.0020)**2))*(z>.07); mix(sk*.18,np.clip(nh*1.2,0,1)*.9)
        # mata
        ex=x-.0312; op=.0050*(1-np.clip(np.abs(ex/.0148),0,1)**2.2); cy=1.6092-ex*.02
        inn=ss(op+.0004,op-.0004,np.abs(y-cy))*(np.abs(ex)<.0148)*(z>.045)
        eyew=np.array([.86,.83,.79],F)*(.82+.18*ss(.0148,.006,np.abs(ex)))[:,None]*(1-.30*ss(cy+op*.15,cy+op,y))[:,None]
        ix=xs-np.sign(xs)*.0308; r=np.sqrt(ix**2+(y-1.6096)**2)
        ec=eyew.copy(); iris=ss(.0062,.0056,r)[:,None]; ic=hexc('#2f1b10')*(1+.9*ss(.0056,.002,r))[:,None]; ec=ec*(1-iris)+ic*iris
        pu=ss(.0028,.0022,r)[:,None]; ec=ec*(1-pu)+.012*pu
        hl=ss(.0014,.0007,np.sqrt((ix-.0018)**2+(y-1.6118)**2))[:,None]; ec=ec*(1-hl)+.95*hl
        c=c*(1-inn[:,None])+ec*inn[:,None]
        lash=np.exp(-((y-(cy+op+.0003))/(.0011 if f else .0008))**2)*(np.abs(ex)<.0156)*(z>.045); mix([.05,.035,.03],np.clip(lash,0,1)*(.95 if f else .8))
        lo=np.exp(-((y-(cy-op-.0002))/.0007)**2)*(np.abs(ex)<.0145)*(z>.045); mix(sk*.45,lo*.5)
        cr=np.exp(-((y-(cy+op+.0040))/.0009)**2)*(np.abs(ex)<.0145)*(z>.045); mix(sk*.55,cr*.45)
        # alis
        by=1.6268+.0045*ss(.012,.036,x)-.0065*ss(.036,.052,x); th=(.0042 if not f else .0027)*(1-ss(.034,.053,x)*.75)*ss(.010,.015,x)
        st=.55+.75*noise(np.stack([p[:,0]*1.2-y*.9*np.sign(p[:,0]),y*.35,z*0],-1),900)
        br=ss(1.0,.35,np.abs(y-by)/np.maximum(th,1e-4))*st*(z>.02)*ss(.0535,.047,x)*ss(.009,.014,x); hc=hexc(s.hairc) if s.hairc!='#9a958e' else hexc('#6d6862'); mix(hc*.9,np.clip(br,0,.92))
        # janggut/kumis
        if s.beard>0 or not f:
            area=ss(1.578,1.560,y)*ss(1.487,1.505,y)*(1-ss(.002,-.004,np.abs(y-1.551)-.0062)*ss(.024,.020,x))*ss(-.015,.02,z)
            must=np.exp(-(((x)/.024)**4+((y-1.5645)/.0048)**2))
            g=noise(p,1100)
            a=np.clip(area*.55+must*1.0,0,1)*(.12+.88*s.beard)*(.45+.75*g); mix(hc*.8+.02,np.clip(a,0,.9))
        if s.age>0:
            w=np.exp(-((np.sin(y*430+np.sin(xs*60)*.7)+1)/.35)**2)*(y>1.638)*(z>.03); mix(sk*.55,w*.35*s.age)
            nl=np.exp(-((x-.0205-(1.575-y)*.55)/.0016)**2)*ss(1.545,1.556,y)*ss(1.582,1.574,y)*(z>.03); mix(sk*.5,nl*.55*s.age)
            cf=np.exp(-((np.sin((y-1.609)*700/(1+(x-.05)*12)))/.35)**2)*ss(.049,.053,x)*ss(.066,.058,x)*(np.abs(y-1.609)<.012)*(z>.02); mix(sk*.6,cf*.3*s.age)
        k=m==1; hc=hexc(s.hairc); g=noise(p[k]*v(1,.22,1),900); c[k]=hc*(.65+1.0*g[:,None])
        k=m==2
        if s.hijabc: c[k]=hexc(s.hijabc)*(.96+.08*noise(p[k],500))[:,None]
        elif s.cap=='peci': c[k]=hexc('#15151a')*(.8+.4*noise(p[k],600))[:,None]
        elif s.cap=='helmet':
            pp=p[k]; cc=np.tile(hexc(s.topc2),(k.sum(),1)); b=(np.abs(pp[:,0])<.018)&(pp[:,1]>1.66); cc[b]=hexc('#e8e8e4'); c[k]=cc
        elif s.cap=='topi': c[k]=hexc(s.topc2)*(.92+.16*noise(p[k],600))[:,None]
        return c
def ao(f,P,N,ds=(.008,.022,.05),st=1.0):
    o=0;w=0
    for i,d in enumerate(ds):
        k=1/(1+i*.6); o=o+k*np.clip((d-f(P+N*d))/d,0,1); w+=k
    return 1-st*o/w
def fillimg(img,mask):
    idx=distance_transform_edt(~mask,return_distances=False,return_indices=True); return img[idx[0],idx[1]]
TW=1024; BH=576; HH=TW-BH
def build(P0,out,tri=(2800,1600),lod=(620,330)):
    s=P0
    XW=.70; Y0=0.;Y1=1.50 # jendela proyeksi badan
    # bake badan (depan/belakang)
    ax,G=evalgrid(s.fbody,(-XW,-.01,-.30),(XW,1.52,.30),.0075)
    tex=np.zeros((TW,TW,3),F)
    xs=(np.arange(512)+.5)/512*2*XW-XW; ys=Y1-(np.arange(BH)+.5)/BH*(Y1-Y0)
    X,Y=np.meshgrid(xs,ys)
    ix=np.clip(np.round((X+XW)/.0075).astype(int),0,G.shape[0]-1); iy=np.clip(np.round((Y+.01)/.0075).astype(int),0,G.shape[1]-1)
    inside=G<.002
    for side in(1,-1):
        I=inside if side<0 else inside[:,:,::-1]
        hit=I.any(2); first=I.argmax(2); zz=ax[2][first] if side<0 else ax[2][::-1][first]
        H=hit[ix,iy]; Z=zz[ix,iy]
        P=np.stack([X,Y,Z],-1).reshape(-1,3).astype(F); h=H.reshape(-1)
        Q=P[h].copy(); Q[:,2]+=side*.008
        for _ in range(9): Q[:,2]-=side*np.clip(s.fbody(Q),-.01,.02)*.9
        d=np.abs(s.fbody(Q)); 
        n=grad(s.fbody,Q,.0015); m=s.parts(Q).argmin(-1)
        c=s.body_color(Q,n,m); a=ao(s.fbody,Q,n,st=.62); n2=grad(s.fbody,Q,.02)
        fold=np.clip(1+ (n[:,1]-n2[:,1])*.55+(n[:,0]-n2[:,0])*.25,.6,1.3)
        c=np.clip(c*(a*fold)[:,None],0,1)
        img=np.zeros((BH*512,3),F); ok=d<.004; hh=h.copy(); hh[h]=ok; img[hh]=c[ok]
        img=fillimg(img.reshape(BH,512,3),hh.reshape(BH,512))
        # sisi badan (hampir sejajar arah proyeksi) dihaluskan mendatar supaya tidak bergaris
        gz=np.zeros(BH*512,F); gz[hh]=ss(.62,.28,np.abs(n2[ok,2])); gz=gaussian_filter(fillimg(gz.reshape(BH,512,1),hh.reshape(BH,512))[...,0],1.2)[...,None]
        sm=np.stack([gaussian_filter(img[...,k],(1.6,4.0)) for k in range(3)],-1); img=img*(1-gz)+sm*gz; o=0 if side>0 else 512
        tex[0:BH,o:o+512]=img
    def buv(V,N):
        fr=N[:,2]>=0; u=(np.clip(V[:,0],-XW,XW)+XW)/(2*XW)*512; u=np.clip(u,1.5,510.5)+np.where(fr,0,512); vv=np.clip((Y1-V[:,1])/(Y1-Y0)*BH,1.5,BH-1.5)
        return np.stack([u/TW,vv/TW],-1)
    # bake kepala (silinder)
    y0,y1=(1.22,1.775) if s.hijabc else (1.40,1.775)
    c0=np.array([0,0,-.004],F)
    th=((np.arange(TW)+.5)/TW*2-1)*np.pi; yh=y1-(np.arange(HH)+.5)/HH*(y1-y0); TH,YH=np.meshgrid(th,yh)
    D=np.stack([np.sin(TH),np.zeros_like(TH),np.cos(TH)],-1).reshape(-1,3).astype(F); Yh=YH.reshape(-1).astype(F)
    R=np.full(len(D),.26,F); P=D*R[:,None]+c0; P[:,1]=Yh
    for _ in range(46):
        d=s.fhead(P); R=R-np.clip(d,-.01,.05)*.8; R=np.maximum(R,0); P=D*R[:,None]+c0; P[:,1]=Yh
    ok=(np.abs(s.fhead(P))<.003)&(R>.002)
    Q=P[ok]; n=grad(s.fhead,Q,.0010); m=s.hparts(Q).argmin(-1); c=s.head_color(Q,n,m); a=ao(s.fhead,Q,n,(.005,.014,.03),.60); n2=grad(s.fhead,Q,.012)
    fold=np.where(m==0,np.clip(1+(n[:,1]-n2[:,1])*.22,.75,1.15),np.clip(1+(n[:,1]-n2[:,1])*.5+(n[:,0]-n2[:,0])*.3,.6,1.35))
    c=np.clip(c*(a*fold)[:,None],0,1); img=np.zeros((HH*TW,3),F); img[ok]=c; tex[BH:]=fillimg(img.reshape(HH,TW,3),ok.reshape(HH,TW))
    Image.fromarray((np.clip(tex,0,1)*255).astype(np.uint8)).save(f'{out}/p_{s.name}.jpg',quality=86,subsampling=0 if False else 2)
    # mesh
    def fb(p): return s.fbody(p)
    lo_h=(-.24,y0+.0,-.24); hi_h=(.24,1.80,.24)
    capn=lambda p: smax(s.fhead(p),(y0+.012)-p[:,1],.002)
    lods=[]
    def wbody(V):
        w=np.ones(len(V)); q=V.copy();q[:,0]=np.abs(q[:,0]); w+=5*np.exp(-(np.linalg.norm(q-s.hd,axis=1)/.09)**4); return w
    def whead(V):
        w=np.ones(len(V))*3; w+=40*np.exp(-((V[:,0]/.05)**4+((V[:,1]-1.585)/.065)**4))*(V[:,2]>.03); return w
    for i,(tb,thd) in enumerate((tri,lod)):
        s.fk=.35; Vb,Tb=mesh(fb,(-XW,-.012,-.30),(XW,1.52,.30),.0085,tb,wbody)
        Vh,Th=mesh(capn,lo_h,hi_h,.0042,thd,whead)
        Nb=grad(fb,Vb,.004 if i==0 else .012); Nh=grad(s.fhead,Vh,.0025 if i==0 else .008)
        # pecah jahitan depan/belakang
        fn=np.cross(Vb[Tb[:,1]]-Vb[Tb[:,0]],Vb[Tb[:,2]]-Vb[Tb[:,0]]); fr=fn[:,2]>=0
        key=Tb*2+fr[:,None]; uq,inv=np.unique(key,return_inverse=True); Vb2=Vb[uq//2];Nb2=Nb[uq//2]; Tb2=inv.reshape(-1,3); side=np.where(uq%2==1,1.,-1.); UVb=buv(Vb2,np.stack([side*0,side*0,side],-1))
        a=np.arctan2(Vh[:,0]-c0[0],Vh[:,2]-c0[2]); ta=a[Th]; wrap=(ta.max(1)-ta.min(1))>np.pi
        s.fk=1.; sh=wrap[:,None]&(ta<0); key=Th*2+sh; uq,inv=np.unique(key,return_inverse=True); Vh2=Vh[uq//2];Nh2=Nh[uq//2];Th2=inv.reshape(-1,3); aa=a[uq//2]+np.where(uq%2==1,2*np.pi,0)
        U=np.stack([(aa/np.pi+1)/2,(BH+np.clip((y1-Vh2[:,1])/(y1-y0)*HH,2,HH-1))/TW],-1); U[:,0]=np.clip(U[:,0],0,1.0)
        V=np.concatenate([Vb2,Vh2]);N=np.concatenate([Nb2,Nh2]);UV=np.concatenate([UVb,U]);T=np.concatenate([Tb2,Th2+len(Vb2)])
        W=weights(s,V,np.arange(len(V))>=len(Vb2)); lods.append((V,N,UV,W,T))
    write(s,lods,f'{out}/p_{s.name}.bin'); return lods
# tulang: 0 panggul 1 dada 2 kepala 3-5 lengan kiri(x+) 6-8 lengan kanan 9-11 kaki kiri 12-14 kaki kanan
def weights(s,V,ishead):
    n=len(V); W=np.zeros((n,15),F); q=V.copy(); q[:,0]=np.abs(q[:,0]); L=V[:,0]>=0; y=V[:,1]
    tor=s.torso(V); arm=s.arm(q); ax=(s.el-s.sh)/np.linalg.norm(s.el-s.sh)
    al=(q-s.sh.astype(F))@ax.astype(F)
    wa=ss(-.035,.035,(tor-arm)+.004)*ss(-.055,.03,al)*(~ishead)
    near=np.minimum(arm,s.hand(q)); wa=np.where(al>.14,((near<.06)&(near<tor))*1.,wa)*(~ishead)
    fa=ss(-.035,.035,al-.285); ax2=(s.wr-s.el)/np.linalg.norm(s.wr-s.el); al2=(q-s.el.astype(F))@ax2.astype(F); ha=ss(-.02,.02,al2-.245)
    leg=ss(.96,.82,y)*(1-wa)
    wide=s.bottom in('skirt','gamis','sarung')
    lr=ss(-.10,.10,V[:,0]) if wide else ss(-.018,.018,V[:,0]); 
    kn=ss(.535,.435,y); ft=ss(.115,.075,y)*(0 if wide else 1); 
    if wide: ft=ss(.1,.07,y)
    hd=ss(1.44,1.53,y)*(ishead*1.) if s.hijabc is None else ss(1.38,1.54,y)*ishead
    if s.hijabc is None: hd=np.maximum(hd,ss(1.47,1.50,y)*(1-wa))
    sp=ss(.98,1.16,y)
    for side,o,b in((lr,9,3),(1-lr,12,6)):
        W[:,o]+=leg*side*(1-kn);W[:,o+1]+=leg*side*kn*(1-ft);W[:,o+2]+=leg*side*kn*ft
    for sel,b in((L,3),(~L,6)):
        k=wa*sel; W[:,b]+=k*(1-fa);W[:,b+1]+=k*fa*(1-ha);W[:,b+2]+=k*fa*ha
    r=np.clip(1-W.sum(1),0,1); W[:,2]+=r*hd; W[:,1]+=r*(1-hd)*sp; W[:,0]+=r*(1-hd)*(1-sp)
    return W/W.sum(1,keepdims=True)
def write(s,lods,path):
    k=s.height/1.735; J=[[0,.95,0],[0,1.08,0],[0,1.49,-.012],s.sh,s.el,s.wr,s.sh*[-1,1,1],s.el*[-1,1,1],s.wr*[-1,1,1],s.hip,s.kn,s.an,s.hip*[-1,1,1],s.kn*[-1,1,1],s.an*[-1,1,1]]
    hdr=dict(joints=[[round(float(c),4) for c in j] for j in J],scale=round(k,4),lods=[]); blob=b''
    for V,N,UV,W,T in lods:
        o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w=w/w.sum(1,keepdims=True); wi=np.round(w*255).astype(int); wi[:,0]+=255-wi.sum(1)
        a=np.zeros(len(V),dtype=[('p','<i2',3),('_','<i2'),('n','i1',3),('_n','i1'),('uv','<u2',2),('j','u1',4),('w','u1',4)])
        a['p']=np.round(V*16000);a['n']=np.round(N*127);a['uv']=np.round(np.clip(UV,0,1)*65535);a['j']=o;a['w']=wi
        i=T.astype('<u2').tobytes(); vb=a.tobytes(); hdr['lods'].append(dict(nv=len(V),ni=T.size,vo=len(blob),io=len(blob)+len(vb))); blob+=vb+i
        if len(blob)%4: blob+=b'\0'*(4-len(blob)%4)
    h=json.dumps(hdr).encode(); h+=b' '*((-len(h))%4); open(path,'wb').write(struct.pack('<I',len(h))+h+blob)
CAST=[
 Person(name='supir',topc='#2f6f86',topc2='#1d4657',top='shirt',sleeve=.62,bottom='pants',botc='#23262d',hair='short',beard=.55,belly=.022,build=1.05,skin='#94633f',age=.35,cap=None,seed=1),
 Person(name='batik',topc='#5b2f1e',topc2='#b7833f',pat='batik',top='shirt',sleeve=1.97,bottom='pants',botc='#26221f',hair='side',beard=.35,belly=.045,build=1.08,skin='#a87350',age=.7,height=1.66),
 Person(name='kaos',topc='#34383d',topc2='#c2542d',pat='dada',top='tee',collar=False,sleeve=.6,bottom='jeans',botc='#33455e',hair='short',beard=.15,build=.96,skin='#b98458',shoe='sneaker',shoec='#7d2f2a',height=1.72,seed=3),
 Person(name='ibu',female=True,topc='#7c3f56',topc2='#e2b7a6',pat='bunga',top='gamis',collar=False,sleeve=1.97,hem=.62,bottom='gamis',botc='#7c3f56',hijabc='#d6bfa4',skin='#b07c56',belly=.03,build=1.06,height=1.56,age=.5,shoec='#3a2a22',seed=4),
 Person(name='kantor',female=True,topc='#e6e3dc',topc2='#c9c5bb',top='shirt',sleeve=1.97,hem=.86,bottom='pants',botc='#2a2d3a',hijabc='#31485a',skin='#c5946b',height=1.60,shoec='#17161a',build=.97),
 Person(name='sma',topc='#eceef0',topc2='#eceef0',top='shirt',sleeve=.6,hem=.99,bottom='pants',botc='#767c86',hair='crew',skin='#a9764f',build=.90,height=1.68,shoe='sneaker',shoec='#15151a',seed=6),
 Person(name='mbak',female=True,topc='#b5462f',topc2='#e8d9c0',pat='garis',top='tee',collar=False,sleeve=.62,hem=.86,bottom='jeans',botc='#22304a',hair='long',skin='#c08e64',height=1.60,shoe='sneaker',shoec='#e3e0da',build=.95,seed=7),
 Person(name='kakek',topc='#cfcab8',topc2='#9b9684',top='shirt',sleeve=1.97,hem=.72,bottom='sarung',botc='#1f4a4a',hair='thin',hairc='#9a958e',cap='peci',beard=.55,age=1.,skin='#8f6243',shoe='sandal',shoec='#3b2a1e',build=.92,height=1.62,seed=8),
 Person(name='ojol',topc='#23272b',topc2='#c98a1b',pat='panel',top='jacket',sleeve=1.97,bottom='jeans',botc='#2a3140',cap='helmet',hair='crew',skin='#94633f',beard=.4,shoe='sneaker',shoec='#23272b',height=1.68,seed=9),
 Person(name='warung',female=True,topc='#3d6b52',topc2='#dfd6b3',pat='bunga',top='tee',collar=False,sleeve=.7,hem=.70,bottom='skirt',botc='#3a3330',hair='bun',skin='#9c6a45',belly=.05,build=1.12,height=1.55,shoe='sandal',shoec='#5a3b2a',apron=None,age=.6,seed=10),
]
if __name__=='__main__':
    out=sys.argv[1]; pick=sys.argv[2:] 
    for P in CAST:
        if pick and P.name not in pick: continue
        l=build(P,out); print(P.name,[ (len(x[0]),len(x[4])) for x in l],flush=True)
