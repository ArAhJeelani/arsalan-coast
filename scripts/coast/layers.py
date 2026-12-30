import sys,numpy as np,cv2
from scipy import ndimage as ndi
from PIL import Image
S,OUT=sys.argv[1:3]; im=cv2.imread(S+'/coast.png').astype(np.float32); H,W=im.shape[:2]; d=np.load(S+'/disp.npy'); M=dict(np.load(S+'/masks.npz'))
Y,X=np.mgrid[0:H,0:W].astype(np.float32); HY=742.
di=lambda m,n:ndi.binary_dilation(m,iterations=n)
def poly(p): f=np.zeros((H,W),np.uint8); cv2.fillPoly(f,[np.array(p)],1); return f>0
water=poly([(300,795),(410,783),(508,768),(587,765),(721,760),(767,754),(845,751),(1080,745),(1300,746),(1672,745),(1672,941),(381,941),(381,877),(340,850),(331,844),(319,832),(308,822)])
names=['front','moored','mid','right','far']; boats=np.logical_or.reduce([M[k] for k in names]); near=di(boats,3)
land=M['land']&~water
def blend(a,b,m,L=5):  # Laplacian pyramid, so patched strokes keep their texture without a visible seam
    m=np.repeat(m.astype(np.float32)[...,None],3,2); P=64; a,b,m=[np.pad(q,((P,P),(P,P),(0,0)),'reflect') for q in(a,b,m)]
    ga,gb,gm=[a],[b],[m]
    for _ in range(L): ga.append(cv2.pyrDown(ga[-1])); gb.append(cv2.pyrDown(gb[-1])); gm.append(cv2.pyrDown(gm[-1]))
    o=ga[L]*(1-gm[L])+gb[L]*gm[L]
    for i in range(L-1,-1,-1):
        s=(ga[i].shape[1],ga[i].shape[0]); la=ga[i]-cv2.pyrUp(ga[i+1],dstsize=s); lb=gb[i]-cv2.pyrUp(gb[i+1],dstsize=s); o=cv2.pyrUp(o,dstsize=s)+la*(1-gm[i])+lb*gm[i]
    return np.clip(o[P:-P,P:-P],0,255)
def prefill(a,hole):  # keep the hole's own colours out of the low bands
    idx=ndi.distance_transform_edt(hole,return_distances=False,return_indices=True); return a[idx[0],idx[1]]
def patch(a,hole,src): return blend(prefill(a,hole),src,hole)
sh=lambda a,s:np.roll(a,-s,1) # value at x comes from x+s
# --- base: sky, far hills, open water
b=im.copy(); box=lambda k,n=4:di(M[k],n)
for k,s in(('far',46),('mid',150),('right',-90),('moored',130),('front',330)):
    m=box(k)&(water|(Y<760)&~M['land']); b=patch(b,m,sh(b,s))
hole=di(land,5); left=hole&(X<930); right=hole&(X>=930)
mir=b[:, np.clip((1560-X[0]).astype(int),0,W-1)]            # left bank takes the mirrored right half
def tile(o,z):  # the clean stretch of far hills, folded back and forth along the horizon
    t=np.abs(((X[0]+o)/z)%420-210)+853; return cv2.remap(b.astype(np.float32),np.repeat(t[None],H,0).astype(np.float32),Y,cv2.INTER_CUBIC)
def back(sky,hills): k=np.clip((Y-470)/60,0,1)*np.clip((750-Y)/3,0,1); return sky*(1-k[...,None])+hills*k[...,None]
b0=b.copy(); b=patch(b0,left,back(mir,tile(-10,1.7))); 
b=patch(b,right,back(b[:, np.clip((2020-X[0]).astype(int),0,W-1)],tile(120,1.5)))
# --- land, with what the boats were hiding
def edge(x): c=np.where(land[:,x])[0]; return c[0] if len(c) else 745
L=im.copy(); alpha=land&~boats
for k,s,x0,x1 in(('front',-104,580,686),('mid',104,1098,1208),('right',-72,1480,1540)):
    m=box(k)&~water; y0,y1=edge(x0),edge(x1); line=y0+(y1-y0)*np.clip((X-x0)/(x1-x0),0,1); L=patch(L,m,sh(L,s)); alpha=np.where(m,(Y>line+ndi.gaussian_filter1d(np.random.default_rng(2).normal(0,14,W),3)[None]),alpha)
