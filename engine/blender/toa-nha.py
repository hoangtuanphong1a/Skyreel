"""Cảnh toà nhà cao cấp lúc hoàng hôn, dựng bằng Blender Cycles (pip install bpy opencv-python-headless).
Chạy: python toa-nha.py <ảnh bầu trời 8k .png> <ảnh ra .png> [--w 1080] [--spp 160]
Bầu trời: belfast_sunset_puresky của Poly Haven (CC0). Toà nhà, cây, hồ là mô hình minh hoạ, tự dựng bằng code. Đơn vị: mét.
x sang phải, y ra xa, z lên cao; máy quay đứng ở gốc, nhìn về +y."""
import warnings; warnings.filterwarnings('ignore')
import bpy, math, sys, time, random, os
import numpy as np
from mathutils import Matrix, Vector
A = sys.argv[1:]; SKY, OUT = A[0], A[1]; opt = {A[i][2:]: A[i + 1] for i in range(2, len(A), 2)}
W = int(opt.get('w', 1080)); SPP = int(opt.get('spp', 160)); T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; COL = S.collection
rnd = random.Random(7); npr = np.random.default_rng(7)
def rgb(h): return tuple((lambda c: c / 12.92 if c < .04 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.,)

# ---------- vật liệu ----------
def mat(name, color, rough=.5, metal=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = rgb(color); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    for a, v in k.items(): p.inputs[a.replace('_', ' ')].default_value = v
    return m
def nd(m): t = m.node_tree; return t.nodes, t.links, t.nodes['Principled BSDF']
def emit(name, color, s):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = rgb(color); e.inputs[1].default_value = s; o = n.new('ShaderNodeOutputMaterial'); l.new(e.outputs[0], o.inputs[0]); return m
def van(m, c1, c2, scale=(1, 1, 1), ns=3., detail=8, rough=None, bump=0, dist=.6):
    """vân đá, vân gỗ: nhiễu kéo giãn theo trục, đổi màu, đổi độ bóng, gờ nhẹ"""
    n, l, p = nd(m); g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = ns; no.inputs['Detail'].default_value = detail; no.inputs['Distortion'].default_value = dist
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = rgb(c1); r.color_ramp.elements[1].color = rgb(c2)
    l.new(g.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], no.inputs['Vector']); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color'])
    if rough: q = n.new('ShaderNodeMapRange'); q.inputs[3].default_value, q.inputs[4].default_value = rough; l.new(no.outputs[0], q.inputs[0]); l.new(q.outputs[0], p.inputs['Roughness'])
    if bump: b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .02; l.new(no.outputs[0], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal'])
    return m
def kinh(name, tint, ior=1.5, bump=.0):
    """kính mỏng: phản chiếu theo góc nhìn, còn lại nhìn xuyên qua"""
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o, mx, tr, gl, fr = (n.new('ShaderNode' + k) for k in ('OutputMaterial', 'MixShader', 'BsdfTransparent', 'BsdfAnisotropic', 'Fresnel'))
    tr.inputs[0].default_value = rgb(tint); gl.inputs['Roughness'].default_value = .015; fr.inputs[0].default_value = ior
    if bump: no, b, g = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'), n.new('ShaderNodeNewGeometry'); no.inputs['Scale'].default_value = .35; b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .05; l.new(g.outputs['Position'], no.inputs[0]); l.new(no.outputs[0], b.inputs['Height']); l.new(b.outputs[0], gl.inputs['Normal'])
    ma = n.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = 1.25; ma.inputs[2].default_value = 0; ma.use_clamp = True; l.new(fr.outputs[0], ma.inputs[0]); l.new(ma.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(gl.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0]); return m
trang = van(mat('trang', '#e9e4da', .38), '#ddd6ca', '#f1ede5', (.3, .3, 1), 1.2, 6, (.3, .5))
dong = mat('dong', '#8a5a32', .28, 1); dongT = mat('dongT', '#2c2019', .35, .9)
goTran = van(mat('goTran', '#8a5a36', .45), '#5d3820', '#a06b40', (.25, 6, 1), 2.4, 9, (.35, .55))
da = van(mat('da', '#c9b699', .45), '#a8906d', '#d9c8ab', (.35, .35, 5), 1.3, 10, (.3, .6), .15); daToi = mat('daToi', '#3a3733', .3)
kinhT = kinh('kinhT', '#c9d3d2', 1.52, .10); kinhL = kinh('kinhL', '#dfeae7', 1.45)
tuong = [mat('t%d' % i, c, .8) for i, c in enumerate(['#cdbfa9', '#a89b88', '#5d5147', '#d8d0c3', '#7a4f33'])]; san = mat('san', '#6b4a31', .35); remM = mat('rem', '#efe6d6', .9, Transmission_Weight=.0)
vai = mat('vai', '#e6e0d4', .9); vaiT = mat('vaiT', '#4a4b4d', .9); tranh = [mat('tr%d' % i, c, .6) for i, c in enumerate(['#20303a', '#b5703a', '#d9cdb8'])]
AM = ['#ffb066', '#ffc182', '#ffa552', '#ffd3a0']; sangT = [emit('s%d' % i, AM[i % 4], v) for i, v in enumerate([26, 38, 15, 30, 10])]; tranS = [emit('ts%d' % i, c, v) for i, (c, v) in enumerate([('#ffb877', 1.5), ('#ffc48c', 1.0), ('#ffa862', 2.1), ('#ffcf9e', .6)])]; den = emit('den', '#ffb46a', 26); led = emit('led', '#ffb060', 7); denM = emit('denM', '#ffc890', 60); denB = emit('denB', '#ffbe80', 13)
la = van(mat('la', '#3f5a2a', .42, Transmission_Weight=0), '#1f3a18', '#567a35', (1, 1, 1), 2.5, 3, (.3, .55)); la2 = van(mat('la2', '#4a6a30', .4), '#2a4a1c', '#6d8f42', (1, 1, 1), 1.5, 3, (.3, .5)); than = van(mat('than', '#75685a', .85), '#5a4d40', '#968a7a', (1, 1, 6), 4, 6, None, .5)
def xuyen(m, c):  # lá cho ánh sáng đi qua một phần
    n, l, p = nd(m); t, a = n.new('ShaderNodeBsdfTranslucent'), n.new('ShaderNodeMixShader'); t.inputs[0].default_value = rgb(c); a.inputs[0].default_value = .3; o = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); l.new(p.outputs[0], a.inputs[1]); l.new(t.outputs[0], a.inputs[2]); l.new(a.outputs[0], o.inputs[0])
xuyen(la, '#6f9a35'); xuyen(la2, '#8fb548')
def latDa(name, c1, c2, w, h, rough, goc=0):
    m = mat(name, c1, .3); n, l, p = nd(m); g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = goc; b = n.new('ShaderNodeTexBrick'); b.offset = .5; b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = w; b.inputs['Row Height'].default_value = h; b.inputs['Mortar Size'].default_value = .006; b.inputs['Color1'].default_value = rgb(c1); b.inputs['Color2'].default_value = rgb(c2); b.inputs['Mortar'].default_value = rgb('#0d0c0b')
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .9; no.inputs['Detail'].default_value = 9; mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value, mr.inputs[2].default_value = .35, .68; mr.inputs[3].default_value, mr.inputs[4].default_value = rough
    mx = n.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .5; bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .4; bu.inputs['Distance'].default_value = .006; bu.invert = True
    l.new(g.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], b.inputs['Vector']); l.new(g.outputs['Position'], no.inputs['Vector']); l.new(b.outputs['Color'], mx.inputs[1]); l.new(no.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], p.inputs['Base Color']); l.new(no.outputs[0], mr.inputs[0]); l.new(mr.outputs[0], p.inputs['Roughness']); l.new(b.outputs['Fac'], bu.inputs['Height']); l.new(bu.outputs[0], p.inputs['Normal']); return m
