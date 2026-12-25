"""Dựng video sản phẩm bàn chải điện bằng Blender Cycles (pip install bpy).
Chạy: python ban-chai.py <thư mục mẫu> <thư mục ra> [--at giây,giây] [--from khung --to khung --step n] [--thua 3] [--w 720] [--spp 8]
--thua 3: dựng thưa rồi chạy noi-khung.py để lấp khung. Khung đã có ở thư mục ra thì bỏ qua, nên dừng rồi chạy lại được.
Đọc spec.json (sections do am-thanh.py ghi) để biết mỗi cảnh bắt đầu lúc nào. Ra f%04d.jpg. Đơn vị: 1 = 1 cm.
Bàn chải là mô hình minh hoạ, tự dựng theo mô tả, không phải bản quét sản phẩm thật."""
import warnings; warnings.filterwarnings('ignore')
import bpy, json, math, os, random, sys, time
import numpy as np
from mathutils import Vector, Matrix, Euler

A = sys.argv[1:]
opt = {A[i][2:]: A[i + 1] for i in range(2, len(A), 2)}
SRC, OUT = A[0], A[1]
spec = json.load(open(os.path.join(SRC, 'spec.json'), encoding='utf8'))
FPS = spec.get('fps', 24)
SEC = {s['id']: s for s in spec.get('sections', [])}
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = S.collection
cl = lambda x, a=0., b=1.: max(a, min(b, x))
ez = lambda x: (lambda q: q * q * (3 - 2 * q))(cl(x))
out3 = lambda x: 1 - (1 - cl(x)) ** 3
lerp = lambda a, b, t: a + (b - a) * t
rgb = lambda h: tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)) + (1.,)

# ---------- vật liệu ----------
def mat(name, color='#ffffff', rough=.4, metal=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = rgb(color); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    for a, v in k.items(): p.inputs[a.replace('_', ' ')].default_value = v
    return m
def nodes(m): t = m.node_tree; return t.nodes, t.links, t.nodes['Principled BSDF']
def emit(name, color, s):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = rgb(color); e.inputs[1].default_value = s; o = n.new('ShaderNodeOutputMaterial'); l.new(e.outputs[0], o.inputs[0]); m['e'] = 1; return m
def setE(m, s, c=None):
    e = next(x for x in m.node_tree.nodes if x.type == 'EMISSION'); e.inputs[1].default_value = s
    if c: e.inputs[0].default_value = rgb(c)

def body_mat(name, stops, rough=.36):
    m = mat(name, '#ffffff', rough, Coat_Weight=.25, Coat_Roughness=.18); n, l, p = nodes(m)
    tc, sp, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB'); mr = n.new('ShaderNodeMapRange'); mr.inputs[2].default_value = 18
    l.new(tc.outputs['Object'], sp.inputs[0]); l.new(sp.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color'])
    e = r.color_ramp.elements; e[0].position, e[0].color = stops[0][0], rgb(stops[0][1]); e[1].position, e[1].color = stops[-1][0], rgb(stops[-1][1])
    for q, c in stops[1:-1]: z = e.new(q); z.color = rgb(c)
    no, bp = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'); no.inputs['Scale'].default_value = 38; bp.inputs['Strength'].default_value = .035; bp.inputs['Distance'].default_value = .02
    l.new(tc.outputs['Object'], no.inputs[0]); l.new(no.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], p.inputs['Normal']); return m
BODY = {'xanh': body_mat('xanh', [(0, '#1c5fb8'), (.45, '#5fa3e0'), (.95, '#e6f1fb')]), 'trang': body_mat('trang', [(0, '#eef0f1'), (1, '#f8f8f7')]), 'den': body_mat('den', [(0, '#15171b'), (1, '#24272d')], .42)}
chrome = mat('chrome', '#e8eaee', .12, 1); neckW = mat('neck', '#f6f7f8', .3, Coat_Weight=.3, Subsurface_Weight=.12, Subsurface_Scale=.3); neckB = mat('neckB', '#1d2025', .35, Coat_Weight=.3)
brW = mat('brW', '#ffffff', .35, Transmission_Weight=.25, Subsurface_Weight=.2, Subsurface_Scale=.1); brB = mat('brB', '#3f93e6', .35, Transmission_Weight=.2)
inkL = mat('inkL', '#ffffff', .4); inkD = mat('inkD', '#2a4a7c', .4); inkG = mat('inkG', '#c9ced6', .3, .6); btn = mat('btn', '#dfe9f5', .25, Coat_Weight=.5); btnD = mat('btnD', '#33373e', .3, Coat_Weight=.4)
water = mat('water', '#ffffff', .0, Transmission_Weight=1, IOR=1.33); glass = mat('glass', '#ffffff', .01, Transmission_Weight=1, IOR=1.45)

def clear_shadow(m, k=.86):  # nước, kính: cho nắng đi qua thay vì đổ bóng đen
    n, l = m.node_tree.nodes, m.node_tree.links; o = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); p = n['Principled BSDF']; mx, tr, lp = n.new('ShaderNodeMixShader'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeLightPath'); tr.inputs[0].default_value = (k, k, k, 1)
    ad = n.new('ShaderNodeMath'); ad.operation = 'MAXIMUM'; l.new(lp.outputs['Is Shadow Ray'], ad.inputs[0]); l.new(lp.outputs['Is Diffuse Ray'], ad.inputs[1]); l.new(ad.outputs[0], mx.inputs[0]); l.new(p.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
clear_shadow(water); clear_shadow(glass)

# ---------- hình khối ----------
def mesh(name, v, f, m, smooth=True, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, x)) for x in v], [], f); me.update()
    o = bpy.data.objects.new(name, me); COL.objects.link(o)
    for q in (m if isinstance(m, list) else [m]): me.materials.append(q)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if parent: o.parent = parent
    return o
