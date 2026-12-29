"""Xây kín cửa sổ thừa trên tường đá phòng tắm bằng chính dải đá phía trên. Toạ độ đo riêng cho ảnh này."""
import cv2,numpy as np
c=cv2.imread('k/c_tam2_1.png').astype(np.float32);h,w=c.shape[:2]
s=c[56:131,452:768].copy()  # dải đá phía trên cửa sổ
s=cv2.resize(s,(s.shape[1],130),interpolation=cv2.INTER_CUBIC) # một tấm đá cao 130
lo=cv2.GaussianBlur(s,(0,0),30);s=s-lo+lo.mean((0,1))
t1=s;t2=s[::-1,::-1];W=np.vstack([t1,t2,t1[:,::-1]]);W[128:131]*=.8;W[258:261]*=.8
H=np.vstack([W])[:260];o=c.copy();y0,x0=128,452;reg=np.zeros_like(c);reg[y0:y0+260,x0:x0+316]=H
# ánh sáng: bên trái hứng nắng, xuống dưới tối dần
yy,xx=np.mgrid[0:h,0:w].astype(np.float32);L=1.13+.10*np.clip((620-xx)/170,-1,1)-.10*np.clip((yy-130)/240,0,1);reg*=L[...,None]
m=np.zeros((h,w),np.float32);cv2.fillPoly(m,[np.int32([[472,133],[744,133],[744,362],[486,366],[472,300]])],1)
khan=np.zeros((h,w),np.uint8);cv2.fillPoly(khan,[np.int32([[460,160],[487,205],[489,246],[462,250],[462,277],[478,280],[478,300],[440,300],[440,150]])],1)
voi=np.zeros((h,w),np.uint8);cv2.rectangle(voi,(592,341),(630,392),1,-1)
m*=(1-khan);m=cv2.GaussianBlur(m,(0,0),1.3);m=m[...,None]
o=c*(1-m)+reg*m
# giữ vòi nước đồng: chỗ tối hoặc vàng đậm trong ô vòi
g=c[341:392,592:630];sat=(g.max(2)-g.min(2));a=cv2.GaussianBlur(((sat>75)&(g[...,2]<235)).astype(np.float32),(0,0),.8)[...,None];o[341:392,592:630]=o[341:392,592:630]*(1-a)+g*a
cv2.imwrite('k/c_tam_1.png',np.clip(o,0,255).astype(np.uint8))
