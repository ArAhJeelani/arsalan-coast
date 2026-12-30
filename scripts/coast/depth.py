import sys,numpy as np,cv2,onnxruntime as ort
S=sys.argv[1]
im=cv2.imread(S+'/coast.png'); H,W=im.shape[:2]
s=ort.InferenceSession(S+'/model.onnx'); print(s.get_inputs()[0].shape,s.get_inputs()[0].name)
def run(img,w,h):
    x=cv2.resize(img,(w,h),interpolation=cv2.INTER_CUBIC)[:,:,::-1].astype(np.float32)/255
    x=(x-[.485,.456,.406])/[.229,.224,.225]
    return s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0][0]
# average plain + mirrored, at two scales; blur takes the canvas weave out first
b=cv2.bilateralFilter(im,7,40,5); out=0
for w,h in ((924,518),(1288,728)):
    for f in (0,1):
        d=run(b[:,::-1] if f else b,w,h); d=d[:,::-1] if f else d
        d=cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC); out=out+(d-d.min())/(d.max()-d.min())
out/=4; np.save(S+'/disp.npy',out)
v=(out/out.max()*255).astype(np.uint8)
cv2.imwrite(S+'/disp.png',cv2.applyColorMap(v,cv2.COLORMAP_TURBO))
for y in range(735,941,20): print(y,out[y,1000].round(3),out[y,1300].round(3),out[y,1600].round(3))