def empty(name, parent=None): o = bpy.data.objects.new(name, None); COL.objects.link(o); o.parent = parent; return o
def fine(prof, k=8):
    P = [np.array(p, float) for p in prof]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(k): t = j / k; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [P[-2]]
def lathe(name, prof, m, n=96, parent=None, warp=None, sm=True):
    pr = prof; v, f = [], []
    for r, z in pr:
        for i in range(n):
            a = 2 * math.pi * i / n; q = warp(max(r, 0), z, a) if warp else max(r, 0); v.append((q * math.cos(a), q * math.sin(a), z))
    for j in range(len(pr) - 1):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return mesh(name, v, f, m, sm, parent)
def rbox(name, w, h, r, y0, y1, m, parent=None, bev=.03, R=None, n=10):
    """tấm bo góc nằm trên mặt trước (hướng -y); R: uốn theo thân tròn bán kính R"""
    ring = lambda w, h, r: [(sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + 90 * k / n) for k in range(n + 1)]]
    lay = [(ring(w, h, r), y0), (ring(w, h, r), y1 + bev), (ring(w - 2 * bev * .3, h - 2 * bev * .3, r - bev * .3), y1 + bev * .3), (ring(w - 2 * bev, h - 2 * bev, r - bev), y1), (ring((w - 2 * bev) * .6, (h - 2 * bev) * .6, max(.001, (r - bev) * .6)), y1), (ring(.002, .002, .0005), y1)]
    v, f = [], []; N = len(lay[0][0])
    for q, y in lay:
        for x, z in q: v.append((R_(x, y, R) + (z,)) if R else (x, y, z))
    for j in range(len(lay) - 1):
        for i in range(N): f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    return mesh(name, v, f, m, True, parent)
def R_(x, y, R): a = x / R; d = R - y; return (d * math.sin(a), -d * math.cos(a))  # y âm là nhô ra
FONT = None
for p in (os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'BeVietnamPro-ExtraBold.ttf'), '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
    if os.path.exists(p): FONT = bpy.data.fonts.load(p); break
def label(text, size, z, m, R, parent, out=.006):
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 6
    if FONT: c.font = FONT
    o = bpy.data.objects.new('t', c); COL.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    r = R(z)
    for q in me.vertices: x, y, _ = q.co; q.co = (*R_(x, -out, R(z + y)), z + y)
    me.materials.clear(); me.materials.append(m); o = bpy.data.objects.new('t', me); COL.objects.link(o); o.parent = parent; return o

HP = fine([(1.12, .02), (1.24, .2), (1.29, .9), (1.3, 3), (1.27, 7), (1.2, 11), (1.1, 14.5), (.99, 17), (.95, 17.5)], 10)
def Rz(z): return float(np.interp(z, [p[1] for p in HP], [p[0] for p in HP]))
def warp(r, z, a):  # lưng gợn sóng để cầm chắc
    b = max(0, math.sin(a)) ** 3; return r + .045 * b * math.sin(z * 4.2) * cl((z - 2) / 1.5) * cl((14 - z) / 1.5)
def bristles(parent, dark):
    rnd = random.Random(3); v, f, mi = [], [], []; tufts = []
    for j in range(11):
        z = 23.05 + j * .2; half = .43 * math.sqrt(max(0, 1 - ((z - 24.05) / 1.22) ** 2)); n = max(2, round(half * 2 / .2) + 1)
        for i in range(n): tufts.append(((i / (n - 1) - .5) * 2 * half, z, j))
    for tx, tz, j in tufts:
        core = abs(tx) < .24 and 1 < j < 9; L = .98 + (.1 if j > 8 else 0) - .1 * (core) + .05 * math.cos(tx * 5)
        for _ in range(52):
            a, q = rnd.random() * 6.283, math.sqrt(rnd.random()) * .082; x, z = tx + math.cos(a) * q, tz + math.sin(a) * q; sx, sz = (x - tx) * .32 + rnd.gauss(0, .012), (z - tz) * .32 + rnd.gauss(0, .012); l = L + rnd.gauss(0, .018); b = len(v); rr = .0088
            for (cx, cy, cz, rad) in ((x, -.3, z, rr), (x + sx * .5, -.3 - l * .6, z + sz * .5, rr), (x + sx, -.3 - l, z + sz, rr * .62)):
                for k in range(4): v.append((cx + rad * math.cos(k * 1.5708), cy, cz + rad * math.sin(k * 1.5708)))
            for s in (0, 4):
                for k in range(4): f.append((b + s + k, b + s + (k + 1) % 4, b + s + 4 + (k + 1) % 4, b + s + 4 + k)); mi.append(int(core))
            f.append((b + 8, b + 9, b + 10, b + 11)); mi.append(int(core))
    o = mesh('long', v, f, [brW, brB], True, parent); o.data.polygons.foreach_set('material_index', mi); return o
