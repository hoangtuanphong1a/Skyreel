"""Lấp các khung còn thiếu bằng RIFE 4.9 (chạy sau ban-chai.py --thua N).

Chạy: python noi-khung.py <thư mục khung> <thư mục ra> [đường dẫn rife49.onnx]
Cần:  pip install onnxruntime opencv-python-headless numpy
Chỉ nội suy bên trong từng cảnh theo ke-hoach.json, không trộn hai cảnh vào nhau. Khung đã có ở thư mục ra thì bỏ qua.
Model: https://huggingface.co/yuvraj108c/rife-onnx (rife49_ensemble_True_scale_1_sim.onnx, 21 MB), bản ONNX của
https://github.com/hzwer/Practical-RIFE (giấy phép MIT). Mặc định tìm ở engine/bin/rife49.onnx.
"""
import json, os, shutil, sys
from pathlib import Path
import cv2, numpy as np, onnxruntime as ort

D, E = Path(sys.argv[1]), Path(sys.argv[2]); E.mkdir(exist_ok=True)
model = sys.argv[3] if len(sys.argv) > 3 else str(Path(__file__).parents[1] / 'bin' / 'rife49.onnx')
opt = ort.SessionOptions(); opt.intra_op_num_threads = int(os.environ.get('LUONG', 0))
net = ort.InferenceSession(model, opt, providers=['CPUExecutionProvider'])
name = 'f{:04d}.jpg'.format


def load(i):
    im = cv2.imread(str(D / name(i)))[..., ::-1]; h, w = im.shape[:2]
    pad = cv2.copyMakeBorder(im, 0, -h % 32, 0, -w % 32, cv2.BORDER_REPLICATE)  # mạng cần cạnh chia hết cho 32
    return pad.transpose(2, 0, 1)[None].astype('float32') / 255, h, w


made = 0
for a, b, _ in json.loads((D / 'ke-hoach.json').read_text()):
    keys = [i for i in range(a, b + 1) if (D / name(i)).exists()]
    for i in keys: shutil.copy2(D / name(i), E / name(i))
    for p, q in zip(keys, keys[1:]):
        todo = [i for i in range(p + 1, q) if not (E / name(i)).exists()]
        if not todo: continue
        (A, h, w), (B, _, _) = load(p), load(q)
        for i in todo:
            r = net.run(None, {'img0': A, 'img1': B, 'timestep': np.array([(i - p) / (q - p)], 'float32')})[0][0]
            im = (r.transpose(1, 2, 0)[:h, :w, ::-1].clip(0, 1) * 255).round().astype('uint8')
            cv2.imwrite(str(E / name(i)), im, [cv2.IMWRITE_JPEG_QUALITY, 95]); made += 1
print('nội suy', made, 'khung')
