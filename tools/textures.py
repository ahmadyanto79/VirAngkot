"""Semua tekstur kota dibuat prosedural di sini. python3 textures.py <folder_keluaran>"""
import sys, numpy as np, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
R=np.random.RandomState(5); out=sys.argv[1]
def font(n,sz,c={}):
    if n not in c: c[n]=subprocess.run(['fc-match','-f','%{file}|%{index}',n],capture_output=True,text=True).stdout.split('|')
    return ImageFont.truetype(c[n][0],max(4,int(sz)),index=int(c[n][1])&0xffff)
def tn(n,s,k=0):
    a=gaussian_filter(np.random.RandomState(int(s*10)+k*97+n).randn(n,n),s,mode='wrap'); return (a-a.mean())/a.std()
def fb(n,s,o=4,k=0): return sum(tn(n,max(.6,s/2**i),k+i)*.55**i for i in range(o))/sum(.55**i for i in range(o))
def hx(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def sv(a,name,q=84): Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f'{out}/{name}.jpg',quality=q)
def lerp(a,b,t): t=np.clip(t,0,1)[...,None]; return a*(1-t)+b*t
def asphalt():
    n=512; g=fb(n,40,4)*5+tn(n,.7,3)*9+tn(n,1.3,4)*6; a=np.repeat((92+g)[...,None],3,2)*np.array([1,.99,.97])
    st=tn(n,.8,9)>2.1; a[st]+=38; st=tn(n,.8,10)>2.2; a[st]-=26
    p=fb(n,55,3,20); a=lerp(a,a*.80,(p-.7)*4)
    c=np.abs(fb(n,26,5,31)); m=(c<.018)&(fb(n,60,2,40)>.35); a=lerp(a,np.full_like(a,38.),gaussian_filter(m*1.,.7)*1.1)
    sv(a,'t_aspal')
def paving():
    n=512; a=np.zeros((n,n,3)); y,x=np.mgrid[0:n,0:n]; bw,bh=64,32
    row=y//bh; xx=(x+(row%2)*32)%n; col=xx//bw; idx=row*17+col*5; rnd=np.random.RandomState(3).rand(999)[idx%999]
    base=lerp(np.tile(hx('#a29d94'),(n,n,1)),np.tile(hx('#8b857c'),(n,n,1)),rnd); base=np.where(((row%8)<1)[...,None],base*np.array([1.02,.78,.68]),base)
    ed=np.minimum(np.minimum(xx%bw,bw-1-xx%bw),np.minimum(y%bh,bh-1-y%bh)); base=lerp(base*.42,base,ed/2.4); base+= (tn(n,.8,2)*6+fb(n,30,3,2)*7)[...,None]; sv(base,'t_paving')
def plaster():
    n=512; g=fb(n,60,5,1)*5+tn(n,1.,2)*2.5; a=np.repeat((226+g)[...,None],3,2)
    s=np.random.RandomState(8).randn(n)*1.; s=gaussian_filter(s,3,mode='wrap'); s=np.clip(s/s.std()-.8,0,3); y=np.linspace(0,1,n)[:,None]; st=s[None]*(.5+.5*np.sin(y*np.pi*2-1.2))*(.6+.4*fb(n,20,3,5)); a-=np.clip(st,0,3)[...,None]*np.array([9,10,13]); m=fb(n,35,4,7); a=lerp(a,a*np.array([.93,.94,.90]),(m-.8)*2); sv(a,'t_tembok',80)
def beton():
    n=512; a=np.repeat((158+fb(n,45,5,3)*13+tn(n,.8,5)*7)[...,None],3,2)*np.array([1,.985,.95]); c=np.abs(fb(n,40,5,61)); m=(c<.014)&(fb(n,70,2,42)>.2); a=lerp(a,a*.45,gaussian_filter(m*1.,.8)); m=fb(n,30,4,70); a=lerp(a,np.tile(hx('#5d6350'),(n,n,1)),(m-1.1)*.9); sv(a,'t_beton')
def genteng():
    n=512; y,x=np.mgrid[0:n,0:n]; tw,th=64,64; row=y//th; xx=(x+(row%2)*0)%n; col=xx//tw; u=(xx%tw)/tw; v=(y%th)/th
    r=np.random.RandomState(4).rand(64)[(row*8+col)%64]; base=lerp(np.tile(hx('#9c4f35'),(n,n,1)),np.tile(hx('#7b3a2a'),(n,n,1)),r); base=lerp(base,np.tile(hx('#b46a48'),(n,n,1)),(np.random.RandomState(9).rand(64)[(row*8+col)%64]-.75)*3)
    prof=.62+.38*np.sin(np.pi*np.clip(u/.72,0,1))-.5*np.exp(-((u-.80)/.05)**2)+.12*np.exp(-((u-.92)/.05)**2); sh=np.clip(.55+v*3,0,1)*(1-.45*np.clip((v-.93)/.07,0,1)); a=base*(prof*sh*1.12)[...,None]
    m=fb(n,24,4,11); a=lerp(a,np.tile(hx('#3b352c'),(n,n,1)),(m-.3)*.35); a+=(tn(n,.9,4)*6)[...,None]; sv(a,'t_genteng')
def seng():
    n=512; y,x=np.mgrid[0:n,0:n]; w=np.sin(x/n*2*np.pi*24); a=np.repeat((150+34*w+fb(n,40,4,5)*8)[...,None],3,2)*np.array([.97,1,1.02]); m=fb(n,34,5,13)+(np.sin(y/n*2*np.pi*2)>.985)*.6; rust=lerp(np.tile(hx('#8a4b26'),(n,n,1)),np.tile(hx('#4e2c1b'),(n,n,1)),fb(n,8,3,4)*.5+.5)*(1+.22*w)[...,None]; a=lerp(a,rust,(m-.25)*1.3); a+=(tn(n,.8,6)*5)[...,None]; sv(a,'t_seng')
def rumput():
    n=512; m=fb(n,26,5,17); g=lerp(np.tile(hx('#5a6b2f'),(n,n,1)),np.tile(hx('#7c8a3e'),(n,n,1)),fb(n,9,4,3)*.5+.5); s=lerp(np.tile(hx('#7a6244'),(n,n,1)),np.tile(hx('#5f4a33'),(n,n,1)),fb(n,14,4,5)*.5+.5); a=lerp(g,s,(m-.35)*2.2)
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); r=np.random.RandomState(2)
    for _ in range(9000):
        x,y=r.rand(2)*n; l=r.rand()*9+3; an=-1.57+r.randn()*.6; k=r.rand()
        if m[int(y)%n,int(x)%n]<.45: d.line([(x,y),(x+np.cos(an)*l,y+np.sin(an)*l)],fill=tuple((hx('#3f5220')*(1-k)+hx('#93a14c')*k).astype(int)))
    sv(np.asarray(im,float)+(tn(n,.8,7)*4)[...,None],'t_rumput')
