import cv2,numpy as np
from PIL import Image,ImageOps
o=lambda n:np.array(ImageOps.exif_transpose(Image.open("raw/"+n)).convert("RGB"))
def save(name,img,a,pad=8):
    a=np.clip(a,0,1); ys,xs=np.where(a>.05); y0,y1,x0,x1=max(ys.min()-pad,0),ys.max()+pad,max(xs.min()-pad,0),xs.max()+pad
    Image.fromarray(np.dstack([img,(a*255).astype(np.uint8)])[y0:y1,x0:x1]).save(f"cut/{name}.png"); print(name,x1-x0,y1-y0)
def soft(m,er=2,bl=1.6):
    m=cv2.erode(m.astype(np.uint8),np.ones((2*er+1,)*2)); return cv2.GaussianBlur(m.astype(np.float32),(0,0),bl)
def big(m,minA):
    n,l,s,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); r=np.zeros_like(m,bool)
    for i in range(1,n):
        if s[i,4]>minA: r|=l==i
    return r
def grab(img,poly,sure=None,sc=.5,it=6,smooth=5):
    s=cv2.resize(img,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA); m=np.zeros(s.shape[:2],np.uint8)
    P=(np.array(poly)*sc).astype(np.int32); cv2.fillPoly(m,[P],3)
    core=cv2.erode((m>0).astype(np.uint8),np.ones((3,3)),iterations=int(45*sc)); m[core>0]=1 if sure else 3
    x,y,w,h=cv2.boundingRect(P); p=60; m[:max(y-p,0)]=0
    cv2.grabCut(s,m,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK)
    r=((m==1)|(m==3)).astype(np.uint8); r=cv2.morphologyEx(r,cv2.MORPH_OPEN,np.ones((smooth,smooth))); r=big(r,800)
    r=cv2.morphologyEx(r.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)))
    return cv2.resize(r.astype(np.float32),(img.shape[1],img.shape[0]),interpolation=cv2.INTER_LINEAR)>.5
if __name__=="__main__":
    F=2.88
    k=o("Ayam_Goreng_Kremes.jpg"); lab=cv2.cvtColor(cv2.GaussianBlur(k,(0,0),2),cv2.COLOR_RGB2LAB).astype(int)
    a,b=lab[...,1]-128,lab[...,2]-128
    print("pink samples",lab[int(1250*F),int(300*F)],lab[int(260*F),int(500*F)],"cab",lab[int(850*F),int(200*F)],"sambal",lab[int(500*F),int(250*F)])
    pink=(a>7)&(b<a*0.55+1)&(lab[...,0]>70)
    plate=np.zeros(k.shape[:2],np.uint8); cv2.fillPoly(plate,[(np.array([(0,330),(120,320),(400,325),(690,325),(860,410),(1050,500),(1050,1210),(960,1230),(690,1270),(515,1310),(380,1235),(200,1200),(0,1100)])*F).astype(np.int32)],1)
    fg=(plate>0)&~pink; fg=cv2.morphologyEx(fg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9))); fg=big(fg,9000)
    save("kremes_all",k,soft(fg,3,2)); np.save("cut/kfg.npy",fg)
    n=o("Nasi_Tutug_Oncom.jpg"); G=lambda pts:[((x-1050)*F,y*F) for x,y in pts]
    save("nasi",n,soft(grab(n,G([(1420,390),(1450,300),(1540,240),(1700,110),(1800,70),(1870,80),(2000,170),(2035,230),(2099,340),(2099,560),(2060,690),(1960,790),(1800,808),(1650,770),(1560,690),(1500,590),(1490,490),(1450,470)]),1),2))
    save("tahu",n,soft(grab(n,G([(1100,715),(1130,680),(1260,560),(1400,465),(1450,460),(1478,520),(1476,640),(1440,745),(1370,775),(1310,785),(1130,740)]),1),3))
    save("tempe",n,soft(grab(n,G([(1050,290),(1150,270),(1400,175),(1480,170),(1492,210),(1470,250),(1300,330),(1130,385),(1050,400)]),1),3))
    save("timun",n,soft(grab(n,G([(1318,960),(1350,880),(1440,825),(1600,815),(1750,830),(1880,795),(2000,830),(2099,900),(2099,1160),(1930,1120),(1945,1250),(1880,1300),(1720,1350),(1600,1320),(1550,1240),(1560,1110),(1450,1110),(1330,1050)])),3))
    e=o("Fried_Eggplant_in_Indonesia_Restaurant.jpg")
    m=np.zeros(e.shape[:2],bool)
    for p in ([(745,200),(790,140),(900,120),(1020,135),(1110,190),(1125,280),(1080,345),(960,350),(850,320),(760,285)],[(575,350),(640,270),(700,250),(790,275),(870,320),(960,390),(965,470),(920,560),(800,540),(680,520),(600,430)],[(940,440),(970,385),(1090,330),(1230,340),(1300,390),(1290,480),(1220,530),(1100,550),(970,520)],[(905,560),(960,505),(1230,525),(1270,600),(1310,650),(1290,740),(1180,785),(1000,710),(920,630)],[(520,590),(600,520),(720,530),(850,535),(930,590),(975,680),(900,770),(810,795),(640,760),(550,700)]):
        m|=grab(e,p,1,1.0,4,3)
    save("terong",e,soft(m,2,1.2))