sanDa = latDa('sanDa', '#b3a48f', '#a19280', 1.8, .9, (.10, .42)); gachHo = latDa('gachHo', '#0f3b46', '#0c313c', .3, .3, (.2, .3))

# ---------- hình khối ----------
def mesh(name, v, f, mats, mi=None, smooth=False, add=True):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(v, float).tolist(), [], [tuple(map(int, q)) for q in f])
    for m in (mats if isinstance(mats, list) else [mats]): me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index', np.asarray(mi, 'i'))
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.update(); return put(me) if add else me
def put(me, loc=(0, 0, 0), rz=0, s=1, sx=1):
    o = bpy.data.objects.new(me.name, me); o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((s * sx, s, s, 1)); COL.objects.link(o); return o
class G:  # gom nhiều khối vào một lưới
    def __init__(s): s.v, s.f, s.m, s.mats = [], [], [], []
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s, v, f, m): b = len(s.v); s.v += [tuple(q) for q in v]; s.f += [tuple(b + i for i in q) for q in f]; s.m += [s.mi(m)] * len(f)
    def box(s, c, d, m, a=0):
        x, y, z = (q / 2 for q in d); ca, sa = math.cos(a), math.sin(a); v = [(c[0] + i * x * ca - j * y * sa, c[1] + i * x * sa + j * y * ca, c[2] + k * z) for k in (-1, 1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        s.add(v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
    def tube(s, p, r, m, n=8):
        p = [Vector(q) for q in p]; r = r if isinstance(r, list) else [r] * len(p); v = []
        for i, q in enumerate(p):
            d = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); a = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); b = d.cross(a); v += [q + (a * math.cos(t) + b * math.sin(t)) * r[i] for t in (k / n * 2 * math.pi for k in range(n))]
        s.add(v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(p) - 1) for k in range(n)] + [tuple(range((len(p) - 1) * n, len(p) * n))], m)
    def ball(s, c, r, m, sz=1): s.tube([(c[0], c[1], c[2] - r * sz * math.cos(t)) for t in np.linspace(.01, math.pi - .01, 9)], [r * math.sin(t) for t in np.linspace(.01, math.pi - .01, 9)], m, 14)
    def out(s, name, smooth=False, add=True): return mesh(name, s.v, s.f, s.mats, s.m, smooth, add)
