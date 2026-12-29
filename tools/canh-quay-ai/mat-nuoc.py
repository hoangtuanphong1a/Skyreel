"""Cho mặt nước gợn sóng và mây trôi trên một ảnh tĩnh (không dùng AI, chạy vài chục giây).
python3 mat-nuoc.py <ảnh 1280x704> <thư mục ra> <số khung> <ho|hoang>. Đa giác mặt nước và chân trời đo tay cho từng ảnh."""
import sys,os,cv2,numpy as np
CANH={'ho':(345,[[(0,476),(240,438),(480,406),(700,389),(790,372),(880,352),(845,392),(480,540),(100,697),(0,704)],[(120,704),(835,402),(925,395),(930,425),(836,520),(700,704)]],[(0,0),(650,0),(760,105),(935,242),(1190,205),(1190,300),(1000,330),(0,335)],26),
'hoang':(540,[[(60,582),(240,574),(870,580),(860,598),(620,612),(250,618),(120,632),(60,612)]],[(0,0),(870,0),(866,470),(700,470),(560,425),(90,330),(0,335)],46)}
CHAN_TROI,NUOC,TROI,TROI_DI=CANH[sys.argv[4]]
A=cv2.imread(sys.argv[1]);H,W=A.shape[:2];S=1.5;w,h=1920,1056;B=cv2.resize(A,(w,h),interpolation=cv2.INTER_LANCZOS4)
def mat(ps,mo):
    m=np.zeros((h,w),np.uint8)
    for p in ps: cv2.fillPoly(m,[np.int32(np.float32(p)*S)],255)
    return cv2.GaussianBlur(m,(0,0),mo).astype(np.float32)/255
b,g,r=[c.astype(np.int16) for c in cv2.split(B)]
cay=((g>b+6)&(g>r-4)&(g<120)).astype(np.uint8)*255;cay=cv2.GaussianBlur(cv2.dilate(cay,np.ones((9,9),np.uint8)),(0,0),4).astype(np.float32)/255
n=mat(NUOC,5)*(1-cay);ho=mat(NUOC[1:],5)*(1-cay) if len(NUOC)>1 else n;tr=mat([TROI],26)
y,x=np.mgrid[0:h,0:w].astype(np.float32);d=np.maximum(y/S-CHAN_TROI,9)/359;Z=1/d;X=(x/S-640)/640*Z
rng=np.random.default_rng(4);K=[(rng.uniform(-5,5),rng.uniform(4,13),rng.uniform(1.4,3.2),rng.uniform(0,6.3)) for _ in range(9)]
os.makedirs(sys.argv[2],exist_ok=True);N=int(sys.argv[3])
for i in range(N):
    t=i/30;s=sum(np.sin(kx*X+kz*Z*1.6+v*t+p) for kx,kz,v,p in K)/3;c=sum(np.cos(kz*X*.8+kx*Z+v*t*.8+p) for kx,kz,v,p in K)/3
    a=n*d*(5+4*ho);dx=c*a*.7+tr*(i/N-.5)*TROI_DI;dy=s*a
    o=cv2.remap(B,x+dx,y+dy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    o=np.clip(o*(1+n*s*.05)[...,None],0,255).astype(np.uint8);cv2.imwrite(f'{sys.argv[2]}/{i:04d}.jpg',o,[1,94])
