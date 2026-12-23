import cv2,numpy as np
from cut import *
F=2.88
k=o("Ayam_Goreng_Kremes.jpg"); H,W=k.shape[:2]
lab=cv2.cvtColor(cv2.GaussianBlur(k,(0,0),2),cv2.COLOR_RGB2LAB).astype(int); a,b=lab[...,1]-128,lab[...,2]-128
fg=np.load("cut/kfg.npy").copy(); fg&=~((a>3)&(b<13)&(lab[...,0]>95))
def poly(pts):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[(np.array(pts)*F).astype(np.int32)],1); return m>0
samb=poly([(150,430),(200,370),(290,345),(410,342),(470,375),(505,420),(500,455),(470,480),(450,520),(440,560),(430,590),(330,690),(270,700),(190,680),(140,630),(128,560),(135,480)])
rng=np.random.default_rng(3)
# ragged right edge, no straight photo border
yy=np.arange(H); cutx=(1015+12*np.sin(yy/90)+8*np.sin(yy/37))*F
fg&=np.arange(W)[None]<cutx[:,None]
fg&=~poly([(896,935),(925,960),(1060,1130),(1060,1230),(985,1185),(925,1105),(900,1040)])
ct=poly([(0,680),(120,665),(200,680),(330,735),(400,770),(418,830),(405,960),(330,1030),(330,1060),(250,1200),(0,1100)])
fg&=~((a>-2)&(b<20)&(lab[...,0]>88)&~ct)
fg&=~((a>3)&(b<19)&(lab[...,0]>62)&~ct&~samb)
fg|=cv2.erode(ct.astype(np.uint8),np.ones((3,3)))>0&(poly([(20,700),(180,690),(320,750),(395,790),(400,940),(300,1020),(240,1170),(20,1070)]).astype(np.uint8)) if False else cv2.morphologyEx((fg&ct).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(101,101)))>0
fg&=np.arange(W)[None]>((9+5*np.sin(yy/70)+3*np.sin(yy/31)+np.clip(np.abs(yy/F-870)/14-9,0,60))*F*ct.any())[:,None]
fg|=samb&(lab[...,0]<140)|samb
fg|=cv2.erode(poly([(500,600),(620,580),(760,600),(820,660),(835,760),(880,860),(870,960),(885,1000),(880,1140),(800,1110),(720,1060),(690,1010),(600,970),(570,900),(480,850),(430,790),(450,690)]).astype(np.uint8),np.ones((25,25)))>0
fg=cv2.morphologyEx(fg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((11,11))); fg=big(fg,12000)
al=soft(fg,3,2)
save("ayam",k,al)
cab=poly([(0,690),(110,672),(165,672),(215,722),(290,735),(330,745),(400,770),(418,830),(405,960),(330,1030),(330,1060),(250,1200),(0,1100)])
save("kol",k,soft(fg&cab,3,2))
save("ayam_saja",k,soft(big(fg&~cab&~poly([(100,320),(480,320),(520,400),(505,440),(440,500),(440,560),(400,590),(330,520),(305,520),(303,560),(330,640),(345,700),(300,720),(100,720)]),20000),3,2))
save("kemangi",k,soft(fg&poly([(395,1010),(520,1040),(640,1035),(700,1070),(735,1100),(800,1110),(880,1165),(905,1090),(975,1190),(900,1235),(800,1225),(700,1230),(690,1270),(640,1230),(515,1312),(505,1230),(400,1220),(380,1080)]),3,2))
save("daunatas",k,soft(fg&poly([(500,470),(590,400),(670,325),(850,435),(810,440),(815,500),(780,530),(690,480),(640,450),(590,470),(560,510)]),3,2))
# red sambal alone: cover the bone with sambal from the left
s=k.copy(); src=k[int(395*F):int(650*F),int(150*F):int(300*F)]
hole=(poly([(296,505),(345,505),(385,570),(440,590),(440,700),(330,710),(320,640)])).astype(np.uint8)
full=samb|(poly([(290,500),(450,500),(440,590),(400,650),(330,692),(280,690)]))
patch=np.zeros_like(k); dx,dy=int(150*F),int(45*F)
M=np.float32([[1,0,dx],[0,1,dy]]); patch=cv2.warpAffine(k,M,(W,H))
hs=cv2.GaussianBlur(cv2.dilate(hole,np.ones((25,25))).astype(np.float32),(0,0),9)[...,None]
s=(s*(1-hs)+patch*hs).astype(np.uint8)
ls=cv2.cvtColor(s,cv2.COLOR_RGB2LAB).astype(int); pl=((ls[...,0]>135)&(ls[...,1]<146)).astype(np.uint8)
pl=cv2.dilate(cv2.morphologyEx(pl,cv2.MORPH_OPEN,np.ones((9,9))),np.ones((21,21)))>0
right=np.arange(W)[None]>int(395*F)
save("sambal",s,soft(full&~(pl&right),3,2))
n=o("Nasi_Tutug_Oncom.jpg")
G=lambda pts:[((x-1050)*F,y*F) for x,y in pts]
t=np.array(Image.open("cut/timun.png")); print(t.shape)
h=t.copy()  # green sambal alone
m=np.zeros(h.shape[:2],np.uint8); cv2.fillPoly(m,[np.array([(690,560),(800,360),(900,300),(1130,290),(1260,360),(1330,470),(1420,600),(1560,700),(1640,800),(1760,950),(1760,1250),(1500,1500),(1000,1585),(640,1500),(640,900)],np.int32)],1)
lt=cv2.cvtColor(h[...,:3],cv2.COLOR_RGB2LAB).astype(int)
pale=(lt[...,0]>150)&(lt[...,1]<118); pale=cv2.morphologyEx(pale.astype(np.uint8),cv2.MORPH_OPEN,np.ones((25,25)))
h2=(m>0)&(h[...,3]>128)&(pale==0); h2=cv2.morphologyEx(big(h2,20000).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((25,25)))
save("sambalhijau",h[...,:3],soft(h2,3,2))
m=np.zeros(h.shape[:2],np.uint8); cv2.fillPoly(m,[np.array([(0,300),(150,100),(500,40),(900,60),(1230,90),(1250,260),(1100,300),(960,310),(880,420),(860,560),(800,860),(400,930),(100,780)],np.int32)],1)
save("timun1",h[...,:3],soft((m>0)&(h[...,3]>128),3,2))

from PIL import Image
def ell(name,keep):
    q=np.array(Image.open(f"cut/{name}.png")); y,x=np.mgrid[0:q.shape[0],0:q.shape[1]].astype(np.float32)
    q[...,3]=(q[...,3]*np.clip(keep(x,y),0,1)).astype(np.uint8); Image.fromarray(q).save(f"cut/{name}.png")
def e(x,y,cx,cy,A,B,t):
    t=np.deg2rad(t); u=(x-cx)*np.cos(t)+(y-cy)*np.sin(t); v=-(x-cx)*np.sin(t)+(y-cy)*np.cos(t); return (1-np.hypot(u/A,v/B))*min(A,B)/3
ell("timun",lambda x,y:np.where(x<1700,1,e(x,y,1690,500,560,400,38)))
wob=lambda y:14*np.sin(y/23)+9*np.sin(y/9.)
ell("tempe",lambda x,y:np.where(x>150,1,e(x,y,170+wob(y)*0,497,150,195,0)*1.0+wob(y)/9))
ell("timun1",lambda x,y:e(x,y,445,430,440,385,-4))
