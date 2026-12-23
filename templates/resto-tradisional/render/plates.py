import cv2,numpy as np
from PIL import Image
rng=np.random.default_rng(7)
def noise(h,w,cell,oct=4,seed=0):
    r=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); amp=1;tot=0
    for i in range(oct):
        c=max(cell/2**i,1.2); g=r.random((int(h/c)+3,int(w/c)+3)).astype(np.float32)
        o+=amp*cv2.resize(g,(int(g.shape[1]*c),int(g.shape[0]*c)),interpolation=cv2.INTER_CUBIC)[:h,:w]; tot+=amp; amp*=.55
    return o/tot
def mix(a,b,t): return a+(b-a)*t[...,None]
def plate(N=1500,seed=1):
    y,x=np.mgrid[0:N,0:N].astype(np.float32); c=N/2; R=N/2-6
    dx,dy=(x-c)/R,(y-c)/R; th=np.arctan2(dy,dx)
    r=np.hypot(dx,dy)*(1+.006*np.sin(3*th+seed)+.004*np.sin(5*th+2*seed))
    # height: flat floor, wall, thick rounded lip
    h=np.where(r<.66,0,0.20*np.clip((r-.66)/.24,0,1)**1.7)
    lip=np.clip(1-((r-.945)/.055)**2,0,None)**.5*.055; h=np.where(r>.89,.20+lip,h)
    h+=.0035*noise(N,N,60,4,seed)+.0016*noise(N,N,9,2,seed+1)+.0025*np.sin(r*150+3*noise(N,N,200,2,seed+2))*(r<.9)*.25
    h=cv2.GaussianBlur(h.astype(np.float32),(0,0),1.6)
    gy,gx=np.gradient(h*R); n=np.dstack([-gx,-gy,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-.5,-.62,.72]);L/=np.linalg.norm(L); H_=L+np.array([0,0,1]);H_/=np.linalg.norm(H_)
    d=np.clip(n@L,0,1); sp=np.clip(n@H_,0,1)**26
    m=noise(N,N,120,5,seed+3); sp2=noise(N,N,14,3,seed+4)
    base=mix(np.float32([46,31,28])[None,None],np.float32([84,52,42])[None,None],np.clip((m-.42)*4,0,1)*.6)
    sc=np.clip((sp2-.60)*9,0,1)*np.clip((m-.38)*4,0,1)*np.clip((r-.45)*3,.12,1); base=mix(base,np.float32([138,80,60])[None,None],sc*.38)
    wear=np.clip(1-np.abs(r-.945)/.03,0,1)*np.clip((noise(N,N,70,4,seed+5)-.42)*5,0,1); base=mix(base,np.float32([128,82,66])[None,None],wear*.5)
    ao=1-.45*np.exp(-((r-.74)/.10)**2)*np.clip(.6-.5*(dx*L[0]+dy*L[1])*-1,0.25,1)
    img=base*(0.35+1.15*d)[...,None]*ao[...,None]+np.float32([255,236,220])*(sp*.16*(.6+.8*sp2))[...,None]
    img+=rng.normal(0,2.2,(N,N,1))
    a=np.clip((1.0-r)*R/1.6,0,1)
    return np.clip(img,0,255).astype(np.float32),a.astype(np.float32),r
def tone(im,g=1.0,sat=1.0,mul=(1,1,1)):
    f=im[...,:3].astype(np.float32)/255; f=f**g*np.float32(mul); l=f.mean(2,keepdims=True); f=np.clip(l+(f-l)*sat,0,1)
    return np.dstack([f*255,im[...,3:].astype(np.float32)])
