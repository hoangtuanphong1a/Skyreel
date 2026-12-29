"""Tạo mọi lớp ảnh cho kiểu video "ve-tinh": python anh-ve-tinh.py <thư mục mẫu> [vung tinh cao nam mau]

Chạy sau ban-do.py (cần ve-tinh.jpg gốc và ban-do.json). Không ghi bước thì làm hết. Kết quả, ghi cạnh ban-do.json:
  vung.jpg, tinh.jpg   ảnh miền và ảnh tỉnh (ESA WorldCover 2021), biển được tô lại cho sạch
  do-cao.png           độ cao núi (Copernicus DEM 30 m), hai kênh đỏ và lục là số 16 bit, chia 16 ra mét
  goc-nam/             ảnh Sentinel-2 ít mây của từng năm, mỗi năm tối đa 3 ảnh để chọn
  nam-<năm>.jpg, ve-tinh.jpg, nuoc.png   ảnh đã cân màu cho giống nhau, và mặt nạ mặt nước (kênh cận hồng ngoại)
ban-do.json cần thêm: "mien" và "tinh" [tây, nam, đông, bắc]; "bien": {"mien": [[kinh, vĩ]...], "tinh": [...]} là các điểm chắc chắn nằm ngoài biển;
  "anhNam": {"tu": 2017, "den": 2026, "thang": [2, 8], "chon": {"2018": 1}, "mauChuan": 2023}. "chon" ghi số thứ tự ảnh đẹp nhất sau khi xem goc-nam/.
  "nuocThem": 15000 (không bắt buộc) thêm mặt nước từ Overture rộng hơn số m2 này, khi ảnh bỏ sót kênh hẹp.
Quả đất (trai-dat.jpg) và mây (may.png) lấy từ gói npm three-globe: ảnh Blue Marble của NASA.
Máy đi qua proxy riêng: đặt GDAL_CURL_CA_BUNDLE trỏ tới file chứng chỉ trước khi chạy.
"""
import json, os, re, sys
from concurrent.futures import ThreadPoolExecutor as Pool
from pathlib import Path
os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
import cv2, numpy as np, rasterio, requests
from PIL import Image
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject

d = Path(sys.argv[1]); cfg = json.loads((d / "ban-do.json").read_text("utf8")); steps = sys.argv[2:] or ["vung", "tinh", "cao", "nam", "mau"]
S = requests.Session(); S.mount("https://", requests.adapters.HTTPAdapter(pool_maxsize=40))
op = lambda u: rasterio.open("/vsicurl/" + u)
S2 = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
save = lambda a, name: Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(d / name, quality=93)


def warp(src, box, w, h, band=1, how=Resampling.average, **k):
    o = np.zeros((h, w), "float32"); reproject(rasterio.band(src, band), o, dst_transform=from_bounds(*box, w, h), dst_crs="EPSG:4326", resampling=how, **k); return o


# ---------- ảnh miền, ảnh tỉnh ----------
def worldcover(box, ppd):
    """Ghép ảnh WorldCover (4 kênh: đỏ, lục, lam, cận hồng ngoại), ppd là số điểm ảnh mỗi độ."""
    w, s, e, n = box; W, H = round((e - w) * ppd), round((n - s) * ppd); out = np.zeros((H, W, 4), "float32")
    def one(q):
        la, lo = q; k = f"N{la:02d}E{lo:03d}"; u = f"https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/N{la:02d}/ESA_WorldCover_10m_2021_v200_{k}_S2RGBNIR.tif"
        if S.head(u, timeout=30).status_code != 200: return
        with op(u) as f: x = f.read([1, 2, 3, 4], out_shape=(4, ppd, ppd), resampling=Resampling.average).astype("float32")
        tw, tn = round((lo - w) * ppd), round((n - la - 1) * ppd); x0, y0 = max(0, tw), max(0, tn); x1, y1 = min(W, tw + ppd), min(H, tn + ppd)
        if x1 > x0 and y1 > y0: out[y0:y1, x0:x1] = x.transpose(1, 2, 0)[y0 - tn:y1 - tn, x0 - tw:x1 - tw]
    with Pool(12) as p: list(p.map(one, [(a, o) for a in range(int(np.floor(s)), int(np.ceil(n))) for o in range(int(np.floor(w)), int(np.ceil(e)))]))
    return out