def bark():
    n=256; a=gaussian_filter(np.random.RandomState(1).randn(n,n),(9,1.6),mode='wrap'); a/=a.std(); b=lerp(np.tile(hx('#3c3128'),(n,n,1)),np.tile(hx('#8a7862'),(n,n,1)),a*.28+.5+tn(n,1,3)*.06); m=fb(n,24,3,8); b=lerp(b,np.tile(hx('#7d8568'),(n,n,1)),(m-.8)*.7); sv(b,'t_kulit',80)
def kayu():
    n=512; y,x=np.mgrid[0:n,0:n]; pl=y//64; g=gaussian_filter(np.random.RandomState(6).randn(n,n),(1.2,26),mode='wrap'); g/=g.std(); r=np.random.RandomState(3).rand(8)[pl%8]; b=lerp(np.tile(hx('#6e4a2c'),(n,n,1)),np.tile(hx('#a27749'),(n,n,1)),g*.18+r*.6+.2); e=np.minimum(y%64,63-y%64); b=lerp(b*.3,b,e/2.2); sv(b,'t_kayu',80)
def awan():
    n=512; a=fb(n,70,6,3); b=fb(n,36,5,9); a=np.clip(a*.6+b*.35-.05,0,1.6)/1.6; h=gaussian_filter(np.roll(a,(-10,-14),(0,1)),4,mode='wrap'); im=np.dstack([a*255,np.clip(.5+(a-h)*1.3,0,1)*255,tn(n,.7,2)*30+128]); sv(im,'t_awan',88)
# ---------- daun (alpha)
def leafcard():
    S=2;n=1024*S//1; W=1024
    im=Image.new('RGB',(W*S,W*S),(62,82,34)); al=Image.new('L',(W*S,W*S),0); d=ImageDraw.Draw(im);m=ImageDraw.Draw(al); r=np.random.RandomState(11)
    def leaf(cx,cy,an,l,w,col,fold=.8,pts=9):
        ca,sa=np.cos(an),np.sin(an); L=[];Rr=[]
        for i in range(pts+1):
            t=i/pts; ww=w*np.sin(np.pi*t**.8)*(1-.15*t); L.append((t*l,-ww));Rr.append((t*l,ww))
        f=lambda p:(cx+p[0]*ca-p[1]*sa,cy+p[0]*sa+p[1]*ca)
        P=[f(p) for p in L]; Q=[f(p) for p in Rr]; mid=[f((i/pts*l,0)) for i in range(pts+1)]
        c=np.array(col); d.polygon(P+mid[::-1],fill=tuple((c*1.12).clip(0,255).astype(int))); d.polygon(Q+mid[::-1],fill=tuple((c*fold).astype(int))); m.polygon(P+Q[::-1],fill=255); d.line(mid,fill=tuple((c*1.25).clip(0,255).astype(int)),width=S)
    def cluster(ox,oy,sz,n,l,w,c0,c1,spread=.40):
        ox*=S;oy*=S;sz*=S
        for k in range(16):
            a=r.rand()*6.28; e=(ox+sz/2+np.cos(a)*sz*.40,oy+sz/2+np.sin(a)*sz*.40); d.line([(ox+sz/2,oy+sz/2),e],fill=(66,52,36),width=3*S); m.line([(ox+sz/2,oy+sz/2),e],fill=255,width=3*S)
        for k in range(n):
            t=(k/n); rad=np.sqrt(r.rand())*spread*sz*(1.02-.12*t); a=r.rand()*6.28; x=ox+sz/2+np.cos(a)*rad;y=oy+sz/2+np.sin(a)*rad; an=a+r.randn()*.9; ll=l*S*(.7+.5*r.rand()); q=np.clip(.15+.85*t*.8+r.randn()*.16,0,1.1); col=hx(c0)*(1-q)+hx(c1)*q
            x=np.clip(x,ox+ll*.9,ox+sz-ll*.9);y=np.clip(y,oy+ll*.9,oy+sz-ll*.9); leaf(x,y,an,ll,w*S*(.8+.4*r.rand()),col)
    cluster(0,0,512,420,40,9,'#26361a','#6f8a3a',.44)      # trembesi/angsana
    cluster(512,0,512,230,74,12,'#1f3018','#5d7a33',.42)     # mangga
    # pelepah kelapa: kiri->kanan
    x0,x1,yc=8*S,1016*S,640*S
    N=74
    for i in range(N):
        t=i/N; x=x0+(x1-x0)*t; l=(118*np.sin(np.pi*min(1,t*.93+.10))**.6+12)*S
        for sg in(-1,1): leaf(x,yc,sg*(1.18-.75*t)+r.randn()*.05,l,5.2*S,hx('#33491f')*(1-r.rand()*.5)+hx('#7d9440')*r.rand()*.55,.7)
    d.line([(x0,yc),(x1,yc)],fill=(128,122,66),width=6*S); m.line([(x0,yc),(x1,yc)],fill=255,width=6*S)
    # daun pisang
    yb=894*S; P=[];Q=[]
    for i in range(61):
        t=i/60; w=112*np.sin(np.pi*min(1,.06+t*.94))**.45*S*(1 if t<.9 else 1-(t-.9)*4.5); P.append((x0+(x1-x0)*t,yb-w));Q.append((x0+(x1-x0)*t,yb+w))
    d.polygon(P+Q[::-1],fill=(104,134,52)); m.polygon(P+Q[::-1],fill=255)
    for i in range(150):
        t=r.rand();x=x0+(x1-x0)*t; k=r.rand(); c=tuple((hx('#5c7d2c')*(1-k)+hx('#8fae4f')*k).astype(int))
        for sg in(-1,1): d.line([(x,yb),(x+60*S,yb+sg*118*S)],fill=c,width=int(1+r.rand()*3*S))
    for i in range(16):
        t=.12+.8*r.rand();x=x0+(x1-x0)*t;sg=r.choice([-1,1]); e=(x+52*S,yb+sg*122*S); m.polygon([(x+(8+r.rand()*18)*S,yb+sg*(20+r.rand()*40)*S),(e[0]-(2+r.rand()*5)*S,e[1]),(e[0]+(2+r.rand()*5)*S,e[1])],fill=0)
    d.line([(x0,yb),(x1,yb)],fill=(176,186,96),width=7*S)
    a=np.asarray(al.resize((W,W),Image.BOX)); c=np.asarray(im.resize((W,W),Image.LANCZOS)).astype(float); from scipy.ndimage import distance_transform_edt as dt
    ix=dt(a<128,return_distances=False,return_indices=True); c=c[ix[0],ix[1]]; Image.fromarray(np.dstack([c.astype(np.uint8),a]),'RGBA').save(f'{out}/t_daun.webp','WEBP',quality=82,alpha_quality=90,exact=True,method=6)
