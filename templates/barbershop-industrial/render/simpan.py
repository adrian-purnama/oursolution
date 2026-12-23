# Turns the rendered PNGs into the template's WebP files, and draws the
# galvanised sheet, the still hair patch, the phone icon and the share picture.
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageOps
src,out,photo=sys.argv[1:4]
rng=np.random.default_rng(8)
def fade(im,left=1,right=1,top=1,bottom=1,m=90):
    a=np.asarray(im).astype(float).copy();h,w=a.shape[:2]
    shadow=a[...,:3].sum(-1)<8
    e=np.ones((h,w));x=np.arange(w)[None];y=np.arange(h)[:,None]
    for on,d in((left,x),(right,w-1-x),(top,y),(bottom,h-1-y)):
        if on:e=e*np.clip(d/m,0,1)**1.2
    a[...,3]=np.where(shadow&(a[...,3]<235),a[...,3]*e,a[...,3])
    return Image.fromarray(a.clip(0,255).astype('uint8'))
def save(im,name,q=82,w=None):
    if w:im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(f'{out}/{name}.webp',quality=q,alpha_quality=80,method=6)
o=lambda n:Image.open(f'{src}/{n}.png').convert('RGBA')
save(fade(o('hero'),right=0,top=0),'alat',77)
save(fade(o('gigi'),right=0,top=0),'gigi',80)
save(fade(o('kepala'),bottom=0),'kepala',84)
save(fade(o('kosong')),'sisir-kosong',82,900)
save(o('alat-samping'),'alat-samping',84)
for i in range(1,9):
    save(o(f'samping-{i}'),f'samping-{i}',84);save(fade(o(f'sisir-{i}'),m=60),f'sisir-{i}',84)
# galvanised sheet: zinc crystals, seamless
S=1000;n=420;p=rng.random((n,2))*S;tone=rng.normal(0,1,n);ang=rng.random(n)*np.pi
yy,xx=np.mgrid[0:S,0:S].astype(float)
wob=lambda k:12*np.sin(2*np.pi*(xx*k+yy*(k+1))/S+k)+7*np.sin(2*np.pi*(yy*3*k-xx*2)/S)
X=xx+wob(2);Y=yy+wob(3)
best=np.full((S,S),1e9);idx=np.zeros((S,S),int)
for i,(a,b) in enumerate(p):
    dx=(X-a+S/2)%S-S/2;dy=(Y-b+S/2)%S-S/2;d=dx*dx+dy*dy;m=d<best;best[m]=d[m];idx[m]=i
u=np.cos(ang[idx])*xx+np.sin(ang[idx])*yy
tex=tone[idx]*2.6+1.5*np.sin(u*.9+tone[idx]*9)+rng.normal(0,1.6,(S,S))
base=np.array([211,215,213.]);im=(base+tex[...,None]*np.array([1,1,1.02])).clip(0,255).astype('uint8')
Image.fromarray(im).filter(ImageFilter.GaussianBlur(.7)).save(f'{out}/seng.webp',quality=62,method=6)
# hair for visitors without the script: 100 mm wide, 13 mm long, 34 mm left of the blade
K=24;W,H=100*K,36*K;h=Image.new('RGBA',(W,H),(27,30,31,0));d=ImageDraw.Draw(h)
for x in np.sort(rng.random(1500))*W:
    L=(34 if x<22*K else 13)*K*(1+rng.normal(0,.012));lean=rng.normal(.05,.05)*L
    pts=[(x+lean*t*t,H-L*t) for t in np.linspace(0,1,9)];g=int(rng.integers(20,62))
    d.line(pts,fill=(g,g+3,g+4,255),width=int(rng.integers(4,8)))
save(h.resize((1200,432),Image.LANCZOS),'rambut',70)
# tools photo: no brands in this crop, warmth taken down to sit with the steel
f=Image.open(photo).convert('RGB');s=f.width/1536;whole=f;f=f.crop([round(v*s) for v in (395,532,1165,1010)])
b=(int(f.width*.14),int(f.height*.05),int(f.width*.2),int(f.height*.17));f.paste(f.crop(b).filter(ImageFilter.GaussianBlur(4)),b[:2]);g=ImageOps.grayscale(f);g=ImageOps.autocontrast(g,cutoff=.5);t=ImageOps.colorize(g,(24,27,28),(226,229,227),(128,133,132));f=Image.blend(t,f,.16)
f=f.resize((1600,round(f.height*1600/f.width)),Image.LANCZOS) if f.width>1600 else f;f.save(f'{out}/meja.webp',quality=80,method=6)
f=whole.crop([round(v*s) for v in (350,132,652,522)]).resize((1100,1420),Image.LANCZOS)
g=ImageOps.autocontrast(ImageOps.grayscale(f),cutoff=.5);t=ImageOps.colorize(g,(24,27,28),(226,229,227),(128,133,132));Image.blend(t,f,.16).save(f'{out}/sikat.webp',quality=80,method=6)
# share picture and phone icon
bg=Image.fromarray(np.tile(im,(1,2,1))[:630,:1200]).convert('RGBA');c=o('hero');c=c.resize((800,747),Image.LANCZOS);bg.alpha_composite(c,(400,-110))
dr=ImageDraw.Draw(bg);dr.rectangle((0,600,1200,630),fill=(234,95,55));bg.convert('RGB').save(f'{out}/bagikan.jpg',quality=86)