class Brush: pass
def brush(color):
    b = Brush(); g = b.g = empty('ban-chai-' + color); dark = color == 'den'; nm = neckB if dark else neckW
    b.body = lathe('than', [(0, .02), (.6, 0), (1.0, 0)] + [tuple(p) for p in HP] + [(.9, 17.53), (0, 17.53)], BODY[color], 128, g, warp)
    lathe('vien', [(.955, 17.5), (.985, 17.56), (.985, 17.78), (.955, 17.84), (.5, 17.84)], chrome, 96, g)
    lathe('viend', [(1.262, .42), (1.292, .45), (1.3, .56), (1.277, .6)], chrome, 128, g)
    h = b.head = empty('dau', g)
    lathe('co', [(.5, 17.9)] + [tuple(p) for p in fine([(.86, 17.9), (.9, 18.0), (.86, 18.6), (.7, 19.6), (.5, 20.8), (.38, 21.8), (.34, 22.6), (.33, 23.2)], 8)] + [(0, 23.25)], nm, 72, h)
    # đầu chải: tấm bầu dục
    v, f = [], []; n, L = 48, []
    for s, y in ((.0, .3), (.72, .28), (.93, .2), (1, .06), (1, -.16), (.95, -.26), (.86, -.3), (0, -.3)): L.append((s, y))
    for s, y in L:
        for i in range(n): a = 2 * math.pi * i / n; v.append((.58 * s * math.copysign(abs(math.cos(a)) ** .85, math.cos(a)), y, 24.05 + 1.38 * s * math.copysign(abs(math.sin(a)) ** .9, math.sin(a))))
    for j in range(len(L) - 1):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    mesh('dia', v, f, nm, True, h); bristles(h, dark)
    R = Rz(12.6); rbox('vnut', 1.16, 1.92, .57, .1, -.03, chrome, g, .03, R).location.z = 12.6; rbox('nut', 1.02, 1.78, .5, .1, -.075, btnD if dark else btn, g, .06, R).location.z = 12.6
    ic = inkL if color != 'trang' else inkD; label('⏻' if 0 else 'I', .5, 12.6, inkD if not dark else inkL, lambda z: R + .075, g)
    b.led = []
    for i, t in enumerate(('SẠCH SÂU', 'CHĂM NƯỚU', 'TRẮNG RĂNG')):
        z = 10.55 - i * .82; e = emit('led', '#7fd0ff', .0); b.led.append(e); q = rbox('led', .3, .1, .049, .1, -.012, e, g, .008, Rz(z)); q.location.z = z; label(t, .2, z - .29, ic, Rz, g)
    label('P/S', 1.0, 5.2, ic, Rz, g); label('S100 PRO', .3, 4.35, ic, Rz, g); return b
B = {k: brush(k) for k in ('xanh', 'trang', 'den')}

# ---------- phòng tắm buổi sáng ----------
cnt = mat('mat-ban', '#f3efe9', .16, Coat_Weight=.3); n, l, p = nodes(cnt)  # đá vân mây
tc, n1, n2, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB'); n1.inputs['Scale'].default_value = .045; n1.inputs['Detail'].default_value = 8; n1.inputs['Distortion'].default_value = 1.6; n2.inputs['Scale'].default_value = .3
l.new(tc.outputs['Object'], n1.inputs[0]); l.new(n1.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = .47, rgb('#f4f0ea'); e[1].position, e[1].color = .53, rgb('#f4f0ea'); z = e.new(.5); z.color = rgb('#c9beb0'); l.new(r.outputs[0], p.inputs['Base Color'])
mesh('ban', [(-90, -60, 0), (90, -60, 0), (90, 26, 0), (-90, 26, 0), (-90, -60, -3), (90, -60, -3)], [(0, 1, 2, 3), (4, 5, 1, 0)], cnt, False)
wallm = mat('tuong', '#dfe7e2', .22, Coat_Weight=.4); n, l, p = nodes(wallm)  # gạch thẻ men
bk, tc, bp = n.new('ShaderNodeTexBrick'), n.new('ShaderNodeTexCoord'), n.new('ShaderNodeBump'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], bk.inputs[0])
for k, q in (('Color1', '#cfe0da'), ('Color2', '#dbe8e2'), ('Mortar', '#f3f2ee')): bk.inputs[k].default_value = rgb(q)
for k, q in (('Scale', 1), ('Mortar Size', .12), ('Mortar Smooth', .4), ('Brick Width', 12), ('Row Height', 5)): bk.inputs[k].default_value = q
l.new(bk.outputs[0], p.inputs['Base Color']); bp.invert = True; bp.inputs['Distance'].default_value = .15; l.new(bk.outputs[1], bp.inputs['Height']); l.new(bp.outputs[0], p.inputs['Normal'])
wall = mesh('tuong', [(-90, 26, -3), (90, 26, -3), (90, 26, 90), (-90, 26, 90)], [(0, 1, 2, 3)], wallm, False)
towel = mat('khan', '#f3e4d6', .95, Sheen_Weight=.6); tb = mat('khan2', '#a9c9dc', .95, Sheen_Weight=.6); brass = mat('dong', '#d9a860', .25, 1); clay = mat('gom', '#e8ded2', .6); lf = mat('la', '#3f7040', .45, Transmission_Weight=.1, Subsurface_Weight=.15, Subsurface_Scale=.3); cup = mat('coc', '#f7f3ee', .25, Coat_Weight=.5)
def spiral(x, y, z, r, L, m):  # khăn cuộn
    v, f = [], []; N = 150
    for i in range(N):
        a = i / N * 4.2 * 6.283; q = .4 + (r - .4) * i / N; w = .06 * math.sin(i * 1.7)
        for s in (0, 1): v.append((x + (s - .5) * L + w, y + q * math.cos(a), z + q * math.sin(a)))
    for i in range(N - 1): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    o = mesh('khan', v, f, m); d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = .62; b = o.modifiers.new('b', 'BEVEL'); b.width = .2; b.segments = 3