def dai(rings, dong=True):
    """nối các vòng điểm [K, N, 3] thành dải mặt"""
    K, N = len(rings), len(rings[0]); i, j = np.meshgrid(np.arange(K - 1), np.arange(N if dong else N - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); k = (j + 1) % N; return np.concatenate(rings), np.stack([i * N + j, i * N + k, (i + 1) * N + k, (i + 1) * N + j], 1)

# ---------- toà tháp: mặt bằng bo cong, ban công uốn sóng theo từng tầng ----------
def thap(cx, cy, a, b, nt, z0, hT=3.6, pha=0., rz=0., nv=6):
    N = 200; th = np.arange(N) / N * 2 * np.pi; e = 2 / 3.1; P = np.stack([a * np.sign(np.cos(th)) * np.abs(np.cos(th)) ** e, b * np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e], 1)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(P, -1, 0) - P, axis=1))]; u = np.linspace(0, L[-1], N, endpoint=False); Q = np.r_[P, P[:1]]; P = np.stack([np.interp(u, L, Q[:, i]) for i in (0, 1)], 1)
    d = np.roll(P, -1, 0) - np.roll(P, 1, 0); d /= np.linalg.norm(d, axis=1)[:, None]; nr = np.stack([d[:, 1], -d[:, 0]], 1); t = np.arange(N) / N * 2 * np.pi
    root = Matrix.Translation((cx, cy, z0)) @ Matrix.Rotation(rz, 4, 'Z')
    def vong(off, z): return np.c_[P + nr * np.broadcast_to(np.asarray(off), (N,))[:, None], np.full(N, z)]
    # vài mẫu tầng có nội thất, dùng lại nhiều lần
    mau = []
    for q in range(nv):
        g = G(); r = random.Random(q * 7 + 3); H = hT - .5; v, f = dai([vong(0, 0), vong(0, H)]); g.add(v, f, kinhT)
        for i in range(0, N, 5):  # đố kính
            c = P[i] + nr[i] * .04; g.box((c[0], c[1], H / 2), (.07, .16, H), dongT, math.atan2(nr[i][1], nr[i][0]) + math.pi / 2)
        for z in (.05, H - .04): v, f = dai([vong(.05, z - .05), vong(.05, z + .05)]); g.add(v, f, dongT)
        cut = [0]
        while cut[-1] < N - 14: cut.append(cut[-1] + r.choice([10, 13, 16, 20]))
        cut[-1] = N; SÂU = 6.5
        for i0, i1 in zip(cut, cut[1:]):
            ii = np.arange(i0, i1 + 1) % N; ngoai, trong = P[ii] - nr[ii] * .1, P[ii] - nr[ii] * SÂU; n = len(ii); z = lambda p, h: np.c_[p, np.full(len(p), h)]
            w = r.choice(tuong); g.add(*dai([z(trong, 0), z(trong, H)], False), w)  # tường sau
            for k in (0, -1): g.add([(*ngoai[k], 0), (*trong[k], 0), (*trong[k], H), (*ngoai[k], H)], [(0, 1, 2, 3)], r.choice(tuong[:4]))
            sang = r.random() < .72
            if sang: g.add(*dai([z(P[ii] - nr[ii] * .3, H - .01), z(trong, H - .01)], False), r.choice(tranS))
            if sang:  # hắt trần: dải sáng sát tường sau và ô đèn âm
                s = r.choice(sangT); pa, pb = P[ii] - nr[ii] * (SÂU - .55), P[ii] - nr[ii] * (SÂU - .15); g.add(*dai([z(pa, H - .03), z(pb, H - .03)], False), s)
                for k in range(2, n - 1, 4):
                    for dd in (1.6, 3.8): c = P[ii[k]] - nr[ii[k]] * dd; g.box((c[0], c[1], H - .03), (.22, .22, .03), denM)
            m = ii[n // 2]; ang = math.atan2(nr[m][1], nr[m][0]) + math.pi / 2; at = lambda dd, s=0: P[m] - nr[m] * dd + d[m] * s
            c = at(SÂU - .1); g.box((*c, 1.65), (r.uniform(1.2, 2.6), .06, r.uniform(.9, 1.4)), r.choice(tranh), ang)  # tranh
            c = at(3.4, r.uniform(-1, 1)); sf = r.choice([vai, vaiT]); g.box((*c, .3), (2.8, 1, .42), sf, ang); c2 = c - nr[m] * .45; g.box((*c2, .6), (2.8, .22, .55), sf, ang)
            c = at(2.4, r.choice([-2.3, 2.3])); g.tube([(*c, 0), (*c, 1.45)], .025, dongT, 6); g.tube([(*c, 1.4), (*c, 1.75)], [.24, .17], den if sang else vai, 12)
            c = at(2.2, 0); g.box((*c, .2), (1.2, .7, .32), daToi, ang)
            for side in (0, -1):  # rèm hai bên, gấp nếp
                if r.random() < .75:
                    m1 = r.choice([2, 3, 5]); jj = ii[:m1 + 1] if side == 0 else ii[-m1 - 1:]; x = np.linspace(0, 1, m1 * 8 + 1); pts = np.stack([np.interp(x, np.linspace(0, 1, m1 + 1), (P[jj] - nr[jj] * .35)[:, k]) for k in (0, 1)], 1); pts += nr[jj[0]] * (np.sin(x * m1 * 8 * 1.6) * .06)[:, None]; g.add(*dai([z(pts, 0), z(pts, H)], False), remM)
        g.add(vong(-.1, .01), [tuple(range(N))], san); mau.append(g.out('tang%d' % q, add=False))
    sl, vk, tv = G(), [], []
    for k in range(nt + 1):
        z = k * hT; f = k / nt; o = 1.55 + .85 * np.sin(2 * t + k * .23 + pha) + .45 * np.sin(3 * t - k * .15 + 1); o *= .55 + .45 * math.sin(math.pi * min(1, .25 + f * .75)); o = np.maximum(o, .35)
        if k == nt: o = np.full(N, 1.2)
        pr = [(-8, 0), (-.14, 0), (-.03, -.05), (0, -.14), (0, -.32), (-.05, -.43), (-.16, -.47)]; rings = [vong(-8., z)] + [vong(o + x, z + y) for x, y in pr[1:]]
        v, fa = dai(rings); b0 = len(sl.v); sl.add(v, fa[:N], da); 
        v, fa = dai(rings[1:]); sl.add(v, fa, trang); v, fa = dai([vong(o - .16, z - .47), vong(-8., z - .47)]); sl.add(v, fa, goTran)
        v, fa = dai([vong(o - .30, z - .475), vong(o - .24, z - .475)]); sl.add(v, fa, led)
        for i in range(2, N, 10):  # đèn âm trần ban công
            if o[i] > 1.3: c = P[i] + nr[i] * o[i] * .5; sl.box((c[0], c[1], z - .48), (.10, .10, .02), denB)
        if k < nt:
            v, fa = dai([vong(o - .12, z), vong(o - .12, z + 1.12)]); sl.add(v, fa, kinhL); v, fa = dai([vong(o - .15, z + 1.12), vong(o - .09, z + 1.12), vong(o - .09, z + 1.16), vong(o - .15, z + 1.16), vong(o - .15, z + 1.12)]); sl.add(v, fa, dong)
            m = root @ Matrix.Translation((0, 0, z + .01)) @ Matrix.Diagonal((-1 if k % 2 else 1, -1 if (k // 2) % 2 else 1, 1, 1)); ob = bpy.data.objects.new('t', mau[rnd.randrange(nv)]); ob.matrix_world = m; COL.objects.link(ob)
    # đỉnh tháp: vương miện nan đồng có đèn hắt
    z = nt * hT
    for i in range(0, N, 2): c = P[i] - nr[i] * .6; sl.box((c[0], c[1], z + 3.4), (.09, .5, 6.8), dong, math.atan2(nr[i][1], nr[i][0]) + math.pi / 2)
    for h, r0 in ((6.8, -.2), (7.1, -.2)): pass
    v, fa = dai([vong(-1.1, z + 6.7), vong(-.2, z + 6.7), vong(-.2, z + 7.1), vong(-1.1, z + 7.1), vong(-1.1, z + 6.7)]); sl.add(v, fa, trang); v, fa = dai([vong(-2.6, z), vong(-2.6, z + 6)]); sl.add(v, fa, da); v, fa = dai([vong(-1.7, z + .05), vong(-1.4, z + .05)]); sl.add(v, fa, emit('hatDinh', '#ffae5c', 22))
    ob = sl.out('san'); ob.matrix_world = root
    return P, nr, vong
Z0 = 11.2; CY = 116
thap(0, CY, 19, 13, 29, Z0); thap(50, 196, 17, 12.5, 26, 9, pha=2., rz=.35, nv=3); thap(-62, 235, 17, 13, 30, 9, pha=4., rz=-.3, nv=3)

# ---------- sảnh đón ----------
g = G()
def bo(cx, cy, a, b, z, n=160, e=2 / 3.6): t = np.arange(n) / n * 2 * np.pi; return np.c_[cx + a * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** e, cy + b * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** e, np.full(n, z)]
R = [(1, 0), (0, .10), (0, .55), (.12, .72), (.5, .8)]; rings = [bo(0, CY - 2, 31 - x, 23 - x, 8.7 + y) for x, y in R]; v, f = dai(rings); g.add(v, f, trang); g.add(bo(0, CY - 2, 30.5, 22.5, 9.5), [tuple(range(160))], da); g.add(bo(0, CY - 2, 30, 22, 8.7), [tuple(range(160))], goTran)
v, f = dai([bo(0, CY - 2, 29.6, 21.6, 8.69), bo(0, CY - 2, 29.4, 21.4, 8.69)]); g.add(v, f, led)
v, f = dai([bo(0, CY, 24, 16, .5), bo(0, CY, 24, 16, 8.7)]); g.add(v, f, kinhL)
for i, q in enumerate(bo(0, CY, 24.05, 16.05, 4.6)):
    if i % 3 == 0: g.box(q, (.1, .1, 8.2), dongT)
g.box((0, CY + 6, 4.6), (34, .6, 8.2), da)
for x in np.arange(-16.5, 16.6, .5): g.box((x, CY + 5.6, 4.6), (.16, .25, 8.2), da)
for x in np.arange(-16, 16.1, 1): g.box((x, CY + 5.2, .56), (.5, .15, .06), denM)
for x in (-23, -13.5, -7.5, 7.5, 13.5, 23): g.tube([(x, CY - 21, 0), (x, CY - 21, 8.7)], .42, da, 28)
for x in np.arange(-26, 26.1, 2.6):
    for y in np.arange(CY - 22, CY - 15, 2.3): g.tube([(x, y, 8.66), (x, y, 8.68)], .09, denM, 10)
rr = random.Random(2)
for i in range(150):  # đèn chùm: trăm giọt thuỷ tinh thả theo vòng xoắn
    a = i * .42; r0 = 3.2 * math.sqrt(i / 150); g.ball((r0 * math.cos(a), CY - 8 + r0 * math.sin(a), 7.6 - 3.3 * (1 - i / 150) - rr.random() * .5), .085, den)
for x in (-12, -6, 6, 12): g.box((x, CY - 9, .85), (3.2, 1.2, .7), vai); g.box((x, CY - 8.4, 1.3), (3.2, .3, .9), vai); g.tube([(x + 2.3, CY - 9, .5), (x + 2.3, CY - 9, 2)], .03, dong); g.tube([(x + 2.3, CY - 9, 1.9), (x + 2.3, CY - 9, 2.4)], [.4, .28], den, 16)
for i in range(4): g.box((0, CY - 24 - i * .5, .42 - i * .12), (60, 1 + 0, .12), da); g.box((0, CY - 24.45 - i * .5, .37 - i * .12), (60, .03, .02), led)
g.box((0, CY - 2, .24), (62, 44, .5), sanDa); g.out('sanh')

# ---------- hồ phản chiếu, sân đá ----------
HX, Y0, Y1 = 4.6, -4., 84.; g = G()
for s in (-1, 1): g.box((s * (HX + 22), 60, -.12), (44, 180, .24), sanDa); g.box((s * (HX + .16), (Y0 + Y1) / 2, -.02), (.42, Y1 - Y0, .12), daToi); g.box((s * (HX + .02), (Y0 + Y1) / 2, -.13), (.05, Y1 - Y0, .03), led)
g.box((0, Y1 + 7, -.12), (2 * HX, 14, .24), sanDa); g.box((0, (Y0 + Y1) / 2, -1.25), (2 * HX, Y1 - Y0, .1), gachHo); g.box((0, Y1, -.6), (2 * HX, .1, 1.2), gachHo)
for s in (-1, 1): g.box((s * HX, (Y0 + Y1) / 2, -.65), (.06, Y1 - Y0, 1.1), gachHo)
for y in np.arange(4, Y1, 6):
    for s in (-1, 1): g.box((s * (HX - .06), y, -.75), (.06, .3, .16), emit('hoDen', '#cfe6e6', 3) if y == 4 and s < 0 else bpy.data.materials['hoDen'])
g.out('san')
nuoc = mat('nuoc', '#ffffff', .0, Transmission_Weight=1., IOR=1.33); n, l, p = nd(nuoc); geo = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .55, 1); n1 = n.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.7; n1.inputs['Detail'].default_value = 3; bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .075; bu.inputs['Distance'].default_value = .05
l.new(geo.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], n1.inputs['Vector']); l.new(n1.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], p.inputs['Normal']); tr, mx, lp = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeLightPath'); o = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); tr.inputs[0].default_value = (.75, .9, .92, 1)
l.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); l.new(p.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0]); mesh('nuoc', [(-HX, Y0, -.09), (HX, Y0, -.09), (HX, Y1, -.09), (-HX, Y1, -.09)], [(0, 1, 2, 3)], nuoc)

