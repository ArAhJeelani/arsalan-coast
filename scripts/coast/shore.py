# Repaints the hills hidden behind the town with strokes from the hills you can see, and paints the basketball.
import sys,numpy as np,cv2
from PIL import Image,ImageDraw
S,OUT=sys.argv[1:3]; rd=lambda p,m:np.asarray(Image.open(p).convert(m)).astype(np.float32)
b=rd(S+'/base-before.webp','RGB'); o=rd(S+'/coast.png','RGB'); rng=np.random.default_rng(5); H,W=b.shape[:2]
hid=np.maximum(rd(OUT+'/coast/land.webp','RGBA')[...,3],rd(OUT+'/coast/boats.webp','RGBA')[...,3])/255; hid=cv2.GaussianBlur(cv2.dilate(hid,np.ones((9,9))),(0,0),3)
s=cv2.GaussianBlur(b,(0,0),5); blue=(s[...,2]-s[...,0]>-4)&(np.arange(H)[:,None]>560)
ridge=np.array([np.argmax(blue[:,x]) if blue[:,x].any() else 742 for x in range(W)]).astype(np.float32); ridge=cv2.GaussianBlur(cv2.medianBlur(ridge[None],5),(0,0),6)[0]
Y=np.arange(H,dtype=np.float32)[:,None]
det=o-cv2.GaussianBlur(o,(0,0),16); acc=np.zeros_like(b); wt=np.full((H,W,1),1e-4,np.float32); hw,hh=46,20
yy,xx=np.mgrid[-hh:hh,-hw:hw]; k=np.clip(1.25-np.hypot(yy/hh,xx/hw)*1.25,0,1)[...,None]**.5
for _ in range(2600):
    y=int(rng.integers(600,742)); x=int(rng.integers(hw,900)); sx=int(rng.integers(860+hw,1090-hw)); lo=622 if sx<1000 else 600; sy=int(rng.integers(lo+hh,712-hh))
    p=det[sy-hh:sy+hh,sx-hw:sx+hw]; w=k*float(rng.uniform(.2,1))**5
    acc[y-hh:y+hh,x-hw:x+hw]+=p*w; wt[y-hh:y+hh,x-hw:x+hw]+=w
d=acc/wt; d*=(det[630:700,870:1040].std()/max(d[640:735,60:840].std(),1))
real=np.median(o[640:706,870:1010],axis=(0,1)); top=np.median(o[600:640,980:1100],axis=(0,1)); t=np.clip((Y-ridge[None])/np.maximum(742-ridge[None],1),0,1)[...,None]
blot=cv2.GaussianBlur(rng.normal(size=(H,W)).astype(np.float32),(0,0),30,sigmaY=11); blot/=blot.std()
paint=top*(1-t)+real*t+blot[...,None]*5+d
haze=np.exp(-((Y-738)/5.)**2)[...,None]*.35; paint=paint*(1-haze)+np.array([196,186,170])*haze
m=(np.clip((Y-ridge[None]-5)/10,0,1)*np.clip((744-Y)/2,0,1)*hid*np.clip((900-np.arange(W))/40,0,1))[...,None]
out=np.clip(b*(1-m)+paint*m,0,255).astype(np.uint8); Image.fromarray(out).save(OUT+'/coast/base.webp',quality=90,method=6); Image.fromarray(out[540:800]).save(S+'/shore.png')
n=640; im=Image.new('L',(n,n)); dr=ImageDraw.Draw(im); dr.ellipse((20,20,620,620),fill=255); w=26
dr.line((320,0,320,n),fill=0,width=w); dr.line((0,320,n,320),fill=0,width=w)
for cx in(-150,790): dr.ellipse((cx-300,20,cx+300,620),outline=0,width=w)
a=np.asarray(im).astype(np.float32)/255; g=cv2.cvtColor(o[20:420,560:960].astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32); g=cv2.resize(g-cv2.GaussianBlur(g,(0,0),22),(n,n),interpolation=cv2.INTER_CUBIC)
q=Image.fromarray(np.dstack([np.clip(np.array([184,84,36])[None,None]*(1+g[...,None]/130),0,255),a*255]).astype(np.uint8)); q.thumbnail((160,160),Image.LANCZOS); q.save(OUT+'/marks/basketball.webp',quality=90)