spiral(20, 15, 3.6, 3.6, 17, towel); spiral(20, 8.2, 3.4, 3.4, 16, tb); spiral(20, 11.6, 9.4, 3.3, 15, towel)
def leaves(cx, cy, z0, cnt_, H, seed, size=3.4, spread=1.):
    rnd = random.Random(seed); v, f = [], []
    for s in range(cnt_):
        a = rnd.random() * 6.283; tilt = rnd.uniform(.12, .55) * spread; Ls = H * rnd.uniform(.7, 1.1); d = Vector((math.cos(a) * tilt, math.sin(a) * tilt, 1)).normalized(); K = 9
        for k in range(1, K + 1):
            t = k / K; p0 = Vector((cx, cy, z0)) + d * Ls * t + Vector((math.cos(a), math.sin(a), 0)) * t * t * H * .22 * spread; side = d.cross(Vector((math.cos(a + 1.57 * (k % 2 * 2 - 1)), math.sin(a + 1.57 * (k % 2 * 2 - 1)), .2))).normalized(); dr = (side * .8 + d * .5 + Vector((rnd.gauss(0, .25), rnd.gauss(0, .25), rnd.gauss(0, .2)))).normalized(); w = dr.cross(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), 1))).normalized(); sz = size * rnd.uniform(.7, 1.1) * (1.15 - .5 * t); b = len(v); up = dr.cross(w)
            for j in range(9): u = j / 8; ww = math.sin(math.pi * u ** .8) * .33 * sz; c = p0 + dr * u * sz + up * (-.18 * sz * u * u); v += [c - w * ww + up * ww * .3, c, c + w * ww + up * ww * .3]
            for j in range(8): q = b + 3 * j; f += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)]
        for k in range(12):
            for (t) in (k / 12, (k + 1) / 12): c = Vector((cx, cy, z0)) + d * Ls * t + Vector((math.cos(a), math.sin(a), 0)) * t * t * H * .22 * spread; v += [c + Vector((.09, 0, 0)), c + Vector((-.05, .08, 0)), c + Vector((-.05, -.08, 0))]
            q = len(v) - 6; f += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4), (q + 2, q, q + 3, q + 5)]
    return mesh('cay', v, f, lf)
lathe('chau', fine([(3.2, 0), (3.9, .6), (4.3, 4), (3.6, 8), (2.6, 9.6), (2.9, 10.4)], 8), clay, 64).location = (-19, 15, 0); leaves(-19, 15, 9, 11, 21, 4)
lathe('lo', fine([(2.2, 0), (2.4, .5), (2.4, 8), (2.1, 9), (.8, 9.6), (.7, 10.6)], 6), cup, 64).location = (-9.5, 17, 0); lathe('nap', [(1, 10.4), (1.05, 10.5), (1.05, 11.8), (.3, 11.9), (.3, 13.4), (0, 13.4)], brass, 48).location = (-9.5, 17, 0)
def torus(name, R, r, m, a0=0., a1=360., n=96, k=16, parent=None):
    v, f = [], []; full = a1 - a0 >= 360
    for i in range(n + (not full)):
        a = math.radians(a0 + (a1 - a0) * i / n)
        for j in range(k): q = 2 * math.pi * j / k; v.append(((R + r * math.cos(q)) * math.cos(a), (R + r * math.cos(q)) * math.sin(a), r * math.sin(q)))
    N = n if full else n
    for i in range(N):
        for j in range(k): i2 = (i + 1) % n if full else i + 1; f.append((i * k + j, i2 * k + j, i2 * k + (j + 1) % k, i * k + (j + 1) % k))
    if not full: f += [tuple(range(k))[::-1], tuple(n * k + j for j in range(k))]
    return mesh(name, v, f, m, True, parent)
