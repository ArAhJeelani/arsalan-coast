import sys,numpy as np,cv2,onnxruntime as ort
from PIL import Image
S,A,what=sys.argv[1:4]; o=ort.SessionOptions(); o.intra_op_num_threads=4; s=ort.InferenceSession(S+'/sr/model.onnx',o); n=s.get_inputs()[0].name
def up(im,T=128,P=8):
    h,w=im.shape[:2]; out=np.zeros((h*2,w*2,3),np.float32); st=T-2*P; q=np.pad(im,((P,T),(P,T),(0,0)),'reflect').astype(np.float32)/255
    for y in range(0,h,st):
        for x in range(0,w,st):
            r=s.run(None,{n:q[y:y+T,x:x+T].transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[2*P:2*(T-P),2*P:2*(T-P)]
            hh,ww=min(2*st,2*h-2*y),min(2*st,2*w-2*x); out[2*y:2*y+hh,2*x:2*x+ww]=r[:hh,:ww]
    c=cv2.resize(im,(w*2,h*2),interpolation=cv2.INTER_CUBIC).astype(np.float32); return np.clip(cv2.GaussianBlur(out*255,(0,0),.65)*.75+c*.25,0,255).astype(np.uint8)
if what=='water': Image.fromarray(up(np.asarray(Image.open(A+'/coast/water.webp').convert('RGB')))).save(S+'/sr/water2.png')
else:
    b=np.asarray(Image.open(A+'/coast/boats.webp').convert('RGBA')); big=cv2.resize(b,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    for px,d,half,top in((532,138,156,606),(708,77,60,768),(1152,37,54,676),(1510,18,30,690),(981,14,22,714)):
        x0,x1,y0,y1=px-half,px+half,top,min(941,742+d+14); big[2*y0:2*y1,2*x0:2*x1,:3]=up(b[y0:y1,x0:x1,:3].copy())
    Image.fromarray(big).save(S+'/sr/boats2.png')