# ---------- fasad (jendela, pintu, etalase). alpha rendah = kaca (menyala malam)
def fasad():
    S=2;W=1024; im=Image.new('RGB',(W*S,W*S),(200,196,188)); al=Image.new('L',(W*S,W*S),255); d=ImageDraw.Draw(im); m=ImageDraw.Draw(al); r=np.random.RandomState(4)
    def rc(x0,y0,x1,y1,c,a=None):
        d.rectangle([x0*S,y0*S,x1*S-1,y1*S-1],fill=c)
        if a is not None: m.rectangle([x0*S,y0*S,x1*S-1,y1*S-1],fill=a)
    def glass(x0,y0,x1,y1,c0='#1c262b',c1='#56666c',a=90):
        for i in range(int((y1-y0)*S)):
            t=i/((y1-y0)*S); c=tuple((hx(c1)*(1-t)+hx(c0)*t).astype(int)); d.line([(x0*S,y0*S+i),(x1*S-1,y0*S+i)],fill=c)
        m.rectangle([x0*S,y0*S,x1*S-1,y1*S-1],fill=a)
        d.polygon([((x0+(x1-x0)*.15)*S,y0*S),((x0+(x1-x0)*.40)*S,y0*S),((x0+(x1-x0)*.12)*S,y1*S-1),(x0*S,y1*S-1),(x0*S,(y0+(y1-y0)*.4)*S)],fill=tuple((hx(c1)*1.12).clip(0,255).astype(int)))
    def cell(cx,cy): return cx*256,cy*256
    # 0,0 jendela kayu dua daun + teralis
    x,y=cell(0,0); rc(x,y,x+256,y+256,'#5b3a24'); 
    for k in(0,1): glass(x+16+k*116,y+62,x+124+k*116,y+240); glass(x+16+k*116,y+14,x+124+k*116,y+50)
    for k in(0,1):
        for i in range(1,5): rc(x+16+k*116+i*21.6-1.5,y+62,x+16+k*116+i*21.6+1.5,y+240,'#d8d4c8')
        for i in range(1,4): rc(x+16+k*116,y+62+i*44,x+124+k*116,y+65+i*44,'#d8d4c8')
    # 1,0 aluminium geser + gorden
    x,y=cell(1,0); rc(x,y,x+256,y+256,'#d3d5d4')
    for k in(0,1):
        glass(x+12+k*120,y+12,x+124+k*120,y+244,'#29363b','#6d7f86')
        for i in range(9): q=x+14+k*120+i*(5.5 if k==0 else 5.5)+(0 if k==0 else 58); d.line([(q*S,(y+14)*S),(q*S,(y+242)*S)],fill=(168,152,128) if i%2 else (190,176,152),width=int(5.5*S)); 
        rc(x+14+k*120,y+12,x+14+k*120+1,y+13,'#aaa')
    rc(x+124,y+8,x+132,y+248,'#b9bcbb')
    # 2,0 nako
    x,y=cell(2,0); rc(x,y,x+256,y+256,'#e6e2d6'); 
    for k in(0,1):
        glass(x+14+k*118,y+14,x+124+k*118,y+242,'#20302f','#4d615f')
        for i in range(11): rc(x+14+k*118,y+14+i*20.7+16,x+124+k*118,y+14+i*20.7+19,'#a9bdb8',255)
    # 3,0 ruko atas
    x,y=cell(3,0); rc(x,y,x+256,y+256,'#8c9496')
    for k in range(3): glass(x+8+k*82,y+8,x+84+k*82,y+248,'#24343e','#7f98a6',100)
    rc(x+8,y+168,x+248,y+174,'#8c9496',255)
    # 0,1 pintu panel kayu
    def door(cx,cy,c,frame,gl=False):
        x,y=cell(cx,cy); rc(x,y,x+256,y+256,frame); b=tuple(hx(c).astype(int)); rc(x+20,y+16,x+236,y+256,b)
        for k in(0,1):
            for (a0,a1) in((30,120),(134,240)):
                X0=x+34+k*100;X1=X0+88; rc(X0,y+a0,X1,y+a1,tuple((hx(c)*.62).astype(int))); 
                if gl and a0==30: glass(X0+5,y+a0+5,X1-3,y+a1-5)
                else: rc(X0+5,y+a0+5,X1-3,y+a1-4,tuple((hx(c)*1.1).clip(0,255).astype(int)))
        rc(x+126,y+16,x+129,y+256,tuple((hx(c)*.4).astype(int))); d.ellipse([(x+134)*S,(y+140)*S,(x+144)*S,(y+150)*S],fill=(210,190,120))
    door(0,1,'#7a4a2a','#4a2d1a'); door(1,1,'#e8e4da','#c9c4b6',True)
    # 2,1 pintu kaca aluminium
    x,y=cell(2,1); rc(x,y,x+256,y+256,'#b7bbbb'); 
    for k in(0,1): glass(x+12+k*118,y+12,x+126+k*118-4,y+246,'#26323a','#7c8f97',80); rc(x+112+k*14,y+110,x+117+k*14,y+160,'#e6e6e2',255)
    # 3,1 rolling door
    x,y=cell(3,1); 
    for i in range(32): c=hx('#8fa0a6')*(1.10 if i%2 else .84); rc(x,y+i*8,x+256,y+i*8+8,tuple(c.clip(0,255).astype(int))); rc(x,y+i*8+7,x+256,y+i*8+8,'#4c565a')
    rc(x,y+236,x+256,y+256,'#5a6569')
    # 0,2 pintu harmonika
    x,y=cell(0,2)
    for i in range(32): c=hx('#5f7f6a')*(1.12 if i%2 else .74); rc(x+i*8,y,x+i*8+8,y+256,tuple(c.clip(0,255).astype(int)))
    for q in(20,90,160,236): rc(x,y+q,x+256,y+q+5,'#33473b')
    # 1,2 etalase toko buka (rak barang)
    def shelf(x,y,w,h,bg,rows,seed,a=70):
        q=np.random.RandomState(seed); rc(x,y,x+w,y+h,bg,a); rh=h/rows; pal=['#c23b2e','#e2a72e','#2f7d4f','#2c5fa3','#e7e2d3','#8a3f7c','#e07b2f','#3aa0a8','#d9d14a','#5b3b28']
        for j in range(rows):
            X=x+3
            while X<x+w-6:
                ww=q.randint(7,17); X0=X; hh=rh*(.45+.42*q.rand()); c=hx(pal[q.randint(len(pal))]); c=c*.62+c.mean()*.22+8; n=q.randint(1,4)
                for _ in range(n):
                    if X+ww>x+w-3: break
                    rc(X,y+rh*(j+1)-4-hh,X+ww-1,y+rh*(j+1)-4,tuple((c*.9).astype(int)),a); rc(X+1,y+rh*(j+1)-4-hh*.62,X+ww-2,y+rh*(j+1)-4-hh*.34,tuple((c*.4+150).clip(0,255).astype(int)),a); rc(X,y+rh*(j+1)-4-hh,X+2,y+rh*(j+1)-4,tuple((c*1.25).clip(0,255).astype(int)),a); X+=ww
                if X==X0: X+=4
            rc(x,y+rh*(j+1)-4,x+w,y+rh*(j+1),'#a99b83',a)
    x,y=cell(1,2); shelf(x,y,256,196,'#2d2620',5,1); rc(x,y+196,x+256,y+256,'#7c8e96'); glass(x+6,y+200,x+250,y+240,'#44555c','#9fb2b9',110)
    # 2,2 minimarket kaca
    x,y=cell(2,2); shelf(x,y,256,256,'#d8dcd8',6,2,60); 
    for k in range(3): rc(x+k*85,y,x+k*85+5,y+256,'#c8cccb',255)
    rc(x,y,x+256,y+8,'#c8cccb',255); d.polygon([((x+30)*S,y*S),((x+70)*S,y*S),((x+20)*S,(y+256)*S),(x*S,(y+256)*S),(x*S,(y+120)*S)],fill=(196,206,206))
    # 3,2 rak warung (renceng sachet)
    x,y=cell(3,2); rc(x,y,x+256,y+256,'#241c15',70); q=np.random.RandomState(6)
    for i in range(16):
        c=hx(['#c8382b','#e8b431','#2d8a55','#2b5fae','#efe9da','#a03c86','#ea7d28','#33a1ad'][i%8]); c=c*.66+c.mean()*.20+6; X=x+i*16
        for j in range(q.randint(5,9)): rc(X+1,y+4+j*17,X+15,y+19+j*17,tuple((c*(.8+.35*q.rand())).clip(0,255).astype(int)),70); rc(X+4,y+8+j*17,X+12,y+13+j*17,tuple((c*.35+150).clip(0,255).astype(int)),70)
    shelf(x,y+160,256,96,'#1f1812',2,9)
    # 0,3 AC luar
    x,y=cell(0,3); rc(x,y,x+256,y+256,'#dcdcd4'); rc(x+6,y+6,x+250,y+250,'#e8e7df'); d.ellipse([(x+20)*S,(y+34)*S,(x+208)*S,(y+222)*S],fill=(52,56,58)); 
    for i in range(9): d.ellipse([(x+20+i*10.4)*S,(y+34+i*10.4)*S,(x+208-i*10.4)*S,(y+222-i*10.4)*S],outline=(150,152,150),width=S)
    for i in range(6): a=i*np.pi/3; d.line([((x+114)*S,(y+128)*S),((x+114+np.cos(a)*94)*S,(y+128+np.sin(a)*94)*S)],fill=(150,152,150),width=2*S)
    for i in range(14): rc(x+218,y+30+i*14,x+244,y+36+i*14,'#9ea09b')
    # 1,3 roster ventilasi
    x,y=cell(1,3); rc(x,y,x+256,y+256,'#cfc7b6')
    for i in range(4):
        for j in range(4): X=x+i*64+6;Y=y+j*64+6; rc(X,Y,X+52,Y+52,'#2b2722'); d.line([(X*S,Y*S),((X+52)*S,(Y+52)*S)],fill=(207,199,182),width=9*S); d.line([((X+52)*S,Y*S),(X*S,(Y+52)*S)],fill=(207,199,182),width=9*S)
    # 2,3 keramik dinding
    x,y=cell(2,3); 
    for i in range(8):
        for j in range(8): c=hx('#7f9a94' if (i+j)%2 else '#d9d4c6')*(.94+.1*r.rand()); rc(x+i*32,y+j*32,x+i*32+31,y+j*32+31,tuple(c.astype(int)))
    # 3,3 gerbang plat
    x,y=cell(3,3); rc(x,y,x+256,y+256,'#3d4448')
    for i in range(8): rc(x+4+i*32,y+6,x+30+i*32,y+250,'#59636a'); rc(x+4+i*32,y+6,x+8+i*32,y+250,'#75828a')
    rc(x,y+120,x+256,y+130,'#2f3538')
    c=np.asarray(im.resize((W,W),Image.LANCZOS)).astype(float)+ (tn(W,1.,5)*2.5+fb(W,60,3,6)*4)[...,None]; a=np.asarray(al.resize((W,W),Image.BOX)); Image.fromarray(np.dstack([c.clip(0,255).astype(np.uint8),a]),'RGBA').save(f'{out}/t_fasad.webp','WEBP',quality=84,exact=True,method=6)