mir = torus('guong', 17, .5, brass); mir.location = (4, 25.4, 40); mir.rotation_euler.x = math.pi / 2; q = lathe('mguong', [(17, 0), (0, .01)], mat('mirror', '#eef2f2', .02, 1), 96); q.location = (4, 25.6, 40); q.rotation_euler.x = math.pi / 2
gobo = leaves(-62, -26, 20, 16, 46, 9, 9, 1.3); gobo.visible_camera = False; gobo.visible_glossy = False

# đế sạc
base = empty('de'); lathe('de', [(0, 0), (2.5, 0), (2.75, .12), (2.8, .4), (2.72, 1.3), (2.5, 1.55), (1.5, 1.6), (1.42, 1.5), (1.4, 1.2), (0, 1.2)], neckW, 96, base); baseE = emit('denden', '#58e08a', 0); q = rbox('dened', .5, .1, .049, .1, -.012, baseE, base, .008, 2.76); q.location.z = .8
cv = bpy.data.curves.new('day', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = .16; sp_ = cv.splines.new('BEZIER'); sp_.bezier_points.add(2)
for q, c in zip(sp_.bezier_points, ((0, 2.6, .5), (6, 9, .17), (20, 6, .17))): q.co = c; q.handle_left_type = q.handle_right_type = 'AUTO'
cv.materials.append(neckW); co = bpy.data.objects.new('day', cv); COL.objects.link(co); co.parent = base

# vòng thời gian 4 vùng răng
arcs = []
for i in range(4): m = emit(f'vung{i}', '#2a8cff', 0); o = torus('vung', 5.2, .2, m, 90 - i * 90 - 86 + 0, 90 - i * 90 - 4, 40, 12); arcs.append((o, m))
ring0 = torus('ranh', 5.2, .13, mat('ranh', '#d7dde2', .3), 0, 360)

# bọt và nước
def ico(r=1, s=3):
    import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=s, radius=r); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return me
bub = bpy.data.materials.new('bot'); bub.use_nodes = True; n, l = bub.node_tree.nodes, bub.node_tree.links; n.clear(); o_, mx, tr, gl, lw = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeBsdfGlossy'), n.new('ShaderNodeLayerWeight'); gl.inputs['Roughness'].default_value = .02; gl.inputs[0].default_value = rgb('#eaf6ff'); lw.inputs[0].default_value = .22
ma = n.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .85; ma.inputs[2].default_value = .045; l.new(lw.outputs['Facing'], ma.inputs[0]); l.new(ma.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(gl.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o_.inputs[0])
sb = ico(); sb.materials.append(bub); bub2 = mat('bot-trang', '#ffffff', .22, Coat_Weight=.6, Alpha=.82); sf = ico(1, 2); sf.materials.append(bub2); sw = ico(1, 2); sw.materials.append(water)
rnd = random.Random(8); bubbles, drops, beads = [], [], []
def inst(me, col): o = bpy.data.objects.new('i', me); COL.objects.link(o); col.append(o); return o
for i in range(170): o = inst(sb, bubbles); o['s'] = (rnd.random() ** 2.6) * .3 + .035; o['p'] = (rnd.gauss(0, 1.5), rnd.uniform(-2.6, 1.2), rnd.uniform(0, 9)); o['v'] = rnd.uniform(.5, 1.5); o['k'] = rnd.random() * 6
foam = [] # đám bọt bám trên lông
for i in range(420): o = inst(sf if i % 3 else sb, foam); o.parent = B['xanh'].head; a = rnd.random() * 6.28; q = math.sqrt(rnd.random()); o.location = (.62 * q * math.cos(a), -1.18 - .42 * (1 - q * q) * rnd.random() - .05, 24.05 + 1.35 * q * math.sin(a)); s = .05 + rnd.random() ** 2 * .16; o.scale = (s, s, s)
for i in range(330): # hạt nước bám thân
    o = inst(sw, beads); o.parent = B['xanh'].g; z = rnd.uniform(1, 17.2); a = rnd.uniform(-math.pi, 0) if rnd.random() < .8 else rnd.uniform(0, math.pi); R = Rz(z); s = .035 + rnd.random() ** 3 * .13; o.location = (R * math.cos(a), R * math.sin(a), z); o.rotation_euler = (0, 0, a); o.scale = (s * .55, s, s * rnd.uniform(1, 1.5))
for i in range(420): o = inst(sw, drops); o['s'] = .03 + rnd.random() ** 3 * .15; o['a'] = rnd.random() * 6.283; o['e'] = rnd.uniform(.05, 1.25); o['v'] = rnd.uniform(9, 26); o['t'] = rnd.random(); o['z'] = rnd.gauss(0, 1.1)
# tia nước: ống gợn
def jet(t):
    v, f = [], []; N, K = 70, 28
    for i in range(N):
        z = 18 * i / (N - 1); r = .8 + .05 * math.sin(z * 2.1 + t * 30) + .04 * math.sin(z * 5.3 + t * 41) - .012 * (18 - z)
        for j in range(K): a = 6.283 * j / K; q = r * (1 + .08 * math.sin(3 * a + z * 1.3 + t * 12) + .05 * math.sin(5 * a - z * 2 + t * 19)); v.append((q * math.cos(a), q * math.sin(a), z))
    for i in range(N - 1):
        for j in range(K): f.append((i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j))
    f += [tuple(range(K))[::-1], tuple((N - 1) * K + j for j in range(K))]; return v, f
jv, jf = jet(0); jeto = mesh('tia', jv, jf, water); jeto.visible_glossy = False  # gương không soi thấy đầu tia nước bị cụt

# ---------- ánh sáng, máy quay ----------
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = rgb('#d9e8f5'); bg.inputs[1].default_value = .42
def light(kind, name, e, c, size=None): d = bpy.data.lights.new(name, kind); d.energy = e; d.color = rgb(c)[:3]; o = bpy.data.objects.new(name, d); COL.objects.link(o); return o
def aim(o, at): o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()
sun = light('SUN', 'nang', 6.5, '#ffd9a8'); sun.data.angle = math.radians(1.6)
key = light('AREA', 'cua-so', 26000, '#eaf3ff'); key.data.shape = 'RECTANGLE'; key.data.size = 50; key.data.size_y = 70; key.location = (-75, -20, 45); aim(key, (0, 0, 12))
rim = light('AREA', 'vien-sang', 5200, '#fff2e0'); rim.data.size = 14; rim.data.shape = 'RECTANGLE'; rim.data.size_y = 40; rim.location = (34, 16, 30); aim(rim, (0, 0, 13)); rim.visible_camera = False; key.visible_camera = False
# căn phòng phía sau máy quay, chỉ để gương và viền kim loại phản chiếu
def pan(name, x, z, w, h, y, c, e): o = mesh(name, [(x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2), (x + w / 2, y, z + h / 2), (x - w / 2, y, z + h / 2)], [(0, 1, 2, 3)], emit(name, c, e), False); o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False; return o
pan('phong', 0, 40, 400, 200, -130, '#e9dccb', .55); pan('cua', 26, 30, 62, 170, -127, '#cdb796', .56); pan('cua2', 26, 58, 44, 60, -126, '#bfa682', .52); pan('ke', -100, 20, 46, 150, -126, '#8fa79b', .5); pan('tranh', 92, 62, 44, 56, -126, '#6d8fae', .6); pan('tranh2', 92, 62, 34, 46, -125, '#f3ede2', .75); pan('cuaso', -46, 52, 46, 74, -128, '#ffffff', 2.6); pan('khung', -46, 52, 2.5, 74, -127, '#d8cbb8', .7); pan('khung2', -46, 52, 46, 2.5, -127, '#d8cbb8', .7)
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); COL.objects.link(cam); S.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.dof.use_dof = True; cd.clip_end = 1000