# ---------- cây ----------
def cau(sd, H):  # cau vua: thân thẳng phình nhẹ, tàu lá rủ
    r = random.Random(sd); g = G(); zz = np.linspace(0, H, 14); g.tube([(math.sin(z * .2 + sd) * .06, 0, z) for z in zz], [.27 + .05 * math.sin(z / H * 3) - .1 * z / H for z in zz], than, 14); g.tube([(0, 0, H - .1), (0, 0, H + 1.5)], [.17, .11], la2, 12)
    for i in range(24):
        a = i * 2.4 + r.random() * .3; el = r.uniform(-.25, 1.25); Lf = r.uniform(3.4, 4.3); p = Vector((0, 0, H + 1.35)); pts = [p.copy()]; e = el
        for k in range(14): p = p + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * Lf / 14; e -= .075 + .045 * k / 14 * 2; pts.append(p.copy())
        g.tube(pts, [.035 * (1 - k / 16) for k in range(15)], la2, 5); side = Vector((-math.sin(a), math.cos(a), 0)); v, f = [], []
        for k in range(120):
            u = .1 + .9 * k / 120; x = u * 14; j = min(13, int(x)); q = pts[j].lerp(pts[j + 1], x - j); fw = (pts[j + 1] - pts[j]).normalized(); up = side.cross(fw); up = up if up.z > 0 else -up; ll = (.85 * math.sin(math.pi * min(1, u * .82 + .16)) + .12) * r.uniform(.85, 1.1)
            for s in (-1, 1):
                dr = (side * s * .82 + fw * .55 + up * r.uniform(.05, .4)).normalized(); w = fw * .02; b = len(v); c = q + dr * ll * .5; e2 = q + dr * ll + Vector((0, 0, -ll * r.uniform(.25, .5))); v += [q - w, q + w, c - w * 1.2, c + w * 1.2, e2]; f += [(b, b + 1, b + 3, b + 2), (b + 2, b + 3, b + 4)]
        g.add(v, f, la)
    return g.out('cau%d' % sd, True, add=False)
