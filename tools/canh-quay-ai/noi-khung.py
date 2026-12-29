"""Làm chậm một đoạn quay bằng cách tính khung ở giữa theo hướng chuyển động. python3 noi-khung.py <vào> <ra> <khung cuối> <số khung ra>"""
import sys,cv2,numpy as np,os,glob
v,r,n,N=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);F=[cv2.imread(f'{v}/{i:04d}.jpg') for i in range(n+1)];G=[cv2.cvtColor(f,cv2.COLOR_BGR2GRAY) for f in F];D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
W=[(D.calc(G[i],G[i+1],None),D.calc(G[i+1],G[i],None)) for i in range(n)];h,w=G[0].shape;y,x=np.mgrid[0:h,0:w].astype(np.float32);os.makedirs(r,exist_ok=True)
for f in glob.glob(r+'/*.jpg'): os.remove(f)
for k in range(N):
    t=k*n/(N-1);i=min(int(t),n-1);a=t-i;p,q=W[i];A=cv2.remap(F[i],x-p[...,0]*a,y-p[...,1]*a,1,borderMode=1);B=cv2.remap(F[i+1],x-q[...,0]*(1-a),y-q[...,1]*(1-a),1,borderMode=1);cv2.imwrite(f'{r}/{k:04d}.jpg',cv2.addWeighted(A,1-a,B,a,0),[1,94])
