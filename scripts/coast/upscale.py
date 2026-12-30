# Doubles one painting layer with Swin2SR, running locally. Usage: upscale.py <model.onnx> <in.webp> <out.webp> <quality>
import sys,numpy as np,cv2,onnxruntime as ort
from PIL import Image
model,src,dst,quality=sys.argv[1:5]; o=ort.SessionOptions(); o.intra_op_num_threads=4; s=ort.InferenceSession(model,o); n=s.get_inputs()[0].name
i=np.asarray(Image.open(src)); im=i[...,:3]; alpha=i[...,3] if i.shape[2]==4 else None; T,P=128,8; st=T-2*P; h,w=im.shape[:2]
c=cv2.resize(im,(w*2,h*2),interpolation=cv2.INTER_CUBIC).astype(np.float32); out=c.copy(); q=np.pad(im,((P,T),(P,T),(0,0)),'reflect').astype(np.float32)/255
for y in range(0,h,st):
    for x in range(0,w,st):
        if alpha is not None and not alpha[y:y+st,x:x+st].any(): continue
        r=s.run(None,{n:q[y:y+T,x:x+T].transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[2*P:2*(T-P),2*P:2*(T-P)]*255
        hh,ww=min(2*st,2*h-2*y),min(2*st,2*w-2*x); out[2*y:2*y+hh,2*x:2*x+ww]=r[:hh,:ww]
out=np.clip(cv2.GaussianBlur(out,(0,0),.65)*.75+c*.25,0,255).astype(np.uint8)
if alpha is not None: out=np.dstack([out,cv2.resize(alpha,(w*2,h*2),interpolation=cv2.INTER_CUBIC)])
Image.fromarray(out).save(dst,quality=int(quality),method=6); print(dst,out.shape)