def cayTan(sd, H):  # cây tán: cành chia nhánh, lá thật từng chiếc
    r = random.Random(sd); g = G(); tip = []
    def nhanh(p, d, L, rad, lv):
        pts = [p.copy()]
        for k in range(5): d = (d + Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.4, .7))) * .16).normalized(); p = p + d * L / 5; pts.append(p.copy()); lv >= 2 and tip.append((p.copy(), .5))
        g.tube(pts, [rad * (1 - .09 * k) for k in range(6)], than, 7 if lv < 2 else 5)
        if lv == 4: tip.append((p, .75)); return
        for i in range(3 if lv else 4): a = i * 2.1 + r.random(); q = d.orthogonal().normalized(); q.rotate(Matrix.Rotation(a, 3, d)); nhanh(p, (d * .72 + q * r.uniform(.55, .85) + Vector((0, 0, .12))).normalized(), L * r.uniform(.62, .78), rad * .58, lv + 1)
    nhanh(Vector((0, 0, 0)), Vector((0, 0, 1)), H * .36, .16, 0); v, f = [], []
    for p, s in tip:
        for _ in range(26):
            q = p + Vector((r.gauss(0, s * .5), r.gauss(0, s * .5), r.gauss(0, s * .35))); a = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(-.3, .6))).normalized(); b = a.cross(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(1, .6)))).normalized(); k = r.uniform(.07, .12); n = len(v); v += [q, q + a * k + b * k * .45, q + a * k * 2.1, q + a * k - b * k * .45]; f.append((n, n + 1, n + 2, n + 3))
    g.add(v, f, la); return g.out('tan%d' % sd, True, add=False)
