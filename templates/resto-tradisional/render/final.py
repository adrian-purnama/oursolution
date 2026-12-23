import sys,numpy as np
from PIL import Image,ImageDraw
import plates as p, leaf as l
M=sys.argv[1]+"/media/"
def wr(P,f,s,q=82):
    i,a=P[0],P[1]; im=Image.fromarray(np.dstack([i.clip(0,255),a*255]).astype(np.uint8)).resize((s,s),Image.LANCZOS)
    im.save(M+f+".webp",quality=q,method=6,alpha_quality=90); return im
big=wr(p.ayam(1500),"piring-ayam-besar",1400,78); big.save("pl/big.png")
for n,f in dict(ayam="piring-ayam",nasi="piring-nasi",tahu="piring-tahu-tempe",terong="piring-terong",lalap="piring-lalapan",hijau="piring-sambal-hijau").items(): wr(getattr(p,n)(1500),f,720)
wr(p.sambal(1500),"piring-sambal",1200); wr(p.plate(1500,9),"piring-kosong",900)
i,_=l.leaf(1800,1300,sp=30,k=2.6,mid=.93,half=2.2,rot=-13,seed=11)
x=np.linspace(0,1,1800)[None,:,None]; i*=.70+.30*np.clip(x*1.5,0,1)
h=Image.fromarray(i.astype(np.uint8)); h.save(M+"daun-dekat.webp",quality=88,method=6); h.save("pl/leaf_hero.png")
i,a=l.leaf(2400,900,sp=34,k=1.0,seed=4,half=.47); z=Image.fromarray(np.dstack([i,a*255]).astype(np.uint8)); z.resize((1800,675),Image.LANCZOS).save(M+"daun-panjang.webp",quality=78,method=6)
i,a=l.leaf(2400,640,sp=34,k=1.0,seed=21,half=.46); z=Image.fromarray(np.dstack([i,a*255]).astype(np.uint8)).rotate(90,expand=True); z.resize((480,1800),Image.LANCZOS).save(M+"daun-tegak.webp",quality=76,method=6)
s=Image.open("pl/leaf_hero.png").resize((1300,939)).crop((0,200,1200,830)); b=big.resize((760,760),Image.LANCZOS)
sh=Image.new("RGBA",s.size,(0,0,0,0)); ImageDraw.Draw(sh).ellipse((610,-20,1390,760),fill=(10,20,8,150)); 
from PIL import ImageFilter; sh=sh.filter(ImageFilter.GaussianBlur(22)); s=s.convert("RGBA"); s.alpha_composite(sh); s.alpha_composite(b,(590,-50))
q=Image.open(M+"piring-sambal.webp").resize((420,420),Image.LANCZOS); sh=Image.new("RGBA",s.size,(0,0,0,0)); ImageDraw.Draw(sh).ellipse((200,270,625,690),fill=(10,20,8,150)); s.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16))); s.alpha_composite(q.convert("RGBA"),(190,250))
s.convert("RGB").save(M+"bagikan.jpg",quality=86)