alpha=alpha&~water
def soft(m,s=.8): return np.clip(ndi.gaussian_filter(m.astype(np.float32),s)*1.5-.35,0,1)
def bleed(c,m): i=ndi.distance_transform_edt(~ndi.binary_erosion(m,iterations=1),return_distances=False,return_indices=True); return np.where(m[...,None],c,c[i[0],i[1]])
# --- depth: pixels below the horizon on the sea plane is the shared unit
rows=np.arange(790,935); a1,b1=np.polyfit(np.median(d[790:935,900:1660],1),rows-HY,1); print('fit',a1,b1)
w=.022; D=a1*w*np.log1p(np.exp((d+b1/a1)/w))+1.2
def fill(dm,m): i=ndi.distance_transform_edt(~ndi.binary_erosion(m,iterations=2),return_distances=False,return_indices=True); return dm[i[0],i[1]]
DL=ndi.gaussian_filter(fill(D,alpha&~near),1.2)
DB=np.zeros_like(D); lab=ndi.distance_transform_edt(~boats,return_distances=False,return_indices=True); base={}
for k in names:
    m=M[k]; ys=np.where(m)[0]; wl=ys.max()-(6 if k=='front' else 2); base[k]=(int(X[m].min()),int(X[m].max()),int(wl))
    md=np.median(D[m]); t=(wl-HY)+np.clip((D-md)*(.55 if k=='front' else .25),-26,16)  # sit on the waterline, keep a rounded hull
    own=m[lab[0],lab[1]]; DB=np.where(own,fill(t,m),DB)
DB=ndi.gaussian_filter(DB,1.5); print(base); print('land range',DL.min(),DL.max(),'boats',DB.min(),DB.max())
# --- lamps for the night
g=np.zeros((H,W),np.float32); lamps=[(40,422,15,30),(106,440,14,28),(171,553,12,18),(243,565,12,22),(291,573,12,22),(108,700,27,48),(172,705,22,45),(120,543,12,16),(478,715,7,12),(521,722,8,18),(542,722,8,18),(562,722,8,18),(478,668,6,10),(523,668,6,9),(545,670,6,9),(563,672,6,9),(300,735,60,14),(395,740,45,12),(677,728,5,7),(700,730,5,7),(735,733,5,7),(820,730,5,6),(1503,527,4,9),(1420,583,4,5),(1480,600,4,5),(1530,592,4,5),(1575,655,4,5),(1600,655,4,5),(1400,725,4,5),(1440,722,4,5),(1625,712,4,5),(1650,705,4,5)]
for x,y,rx,ry in lamps:
    r=np.sqrt(((X-x)/rx)**2+((Y-y)/ry)**2); g=np.maximum(g,np.clip(1.25-r,0,1)**.7*.8); g+=.28*np.exp(-((X-x)**2+(Y-y)**2)/(2*(rx*2.6)**2))
    wy=np.interp(x,[0,300,410,508,587,721,845,1080,1672],[941,795,783,768,765,760,751,745,745]); 
    if x>280: g+=(Y>wy)*.42*np.exp(-((X-x)/(rx*.9+2))**2)*np.exp(-(Y-wy)/(16+ry*3))
lum=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)/255; g=np.clip(g*(.75+.5*lum),0,1)
rgb=lambda a:cv2.cvtColor(np.clip(a,0,255).astype(np.uint8),cv2.COLOR_BGR2RGB)
def save(n,c,a=None,q=84):
    r=rgb(c); Image.fromarray(r if a is None else np.dstack([r,(a*255).astype(np.uint8)])).save(f'{OUT}/{n}.webp',quality=q,method=6,alpha_quality=90)
save('base',b); save('land',bleed(L,alpha),soft(alpha)); 
bm=soft(boats,.7); save('boats',bleed(im,boats),bm)
enc=lambda q:np.sqrt(np.clip(q,0,260)/260)*255
dep=np.dstack([enc(DL),enc(DB),g*255]).round().astype(np.uint8); Image.fromarray(dep).resize((836,470),Image.BILINEAR).save(f'{OUT}/depth.png',optimize=True)
Image.fromarray(rgb(im)).save(f'{OUT}/still.webp',quality=70,method=6)
chk=Image.new('RGB',(1672,1882)); chk.paste(Image.fromarray(rgb(b)),(0,0)); gr=np.full_like(im,(255,0,255)); chk.paste(Image.fromarray(rgb(L*soft(alpha)[...,None]+gr*(1-soft(alpha)[...,None]))),(0,941)); chk.save(S+'/chk.png')
Image.fromarray(dep).save(S+'/dep.png')