def bui(sd, n=1500):  # bụi thấp cắt tỉa, lá nhỏ
    r = random.Random(sd); v, f = [], []
    for _ in range(n):
        q = Vector((r.uniform(-.5, .5), r.uniform(-.42, .42), r.uniform(.05, .62))); s = r.uniform(.035, .06); a = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(.6, .7))).normalized(); b = a.orthogonal().normalized(); k = len(v); v += [q, q + a * s + b * s * .5, q + a * s * 2, q + a * s - b * s * .5]; f.append((k, k + 1, k + 2, k + 3))
    return mesh('bui%d' % sd, v, f, la2, smooth=True, add=False)
def co(sd):  # cỏ đuôi chồn
    r = random.Random(sd); v, f = [], []
    for _ in range(230):
        a = r.random() * 6.28; L = r.uniform(.5, 1.05); s = r.uniform(.15, .75); x, y = r.gauss(0, .1), r.gauss(0, .1); w = .006; b = len(v)
        for k in range(6): u = k / 5; d = s * u ** 1.7 * L; z = L * (u - .35 * s * u ** 3); px, py = x + math.cos(a) * d, y + math.sin(a) * d; q = w * (1 - u * .9); v += [(px - math.sin(a) * q, py + math.cos(a) * q, z), (px + math.sin(a) * q, py - math.cos(a) * q, z)]
        f += [(b + 2 * k, b + 2 * k + 1, b + 2 * k + 3, b + 2 * k + 2) for k in range(5)]
    return mesh('co%d' % sd, v, f, la2, smooth=True, add=False)