def pagar():
    S=2;W=512; im=Image.new('RGB',(W,W),(38,42,44)); al=Image.new('L',(W*S,W*S),0); m=ImageDraw.Draw(al)
    for i in range(16): x=(i*32+16)*S; m.rectangle([x-3.4*S,10*S,x+3.4*S,256*S],fill=255); m.polygon([(x-7*S,26*S),(x,2*S),(x+7*S,26*S)],fill=255)
    for y in(46,132,236): m.rectangle([0,y*S,W*S,(y+9)*S],fill=255)
    # rangka reklame / truss
    for i in range(5): x=i*128*S; m.line([(x,264*S),(x+128*S,376*S)],fill=255,width=9*S); m.line([(x,376*S),(x+128*S,264*S)],fill=255,width=9*S)
    for y in(260,370): m.rectangle([0,y*S,W*S,(y+10)*S],fill=255)
    # jemuran/jaring
    for i in range(33): m.line([(i*32*S-256*S,390*S),(i*32*S,512*S)],fill=255,width=3*S); m.line([(i*32*S,390*S),(i*32*S-256*S,512*S)],fill=255,width=3*S)
    c=np.asarray(im).astype(float)+(tn(W,1.2,3)*7)[...,None]; Image.fromarray(np.dstack([c.clip(0,255).astype(np.uint8),np.asarray(al.resize((W,W),Image.BOX))]),'RGBA').save(f'{out}/t_pagar.webp','WEBP',quality=80,exact=True,method=6)
