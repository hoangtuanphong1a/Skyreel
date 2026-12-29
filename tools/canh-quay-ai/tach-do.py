"""Lấy ảnh hoàn thiện, lấp chỗ có đồ đạc bằng màu của chính mặt tường hoặc sàn đó, để đồ đạc bay vào mà nền không lộ hình đồ.
python3 tach-do.py <phòng>...  đọc k/c_<p>_1.png, khuon/<p>-ma.png, khuon/<p>-do.png; ghi samples/peninsula/anh/can/<p>-{nen,xong,tho}.jpg"""
import sys,cv2,numpy as np,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','engine','samples','peninsula','anh','can');os.makedirs(D,exist_ok=True)
def to(a): b=cv2.resize(a,(1920,1056),interpolation=cv2.INTER_LANCZOS4);return cv2.addWeighted(b,1.35,cv2.GaussianBlur(b,(0,0),1.6),-.35,0)
def det(f,c,giu):  # thêm sợi dệt cho phần thảm bị đồ che, độ nhám lấy theo phần thảm thấy được
    m=giu>0;hf=c.astype(np.float32).mean(2);hf=hf-cv2.GaussianBlur(hf,(0,0),2.2);trong=cv2.erode(m.astype(np.uint8),np.ones((7,7)))>0
    s=float(np.clip(hf[trong].std() if trong.sum()>200 else 7,4,16));n=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,f.shape[:2]).astype(np.float32),(0,0),.75);n*=s/n.std()
    n[m]=0;return np.clip(f.astype(np.float32)+n[...,None],0,255).astype(np.uint8)
