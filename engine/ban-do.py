"""Tải dữ liệu bản đồ thật cho kiểu video "ban-do-3d": nhà, đường, sông, ảnh vệ tinh, cây, tuyến đường.

Chạy: python ban-do.py <thư mục mẫu>     (thư mục có ban-do.json)
Cần:  pip install pyarrow shapely rasterio networkx pillow requests numpy
Ra:   du-lieu.js, ve-tinh.jpg; in ra số km đường bộ tới từng điểm trong "diem".

ban-do.json:
  lon, lat   gốc toạ độ, mọi số trong spec tính bằng mét quanh điểm này (x đông, n bắc)
  vung       [tây, nam, đông, bắc] vùng lấy ảnh và dữ liệu, khoảng 14 x 11 km
  anh        o: ô ảnh Sentinel-2 (TP.HCM là 48/P/XS), nam/thang: tìm ảnh ít mây nhất trong các tháng này; hoặc "file": đường dẫn TCI.tif có sẵn
  khuDat     chừa trống, không trồng cây lên
  diem       tên: [lon, lat], tìm đường ngắn nhất từ gốc tới đó

Nguồn: Overture Maps (nhà, đường, sông, từ OpenStreetMap và nguồn khác, giấy phép ODbL) và Copernicus Sentinel-2 (10 m/điểm ảnh).
Video phải ghi: "Contains modified Copernicus Sentinel data <năm ảnh> · © OpenStreetMap contributors, Overture Maps".
Tuyến đường tìm theo hình học, KHÔNG xét đường một chiều: chỉ dùng để nói "khoảng", không dùng để dẫn đường.
"""
import json, math, os, random, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import networkx as nx, numpy as np, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, rasterio, requests, shapely
from PIL import Image
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject
from shapely import wkb
from shapely.affinity import rotate, translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

OV = "overturemaps-us-west-2"
S2 = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
STAC = "https://earth-search.aws.element84.com/v1/search"
WIDTH = {"motorway": 16, "trunk": 13, "primary": 13, "secondary": 12, "tertiary": 11, "residential": 8, "unclassified": 8, "living_street": 7, "service": 5}


def overture(kinds, B):
    rel = sorted(re.findall(r"<Prefix>release/([^/<]+)/</Prefix>", requests.get(f"https://{OV}.s3.us-west-2.amazonaws.com/?list-type=2&prefix=release/&delimiter=/", timeout=30).text))[-1]
    kw = {"proxy_options": os.environ["HTTPS_PROXY"]} if os.environ.get("HTTPS_PROXY") else {}
    if os.environ.get("SSL_CERT_FILE"): kw["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", **kw)
    f = (pc.field("bbox", "xmin") < B[2]) & (pc.field("bbox", "xmax") > B[0]) & (pc.field("bbox", "ymin") < B[3]) & (pc.field("bbox", "ymax") > B[1])

    def get(k):
        theme, typ, cols = k
        d = ds.dataset(f"{OV}/release/{rel}/theme={theme}/type={typ}/", filesystem=s3, format="parquet")
        rows = d.to_table(filter=f, columns=["geometry", *cols]).to_pylist()
        for r in rows: r["g"] = wkb.loads(r.pop("geometry")); r["name"] = (r.pop("names", None) or {}).get("primary") or ""
        print(typ, len(rows), flush=True); return typ, rows
    print("Overture", rel)
    with ThreadPoolExecutor(4) as p: return dict(p.map(get, kinds))


def satellite(cfg, B, W, H):
    def read(path):
        o = np.zeros((3, H, W), "uint8")
        with rasterio.open(path) as d:
            for i in range(3): reproject(rasterio.band(d, i + 1), o[i], dst_transform=from_bounds(*B, W, H), dst_crs="EPSG:4326", resampling=Resampling.cubic_spline)
        return o
    if cfg.get("file"): return read(cfg["file"])
    found = stac(cfg, B)  # (mây, id, thư mục ảnh)
    if found is None:  # không gọi được STAC: liệt kê theo ô như cũ
        keys = []  # "o" có thể là danh sách ô ứng viên khi vùng nằm gần mép ô
        for o in (cfg["o"] if isinstance(cfg["o"], list) else [cfg["o"]]):
            for y in cfg["nam"]:
                for m in cfg["thang"]: keys += re.findall(r"[^<>]*/S2[^<>/]*\.json", requests.get(f"{S2}?list-type=2&prefix=sentinel-s2-l2a-cogs/{o}/{y}/{m}/&max-keys=1000", timeout=30).text)

        def cloud(k):
            try: return requests.get(S2 + k, timeout=20).json()["properties"].get("eo:cloud_cover", 100), k.split("/")[-2], S2 + k.rsplit("/", 1)[0]
            except Exception: return 999, k.split("/")[-2], S2 + k.rsplit("/", 1)[0]
        with ThreadPoolExecutor(12) as p: found = sorted(p.map(cloud, keys))
    for c, name, base in found[:8]:  # ảnh ít mây nhất mà phủ đủ vùng; đọc thẳng phần cần từ COG, không tải cả file
        o = read("/vsicurl/" + base + "/TCI.tif"); miss = float((o.sum(0) == 0).mean()); print("ảnh", name, f"mây {c:.1f}%, thiếu {miss:.0%}", flush=True)
        if miss < .01: return o
    raise SystemExit("Không có ảnh nào phủ đủ vùng, thử thêm tháng hoặc đổi ô ảnh")


