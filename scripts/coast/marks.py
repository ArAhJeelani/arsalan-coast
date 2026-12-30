import sys,numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
S,OUT=sys.argv[1:3]; im=cv2.imread(S+'/coast.png').astype(np.float32); rng=np.random.default_rng(7)
# relief from the painting's own sky, used as brush texture
def relief(w,h,z=1.7,gain=1.):
    c=im[20:470,560:1240]; c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); l=cv2.cvtColor(c.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
    l=l-cv2.GaussianBlur(l,(0,0),22); l=np.pad(l,((0,max(0,h-l.shape[0])),(0,max(0,w-l.shape[1]))),'reflect')[:h,:w]; return 1+cv2.GaussianBlur(l,(0,0),1)/120*gain
def rough(a,amp):
    h,w=a.shape; n=[ndi.gaussian_filter(rng.normal(size=(h,w)),7)*amp*18 for _ in(0,1)]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); return cv2.remap(a,(X+n[0]).astype(np.float32),(Y+n[1]).astype(np.float32),cv2.INTER_LINEAR)
def paint(name,a,rgb,size=360):
    ys,xs=np.where(a>.5); p=14; a=np.pad(a,60); a=a[ys.min()+60-p:ys.max()+60+p,xs.min()+60-p:xs.max()+60+p]; a=np.clip(rough(a,.8),0,1); h,w=a.shape
    e=cv2.GaussianBlur(a,(0,0),5); gy,gx=np.gradient(e); r=relief(w,h)-np.clip((gx+gy)*1.6,-.16,.16)
    q=Image.fromarray(np.dstack([np.clip(np.array(rgb)[None,None]*r[...,None],0,255),a*255]).astype(np.uint8)); q.thumbnail((size*2,size),Image.LANCZOS); q.save(f'{OUT}/marks/{name}.webp',quality=88,method=6); return q
def draw(f): i=Image.new('L',(2048,2048)); f(ImageDraw.Draw(i)); return np.asarray(i.resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255
def lens(d):
    d.line((1330,1330,1770,1770),fill=255,width=250); [d.ellipse((x-125,x-125,x+125,x+125),fill=255) for x in(1770,)]
    d.ellipse((180,180,1580,1580),fill=255); d.ellipse((345,345,1415,1415),fill=0)
    for x,y,w in((560,560,430),(720,810,470),(890,1060,330)): d.rounded_rectangle((x,y,x+w,y+140),70,fill=255)
def bump(d):
    d.pieslice((200,420,1848,2068),180,360,fill=255); d.rectangle((0,1190,2048,2048),fill=0); d.rounded_rectangle((60,1290,1988,1450),80,fill=255)
    for x,y in((640,980),(944,800),(1248,620)): d.rounded_rectangle((x,y,x+160,1190+100),80,fill=0); d.rectangle((x,1190,x+160,1289),fill=0)
def glove(d):
    d.rounded_rectangle((560,1420,1330,1720),90,fill=255)                                   # cuff
    d.polygon([(600,1350),(1300,1350),(1420,1130),(560,1130)],fill=255)
    d.rounded_rectangle((520,330,1500,1230),380,fill=255)                                   # fist
    d.line((760,900,1010,900),fill=0,width=0)
    d.arc((300,700,960,1300),150,360,fill=0,width=54); d.ellipse((330,640,800,1220),fill=255); d.arc((300,610,830,1250),-75,75,fill=0,width=46) # thumb
marks=[paint('networklens',draw(lens),(53,93,120)),paint('speedbump',draw(bump),(37,86,68)),paint('boxing',draw(glove),(158,66,38))]
j=cv2.imread(S+'/ijabah.png').astype(np.float32); l=j[...,2]*.6+j[...,1]*.4-j[...,0]*.35; a=np.clip((l-62)/70,0,1); L,n=ndi.label(a>.3); sz=ndi.sum(a>.3,L,range(1,n+1)); a*=ndi.binary_dilation(np.isin(L,[i+1 for i,s in enumerate(sz) if s>250]),iterations=3)
def fine(name,a,rgb):
    ys,xs=np.where(a>.4); a=a[ys.min()-8:ys.max()+8,xs.min()-8:xs.max()+8]; h,w=a.shape; q=Image.fromarray(np.dstack([np.clip(np.array(rgb)[None,None]*relief(w,h)[...,None],0,255),a*255]).astype(np.uint8)); q.thumbnail((560,360),Image.LANCZOS); q.save(f'{OUT}/marks/{name}.webp',quality=90,method=6); return q
marks.append(fine('dua',a,(180,135,53)))
# one real brushstroke for the Waterloo line
h,w=170,1100; Y,X=np.mgrid[0:h,0:w].astype(np.float32); r=ndi.gaussian_filter1d(rng.normal(size=h),2.2); r=r/np.abs(r).max(); r2=ndi.gaussian_filter1d(rng.normal(size=h),5); r2/=np.abs(r2).max()
top=20+7*np.sin(X/210)+4*np.sin(X/67); bot=h-20+8*np.sin(X/260+1)+3*np.sin(X/48)
bristle=ndi.gaussian_filter(rng.normal(size=(h,w)),(1.1,60)); bristle/=bristle.std()
start=34+26*r[:,None]; end=w-90+62*r2[:,None]+22*r[:,None]
a=np.clip((X-start)/14,0,1)*np.clip((end-X)/60+bristle*.3,0,1)*np.clip((Y-top)/7+bristle*.3,0,1)*np.clip((bot-Y)/7+bristle*.3,0,1)
dry=np.clip((X/w-.55)/.45,0,1); a*=np.clip(1.25-dry*(.55+.55*bristle),0,1); body=relief(w,h,1.5,.5)+bristle*.03
q=Image.fromarray(np.dstack([np.clip(np.array((232,205,140))[None,None]*body[...,None],0,255),np.clip(a,0,1)*235]).astype(np.uint8)); q.save(f'{OUT}/marks/stroke.webp',quality=86,method=6); marks.append(q)
# open water with the painted reflections taken out, for the closer stops
b=cv2.cvtColor(np.asarray(Image.open(f'{OUT}/coast/base.webp').convert('RGB')),cv2.COLOR_RGB2BGR).astype(np.float32)[743:941,868:1660]
lo=cv2.GaussianBlur(b,(0,0),26,sigmaY=5); row=np.median(b,1,keepdims=True); row=cv2.GaussianBlur(np.repeat(row,8,1),(0,0),4)[:,:1]
warm=np.clip(((b[...,2]-b[...,0])+4)/34,0,1); warm=cv2.GaussianBlur(warm,(0,0),2.2)[...,None]; det=cv2.cvtColor(b.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); det=(det-cv2.GaussianBlur(det,(0,0),14))[...,None]
out=(b-lo*.75+row*.75)*(1-warm)+(row+det*.55)*warm; o=Image.fromarray(cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_BGR2RGB)); print(o.size); o.save(f'{OUT}/coast/water.webp',quality=88,method=6)
s=Image.new('RGB',(1900,820),(243,239,229)); x=0
for q in marks[:4]: s.paste(q,(x,0),q); x+=430
s.paste(marks[4],(0,390),marks[4]); s.paste(o,(0,600)); s.save(S+'/marks-sheet.png')
