import sys,numpy as np,cv2
from scipy import ndimage as ndi
S=sys.argv[1]; im=cv2.imread(S+'/coast.png'); H,W=im.shape[:2]; d=np.load(S+'/disp.npy')
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
water=np.poly1d(np.polyfit(np.arange(800,935),np.median(d[800:935,900:1660],1),2))(Y)
def cut(box,fg,bg,it=6):
    x0,y0,x1,y1=box; m=np.full((y1-y0,x1-x0),cv2.GC_PR_BGD,np.uint8); m[fg[y0:y1,x0:x1]]=cv2.GC_FGD; m[bg[y0:y1,x0:x1]]=cv2.GC_BGD
    pr=(~fg&~bg)[y0:y1,x0:x1]; cv2.grabCut(im[y0:y1,x0:x1],m,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK)
    o=np.zeros((H,W),bool); o[y0:y1,x0:x1]=(m==1)|(m==3); return o
er=lambda m,n:ndi.binary_erosion(m,iterations=n); di=lambda m,n:ndi.binary_dilation(m,iterations=n)
# boats: polygons drawn from the painting, tightened by colour
polys={
 'front':[(436,826),(458,816),(470,832),(515,832),(530,815),(584,812),(584,615),(596,612),(612,690),(640,770),(662,812),(680,824),(664,884),(610,893),(458,894),(446,850)],
 'moored':[(650,786),(690,784),(705,776),(748,782),(766,788),(758,816),(700,822),(664,818)],
 'mid':[(1102,762),(1120,756),(1124,745),(1146,684),(1156,682),(1178,700),(1200,752),(1203,762),(1196,779),(1112,780)],
 'right':[(1484,752),(1500,744),(1507,695),(1514,695),(1524,740),(1536,752),(1530,761),(1490,762)],
 'far':[(964,752),(972,745),(977,720),(983,720),(990,745),(998,752),(994,758),(968,758)]}
land0=(d>water+.02)&(Y>735)|(Y<=742)&(d>.105)
masks={}
for k,p in polys.items():
    f=np.zeros((H,W),np.uint8); cv2.fillPoly(f,[np.array(p)],1); f=f>0
    n=3 if k in('front','mid') else 1
    masks[k]=f if k in('far','right') else cut((max(0,min(q[0] for q in p)-24),min(q[1] for q in p)-24,max(q[0] for q in p)+24,min(H,max(q[1] for q in p)+24)),er(f,n+3),~di(f,3))&di(f,3)|er(f,n+3)
    masks[k]=ndi.binary_opening(masks[k],iterations=1)|er(f,3)
# mast and rope are thinner than the colour model can hold
line=np.zeros((H,W),np.uint8); cv2.line(line,(590,620),(590,815),1,5)
cv2.polylines(line,[np.array([(381,877),(405,868),(425,856),(440,838)])],False,1,3)
masks['front']|=line>0
boats=np.zeros((H,W),bool)
for m in masks.values(): boats|=m
# land
sure=er(land0&~di(boats,2),5); no=er(~land0&~boats,6)
land=np.zeros((H,W),bool); unk=~sure&~no
lab=np.full((H,W),cv2.GC_PR_BGD,np.uint8); lab[sure]=1; lab[no]=0; lab[(unk)&land0]=3
cv2.grabCut(im,lab,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
land=((lab==1)|(lab==3))|sure
land=ndi.binary_opening(land,iterations=1); L,n=ndi.label(land); sz=ndi.sum(land,L,range(1,n+1)); land=np.isin(L,[i+1 for i,s in enumerate(sz) if s>2500]); land=ndi.binary_fill_holes(land)
np.savez(S+'/masks.npz',land=land,**masks)
o=im.copy(); o[land]=o[land]*.5+np.array([0,140,0])*.5; o[boats]=o[boats]*.4+np.array([0,0,255])*.6; cv2.imwrite(S+'/masks.png',o)
cv2.imwrite(S+'/z1.png',cv2.resize(o[590:941,300:800],None,fx=2.4,fy=2.4)); cv2.imwrite(S+'/z2.png',cv2.resize(o[480:800,940:1672],None,fx=2,fy=2))