def put(P,name,size,cx,cy,rot=0,flip=False,sh=.55,tn=None,rag=0,clipr=.9,off=10):
    img,a,r=P; N=img.shape[0]
    q=Image.open(f"cut/{name}.png")
    if flip: q=q.transpose(Image.FLIP_LEFT_RIGHT)
    s=size*N/max(q.size); q=np.array(q).astype(np.float32); q[...,:3]*=q[...,3:]/255
    M=cv2.getRotationMatrix2D((q.shape[1]/2,q.shape[0]/2),rot,s); M[:,2]+=[cx*N-q.shape[1]/2,cy*N-q.shape[0]/2]
    if s<.7:
        k=(.45/s); q=cv2.GaussianBlur(q,(0,0),k)
    w=cv2.warpAffine(q,M,(N,N),flags=cv2.INTER_LINEAR if s<1 else cv2.INTER_CUBIC)
    if rag:
        nx,ny=(noise(N,N,45,3,11)-.5)*rag,(noise(N,N,45,3,12)-.5)*rag; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); w=cv2.remap(w,xx+nx,yy+ny,cv2.INTER_LINEAR)
    al=np.clip(w[...,3]/255,0,1)*np.clip((clipr-r)*N/6,0,1); col=np.where(w[...,3:]>1,w[...,:3]/np.maximum(w[...,3:]/255,1e-3),0)
    if tn: col=tone(np.dstack([col.clip(0,255),w[...,3]]),*tn)[...,:3]
    k=N/1500
    s1=cv2.GaussianBlur(np.roll(al,(int(off*k),int(off*.8*k)),(0,1)),(0,0),16*k); s2=cv2.GaussianBlur(np.roll(al,(int(4*k),int(3*k)),(0,1)),(0,0),4*k)
    img*=(1-np.maximum(s1*sh,s2*sh*.9))[...,None]
    img[:]=img*(1-al[...,None])+col*al[...,None]; return P
def out(P,f,size,q=86):
    img,a,_=P; im=Image.fromarray(np.dstack([img.clip(0,255),a*255]).astype(np.uint8)).resize((size,size),Image.LANCZOS); im.save(f"pl/{f}.webp",quality=q,method=6); im.save(f"pl/{f}.png")
import os; os.makedirs("pl",exist_ok=True)
def ayam(N): 
    P=plate(N,1); return put(P,"ayam",.80,.50,.49,-4,tn=(.92,1.08),clipr=.90)
def nasi(N):
    P=plate(N,2); put(P,"kemangi",.44,.27,.68,-48,clipr=.88); return put(P,"nasi",.66,.51,.48,8,off=22,tn=(.95,1.05))
def tahu(N):
    P=plate(N,3); T=(.9,1.12,(1,.97,.9))
    put(P,"tempe",.5,.40,.26,-6,tn=T);put(P,"tempe",.5,.60,.37,172,tn=T);put(P,"tempe",.5,.36,.41,8,tn=T)
    put(P,"tahu",.36,.66,.62,0,off=18,tn=T);put(P,"tahu",.36,.34,.62,70,True,off=18,tn=T);return put(P,"tahu",.34,.51,.75,-125,off=18,tn=T)
def terong(N):
    P=plate(N,4); return put(P,"terong",.80,.50,.50,0,tn=(.98,.98,(.97,1,.9)),clipr=.92)
def lalap(N):
    P=plate(N,5); put(P,"daunatas",.46,.60,.22,10,tn=(.9,1.1)); put(P,"kemangi",.60,.56,.76,0,tn=(.9,1.1))
    for x,y,r in((.70,.36,14),(.72,.52,0),(.68,.67,-14)): put(P,"timun1",.36,x,y,r,True,off=14)
    put(P,"kol",.56,.38,.46,8,off=18); return P
def sambal(N):
    P=plate(N,6); put(P,"sambal",.60,.53,.51,215,tn=(.72,1.35,(1.18,.92,.85)),rag=26,off=8); return put(P,"sambal",.62,.50,.50,20,tn=(.72,1.35,(1.18,.92,.85)),rag=26,off=8)
def hijau(N):
    P=plate(N,8); return put(P,"timun",.80,.47,.52,0,tn=(.88,1.12),off=14)
if __name__=="__main__":
    import sys
    A=dict(ayam=ayam,nasi=nasi,tahu=tahu,terong=terong,lalap=lalap,sambal=sambal,hijau=hijau)
    names=sys.argv[1:] or A
    for n in names: out(A[n](1500),n,900)
    W=480; im=Image.new("RGB",(4*W,2*W),(62,112,48))
    for i,n in enumerate(A):
        p=Image.open(f"pl/{n}.png").resize((W-20,W-20)); im.paste(p,((i%4)*W+10,(i//4)*W+10),p)
    im.save("pl.jpg")