EDGE = [(k, SEC[k]['start'], SEC[k]['end']) for k in SEC] if SEC else []
END = spec.get('end', 30)
def shot_at(t):
    c = EDGE[0]
    for e in EDGE:
        if t >= e[1] - .12: c = e
    i = EDGE.index(c); a = 0 if i == 0 else c[1] - .12; b = EDGE[i + 1][1] - .12 if i + 1 < len(EDGE) else END
    return c[0], t - a, b - a
SH = (0, 0)  # lệch ống kính: chừa chỗ cho chữ mà không méo phối cảnh
SHIFT = {'mo': (0, .05), 'che': (-.115, 0), 'gio': (0, .09), 'nuoc': (0, .03), 'pin': (0, .06), 'ket': (0, .05)}
def look(pos, at, lens, fs, focus=None): cam.location = pos; aim(cam, at); cd.lens = lens; cd.shift_x, cd.shift_y = SH; cd.dof.aperture_fstop = fs; cd.dof.focus_distance = (Vector(focus or at) - Vector(pos)).length
def hide(o, h):
    o.hide_render = h
    for c in o.children: hide(c, h)
def orb(at, d, az, el): a, e = math.radians(az), math.radians(el); return (at[0] + d * math.cos(e) * math.sin(a), at[1] - d * math.cos(e) * math.cos(a), at[2] + d * math.sin(e))
def state(t):
    global SH
    k, u, L = shot_at(t); can = k == 'song' and t >= SEC['song']['lines'][1]['from'] - .1
    C.denoising_prefilter = 'ACCURATE' if can or k == 'nuoc' else 'FAST'  # bong bóng, giọt nước cần khử nhiễu kỹ hơn
    xem = 58 if can else 46 if k == 'nuoc' else 0  # cảnh bọt và nước: gương soi cửa sổ sáng để bong bóng, tia nước nổi lên
    for n_ in ('cua', 'cua2', 'tranh', 'tranh2'): bpy.data.objects[n_].hide_render = xem > 0
    for n_ in ('cuaso', 'khung', 'khung2'): bpy.data.objects[n_].location.x = xem
    SH = SHIFT.get(k, (0, 0)); p = u / L; x, w, d = B['xanh'], B['trang'], B['den']
    for b in B.values():
        b.g.location = (0, 0, 0); b.g.rotation_euler = (0, 0, 0); b.head.location = (0, 0, 0); hide(b.g, b is not x)
        for q in b.led: setE(q, .25, '#9fb4c8')
    for g in (bubbles, foam, beads, drops): [setattr(o, 'hide_render', True) for o in g]
    jeto.hide_render = True; hide(base, True); ring0.hide_render = True
    for o, m in arcs: o.hide_render = True
    setE(baseE, 0); az, el = -58, 34; sun.data.energy = 6.5; bg.inputs[1].default_value = .42; key.data.energy = 26000; rim.data.energy = 5200
    vib = math.sin(t * 2 * math.pi * 11.3) * .035
    if k == 'mo':  # ba bàn chải trong nắng sớm, máy quay tiến vào
        for b, q, r in ((w, (-6.6, 1.5, 0), 10), (d, (6.6, 1.5, 0), -10)): hide(b.g, False); b.g.location = q; b.g.rotation_euler.z = math.radians(r)
        e = ez(p); look((lerp(-7, 1.5, e), lerp(-66, -47, e), lerp(23, 17, e)), (0, 0, lerp(12.6, 13.2, e)), 50, 2.2, (0, -1, 13)); el = lerp(22, 32, e)
    elif k == 'song':
        l2 = SEC['song']['lines'][1]['from'] - (SEC['song']['start'] - .12)
        if u < l2 - .1:  # giới thiệu, xoay nhẹ
            q = u / (l2 - .1); x.g.rotation_euler.z = math.radians(lerp(-38, 6, out3(q))); SH = (0, .06); look((lerp(5, 2.5, q), lerp(-57, -52, ez(q)), 13), (0, 0, 12.2), 58, 2.4, (0, -1, 12)); setE(x.led[0], 2.5, '#7fd0ff')
        else:  # cận đầu chải rung, bọt bay
            q = (u - l2 + .1) / (L - l2 + .1); s = u - l2; x.head.location.x = vib; x.g.rotation_euler = (math.radians(-12), math.radians(16), math.radians(lerp(34, 52, q)))
            Q = Matrix.Rotation(x.g.rotation_euler.z, 3, 'Z') @ Matrix.Rotation(x.g.rotation_euler.y, 3, 'Y') @ Matrix.Rotation(x.g.rotation_euler.x, 3, 'X') @ Vector((0, -.6, 23.7))
            look(Q + Vector((lerp(-1.5, 1.5, q), lerp(-15.5, -12.5, q), lerp(1.2, .4, q))), Q + Vector((0, 0, .1)), 60, 4.5, Q + Vector((0, -.6, 0)))
            for i, o in enumerate(foam): o.hide_render = s < .2 + i / 420 * 1.2
            for o in bubbles:
                a = (s - o['k'] * .28) * o['v']; o.hide_render = s < o['k'] * .28; z = o['p'][2] * .12 + a * 1.7; g = o['s'] * out3(a * 3 + .1); o.scale = (g, g, g); o.location = Q + Vector((o['p'][0] * (.55 + .3 * a) + .15 * math.sin(a * 3 + o['k']), o['p'][1] * .55, z - 1.4))
                if z > 7: o.hide_render = True
    elif k == 'che':  # nút bấm và ba chế độ
        at = SEC['che']['lines'][0].get('at') or []; f0 = SEC['che']['start'] - .12; T = [spec['shots']['che'][i] - f0 for i in range(3)] if 'shots' in spec else [L * .38, L * .55, L * .8]
        x.g.rotation_euler.z = math.radians(lerp(-16, 12, p)); look((lerp(-4.5, 3.5, p), -19, lerp(14.2, 10.4, ez(p * 1.2))), (0, 0, lerp(11.9, 10.1, ez(p * 1.2))), 60, 3.2, (0, -1.25, 10.4))
        for i in range(3): on = out3((u - T[i]) * 5) if u > T[i] else 0; setE(x.led[i], .25 + 1.6 * on, ['#58b8ff', '#5fe39a', '#ffffff'][i] if on else '#9fb4c8')
    elif k == 'gio':  # vòng bốn vùng sáng dần
        x.g.rotation_euler.z = math.radians(lerp(12, -10, p)); e = ez(p); look(orb((0, 0, 9.5), lerp(58, 53, e), lerp(-16, 12, e), lerp(28, 24, e)), (0, 0, 9.6), 50, 2.8, (0, -1.2, 10)); ring0.hide_render = False; ring0.location.z = .14; x.head.location.x = vib * (u < L * .86)
        for i, (o, m) in enumerate(arcs): o.hide_render = False; o.location.z = .2; a = (u - .35 - i * (L - 1.1) / 4) / .45; setE(m, 9 * out3(a) if a > 0 else 0, '#2f97ff'); o.hide_render = a <= 0
        sun.data.energy = 4.5; key.data.energy = 17000; setE(x.led[0], 3, '#58b8ff')
    elif k == 'nuoc':  # tia nước xối vào thân
        x.g.rotation_euler = (math.radians(6), math.radians(52), math.radians(-8)); x.g.location = (-9.5, 0, 7.5); hit = Vector((1.0, 0, 15.6))
        look(hit + Vector((lerp(-6, 5, p), -31, lerp(2.5, 5, p))), hit + Vector((.3, 0, .2)), 50, 3.4, hit + Vector((0, -1, 0)))
        jeto.hide_render = False; v, _ = jet(t); jeto.data.vertices.foreach_set('co', [c for q in v for c in q]); jeto.data.update(); jeto.location = hit + Vector((0, 0, .75))
        for o in beads: o.hide_render = False
        for o in drops:
            o.hide_render = False; f = ((t * 1.15 + o['t']) % 1) * .62; V0 = Vector((math.cos(o['a']) * math.cos(o['e']), math.sin(o['a']) * math.cos(o['e']) * .8, math.sin(o['e']) * .75)) * o['v']; o.location = hit + Vector((o['z'] * .8, 0, .9 + o['z'] * -.6)) + V0 * f + Vector((0, 0, -60)) * f * f; vel = V0 + Vector((0, 0, -120)) * f; o.rotation_euler = vel.to_track_quat('Z', 'Y').to_euler(); g = o['s'] * (1 - .3 * f); st = 1 + vel.length * .035; o.scale = (g, g, g * st)
        el = 40; rim.data.energy = 11000
    elif k == 'pin':  # đứng trên đế sạc, nắng quét nhanh như nhiều ngày trôi qua
        hide(base, False); x.g.location.z = 1.2; c = p * 2.0 % 1; az = lerp(-95, -20, c); el = 16 + 30 * math.sin(math.pi * c); sun.data.energy = 7.5 * math.sin(math.pi * c) ** .6; key.data.energy = lerp(9000, 24000, math.sin(math.pi * c)); x.g.rotation_euler.z = math.radians(-6)
        look((lerp(9, 4, p), lerp(-57, -52, p), lerp(9, 11, p)), (0, 0, 11.6), 48, 2.5, (0, -1.2, 11)); setE(baseE, 12, '#58e08a'); setE(x.led[0], 2.5, '#58e08a')
    else:  # kết: ba màu
        for b, q, r in ((w, (-5.6, .8, 0), 8), (d, (5.6, .8, 0), -8)): hide(b.g, False); b.g.location = (q[0], q[1], 0); b.g.rotation_euler.z = math.radians(lerp(r - 50, r, out3(u / 1.3)))
        x.g.location.y = -1.5; x.g.rotation_euler.z = math.radians(lerp(-45, 0, out3(u / 1.3))); e = ez(p); look((lerp(4, 0, e), lerp(-54, -59, e), lerp(15, 16, e)), (0, 0, 9.2), 48, 2.8, (0, -2, 12))
        for b in B.values(): setE(b.led[0], 2.5, '#7fd0ff')
    sun.location = orb((0, 0, 0), 80, az, el); aim(sun, (0, 0, 0))

