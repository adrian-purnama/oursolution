import cv2,numpy as np
from PIL import Image
from plates import noise,mix
def leaf(W,H,sp=26,mid=.5,half=.46,ends=False,seed=0,rot=0,cx=0,k=1.0,bg=True):
    """leaf runs along x; midrib at y=mid*H; half = half width in H. rot in degrees for a close crop."""
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    t=np.deg2rad(rot); X=(xx-W/2)*np.cos(t)+(yy-mid*H)*np.sin(t)+cx; Y=-(xx-W/2)*np.sin(t)+(yy-mid*H)*np.cos(t)
    Y=Y+10*k*np.sin(X/(420*k)+seed)
    s=np.sign(Y); d=np.abs(Y); HW=half*H*(1+.03*np.sin(X/(300*k))+.02*np.sin(X/(110*k)+2))
    u=d/HW
    # veins leave the midrib leaning, then bend toward the tip
    bend=X-(d*.10+(d**2)/(HW*3.6)) + s*7*k
    warp=noise(H,W,420*k,2,seed+1)*26*k
    p=(bend+warp)/(sp*k)
    # spacing varies per rib
    p=p+.35*np.sin(p*.37)+.25*np.sin(p*.83+1)
    f=p-np.floor(p); idx=np.floor(p).astype(int)
    r=np.random.default_rng(seed).random(8192)[idx%8192].astype(np.float32); r2=np.random.default_rng(seed+9).random(8192)[(idx+(s>0)*999)%8192].astype(np.float32)
    ridge=np.exp(-((f-.08)/.055)**2); groove=np.exp(-((f-.24)/.10)**2)
    fine=.5+.5*np.sin(p*2*np.pi*7+3*noise(H,W,90*k,2,seed+2))
    slope=np.sin(f*2*np.pi)*.5
    pleat=np.sin(p*.42+2*noise(H,W,400*k,2,seed+3))    # broad folds
    sheen=np.clip((noise(H,W,340*k,3,seed+4)-.48)*3.2,0,1)*np.clip(.55+.45*pleat,0,1)
    base=mix(np.float32([43,80,28])[None,None],np.float32([88,126,42])[None,None],np.clip(.42+.30*(r-.5)+.24*pleat+.7*(noise(H,W,300*k,4,seed+5)-.5)-.12*(1-u),0,1))
    v=1+.10*slope-.20*groove+.05*(fine-.5)+.10*(r2-.5)
    img=base*v[...,None]
    img=mix(img,np.float32([150,186,96])[None,None],ridge*(.16+.34*r)*np.clip(1.15-u*.5,0,1))
    img=mix(img,np.float32([186,208,160])[None,None],sheen*(.13+.22*fine*(.4+slope*.6)).clip(0,1))
    # dry flecks
    fl=np.clip((noise(H,W,26*k,2,seed+6)-.79)*12,0,1)*(r>.72); img=mix(img,np.float32([128,104,52])[None,None],fl*0)
    # midrib: pale rounded stem
    mw=(15+4*np.sin(X/(700*k)))*k; q=Y/mw
    sh=np.exp(-((Y-mw*1.25)/(9*k))**2)*.42; img*=(1-sh)[...,None]; img*=(1-.22*np.exp(-(d/(mw*2.6))**2))[...,None]
    m=np.clip((1-np.abs(q))*mw/1.4,0,1); st=.62+.38*np.sqrt(np.clip(1-(q+.32)**2,0,1))-.25*np.clip(q,0,1)
    stem=np.float32([172,184,104])[None,None]*(st+.05*(noise(H,W,5,1,3)-.5))[...,None]
    img=mix(img,stem,m)
    # pale thin edge, torn along the ribs
    ed=np.clip((u-.975)/.02,0,1); img=mix(img,np.float32([150,150,70])[None,None],ed*.6)
    tear=(r2>.90).astype(np.float32)*np.clip((u-(.80+.16*r))*40,0,1)*np.clip(1-np.abs(f-.5)*(2.2+2.5*(1-u)*8),0,1)
    a=np.clip((1-u)*HW/1.5,0,1)*(1-np.clip(tear*4,0,1))
    if ends:
        l=(xx-(26+12*np.sin(yy/40)+18*(r-.5)))/2; R=((W-26+10*np.sin(yy/33))-xx)/2; a*=np.clip(l,0,1)*np.clip(R,0,1)
    img+=np.random.default_rng(1).normal(0,2.0,(H,W,1))
    return img.clip(0,255).astype(np.float32),a
if __name__=="__main__":
    i,a=leaf(2400,960,sp=34,k=1.0,seed=4); Image.fromarray(np.dstack([i,a*255]).astype(np.uint8)).save("pl/leaf_long.png")
    i,a=leaf(1800,1300,sp=30,k=2.6,mid=.80,half=2.2,rot=-13,seed=11); Image.fromarray(i.astype(np.uint8)).save("pl/leaf_hero.png")