def gedung_kaca():
    """fasad kantor (ubin berulang). alpha: <50 kaca menyala malam, 110 kaca padam, 255 rangka"""
    n=512; S=2; r=np.random.RandomState(21); im=Image.new('RGB',(n*S,n*S),(120,128,134)); al=Image.new('L',(n*S,n*S),255); d=ImageDraw.Draw(im);m=ImageDraw.Draw(al); c=64*S
    for j in range(8):
        lit=r.rand()<.5
        for i in range(8):
            x,y=i*c,j*c; k=.78+.30*r.rand(); on=r.rand()<(.62 if lit else .16)
            for t in range(c-14*S):
                q=t/(c-14*S); col=(hx('#8fb0c4')*(1-q)+hx('#2c4656')*q)*k; d.line([(x+3*S,y+3*S+t),(x+c-3*S,y+3*S+t)],fill=tuple(col.clip(0,255).astype(int)))
            m.rectangle([x+3*S,y+3*S,x+c-3*S,y+c-12*S],fill=30 if on else 105); d.rectangle([x,y+c-11*S,x+c,y+c-2*S],fill=tuple((hx('#6d7d86')*(.9+.2*r.rand())).astype(int)))
            if r.rand()<.3: d.rectangle([x+3*S,y+3*S,x+c-3*S,y+3*S+int(c*.3*r.rand())],fill=(190,188,178))
        for i in range(9): d.rectangle([i*c-2*S,j*c,i*c+2*S,j*c+c],fill=(176,184,188)); m.rectangle([i*c-2*S,j*c,i*c+2*S,j*c+c],fill=255)
    a=np.asarray(im.resize((n,n),Image.LANCZOS)).astype(float)+(fb(n,50,3,4)*6)[...,None]; Image.fromarray(np.dstack([a.clip(0,255).astype(np.uint8),np.asarray(al.resize((n,n),Image.BOX))]),'RGBA').save(f'{out}/t_kantor.webp','WEBP',quality=82,exact=True,method=6)
def apartemen():
    n=512; S=2; r=np.random.RandomState(33); im=Image.new('RGB',(n*S,n*S),(226,220,206)); al=Image.new('L',(n*S,n*S),255); d=ImageDraw.Draw(im);m=ImageDraw.Draw(al); c=64*S
    for j in range(8):
        for i in range(8):
            x,y=i*c,j*c; on=r.rand()<.42; a=30 if on else 105
            if i%2==0:
                d.rectangle([x+7*S,y+8*S,x+c-7*S,y+c-8*S],fill=tuple((hx('#4a5c66')*(.8+.5*r.rand())).astype(int))); m.rectangle([x+7*S,y+8*S,x+c-7*S,y+c-8*S],fill=a); d.rectangle([x+31*S,y+8*S,x+33*S,y+c-8*S],fill=(210,206,196)); m.rectangle([x+31*S,y+8*S,x+33*S,y+c-8*S],fill=255)
                if r.rand()<.5: d.rectangle([x+8*S,y+9*S,x+20*S,y+c-9*S],fill=(188,170,142))
                d.rectangle([x+1*S,y+c-24*S,x+c-1*S,y+c-20*S],fill=(150,150,146)); m.rectangle([x+1*S,y+c-24*S,x+c-1*S,y+c-20*S],fill=255)
                for k in range(9): d.rectangle([x+(3+k*7)*S,y+c-20*S,x+(4+k*7)*S,y+c-6*S],fill=(150,150,146)); m.rectangle([x+(3+k*7)*S,y+c-20*S,x+(4+k*7)*S,y+c-6*S],fill=255)
            else:
                d.rectangle([x+18*S,y+14*S,x+46*S,y+44*S],fill=tuple((hx('#526670')*(.8+.5*r.rand())).astype(int))); m.rectangle([x+18*S,y+14*S,x+46*S,y+44*S],fill=a); d.rectangle([x+14*S,y+44*S,x+50*S,y+48*S],fill=(245,241,230))
                if r.rand()<.5: d.rectangle([x+22*S,y+49*S,x+40*S,y+59*S],fill=(214,214,208)); d.ellipse([x+24*S,y+50*S,x+33*S,y+58*S],fill=(90,94,96))
            d.rectangle([x,y+c-3*S,x+c,y+c],fill=(190,182,166))
    a=np.asarray(im.resize((n,n),Image.LANCZOS)).astype(float)+(fb(n,60,3,9)*7)[...,None]; Image.fromarray(np.dstack([a.clip(0,255).astype(np.uint8),np.asarray(al.resize((n,n),Image.BOX))]),'RGBA').save(f'{out}/t_apart.webp','WEBP',quality=82,exact=True,method=6)
def awan():
    """awan kumulus berulang: R=ketebalan, G=sisi terang, B=butiran bulan"""
    n=512; b=fb(n,64,7,3); e=fb(n,20,5,12); a=np.clip((b*.75+e*.28-.12)/1.25,0,1)**.8; h=gaussian_filter(np.roll(a,(9,12),(0,1)),5,mode='wrap'); g=np.clip(.56+(a-h)*1.5+e*.04,0,1); im=np.dstack([a*255,g*255,np.clip(fb(n,30,5,44)*42+128,0,255)]); sv(im,'t_awan',90)