C, T, B, D = [cau(i + 1, h) for i, h in enumerate((10.5, 12, 11))], [cayTan(i + 1, h) for i, h in enumerate((7.5, 8.5, 7))], [bui(i + 1) for i in range(3)], [co(i + 1) for i in range(3)]
def denCay(x, y, e=260):  # đèn hắt gốc cây
    d = bpy.data.lights.new('hat', 'SPOT'); d.energy = e; d.color = (1, .72, .42); d.spot_size = 1.1; d.spot_blend = .8; d.shadow_soft_size = .12; o = bpy.data.objects.new('hat', d); o.location = (x, y, .15); o.rotation_euler = (math.pi, 0, 0); COL.objects.link(o)
for i, y in enumerate(np.arange(19, 88, 8.6)):
    for s in (-1, 1): put(C[rnd.randrange(3)], (s * 8.6, y, 0), rnd.random() * 6.28, rnd.uniform(.92, 1.05)); denCay(s * 8.6 - s * .8, y - .5, 1700)
for x, y, k in [(-15, 34, 1.1), (15.5, 38, 1), (-17, 50, 1.2), (18, 56, 1.15), (-20, 66, 1), (21, 72, 1.2), (-26, 78, 1.2), (28, 84, 1.1), (-34, 92, 1.3), (35, 98, 1.3), (-42, 110, 1.4), (44, 116, 1.3), (-30, 104, 1), (31, 106, 1)]: put(T[rnd.randrange(3)], (x, y, 0), rnd.random() * 6.28, k); denCay(x + .9, y - .9, 1100)
for y in np.arange(9, 86, .82):
    for s in (-1, 1): put(B[rnd.randrange(3)], (s * 9.9, y, 0), rnd.random() * 6.28, rnd.uniform(1, 1.15)); put(B[rnd.randrange(3)], (s * 10.7, y, 0), rnd.random() * 6.28, rnd.uniform(1.2, 1.4))
for y in np.arange(6.4, 84, 1.15):
    for s in (-1, 1): put(D[rnd.randrange(3)], (s * (8.75 + rnd.uniform(-.25, .25)), y, 0), rnd.random() * 6.28, rnd.uniform(.7, 1.05))
g = G()  # ghế nằm, đèn lồng
for i, y in enumerate(np.arange(8.5, 60, 4.3)):
    for s in (-1, 1):
        for dy in (0, 1.35):
            x = s * 6.7; g.box((x, y + dy, .22), (1.9, .74, .1), goTran); g.box((x + s * .8, y + dy, .48), (.08, .6, .5), goTran); g.box((x, y + dy, .1), (1.5, .5, .16), daToi); g.box((x, y + dy, .34), (1.85, .7, .16), vai); v = [(x + s * .25, y + dy - .35, .42), (x + s * .25, y + dy + .35, .42), (x + s * .95, y + dy + .35, .86), (x + s * .95, y + dy - .35, .86)]; v += [(a, b, c - .14) for a, b, c in v]; g.add(v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (1, 5, 6, 2), (3, 2, 6, 7), (0, 4, 5, 1)], vai); g.box((x + s * .75, y + dy, .82), (.3, .5, .12), mat('goi', '#b98a5a', .9) if 'goi' not in bpy.data.materials else bpy.data.materials['goi'])
        g.box((s * 6.35, y + .68, .2), (.4, .4, .4), daToi); g.ball((s * 6.35, y + .68, .56), .13, den)
g.out('ghe')

