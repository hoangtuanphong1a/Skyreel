"""Ảnh gạch thô: AI hay xây bịt ô cửa. Mở lại đúng ô cửa trong khuôn, đặt cảnh ngoài trời lấy từ ảnh hoàn thiện của cùng phòng.
python3 mo-cua.py <phòng>   giữ ảnh gốc ở k/t_<p>_goc.png"""
import sys,os,shutil,cv2,numpy as np
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','engine','samples','peninsula','anh','can')
for p in sys.argv[1:]:
    g=f'k/t_{p}_goc.png'
    if not os.path.exists(g): shutil.copy(f'k/t_{p}_1.png',g)
    t=cv2.imread(g).astype(np.float32);h,w=t.shape[:2]
    K=cv2.imread(f'khuon/{p}-tho.jpg').astype(np.int32);b,gr,r=K[...,0],K[...,1],K[...,2]
    big=lambda m:cv2.GaussianBlur(cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA),(3,3),0)
    troi=big(cv2.morphologyEx(((b-r)>14).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5))))[...,None]
    san=big(cv2.morphologyEx((((r-b)>22)&(r>205)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7))))
    n=cv2.resize(cv2.imread(f'{D}/{p}-nen.jpg'),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)*.78+np.float32([250,246,240])*.22
    # chỗ khuôn là sàn mà ảnh lại là gạch: chép sàn bê tông bên phải sang
    gach=cv2.dilate(((t[...,2]-t[...,0]>38)&(san>.5)).astype(np.uint8),np.ones((13,13)))*(cv2.dilate((troi[...,0]>.5).astype(np.uint8),np.ones((61,61)))>0);con=(gach>0)&(san>.3);S=t.copy()
    for dx,dy in ((60,20),(100,30),(150,40),(210,50),(280,40),(360,30),(60,60),(150,90)):
        M=np.float32([[1,0,-dx],[0,1,-dy]]);src=cv2.warpAffine(t,M,(w,h));ok=cv2.warpAffine(((san>.8)&(gach==0)).astype(np.uint8),M,(w,h))>0;q=con&ok;S[q]=src[q];con&=~q
    L=cv2.GaussianBlur(((gach>0)&(san>.3)).astype(np.float32),(0,0),2.5)[...,None]*(san>.02)[...,None];o=t*(1-L)+S*L
    o=o*(1-troi)+n*troi
    o+=cv2.GaussianBlur(troi[...,0],(0,0),45)[...,None]*(1-troi)*28
    cv2.imwrite(f'k/t_{p}_1.png',np.clip(o,0,255).astype(np.uint8))