def stac(cfg, B):
    """Tìm ảnh Sentinel-2 có khung chứa trọn vùng B qua STAC của kho (không phải đoán tên ô MGRS: vùng sát mép múi
    hay mép dải vĩ độ nằm trong ô của múi/dải bên cạnh, ví dụ Đà Nẵng ở 48PZC và 49PBT). Trả None nếu không gọi được."""
    poly = {"type": "Polygon", "coordinates": [[[B[0], B[1]], [B[2], B[1]], [B[2], B[3]], [B[0], B[3]], [B[0], B[1]]]]}
    out = {}
    try:
        for y in cfg["nam"]:
            for m in cfg["thang"]:
                end = f"{y + 1}-01-01" if m == 12 else f"{y}-{m + 1:02d}-01"
                body = {"collections": ["sentinel-2-l2a"], "intersects": poly, "datetime": f"{y}-{m:02d}-01T00:00:00Z/{end}T00:00:00Z", "limit": 100}
                r = requests.post(STAC, json=body, timeout=30); r.raise_for_status()
                for f in r.json()["features"]:
                    bb = f["bbox"]
                    if bb[0] <= B[0] and bb[1] <= B[1] and bb[2] >= B[2] and bb[3] >= B[3]:
                        out[f["id"]] = (f["properties"].get("eo:cloud_cover", 100), f["id"], f["assets"]["visual"]["href"].rsplit("/", 1)[0])
    except Exception as e:
        print("STAC lỗi, liệt kê theo ô:", e, flush=True); return None
    return sorted(out.values())


