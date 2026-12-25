"""Tính thời gian đi xe thật theo mạng đường: python duong-di.py <thư mục mẫu>     (chạy sau ban-do.py)

ban-do.json cần: "di": {"tu": {"ma": [kinh, vĩ]}, "den": {"ma": [kinh, vĩ]}}
Ra: thoi-gian.png  số phút đi từ điểm "tu" đầu tiên tới mọi chỗ (độ sáng 0..254 = 0..25 phút, 255 là không tới được)
    duong-di.js    window.DI = {"<tu>": {"<den>": {pt, km, phut, route}}}
Tốc độ là con số ước lượng cho phố đông có đèn đỏ, KHÔNG xét đường một chiều và kẹt xe: chỉ được nói "khoảng ... phút", không dùng để dẫn đường.
"""
import importlib.util, json, math, sys
from pathlib import Path
import networkx as nx, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

s = importlib.util.spec_from_file_location("bando", Path(__file__).with_name("ban-do.py")); bd = importlib.util.module_from_spec(s); s.loader.exec_module(bd)
SPEED = {"motorway": 55, "trunk": 38, "primary": 30, "secondary": 28, "tertiary": 25, "residential": 18, "unclassified": 18, "living_street": 14, "service": 10}  # km/giờ
d = Path(sys.argv[1]); cfg = json.loads((d / "ban-do.json").read_text("utf8")); B = cfg["vung"]; KX, KY = 111320 * math.cos(math.radians(cfg["lat"])), 110600
P = lambda q: ((q[0] - cfg["lon"]) * KX, (q[1] - cfg["lat"]) * KY)
G = nx.Graph()
for f in bd.overture([("transportation", "segment", ["names", "class", "subtype"])], B)["segment"]:
    if f["subtype"] != "road" or f["class"] not in SPEED: continue
    c = [tuple(round(v, 1) for v in P(q)) for q in f["g"].coords]; v = SPEED[f["class"]] / .06  # mét mỗi phút
    for a, b in zip(c, c[1:]): m = math.dist(a, b); G.add_edge(a, b, m=m, t=m / v)
G = G.subgraph(max(nx.connected_components(G), key=len)); N = list(G); tree = cKDTree(N); near = lambda q: N[tree.query(P(q))[1]]
out = {}
for i, (k, q) in enumerate(cfg["di"]["tu"].items()):
    T, R = nx.single_source_dijkstra(G, near(q), weight="t"); out[k] = {}
    for n, z in cfg["di"]["den"].items():
        e = near(z); r = R[e]; km = sum(math.dist(a, b) for a, b in zip(r, r[1:])) / 1000
        out[k][n] = {"pt": [round(v, 1) for v in P(z)], "km": round(km, 2), "phut": round(T[e], 1), "route": r}; print(f"{k} -> {n}: {km:.1f} km, {T[e]:.1f} phút")
    if i: continue
    pts, tm = [], []
    for a, b, e in G.edges(data=True):
        for j in range(n := max(1, int(e["m"] / 12))): f = j / n; pts.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)); tm.append(min(T[a] + e["t"] * f, T[b] + e["t"] * (1 - f)))
    W, H = 1536, round(1536 * (B[3] - B[1]) * KY / ((B[2] - B[0]) * KX)); (x0, y0), (x1, y1) = P(B[:2]), P(B[2:])
    X, Y = np.meshgrid(x0 + (np.arange(W) + .5) / W * (x1 - x0), y1 - (np.arange(H) + .5) / H * (y1 - y0)); dd, ii = cKDTree(pts).query(np.stack([X.ravel(), Y.ravel()], 1), k=6)
    t = (np.array(tm)[ii] + dd / 75).min(1).reshape(H, W); far = dd[:, 0].reshape(H, W) > 170  # đoạn cuối đi bộ 4,5 km/giờ
    t = gaussian_filter(np.minimum(t, 25), 2.2); Image.fromarray(np.where(far, 255, np.clip(t / 25 * 254, 0, 254)).astype("uint8")).save(d / "thoi-gian.png")
(d / "duong-di.js").write_text("window.DI=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf8")