def layer(x, box, ppd, sea_pts, name, bo, dam):
    """Làm sáng ảnh, tô lại biển theo khoảng cách tới bờ. bo: vùng nước nông rộng mấy km, dam: độ đậm màu ngọc."""
    rgb, nir, km = x[..., :3], x[..., 3], 111 / ppd
    wat = (x.max(-1) <= 0) | ((nir < 900) & (nir < x[..., 1] * 1.25)); wat = cv2.morphologyEx(wat.astype("uint8"), cv2.MORPH_OPEN, np.ones((3, 3), "uint8"))
    _, l = cv2.connectedComponents(wat); at = [l[int((box[3] - q[1]) * ppd), int((q[0] - box[0]) * ppd)] for q in sea_pts]; sea = np.isin(l, [a for a in at if a])
    r = np.clip(rgb / 3200, 0, 1) ** .62 * np.array([1.02, 1, 1.02]); g = r.mean(-1, keepdims=True); im = np.clip(g + (r - g) * 1.45, 0, 1) * 255
    q = cv2.distanceTransform(sea.astype("uint8"), cv2.DIST_L2, 5) * km; k = np.exp(-q / bo)[..., None] * dam * .75; k2 = np.exp(-q / 90)[..., None]
    c = np.array([13, 42, 84.]) * (1 - k2) + np.array([18, 66, 112.]) * k2; c = c * (1 - k) + np.array([52, 132, 150.]) * k
    a = cv2.GaussianBlur(sea.astype("float32"), (0, 0), 1.2)[..., None]; save(im * (1 - a) + c * a, name); print(name, f"biển {sea.mean():.0%}")


if "vung" in steps: layer(worldcover(cfg["mien"], 400), cfg["mien"], 400, cfg["bien"]["mien"], "vung.jpg", 3, 1)
if "tinh" in steps: layer(worldcover(cfg["tinh"], 2500), cfg["tinh"], 2500, cfg["bien"]["tinh"], "tinh.jpg", .9, .8)

# ---------- độ cao ----------
if "cao" in steps:
    B = cfg["tinh"]; w, h = round((B[2] - B[0]) * 1500), round((B[3] - B[1]) * 1500)
    def dem(q):
        n = f"Copernicus_DSM_COG_10_N{q[0]:02d}_00_E{q[1]:03d}_00_DEM"; u = f"https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{n}/{n}.tif"
        if S.head(u, timeout=30).status_code != 200: return np.zeros((h, w), "float32")  # ô toàn biển không có file
        with op(u) as f: return warp(f, B, w, h, dst_nodata=0)
    with Pool(4) as p: a = np.max(list(p.map(dem, [(i, j) for i in range(int(B[1]), int(np.ceil(B[3]))) for j in range(int(B[0]), int(np.ceil(B[2])))])), 0)
    a = cv2.GaussianBlur(np.maximum(a, 0), (0, 0), 1); a *= np.clip((cv2.GaussianBlur(a, (0, 0), 3) - 14) / 25, 0, 1)  # phố để phẳng, chỉ giữ núi
    v = (a * 16).astype("uint16"); Image.fromarray(np.dstack([v >> 8, v & 255, v * 0]).astype("uint8")).save(d / "do-cao.png"); print(f"do-cao.png cao nhất {a.max():.0f} m")

# ---------- ảnh từng năm ----------
B, Y, O = cfg["vung"], cfg.get("anhNam"), cfg["anh"]["o"]; W = 1560; H = round(W * (B[3] - B[1]) / ((B[2] - B[0]) * .9824)); raw = d / "goc-nam"
ask = lambda q: S.get(f"{S2}?list-type=2&prefix=sentinel-s2-l2a-cogs/{O}/{q}/&max-keys=1000", timeout=30).text


def year(y):
    ks = [k for m in range(Y["thang"][0], Y["thang"][1] + 1) for k in re.findall(r"[^<>]*/S2[^<>/]*\.json", ask(f"{y}/{m}"))]
    def cloud(k):
        try: return S.get(S2 + k, timeout=20).json()["properties"].get("eo:cloud_cover", 100), k
        except Exception: return 999, k
    with Pool(8) as p: rank = sorted(p.map(cloud, ks))
    n = 0
    for c, k in rank[:7]:
        try:
            with op(S2 + k.rsplit("/", 1)[0] + "/TCI.tif") as f: o = np.dstack([warp(f, B, W, H, i, Resampling.cubic) for i in (1, 2, 3)]).clip(0, 255).astype("uint8")
        except Exception as e: print(y, "lỗi", str(e)[:80]); continue
        if (o.sum(2) == 0).mean() > .01: continue
        Image.fromarray(o).save(raw / f"{y}_{n}_{k.split('/')[-1][:-5]}.jpg", quality=93); print(y, n, f"mây {c:.1f}%", flush=True); n += 1
        if n == 3: break


if "nam" in steps and Y:
    raw.mkdir(exist_ok=True)
    with Pool(5) as p: list(p.map(year, range(Y["tu"], Y["den"] + 1)))

# ---------- cân màu, tô nước ----------
def nir(scene, w, h):
    y, m = scene.split("_")[2][:4], int(scene.split("_")[2][4:6])
    for i in range(3):
        try:
            with op(f"{S2}sentinel-s2-l2a-cogs/{O}/{y}/{m}/{scene}/B08.tif") as f: return warp(f, B, w, h, how=Resampling.bilinear)
        except Exception as e: err = e
    raise err


