"""Nhạc nền ngắn, tự tổng hợp, cho video không có giọng đọc: python nhac-nen.py <thư mục mẫu> [số thứ tự nhạc]
Đọc "end" trong spec.json, ghi tieng.wav. Chạy hieu-ung.py ngay sau đó để thêm tiếng động."""
import importlib.util, json, sys
from pathlib import Path
import numpy as np, soundfile as sf

s = importlib.util.spec_from_file_location("am", Path(__file__).with_name("am-thanh.py")); am = importlib.util.module_from_spec(s); s.loader.exec_module(am)
d = Path(sys.argv[1]); n = round(json.loads((d / "spec.json").read_text("utf8"))["end"] * am.SR)
x = am.bed(n + 4 * am.SR, int(sys.argv[2]) if len(sys.argv) > 2 else 7)[am.SR:am.SR + n]  # bỏ đoạn vào nhỏ dần
f = np.ones(n); f[:am.SR // 20] = np.linspace(0, 1, am.SR // 20); m = int(.7 * am.SR); f[-m:] = np.linspace(1, 0, m) ** 1.5
sf.write(d / "tieng.wav", np.repeat((x * f / np.abs(x).max() * .38)[:, None], 2, 1).astype("float32"), am.SR)