for p in sys.argv[1:]:
    c=cv2.imread(f'k/c_{p}_1.png').astype(np.float32);ma=cv2.imread(f'khuon/{p}-ma.png').astype(np.int32);v3=cv2.imread(f'khuon/{p}-do.png').astype(np.int32);H=c.shape[:2]
    no=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n),np.uint8))
    def nen(r1,r2,trong=False):
        do_=no(v3[...,2]>40,r1);kg=no((v3[...,1]>40)&(v3[...,2]<=40),r2);k=ma[...,0]*65536+ma[...,1]*256+ma[...,2];n0=c.copy();e=f'k/e_{p}_1.png';d=do_.copy()
        if os.path.exists(e): # có ảnh phòng trống: lấy thẳng, chỉ tô lại chỗ khung kính che
            E=cv2.imread(e).astype(np.float32);q=(do_==0)&(kg==0);w=cv2.GaussianBlur(q.astype(np.float32),(0,0),24)[...,None]+1e-3;lech=cv2.GaussianBlur((c-E)*q[...,None],(0,0),24)/w;E=np.clip(E+np.clip(lech,-25,25),0,255);r=cv2.GaussianBlur(do_.astype(np.float32),(0,0),3)[...,None];n0=E if trong else E*r+c*(1-r);d=kg*0
        o=n0.copy();xong=d==0
        for v in np.unique(k[d>0]):
            m=(k==v)&(d==0);h=(k==v)&(d>0)
            if m.sum()<60: continue
            m8=cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32) if m.sum()>2000 else m.astype(np.float32);A=np.zeros_like(n0);W=np.zeros(c.shape[:2],np.float32)
            for s,z in ((5,2),(5,8),(16,8)): # mờ dần ở cỡ nhỏ cho nhanh: tương đương 10, 40, 128 điểm ảnh
                q0=(c.shape[1]//z,c.shape[0]//z);w=cv2.GaussianBlur(cv2.resize(m8,q0,interpolation=cv2.INTER_AREA),(0,0),s,borderType=cv2.BORDER_CONSTANT);a=cv2.GaussianBlur(cv2.resize(n0*m8[...,None],q0,interpolation=cv2.INTER_AREA),(0,0),s,borderType=cv2.BORDER_CONSTANT)
                a=cv2.resize(a/np.maximum(w,1e-5)[...,None],(c.shape[1],c.shape[0]));w=cv2.resize(w,(c.shape[1],c.shape[0]));q=(1-W)*np.clip(w*6,0,1);A+=a*q[...,None];W+=q
            g=(W>.02)&h;o[g]=A[g]/W[g][:,None];xong|=g
        r=cv2.GaussianBlur(d.astype(np.float32),(0,0),1.5)[...,None];o=o*r+n0*(1-r) if d.sum() else o
        sot=((~xong)|(kg>0)).astype(np.uint8)
        if sot.any(): o=cv2.inpaint(np.clip(o,0,255).astype(np.uint8),sot,5,cv2.INPAINT_TELEA).astype(np.float32)
        # sau khung kính: chép cảnh ngay bên cạnh thay vì để vệt mờ
        kn=no(kg*(do_==0),3)*(do_==0)
        if p=='khach': kn[int(H[0]*.44):]=0 # dưới đó là bàn ghế ban công, chép sang sẽ gãy chân bàn
        con=kn>0;L=cv2.GaussianBlur(kn.astype(np.float32),(0,0),1.2)[...,None];O=o.astype(np.float32);S=O.copy()
        for dx in (24,-24,36,-36,52,-52,72,-72):
            M=np.float32([[1,0,-dx],[0,1,0]]);src=cv2.warpAffine(O,M,(H[1],H[0]));bad=cv2.warpAffine((no(kg,3)|do_).astype(np.uint8),M,(H[1],H[0]),borderValue=1);ks=cv2.warpAffine(ma.astype(np.float32),M,(H[1],H[0]),flags=cv2.INTER_NEAREST,borderValue=(-9,-9,-9));cung=np.abs(ks-ma).sum(2)<1
            gan=np.abs(cv2.blur(src,(9,9))-cv2.blur(O,(9,9))).sum(2)<70
            g=con&(bad==0)&gan&cung;S[g]=src[g];con&=~g
        o=O*(1-L)+S*L
        return o,k
    coE=os.path.exists(f'k/e_{p}_1.png');nen0,k=nen(17,11,coE);cuoi,_=nen(21 if coE and p not in('khach','tong') else 3,11) # cuoi: nền khi đồ đã đặt xong, giữ sát mép ảnh thật
    kh=c.copy() # khung kính: chỗ bị đồ che thì lấy từ ảnh phòng trống
    if coE: vv=no(v3[...,2]>40,41).astype(np.float32);vv=cv2.GaussianBlur(vv,(0,0),4)[...,None];kh=c*(1-vv)+cv2.imread(f'k/e_{p}_1.png').astype(np.float32)*vv
    cv2.imwrite(f'{D}/{p}-khung.jpg',to(np.clip(kh,0,255).astype(np.uint8)),[1,93])
    cv2.imwrite(f'{D}/{p}-cuoi.jpg',to(np.clip(cuoi,0,255).astype(np.uint8)),[1,93]);o=nen0
    cv2.imwrite(f'{D}/{p}-nen.jpg',to(np.clip(o,0,255).astype(np.uint8)),[1,93]);cv2.imwrite(f'{D}/{p}-xong.jpg',to(c.astype(np.uint8)),[1,94])
    f=f'k/t_{p}_1.png'
    if os.path.exists(f): cv2.imwrite(f'{D}/{p}-tho.jpg',to(cv2.imread(f)),[1,93])
    def lap(a,giu,vung):
        o=a.copy();m8=cv2.erode(giu.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32);W=np.zeros(H,np.float32);A=np.zeros_like(a);q0=(H[1]//8,H[0]//8)
        for s in (3,10,30):
            w=cv2.GaussianBlur(cv2.resize(m8,q0,interpolation=cv2.INTER_AREA),(0,0),s,borderType=0);b=cv2.GaussianBlur(cv2.resize(a*m8[...,None],q0,interpolation=cv2.INTER_AREA),(0,0),s,borderType=0);b=cv2.resize(b/np.maximum(w,1e-5)[...,None],(H[1],H[0]));w=cv2.resize(w,(H[1],H[0]));q=(1-W)*np.clip(w*6,0,1);A+=b*q[...,None];W+=q
        f=cv2.GaussianBlur((~giu).astype(np.float32),(0,0),2)[...,None];return np.clip(a*(1-f)+A/np.maximum(W,1e-3)[...,None]*f,0,255).astype(np.uint8)
    if os.path.exists(f'khuon/{p}-tm.png'): # thảm: tô chỗ bị đồ đạc che
        tv=cv2.imread(f'khuon/{p}-tv.png')[...,2]>90;giu=no(~tv,13)==0
        cv2.imwrite(f'{D}/{p}-tham.jpg',to(det(lap(c,giu,None),c,giu) if giu.sum()>400 else c.astype(np.uint8)),[1,93])
    if p=='tong': # nền giấy không còn nhà, và sàn thô không còn tường, để tường mọc lên không lộ hình cũ
        u=((k>0)|(v3[...,1]>40)).astype(np.uint8);y_,x_=np.nonzero(u);cv2.fillConvexPoly(u,cv2.convexHull(np.stack([x_,y_],1).astype(np.int32)),1);nha=no(u,15)>0;cv2.imwrite(f'{D}/tong-phong.jpg',to(lap(c,~nha,nha)),[1,93])
        t=cv2.imread(f).astype(np.float32) if os.path.exists(f) else c;m2=cv2.imread('khuon/tong-mat.png').astype(np.int32);san=(m2.sum(2)>0)&(np.abs(m2-ma).sum(2)==0);cv2.imwrite(f'{D}/tong-san.jpg',to(lap(t,no(~san,9)==0,None)),[1,93])