def main():
    d = Path(sys.argv[1]); cfg = json.loads((d / "ban-do.json").read_text("utf8")); B = cfg["vung"]; LON, LAT = cfg["lon"], cfg["lat"]
    KX, KY = 111320 * math.cos(math.radians(LAT)), 110600; random.seed(1); rng = np.random.default_rng(3)
    P = lambda lo, la: ((lo - LON) * KX, (la - LAT) * KY)
    T = lambda g: shapely.transform(shapely.force_2d(g), lambda a: (a - [LON, LAT]) * [KX, KY])
    r1 = lambda c: [[round(q[0], 1), round(q[1], 1)] for q in c]
    polys = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon"]
    O = overture([("buildings", "building", ["height", "num_floors", "names"]), ("transportation", "segment", ["names", "class", "subtype"]), ("base", "water", ["names"]), ("base", "land_use", ["names", "class"])], B)
    W = 4096; H = round(W * (B[3] - B[1]) * KY / ((B[2] - B[0]) * KX)); sat = satellite(cfg["anh"], B, W, H).transpose(1, 2, 0); Image.fromarray(sat).save(d / "ve-tinh.jpg", quality=92)
    b = [*P(B[0], B[1]), *P(B[2], B[3])]; D = {"satBounds": b}

    wat = unary_union([T(f["g"]).buffer(0) for f in O["water"] if "Polygon" in f["g"].geom_type])
    D["water"] = [[r1(p.exterior.coords)] + [r1(i.coords) for i in p.interiors] for p in polys(wat.intersection(box(*b)).simplify(1.5)) if p.area > 300]

    dy = cfg.get("nhaDay")  # {"at": [x, n], "r": mét, "min": m2}: vùng lấy dày cả nhà nhỏ và đường nhỏ, dùng khi máy quay ở cao
    day = lambda g, a=1e9: bool(dy) and a >= dy["min"] and g.distance(Point(*dy["at"])) < dy["r"]
    D["b"] = []  # nhà: gần thì lấy hết, xa chỉ lấy nhà lớn hoặc cao
    for f in O["building"]:
        g = T(f["g"]); R = math.hypot(*g.bounds[:2]); h = f.get("height") or (f.get("num_floors") or 0) * 3.4
        if R > 6000: continue
        for q in polys(g):
            a = q.area
            if a < 25 or (not day(q, a) and R > 1700 and not (h > 45 or (a > 260 and R < 4600))): continue
            c = r1(q.simplify(.5 if R < 1500 else 2).exterior.coords)[:-1]
            if len(c) >= 3: D["b"].append([round(h or min(28, 5 + random.random() * 5 + a ** .5 * .22), 1), f["name"], c])  # không có chiều cao thì đoán theo diện tích

    D["r"] = []; G = nx.Graph()
    for f in O["segment"]:
        k = f["class"]
        if f["subtype"] != "road": continue
        g = T(f["g"]); c = list(g.coords); near = g.distance(Point(0, 0)) < 1700
        if near or day(g) and k in ("tertiary", "residential", "unclassified") or k in ("motorway", "trunk", "primary", "secondary"): D["r"].append([k, f["name"], r1(g.simplify(.4 if near else 2).coords)])
        if k in WIDTH and k != "service":
            for p, q in zip(c, c[1:]): p, q = (tuple(round(v, 1) for v in z) for z in (p, q)); G.add_edge(p, q, w=math.dist(p, q))
    G = G.subgraph(max(nx.connected_components(G), key=len)); node = lambda p: min(G, key=lambda n: math.dist(n, p))
    for k, q in cfg.get("diem", {}).items():
        t = P(*q); path = nx.shortest_path(G, node((0, 0)), node(t), "w"); m = sum(math.dist(x, y) for x, y in zip(path, path[1:]))
        D[k] = {"pt": t, "m": round(m), "route": r1(LineString(path).simplify(1.5).coords)}; print(f"{k}: đường bộ {m / 1000:.1f} km, đường chim bay {math.hypot(*t) / 1000:.1f} km")
    D["lu"] = [[f["class"], f["name"], r1(q.exterior.coords)] for f in O["land_use"] for q in polys(T(f["g"])) if q.distance(Point(0, 0)) < 1700]

    # cây: dọc đường, và rải ở chỗ ảnh vệ tinh có màu xanh
    cx, cn = cfg.get("cayTam", [0, 0])  # tâm vùng trồng cây
    s = cfg["khuDat"]; ob = [Polygon(c).buffer(2) for _, _, c in D["b"] if math.hypot(c[0][0] - cx, c[0][1] - cn) < 1900]
    ob += [LineString(c).buffer(WIDTH[k] / 2 + 1.6) for k, _, c in D["r"] if k in WIDTH and math.hypot(c[0][0] - cx, c[0][1] - cn) < 2500 and len(c) > 1] + [Polygon(p[0], p[1:]).buffer(2) for p in D["water"]]
    ob.append(translate(rotate(box(-s["len"] / 2, -s["wid"] / 2, s["len"] / 2, s["wid"] / 2), s["angle"], origin=(0, 0)), *s["at"])); tree = shapely.STRtree(ob); D["trees"] = []

    def add(pts, lo, hi):
        if not len(pts): return
        hit = set(tree.query(shapely.points(np.array(pts)), predicate="intersects")[0].tolist())
        D["trees"] += [[round(float(p[0]), 1), round(float(p[1]), 1), round(random.uniform(lo, hi), 2)] for i, p in enumerate(pts) if i not in hit]
    row = {}
    for k, _, c in D["r"]:
        if k not in ("residential", "tertiary", "primary", "secondary", "unclassified") or math.hypot(c[len(c) // 2][0] - cx, c[len(c) // 2][1] - cn) > 1100 or len(c) < 2: continue
        for side in (-1, 1):
            o = LineString(c).offset_curve(side * (WIDTH[k] / 2 + 3))
            for q in getattr(o, "geoms", [o]):
                x = random.uniform(0, 6)
                while x < q.length: p = q.interpolate(x); row.setdefault((round(p.x / 5), round(p.y / 5)), (p.x, p.y)); x += random.uniform(8.5, 11)
    add(list(row.values()), .75, 1.1)
    X = rng.uniform(-1300, 1300, (60000, 2)) + [cx, cn]; c = sat[((b[3] - X[:, 1]) / (b[3] - b[1]) * H).astype(int), ((X[:, 0] - b[0]) / (b[2] - b[0]) * W).astype(int)].astype(int)
    add(X[(c[:, 1] > c[:, 0] + 4) & (c.sum(1) < 200) & (rng.random(len(X)) < np.where(np.hypot(X[:, 0] - cx, X[:, 1] - cn) < 700, .55, .33))], .6, 1.25)
    (d / "du-lieu.js").write_text("window.CITY=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")), "utf8")
    print("nhà", len(D["b"]), "đường", len(D["r"]), "cây", len(D["trees"]))


if __name__ == "__main__":
    main()