# ---------- kết xuất ----------
S.render.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = int(opt.get('spp', 32)); C.use_adaptive_sampling = True; C.adaptive_threshold = .04; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.denoising_prefilter = 'FAST'; C.denoising_quality = 'BALANCED'; C.max_bounces = 8; C.transmission_bounces = 8; C.transparent_max_bounces = 16; C.diffuse_bounces = 3; C.glossy_bounces = 4; C.caustics_reflective = C.caustics_refractive = False; C.sample_clamp_indirect = 4
S.render.use_persistent_data = True; S.view_settings.view_transform = 'AgX'
try: S.view_settings.look = 'AgX - High Contrast'
except Exception as e: print(e)
S.view_settings.exposure = float(opt.get('ev', .12)); WD = int(opt.get('w', 720)); S.render.resolution_x = WD; S.render.resolution_y = WD * 16 // 9; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 95
os.makedirs(OUT, exist_ok=True)
def ke_hoach():  # cảnh chỉ có máy quay trôi: dựng 1 trong 3 khung rồi nội suy (noi-khung.py); bọt: 1 trong 2; nước: dựng đủ
    n = math.ceil(END * FPS); tag = []
    for i in range(n):
        k = shot_at(i / FPS)[0]
        if k == 'song': k += str(int(i / FPS >= SEC['song']['lines'][1]['from'] - .1))
        tag.append(k)
    a = 0; out = []
    for i in range(1, n + 1):
        if i == n or tag[i] != tag[a]: out.append((a, i - 1, tag[a])); a = i
    return out
if 'at' in opt: fr = [round(float(a) * FPS) for a in opt['at'].split(',')]
elif 'thua' in opt:
    KH = ke_hoach(); st = int(opt['thua']); json.dump(KH, open(os.path.join(OUT, 'ke-hoach.json'), 'w')); fr = []
    for a, b, k in KH: fr += sorted(set(range(a, b + 1, {'nuoc': 1, 'song1': 2}.get(k, st))) | {b})
    m = int(opt.get('phan', 0)); fr = fr[m::int(opt.get('chia', 1))]; print('số khung cần dựng', len(fr), KH, flush=True)
else: fr = range(int(opt.get('from', 0)), int(opt.get('to', math.ceil(END * FPS))), int(opt.get('step', 1)))
for i in fr:
    f = os.path.join(OUT, f'f{i:04d}.jpg')
    if 'at' not in opt and os.path.exists(f): continue
    a = time.time(); state(i / FPS); S.render.filepath = f; bpy.ops.render.render(write_still=True); print('khung', i, round(time.time() - a, 1), flush=True)