# ---------- papan iklan, papan nama toko, rambu (atlas 2048)
class Cv:
    def __init__(s,w,h,bg,S=2): s.S=S;s.w=w;s.h=h;s.im=Image.new('RGB',(w*S,h*S),bg);s.d=ImageDraw.Draw(s.im)
    def r(s,x0,y0,x1,y1,c,rad=0): s.d.rounded_rectangle([x0*s.S,y0*s.S,x1*s.S,y1*s.S],rad*s.S,fill=c) if rad else s.d.rectangle([x0*s.S,y0*s.S,x1*s.S,y1*s.S],fill=c)
    def e(s,x,y,rx,ry,c): s.d.ellipse([(x-rx)*s.S,(y-ry)*s.S,(x+rx)*s.S,(y+ry)*s.S],fill=c)
    def p(s,pts,c): s.d.polygon([(a*s.S,b*s.S) for a,b in pts],fill=c)
    def l(s,pts,c,w): s.d.line([(a*s.S,b*s.S) for a,b in pts],fill=c,width=int(w*s.S),joint='curve')
    def t(s,x,y,t,sz,c,f='Archivo Black',an='lm',fit=None):
        F=font(f,sz*s.S)
        if fit:
            w=s.d.textlength(t,font=F)/s.S
            if w>fit: F=font(f,sz*s.S*fit/w)
        s.d.text((x*s.S,y*s.S),t,font=F,fill=c,anchor=an)
    def grad(s,c0,c1,horiz=False):
        a=np.linspace(0,1,s.w*s.S if horiz else s.h*s.S); g=(hx(c0)[None]*(1-a[:,None])+hx(c1)[None]*a[:,None]); g=np.tile(g[None],(s.h*s.S,1,1)) if horiz else np.tile(g[:,None],(1,s.w*s.S,1)); s.im=Image.fromarray(g.astype(np.uint8)); s.d=ImageDraw.Draw(s.im)
    def out(s): return s.im.resize((s.w,s.h),Image.LANCZOS)
