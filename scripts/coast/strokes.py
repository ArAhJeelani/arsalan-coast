# Pastel brushstrokes that sit behind key words, a seamless water tile, and the painted Reality Labs mark.
import sys,numpy as np,cv2
from PIL import Image
from scipy import ndimage as ndi
S,OUT=sys.argv[1:3]; im=cv2.imread(S+'/bake/coast.png').astype(np.float32); g=cv2.cvtColor(im[20:470,560:1240].astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); g-=cv2.GaussianBlur(g,(0,0),22)
for n,(name,rgb) in enumerate(dict(ochre=(233,204,134),blue=(168,194,209),sage=(180,199,170),clay=(228,172,146)).items()):
    rng=np.random.default_rng(20+n); h,w=110,560; Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    r=ndi.gaussian_filter1d(rng.normal(size=h),2.5); r/=np.abs(r).max(); r=r[:,None]; b=ndi.gaussian_filter(rng.normal(size=(h,w)),(1,45)); b/=b.std()
    ph=rng.uniform(0,6,4); top=9+4*np.sin(X/120+ph[0])+2*np.sin(X/37+ph[1]); bot=h-9+4*np.sin(X/140+ph[2])+2*np.sin(X/31+ph[3])
    a=np.clip((X-12-9*r)/6,0,1)*np.clip((w-14+11*r-X)/8+b*.25,0,1)*np.clip((Y-top)/4+b*.2,0,1)*np.clip((bot-Y)/4+b*.2,0,1)
    t=g[40+n*60:40+n*60+h,30+n*20:30+n*20+w]; Image.fromarray(np.dstack([np.clip(np.array(rgb)[None,None]*(1+t/300+b*.018)[...,None],0,255),a*240]).astype(np.uint8)).save(f'{OUT}/marks/stroke-{name}.webp',quality=84,method=6)
q=np.asarray(Image.open(S+'/sr/water2.png')).astype(np.float32); m=160; k=np.linspace(0,1,m)[None,:,None]; k=k*k*(3-2*k); q[:,:m]=q[:,:m]*k+q[:,-m:]*(1-k); q=q[:,:-m]; print('water',q.shape); Image.fromarray(q.astype(np.uint8)).save(OUT+'/coast/water.webp',quality=82,method=6)
l=Image.open(S+'/old/dist/assets/reality-labs-logo-painted.png').convert('RGBA'); l=l.crop(l.getchannel('A').point(lambda v:255*(v>40)).getbbox()); l.thumbnail((160,160)); l.save(OUT+'/marks/reality-labs.webp',quality=88)
