# raw/*.png -> the webp files the site uses. python pack.py plates | stills
import cv2,sys,numpy as np
M='../media/'
def save(im,name,q):cv2.imwrite(M+name+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q])
def nr(im,h):return cv2.fastNlMeansDenoisingColored(im,None,h,h,7,21)
if sys.argv[1]=='plates':
    for k,n in (('d','wide'),('m','tall'),('n','close'),('w','side')):
        a=cv2.imread(f'raw/{k}.png');a=nr(a,3);b=cv2.imread(f'raw/{k}-mask.png');b=np.where(b>250,255,b)
        both=np.vstack([a,b]);cv2.imwrite('raw/dark-plate-%s.webp'%n,both,[cv2.IMWRITE_WEBP_QUALITY,93]);n=='side' or save(both,'dark-plate-'+n,93)
    l=cv2.imread('raw/lamp.png',cv2.IMREAD_UNCHANGED);l=cv2.resize(l,(512,512),interpolation=cv2.INTER_AREA);cv2.imwrite('raw/lamp.webp',l,[cv2.IMWRITE_WEBP_QUALITY,90]);save(l,'dark-lamp',90)
else:
    for k,n,h,q in (('beads','beads',4,86),('suds','suds',4,86),('leather','leather',3,82)):
        save(nr(cv2.imread(f'raw/{k}.png')[60 if k=='leather' else 0:],h),'dark-'+n,q)
    for k in ('wide','tall','close','side'):save(cv2.imread(f'raw/still-{k}.png'),'dark-still-'+k,86)
    for k in ('swirls','haze','spots','scratch'):save(cv2.imread(f'raw/mark-{k}.png'),'dark-mark-'+k,84)
    save(cv2.imread('raw/pack-correct.png'),'dark-pack-correct',84)
    s=cv2.imread('raw/still-wide.png');s=s[90:90+1050,0:2000];s=cv2.resize(s,(1200,630),interpolation=cv2.INTER_AREA);cv2.imwrite(M+'dark-share.jpg',s,[cv2.IMWRITE_JPEG_QUALITY,86])