# ---------- thành phố và núi phía xa ----------
nha = mat('nha', '#3a4150', .4); n, l, p = nd(nha); ge = n.new('ShaderNodeNewGeometry'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(ge.outputs['Position'], sp.inputs[0]); cb = n.new('ShaderNodeCombineXYZ'); ad = n.new('ShaderNodeMath'); l.new(sp.outputs[0], ad.inputs[0]); l.new(sp.outputs[1], ad.inputs[1]); l.new(ad.outputs[0], cb.inputs[0]); l.new(sp.outputs[2], cb.inputs[1]); b = n.new('ShaderNodeTexBrick'); b.offset = 0; b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = 3.4; b.inputs['Row Height'].default_value = 3.5; b.inputs['Mortar Size'].default_value = 1.05; b.inputs['Color1'].default_value = (0, 0, 0, 1); b.inputs['Color2'].default_value = (1, 1, 1, 1); b.inputs['Mortar'].default_value = (0, 0, 0, 1); l.new(cb.outputs[0], b.inputs['Vector']); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[4].default_value = .6, 1, 1.1; l.new(b.outputs['Color'], mr.inputs[0]); l.new(mr.outputs[0], p.inputs['Emission Strength']); p.inputs['Emission Color'].default_value = rgb('#ffb877')
g = G()
for _ in range(230):
    y = rnd.uniform(330, 1300); x = rnd.uniform(-.62, .62) * y; h = rnd.choice([18, 25, 35, 50, 70, 95, 130]) * rnd.uniform(.7, 1.15); g.box((x, y, h / 2), (rnd.uniform(18, 42), rnd.uniform(18, 36), h), nha, rnd.random() * .8)
g.out('pho'); nui = mat('nui', '#1d2632', .95)
def suong(m, xa):  # sương chiều: càng xa càng ngả màu chân trời
    n, l, p = nd(m); c, e, mx, a, b = (n.new('ShaderNode' + k) for k in ('CameraData', 'Emission', 'MixShader', 'Math', 'Math')); a.operation = 'DIVIDE'; a.inputs[1].default_value = -xa; b.operation = 'EXPONENT'; e.inputs[0].default_value = rgb('#8d7389'); e.inputs[1].default_value = .42
    o = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); l.new(c.outputs['View Distance'], a.inputs[0]); l.new(a.outputs[0], b.inputs[0]); l.new(b.outputs[0], mx.inputs[0]); l.new(e.outputs[0], mx.inputs[1]); l.new(p.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
suong(nha, 1500); suong(nui, 4500)
for y, h, sd in ((3600, 330, 1), (5200, 620, 2)):
    x = np.linspace(-4200, 4200, 240); z = h * (.45 + .3 * np.sin(x / 900 + sd * 2) + .14 * np.sin(x / 310 + sd) + .06 * np.sin(x / 120 + sd * 3) + .03 * np.sin(x / 47)); v, f = dai([np.c_[x, np.full(240, y), np.full(240, -5.)], np.c_[x, np.full(240, y), z]], False); mesh('nui', v, f, nui)
mesh('dat', [(-6000, 150, -.3), (6000, 150, -.3), (6000, 6000, -.3), (-6000, 6000, -.3)], [(0, 1, 2, 3)], nui)

# ---------- trời, đèn, máy quay ----------
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; bg = n['Background']; ev = n.new('ShaderNodeTexEnvironment'); ev.image = bpy.data.images.load(SKY); tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(float(opt.get('xoay', 30))); l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], ev.inputs[0]); gm = n.new('ShaderNodeGamma'); gm.inputs[1].default_value = 1.5; l.new(ev.outputs[0], gm.inputs[0]); l.new(gm.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(opt.get('troi', 2.5))
d = bpy.data.lights.new('nang', 'SUN'); d.energy = 1.6; d.color = (1, .52, .30); d.angle = .05; o = bpy.data.objects.new('nang', d); o.rotation_euler = Vector((-.75, -.52, -.16)).to_track_quat('-Z', 'Y').to_euler(); COL.objects.link(o)
c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; span = 1.72; c.lens = 36 / span; lo = -.40; c.shift_y = (lo + span / 2) / span; c.clip_end = 9000; c.dof.use_dof = True; c.dof.focus_distance = 95; c.dof.aperture_fstop = 2.2; o = bpy.data.objects.new('c', c); o.location = (float(opt.get('cx', 0)), 0, 1.55); o.rotation_euler = (math.pi / 2, 0, 0); COL.objects.link(o); S.camera = o
R = S.render; R.engine = 'CYCLES'; R.resolution_x = W; R.resolution_y = W * 16 // 9; cy = S.cycles; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 10; cy.transparent_max_bounces = 24; cy.glossy_bounces = 5; cy.transmission_bounces = 6; cy.diffuse_bounces = 3; cy.sample_clamp_indirect = 6; cy.caustics_reflective = cy.caustics_refractive = False; cy.use_light_tree = True
VL = S.view_layers[0]; VL.use_pass_z = True; R.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if False else 'OPEN_EXR'; R.image_settings.color_depth = '32'; R.filepath = OUT + '.exr'
if 'vung' in opt: x0, y0, x1, y1 = map(float, opt['vung'].split(',')); R.use_border = R.use_crop_to_border = True; R.border_min_x, R.border_min_y, R.border_max_x, R.border_max_y = x0, 1 - y1, x1, 1 - y0
print('dung xong', round(time.time() - T0), 's, vat the', len(bpy.data.objects), flush=True); bpy.ops.render.render(write_still=True); print('xuat xong', round(time.time() - T0), 's', flush=True)

# ---------- chỉnh màu như phim: quầng sáng, AgX, màu, hạt ----------
im = bpy.data.images.load(OUT + '.exr'); ww, hh = im.size; a = np.empty(ww * hh * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(hh, ww, 4)[:, :, :3].copy(); np.save(OUT + '.npy', a)