def water(n, im):
    """Nước hấp thụ gần hết tia cận hồng ngoại nên rất tối ở kênh này."""
    s = n.shape[1] / 1560; k = max(3, int(3 * s) | 1); g = im.astype("int16"); w = cv2.morphologyEx(((n < 1000) & (g[..., 1] >= g[..., 0] - 6)).astype("uint8"), cv2.MORPH_OPEN, np.ones((k, k), "uint8"))
    _, l, st, _ = cv2.connectedComponentsWithStats(w); big = np.where(st[:, 4] > 2500 * s * s)[0]; return np.isin(l, big[big > 0])


def rivers(w):
    """Thêm sông, kênh từ Overture (du-lieu.js) khi ban-do.json có "nuocThem": số m2 nhỏ nhất. Dùng cho kênh hẹp và khúc sông có bèo mà cận hồng ngoại bỏ sót."""
    if not cfg.get("nuocThem"): return w
    D = json.loads((d / "du-lieu.js").read_text("utf8").split("=", 1)[1]); x0, y0, x1, y1 = D["satBounds"]; h, wd = w.shape; o = np.zeros((h, wd), "uint8")
    px = lambda r: np.round((np.array(r) - [x0, y1]) * [wd / (x1 - x0), -h / (y1 - y0)] * 16).astype("int32")
    for q in D["water"]:
        if cv2.contourArea(np.array(q[0], "float32")) < cfg["nuocThem"]: continue
        t = np.zeros_like(o); cv2.fillPoly(t, [px(r) for r in q], 1, shift=4); o |= t
    return w | (o > 0)


def paint(im, w, m):
    """Tô mặt nước theo khoảng cách tới bờ, giữ lại sóng và tàu của ảnh thật. m: mét mỗi điểm ảnh."""
    h, wd = w.shape; _, l, st, _ = cv2.connectedComponentsWithStats((~w).astype("uint8")); sm = np.where(st[:, 4] * m * m < 60000)[0]  # tàu, phao không tính là bờ
    q = cv2.resize(cv2.distanceTransform(cv2.resize((w | np.isin(l, sm[sm > 0])).astype("uint8"), (wd // 2, h // 2), interpolation=0), cv2.DIST_L2, 5) * m * 2, (wd, h))
    a, b = np.exp(-q / 110)[..., None] * .8, np.exp(-q / 900)[..., None] * .6; c = np.array([18, 65, 111.]) * (1 - b) + np.array([26, 92, 124.]) * b; c = c * (1 - a) + np.array([78, 152, 156.]) * a
    f = cv2.resize(cv2.GaussianBlur(cv2.resize(im, (wd // 4, h // 4), interpolation=3), (0, 0), 22 / m), (wd, h)); al = cv2.GaussianBlur(w.astype("float32"), (0, 0), max(.8, 3.6 / m))[..., None]
    return im * (1 - al) + (c + np.clip(im.astype("float32") - f, -22, 30) * .8) * al


def match(im, m, ref):
    """Kéo màu phần đất về cùng một phân bố, để đổi năm không bị nháy màu."""
    o = im.copy()
    for c in range(3):
        a = np.percentile(im[..., c][m], Q) + np.arange(40) * 1e-3; b = ref[c]
        o[..., c] = np.interp(np.arange(256), [0, *a, 256], [0, *b, 256]).clip(0, 255).astype("uint8")[im[..., c]]
    return o


if "mau" in steps:
    Q = np.linspace(1, 99, 40); km = (B[2] - B[0]) * 109400; jobs = {}
    for y in range(Y["tu"], Y["den"] + 1) if Y else []:
        f = sorted(raw.glob(f"{y}_*.jpg")); k = Y.get("chon", {}).get(str(y), 0)
        if not f: print(y, "không có ảnh"); continue
        jobs[y] = f[min(k, len(f) - 1)]
    g0 = d / "ve-tinh-goc.jpg"
    if not g0.exists(): g0.write_bytes((d / "ve-tinh.jpg").read_bytes())
    big = np.array(Image.open(g0)); scene = lambda f: f.stem.split("_", 2)[2]; last = cfg["anh"].get("canh") or scene(jobs[max(jobs)])
    with Pool(6) as p:
        N = dict(zip(jobs, p.map(lambda y: nir(scene(jobs[y]), W, H), jobs))); nb = nir(last, big.shape[1], big.shape[0])
    im = {y: np.array(Image.open(f)) for y, f in jobs.items()}; w = {y: rivers(water(N[y], im[y])) for y in jobs}; y0 = Y["mauChuan"]
    ref = [np.clip(np.percentile(im[y0][..., c][~w[y0]], Q) * k + 3, 0, 250) for c, k in ((0, .93), (1, .94), (2, .91))]
    for y in jobs: save(paint(match(im[y], ~w[y], ref), w[y], km / W), f"nam-{y}.jpg"); print(f"nam-{y}.jpg nước {w[y].mean():.1%}")
    wb = rivers(water(nb, big)); save(paint(match(big, ~wb, ref), wb, km / big.shape[1]), "ve-tinh.jpg"); Image.fromarray(cv2.resize(wb.astype("uint8") * 255, (2048, round(2048 * big.shape[0] / big.shape[1])), interpolation=3)).save(d / "nuoc.png")
