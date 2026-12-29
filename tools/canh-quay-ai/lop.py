"""Tách lớp cho phim dựng toà từ ảnh trên cao: nen.jpg (đất trống), betong.jpg (đang xây), cau.png (cần cẩu), mat."""
import os,sys,numpy as np,cv2
from PIL import Image
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','engine','samples','peninsula','anh','');A=np.array(Image.open(sys.argv[1]).convert('RGB').crop((0,170,2048,1322))).copy()
A[0:45,2:243]=A[45:90,2:243][::-1];A[0:14,243:284]=A[14:28,243:284];A=A.astype('f4')
full=lambda f:np.array(Image.open(f).convert('RGB')).astype('f4')
def dat(src):
    o=A.copy();s=full(src);h=min(1152-130,1152);o[130:130+h,540:540+896]=s[:h];return o
s1,s3=dat('k/s1_1.png'),dat('k/s3_1.png')
def mask(poly,f):
    m=np.zeros(A.shape[:2],'f4');cv2.fillPoly(m,[np.array(poly,'int32')],1);return cv2.GaussianBlur(m,(0,0),f)[...,None]
P=lambda q:[(x+540,y+130) for x,y in q]
lot=mask(P([(285,120),(610,120),(625,300),(640,560),(640,735),(560,742),(300,735),(235,640),(285,520)]),7)
nen=A*(1-lot)+s1*lot
bt=A*(1-lot)+s3*lot
sv=lambda a,n:Image.fromarray(a.clip(0,255).astype('uint8')).save(O+n,quality=95)
sv(A,'anh.jpg');sv(nen,'nen.jpg');sv(bt,'betong.jpg')
# cần cẩu: chỗ ảnh đang xây khác cả ảnh gốc lẫn ảnh đất trống
d=np.minimum(np.abs(s3-A).max(2),np.abs(s3-s1).max(2));
r,g,b=s3[...,0],s3[...,1],s3[...,2]
def crane(boxes,cot,rong,n):
    z=np.zeros(d.shape,'f4')
    for x0,y0,x1,y1,k in boxes: z[y0+130:y1+130,x0+540:x1+540]=k
    cv2.line(z,*[tuple(p) for p in P(cot)],1,rong*2)
    a=np.clip((d-14)/26,0,1)*z; o=np.dstack([s3,a[...,None]*255]).clip(0,255).astype('uint8');Image.fromarray(o).save(O+n);return a
a=crane([(170,105,512,133,1),(289,112,316,170,1)],[(304,112),(310,486)],10,'cau-trai.png')
b=crane([(478,116,575,141,1),(500,70,690,120,1),(575,110,690,160,1)],[(601,75),(585,728)],14,'cau-phai.png')
T=np.array([90,120,150.]);v=np.concatenate([T*(1-k[...,None])+s3*k[...,None] for k in(a,b)],1)[180:900]
Image.fromarray(v.astype('uint8')).resize((1600,281*1)).save('/tmp/m/cr.png');Image.fromarray(np.concatenate([x[180:900,740:1260] for x in(nen,bt,T*(1-np.maximum(a,b)[...,None])+s3*np.maximum(a,b)[...,None])],1).clip(0,255).astype('uint8')).save('/tmp/m/lop.png')