def papan():
    W=2048; at=Image.new('RGB',(W,W),(120,120,118)); al=Image.new('L',(W,W),255)
    bw,bh=682,341
    # 1 kopi
    c=Cv(bw,bh,'#2a1710'); c.grad('#4a2a18','#1d0f09'); 
    c.e(520,300,190,46,'#160b06'); c.e(520,286,150,34,'#e9e0d0'); c.e(520,280,120,24,'#cfc3ae'); c.p([(425,150),(615,150),(592,268),(560,284),(480,284),(448,268)],'#f3ecdf'); c.p([(560,150),(615,150),(592,268),(560,284)],'#d9cebb'); c.e(520,150,95,24,'#e2d8c6'); c.e(520,151,84,19,'#2c150b'); c.e(505,148,40,7,'#5a3018')
    c.d.arc([(596)*2,170*2,656*2,240*2],-80,100,fill='#e6dccb',width=26)
    for k,x in enumerate((490,520,550)): c.l([(x+10*np.sin(i*.5+k),126-i*7) for i in range(14)],'#7d5b46',4)
    c.t(34,92,'KOPI',86,'#f2d9a2','Anton'); c.t(34,182,'SENJA TUBRUK',58,'#f6efe2','Anton',fit=360); c.t(36,250,'Pahitnya pas, harinya tuntas.',22,'#e2c9a4','Lora'); c.r(36,284,206,318,'#b5452a',6); c.t(121,301,'Mulai Rp2.000',18,'#fff','Archivo Black','mm'); B=[c.out()]
    # 2 es teh
    c=Cv(bw,bh,'#f2c230'); c.grad('#f7d04a','#e8a51d'); c.e(150,190,150,150,'#f9dd7a'); c.p([(82,60),(218,60),(198,316),(102,316)],'#f4f1e6'); c.p([(88,92),(212,92),(196,310),(104,310)],'#a5481a'); c.p([(88,92),(150,92),(150,310),(104,310)],'#b9561f')
    for x,y,a in((110,110,.2),(150,104,.5),(178,126,-.3),(124,150,.8),(168,168,.1)): q=20; pts=[(x+q*np.cos(a+i*np.pi/2),y+q*np.sin(a+i*np.pi/2)) for i in range(4)]; c.p(pts,'#e0a878')
    c.l([(168,20),(150,250)],'#c4302b',9); c.t(330,84,'ES TEH',92,'#7a1f14','Anton'); c.t(330,182,'JUMBO',92,'#7a1f14','Anton'); c.r(330,242,560,306,'#7a1f14',8); c.t(445,274,'Rp5.000',44,'#fbe08a','Anton','mm'); c.t(330,322,'Juragan Teh  •  manisnya bisa diatur',14,'#7a1f14','Poppins'); B.append(c.out())
    # 3 keselamatan
    c=Cv(bw,bh,'#0f4f8a'); c.grad('#1561a4','#0b3d6d'); c.r(0,300,bw,bh,'#f2b71f'); 
    c.t(36,78,'PELAN-PELAN, PAK.',52,'#ffffff','Archivo Black',fit=600); c.t(36,146,'ADA YANG MENUNGGU',52,'#ffffff','Archivo Black',fit=470); c.t(36,214,'DI RUMAH.',52,'#f2b71f','Archivo Black',fit=600); c.t(36,268,'Batas kecepatan dalam kota 50 km/jam',20,'#cfe2f3','Poppins'); c.t(36,320,'KAMPANYE KESELAMATAN JALAN',18,'#0b3d6d','Archivo Black'); c.e(590,210,66,66,'#c8252c');c.e(590,210,52,52,'#fff');c.t(590,210,'50',58,'#111','Archivo Black','mm'); B.append(c.out())
    # 4 perumahan
    c=Cv(bw,bh,'#dfeef4'); c.grad('#8fc3dc','#eef6f3'); c.e(120,330,300,90,'#7fa04a'); c.e(480,345,360,90,'#6c9040')
    for x,s in((360,1.),(520,1.15)):
        c.r(x,300-110*s,x+120*s,300,'#f7f3ea'); c.p([(x-14*s,300-106*s),(x+60*s,300-168*s),(x+134*s,300-106*s)],'#a34a30'); c.r(x+14*s,300-78*s,x+48*s,300-36*s,'#3d5866'); c.r(x+72*s,300-80*s,x+102*s,300,'#7a4a2a'); c.p([(x+60*s,300-168*s),(x+134*s,300-106*s),(x+120*s,300-106*s)],'#7f3622')
    c.t(30,64,'GRIYA KENANGA ASRI',46,'#1d4a35','Archivo Black',fit=620); c.t(30,112,'Rumah tapak dekat stasiun & pasar',21,'#1d4a35','Poppins'); c.r(30,146,300,216,'#1d4a35',8); c.t(46,167,'Cicilan mulai',15,'#cfe5d2','Poppins'); c.t(46,194,'Rp2,9 juta/bln',26,'#fff','Archivo Black',fit=240); c.t(30,250,'*syarat & ketentuan berlaku',13,'#24523c','Poppins'); B.append(c.out())
    # 5 sambal
    c=Cv(bw,bh,'#b51f1a'); c.grad('#c92a20','#8f130f'); 
    for i in range(18): a=i*np.pi/9; c.p([(500,180),(500+520*np.cos(a),180+520*np.sin(a)),(500+520*np.cos(a+.17),180+520*np.sin(a+.17))],'#c9352a')
    c.r(424,96,576,300,'#7c0f0b',16); c.r(430,62,570,102,'#f0e6d2',8); c.r(424,140,576,250,'#f3e7c8'); c.t(500,176,'SAMBAL',30,'#8f130f','Anton','mm'); c.t(500,216,'MBAK YUNI',26,'#8f130f','Anton','mm'); c.l([(600+i*3,300-i*13+(i*i)*.35) for i in range(15)],'#f04a2a',17); c.l([(642,170),(650,150)],'#4d7a2e',8)
    c.t(30,86,'PEDASNYA',74,'#ffe9b8','Anton'); c.t(30,170,'NENDANG!',86,'#ffffff','Anton'); c.t(32,244,'Teman makan apa saja',22,'#ffd9a0','Poppins'); c.t(32,300,'Tersedia di warung terdekat',17,'#ffd9a0','Poppins'); B.append(c.out())
    # 6 naik angkot
    c=Cv(bw,bh,'#f3efe2'); c.r(0,236,bw,bh,'#3b4247'); c.r(0,286,bw,292,'#e9e4d2'); c.r(360,140,630,262,'#3f9fb4',16); c.p([(360,190),(360,150),(392,108),(612,108),(630,130),(630,190)],'#f8f5ec'); 
    for x0,x1 in((396,448),(456,528),(536,610)): c.r(x0,124,x1,172,'#26363d',5)
    c.r(360,186,630,193,'#e08a2c')
    for x in(420,576): c.e(x,262,30,30,'#17191b');c.e(x,262,14,14,'#b9bfc2')
    c.t(32,66,'SATU ANGKOT,',46,'#17556a','Archivo Black',fit=420); c.t(32,120,'SEBELAS MOTOR',46,'#17556a','Archivo Black',fit=320); c.t(32,170,'LEBIH SEDIKIT.',46,'#c8691a','Archivo Black',fit=300); c.t(32,262,'Naik AngkotVir, jalanan lega.',18,'#f3efe2','Poppins'); B.append(c.out())
    for i,b in enumerate(B): at.paste(b,((i%3)*683,(i//3)*341))
    # papan nama toko 512x128 mulai y=688
    N=[('WARUNG BU TINI','Sembako • Kopi • Gas • Galon','#1f6b46','#fff4c9','#f0c23a'),('WARUNG MADURA','Buka 24 jam','#a31f23','#ffffff','#f6d04d'),('BENGKEL JAYA MOTOR','Servis • Oli • Tambal ban','#1b3b6f','#ffffff','#f2b71f'),('BAKSO MAS JO','Bakso urat • Mie ayam','#f3e9cf','#9b1c17','#9b1c17'),
       ('APOTEK SEHAT WARAS','Resep dokter • Vitamin','#f4f7f4','#167a4a','#167a4a'),('LAUNDRY KILAT','Cuci setrika 1 hari','#2a8fb0','#ffffff','#dff4fb'),('RM SALERO BUNDO','Masakan Padang','#7a1b16','#ffdf8a','#ffffff'),('BERKAH CELL','Pulsa • Token • Aksesoris','#e4611f','#ffffff','#ffe7b0'),
       ('PANGKAS RAMBUT','Rapi dan santai','#20262c','#ffffff','#d9443a'),('FOTOCOPY MITRA','ATK • Print • Jilid','#f0c419','#1d2430','#1d2430'),('TOKO SINAR ABADI','Bahan bangunan & cat','#24507e','#ffffff','#ffd44a'),('WARTEG BU NUR','Lauk lengkap, harga pas','#2e7f6a','#fff6d8','#ffe08a'),
       ('HARI MART','minimarket','#d23a2a','#ffffff','#ffffff'),('DEPOT AIR TIRTA','Isi ulang galon','#1a77b8','#ffffff','#cfeeff'),('KOS MELATI','Terima putra / putri','#ece6d8','#5a3a22','#5a3a22'),('TOKO KUE RATNA','Kue basah • Roti','#c9577a','#fff3ea','#ffe2c4')]
    for i,(a,b,bg,fg,fg2) in enumerate(N):
        c=Cv(512,128,bg); c.grad(bg,'#%02x%02x%02x'%tuple((hx(bg)*.82).astype(int))); c.r(0,0,512,5,'#d8d4c8');c.r(0,123,512,128,'#8d8a80'); c.t(256,50,a,58,fg,['Archivo Black','Anton','Archivo Black','Anton'][i%4],'mm',fit=470); c.t(256,100,b,25,fg2,'Poppins','mm',fit=460)
        if a=='HARI MART': c.r(0,116,512,123,'#f2b71f')
        at.paste(c.out(),((i%4)*512,688+(i//4)*128))
    # spanduk 512x96, y=1200
    SP=[('PECEL LELE • AYAM BAKAR • SEAFOOD','#e9e3cf','#b3261e'),('NASI GORENG GILA 24 JAM','#f0c419','#6e1410'),('SELAMAT DATANG DI KAMPUNG KENANGA','#1f6b46','#ffffff'),('DIJUAL CEPAT • TANPA PERANTARA','#ffffff','#1b3b6f')]
    for i,(a,bg,fg) in enumerate(SP):
        c=Cv(512,96,bg); c.t(256,48,a,40,fg,'Anton','mm',fit=480)
        for k in(6,506): c.e(k,8,3,3,'#555');c.e(k,88,3,3,'#555')
        at.paste(c.out(),(i*512,1200))
    # terpal garis (awning) 256x128 y=1296 ; tikar
    for i,(a,b) in enumerate((('#2c6aa8','#e9e6dc'),('#b8322a','#ece7da'),('#2f7f4e','#ebe6d6'),('#d98a24','#f0e8d2'))):
        c=Cv(256,128,b); 
        for k in range(4): c.r(k*64,0,k*64+32,128,a)
        at.paste(c.out(),(i*256,1296))
    # poster tembok / kulkas minuman 128x256 y=1424
    c=Cv(128,256,'#c9211e'); c.r(8,40,120,236,'#10181c',4); q=np.random.RandomState(3)
    for j in range(4):
        for k in range(7): cc=['#c8382b','#2d8a55','#e8b431','#2b5fae','#b5541f','#e9e6da'][q.randint(6)]; c.r(12+k*15,58+j*44,24+k*15,82+j*44,cc,3); c.r(15+k*15,50+j*44,21+k*15,60+j*44,cc)
        c.r(8,83+j*44,120,86+j*44,'#aab3b5')
    c.t(64,20,'DINGIN SEGAR',17,'#fff','Archivo Black','mm',fit=112); at.paste(c.out(),(1024,1296))
    # halte: rambu stop 192x256
    c=Cv(192,256,'#12507a'); c.r(6,6,186,250,'#1666a0',10); c.r(18,18,174,150,'#ffffff',8); c.r(40,52,152,118,'#1666a0',10); c.r(50,62,142,88,'#dfeefa',4)
    for x in(64,128): c.e(x,120,11,11,'#1666a0')
    c.t(96,176,'STOP',34,'#fff','Archivo Black','mm'); c.t(96,212,'AngkotVir',21,'#ffd24a','Archivo Black','mm',fit=160); c.t(96,235,'Jakarta',15,'#fff','Poppins','mm'); at.paste(c.out(),(1152,1296))
    # rambu bundar/segi 128x128 dgn alpha, y=1552
    def sign(i,fn):
        c=Cv(128,128,'#888'); a=Image.new('L',(256,256),0); fn(c,ImageDraw.Draw(a)); at.paste(c.out(),(i*128,1552)); al.paste(a.resize((128,128),Image.LANCZOS),(i*128,1552))
    def circ(c,a): a.ellipse([4,4,252,252],fill=255)
    def sp(c,a): circ(c,a); c.e(64,64,62,62,'#c8252c'); c.e(64,64,48,48,'#fff'); c.t(64,65,'30',54,'#111','Archivo Black','mm')
    def sp5(c,a): circ(c,a); c.e(64,64,62,62,'#c8252c'); c.e(64,64,48,48,'#fff'); c.t(64,65,'50',54,'#111','Archivo Black','mm')
    def nop(c,a): circ(c,a); c.e(64,64,62,62,'#c8252c'); c.e(64,64,48,48,'#fff'); c.t(64,64,'P',72,'#111','Archivo Black','mm'); c.l([(28,28),(100,100)],'#c8252c',12)
    def dia(c,a): a.polygon([(128,4),(252,128),(128,252),(4,128)],fill=255); c.r(0,0,128,128,'#111'); c.p([(64,6),(122,64),(64,122),(6,64)],'#f2b71f')
    def bump(c,a): dia(c,a); c.p([(30,76),(44,74),(54,60),(74,60),(84,74),(98,76),(98,82),(30,82)],'#111')
    def ped(c,a): dia(c,a); c.e(64,38,7,7,'#111'); c.l([(64,46),(62,66),(50,88)],'#111',8); c.l([(62,66),(76,88)],'#111',8); c.l([(48,60),(64,50),(80,62)],'#111',6)
    def lamp(c,a): dia(c,a); c.r(52,32,76,96,'#111',6); c.e(64,44,8,8,'#d8262c');c.e(64,64,8,8,'#f7e08a');c.e(64,84,8,8,'#2a9b4c')
    for i,f in enumerate((sp,sp5,nop,bump,ped,lamp)): sign(i,f)
    # papan penunjuk arah hijau 512x192 (y=1680) x3
    for i,(l1,l2) in enumerate((('↑ Pasar Kenanga','← Terminal Melati'),('↑ Stasiun Cempaka','→ Kampung Dahlia'),('↑ Terminal Melati','→ Alun-alun'))):
        c=Cv(512,192,'#0b5a35'); c.r(6,6,506,186,'#ffffff',12); c.r(11,11,501,181,'#0b6a3e',9); c.t(34,62,l1,44,'#fff','DejaVu Sans:bold',fit=440); c.t(34,132,l2,44,'#fff','DejaVu Sans:bold',fit=440); at.paste(c.out(),(i*512,1680))
    # gerobak & plang kecil 256x128 (x=1344,y=1296)
    for i,(a,b,bg,fg) in enumerate((('BAKSO','urat & telur','#2d6f9e','#fff'),('SIOMAY','bandung','#e0b030','#5a1f12'),('GORENGAN','5 ribu dapat 4','#f1ead8','#a5281c'))):
        c=Cv(224,128,bg); c.t(112,52,a,56,fg,'Anton','mm',fit=200); c.t(112,102,b,22,fg,'Poppins','mm',fit=200); at.paste(c.out(),(1344+i*224,1296))
    # poster kecil di tiang
    c=Cv(128,128,'#f6f2e4'); c.t(64,28,'SEDOT WC',26,'#b3261e','Anton','mm',fit=116); c.t(64,64,'cepat & bersih',14,'#222','Poppins','mm'); c.t(64,98,'hub. RT 05',18,'#1b3b6f','Archivo Black','mm',fit=112); at.paste(c.out(),(1344,1424))
    c=Cv(128,128,'#ffe15a'); c.t(64,40,'KREDIT MOTOR',20,'#1b2f6f','Archivo Black','mm',fit=116); c.t(64,84,'DP RINGAN',26,'#b3261e','Anton','mm',fit=112); at.paste(c.out(),(1472,1424))
    a=np.asarray(at).astype(float); a+=(fb(1024,40,3,8).repeat(2,0).repeat(2,1)*3+R.randn(W,W)*2)[...,None]; Image.fromarray(np.dstack([a.clip(0,255).astype(np.uint8),np.asarray(al)]),'RGBA').crop((0,0,2048,2048)).save(f'{out}/t_papan.webp','WEBP',quality=86,exact=True,method=6)
ONLY=sys.argv[2:]
for f in [g for g in(asphalt,paving,plaster,beton,genteng,seng,rumput,bark,kayu,awan,leafcard,fasad,pagar,papan,gedung_kaca,apartemen) if not ONLY or g.__name__ in ONLY]: f()
