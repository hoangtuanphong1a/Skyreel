// Căn P2-05 dựng theo mặt bằng trong tài liệu dự án (8,15 m x 10,05 m). Toạ độ đo thẳng trên ảnh mặt bằng, đổi ra mét.
// Dùng làm khuôn để tạo ảnh như thật và để máy quay đi đúng chiều sâu, không phải hình cuối.
import * as THREE from './vendor/three.module.js'
export const CAO = 2.75
const PX = (v) => (v - 595) / 80.6, PZ = (v) => (v - 350) / 72.2
export const P = (x, z, y = 0) => new THREE.Vector3(PX(x), y, PZ(z))
// tường: x0, z0, x1, z1 trên ảnh mặt bằng
export const TUONG = [[595, 330, 625, 490], [706, 350, 985, 380], [595, 490, 604, 575], [595, 573, 658, 600], [595, 600, 606, 850], [595, 922, 606, 1076], [608, 928, 683, 938], [606, 995, 655, 1050], [655, 1045, 1252, 1076],
  [625, 483, 770, 490], [828, 483, 886, 490], [878, 380, 886, 490], [735, 490, 745, 598], [658, 594, 670, 602], [728, 594, 885, 602], [950, 594, 1143, 602], [1143, 594, 1252, 612], [1215, 475, 1252, 600],
  [768, 818, 858, 826], [925, 818, 1143, 826], [1143, 792, 1252, 828], [798, 826, 808, 935], [768, 930, 905, 938], [770, 938, 777, 1045], [926, 962, 934, 1045]]
export const CUA = [[604, 850, 604, 922], [770, 486, 828, 486], [670, 598, 728, 598], [885, 598, 950, 598], [858, 822, 925, 822]] // lanh tô trên cửa
export const KINH = [[625, 356, 706, 356], [985, 356, 1185, 356], [1246, 425, 1246, 475], [1110, 602, 1110, 818], [1246, 828, 1246, 1045]]
export function dungCanHo(o = {}) {
  const G = new THREE.Group(), san = new THREE.Group(), tuong = new THREE.Group(), kinh = new THREE.Group(), do_ = new THREE.Group(), tran = new THREE.Group(), cua = new THREE.Group(); G.add(san, tuong, kinh, do_, tran, cua)
  const M = (c, r = .8, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x }), trang = M('#efebe4'), go = M('#a9794f'), goNhat = M('#c9b49a'), da = M('#ece9e4', .35), vai = M('#cfc8bd', 1), be = M('#e9e2d6', 1), nau = M('#6f5a49', 1), den = M('#26262a', .5), hong = M('#c9a596', 1), xanh = M('#4f7d3c', 1), suTrang = M('#f7f6f3', .25), kim = M('#8f8f93', .3, { metalness: .6 }), dongg = M('#a8703f', .35, { metalness: .5 })
  const hop = (p, x0, z0, x1, z1, y0, y1, m, bo = 0) => { const w = PX(x1) - PX(x0), d = PZ(z1) - PZ(z0), h = y1 - y0; let g; if (bo) { const r = Math.min(bo, w / 2.1, d / 2.1, h / 2.1), s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.moveTo(-a, -b - 0); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + r, 0) } else g = new THREE.BoxGeometry(w, h, d); const e = new THREE.Mesh(g, m); e.position.set((PX(x0) + PX(x1)) / 2, (y0 + y1) / 2, (PZ(z0) + PZ(z1)) / 2); e.castShadow = e.receiveShadow = true; p.add(e); return e }
  const tru = (p, x, z, r, y0, y1, m, r2 = r) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, y1 - y0, 40), m); e.position.set(PX(x), (y0 + y1) / 2, PZ(z)); e.castShadow = e.receiveShadow = true; p.add(e); return e }
  const mon = (ten, f) => { const p = new THREE.Group(); p.name = ten; f(p); do_.add(p); const b = new THREE.Box3().setFromObject(p), c = b.getCenter(new THREE.Vector3()); p.userData = { c, b }; return p }
  // sàn
  hop(san, 595, 350, 1252, 1076, -.25, -.01, M('#b9b5ae')); const sd = (a, m) => hop(san, ...a, -.01, 0, m)
  sd([606, 598, 1110, 822], da); sd([606, 822, 768, 1045], da); sd([1110, 602, 1252, 800], M('#d9d5cd')); sd([625, 380, 880, 486], M('#e4e1dc', .3)); sd([604, 488, 738, 598], da); sd([745, 488, 1246, 598], goNhat); sd([884, 356, 1246, 490], goNhat); sd([800, 822, 1246, 1045], goNhat); sd([777, 938, 930, 1045], M('#dedbd5', .3)).position.y += .004
  // tường
  for (const t of TUONG) hop(tuong, ...t, 0, CAO, trang)
  for (const [x0, z0, x1, z1] of CUA) x0 === x1 ? hop(tuong, x0 - 5, z0, x1 + 5, z1, 2.2, CAO, trang) : hop(tuong, x0, z0 - 4, x1, z1 + 4, 2.2, CAO, trang)
  // cánh cửa gỗ
  for (const [x0, z0, x1, z1] of CUA) x0 === x1 ? hop(cua, x0 - 1.6, z0, x1 + 1.6, z1, 0, 2.2, go) : hop(cua, x0, z0 - 1.6, x1, z1 + 1.6, 0, 2.2, go)
  const cong = (cx, cz, r, a0, a1, y0, y1, m, day, p) => { const s = new THREE.Shape(); s.absarc(0, 0, r, a0, a1, false); s.absarc(0, 0, r - day, a1, a0, true); const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 24 }); g.rotateX(Math.PI / 2); const e = new THREE.Mesh(g, m); e.position.set(PX(cx), y1, PZ(cz)); e.castShadow = e.receiveShadow = true; p.add(e); return e }
  cong(905, 962, .35, -Math.PI / 2, 0, 0, CAO, trang, .1, tuong)
  // kính và khung
  const kk = new THREE.MeshStandardMaterial({ color: '#cfe3ee', transparent: true, opacity: .16, roughness: .05, depthWrite: false }), khung = M('#35322f', .5)
  for (const [x0, z0, x1, z1] of KINH) { const doc = x0 === x1, L = doc ? PZ(z1) - PZ(z0) : PX(x1) - PX(x0), n = Math.max(1, Math.round(L / 1.15)), e = doc ? 2.2 : 0, f = doc ? 0 : 2.2; const k = hop(kinh, x0 - e, z0 - f, x1 + e, z1 + f, .05, CAO - .05, kk); k.castShadow = false; for (const y of [[0, .07], [CAO - .1, CAO]]) hop(kinh, x0 - e * 1.6, z0 - f * 1.6, x1 + e * 1.6, z1 + f * 1.6, ...y, khung); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; hop(kinh, x - 2.6, z - 2.4, x + 2.6, z + 2.4, 0, CAO, khung) } }
  { const e = cong(1185, 425, .77, -Math.PI / 2, 0, .05, CAO - .05, kk, .03, kinh); e.castShadow = false; cong(1185, 425, .79, -Math.PI / 2, 0, 0, .07, khung, .07, kinh); cong(1185, 425, .79, -Math.PI / 2, 0, CAO - .1, CAO, khung, .07, kinh) }
  hop(kinh, 1241, 612, 1246, 792, .05, 1.1, kk).castShadow = false; hop(kinh, 1239, 612, 1248, 792, 1.1, 1.15, khung) // lan can ban công
  // trần
  hop(tran, 595, 350, 1252, 1076, CAO, CAO + .2, M('#f6f3ee')); tran.visible = !!o.tran
  // nội thất, thứ tự là thứ tự đặt vào nhà
  mon('bep', (p) => { hop(p, 608, 658, 662, 812, 0, .88, trang); hop(p, 607, 656, 664, 814, .88, .92, da); hop(p, 608, 604, 662, 657, 0, 2.35, go); hop(p, 660, 615, 663, 650, .9, 1.6, den); hop(p, 608, 658, 640, 812, 1.5, 2.35, go); hop(p, 616, 680, 652, 735, .92, .935, den); hop(p, 607, 657, 609, 812, .92, 1.5, da) })
  mon('ban-an', (p) => { hop(p, 740, 674, 858, 740, .7, .75, da, .02); hop(p, 756, 690, 764, 724, 0, .7, den); hop(p, 834, 690, 842, 724, 0, .7, den); tru(p, 799, 705, .07, .75, .95, suTrang, .05); const l = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), xanh); l.position.copy(P(799, 705, 1.05)); l.castShadow = true; p.add(l) })
  mon('ghe-an', (p) => { for (const [x, z, s] of [[770, 662, -1], [828, 662, -1], [770, 752, 1], [828, 752, 1]]) { hop(p, x - 19, z - 15, x + 19, z + 15, .4, .48, vai, .03); hop(p, x - 19, z + s * 13 - 3, x + 19, z + s * 13 + 3, .45, .84, vai, .025); for (const a of [-15, 15]) for (const b of [-11, 11]) hop(p, x + a - 1.4, z + b - 1.4, x + a + 1.4, z + b + 1.4, 0, .4, den) } })
  mon('den-an', (p) => { for (const x of [775, 823]) { tru(p, x, 707, .006, 1.95, CAO, den); tru(p, x, 707, .15, 1.72, 1.95, dongg, .05) } })
  mon('tham', (p) => hop(p, 910, 645, 1100, 800, 0, .018, be))
  mon('sofa', (p) => { hop(p, 930, 748, 1095, 814, .1, .4, vai, .05); hop(p, 930, 796, 1095, 816, .3, .82, vai, .06); for (const x of [930, 1081]) hop(p, x, 748, x + 14, 814, .1, .6, vai, .05); for (const x of [946, 1014]) hop(p, x, 746, x + 66, 798, .38, .52, vai, .05); hop(p, 955, 780, 985, 797, .52, .86, nau, .07); hop(p, 1042, 780, 1072, 797, .52, .86, be, .07) })
  mon('ban-tra', (p) => { tru(p, 1028, 697, .4, .36, .4, da); tru(p, 1028, 697, .16, 0, .36, go, .1); tru(p, 1020, 692, .06, .4, .55, suTrang, .04) })
  mon('ghe-don', (p) => { const q = new THREE.Group(); p.add(q); const g = (a, b, c, d, e, f) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), hong); m.position.set(d, e, f); m.castShadow = m.receiveShadow = true; q.add(m) }; g(.66, .28, .62, 0, .3, 0); g(.12, .5, .66, -.32, .5, 0); g(.6, .3, .1, 0, .46, .3); g(.6, .3, .1, 0, .46, -.3); q.position.copy(P(922, 675)); q.rotation.y = -.35 })
  mon('tivi', (p) => { hop(p, 965, 604, 1078, 628, .22, .52, go, .015); hop(p, 975, 603, 1068, 606, .9, 1.58, den) })
  mon('ban-cong', (p) => { for (const z of [645, 748]) { hop(p, 1167, z - 20, 1218, z + 20, .3, .44, go, .05); hop(p, 1167, z + (z < 700 ? -22 : 16), 1218, z + (z < 700 ? -16 : 22), .3, .8, go, .03) } tru(p, 1192, 697, .28, .46, .5, da); tru(p, 1192, 697, .04, 0, .46, den); tru(p, 1142, 768, .16, 0, .4, suTrang, .2); for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), xanh); l.position.copy(P(1142 + 13 * Math.cos(i * 2.4), 768 + 13 * Math.sin(i * 2.4), .6 + i * .07)); l.scale.y = 1.3; l.castShadow = true; p.add(l) } })
  const giuong = (p, x0, z0, x1, z1) => { hop(p, x0 - 3, z0, x1 + 3, z1, .08, .3, go, .02); hop(p, x0, z0 + 2, x1, z1 - 4, .28, .56, suTrang, .07); hop(p, x0 - 3, z0 - 1, x1 + 3, z1 - 32, .4, .6, be, .06); hop(p, x0 - 4, z0 + 18, x1 + 4, z0 + 48, .42, .615, nau, .05); hop(p, x0 - 14, z1 - 3, x1 + 14, z1 + 3, .1, 1.15, vai, .03); const m = (x0 + x1) / 2; for (const a of [x0 + 8, m + 5]) { hop(p, a, z1 - 26, a + (x1 - x0) / 2 - 13, z1 - 6, .56, .76, suTrang, .08); hop(p, a + 8, z1 - 34, a + (x1 - x0) / 2 - 22, z1 - 22, .56, .74, vai, .07) } }
  mon('tham-1', (p) => hop(p, 975, 428, 1192, 545, 0, .018, be))
  mon('giuong-1', (p) => giuong(p, 1007, 456, 1158, 588))
  mon('tap-1', (p) => { for (const x of [981, 1188]) { hop(p, x - 17, 558, x + 17, 590, .1, .5, go, .02); tru(p, x, 575, .03, .5, .75, dongg); tru(p, x, 575, .14, .75, 1, be, .1) } })
  mon('ban-1', (p) => { hop(p, 887, 383, 980, 420, .7, .75, go); hop(p, 890, 386, 894, 418, 0, .7, go); hop(p, 972, 386, 976, 418, 0, .7, go); tru(p, 915, 434, .24, .42, .5, nau); tru(p, 915, 434, .03, 0, .42, den) })
  mon('ghe-1', (p) => { const q = new THREE.Group(); p.add(q); const g = (a, b, c, d, e, f) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), nau); m.position.set(d, e, f); m.castShadow = m.receiveShadow = true; q.add(m) }; g(.62, .26, .6, 0, .32, 0); g(.62, .52, .12, 0, .52, -.28); q.position.copy(P(1186, 402)); q.rotation.y = -.6 })
  mon('tu-1', (p) => hop(p, 748, 552, 872, 594, 0, 2.4, go))
  mon('tam-1', (p) => { hop(p, 628, 382, 690, 480, 0, .55, suTrang, .05); hop(p, 634, 390, 684, 472, .5, .556, M('#dfe3e4', .2)); hop(p, 773, 380, 810, 392, 0, .85, suTrang); hop(p, 778, 390, 806, 422, .1, .43, suTrang, .06); hop(p, 836, 412, 878, 480, .55, .85, go); hop(p, 834, 410, 878, 482, .85, .89, da); tru(p, 854, 446, .17, .89, 1, suTrang, .19); hop(p, 875, 415, 877, 478, 1.1, 2, M('#c5d0d4', .05, { metalness: .7 })); const k = hop(p, 756, 380, 759, 420, 0, 2, kk); k.castShadow = false })
  mon('tu-vao', (p) => hop(p, 766, 828, 797, 929, 0, 2.4, go))
  mon('tu-2', (p) => hop(p, 810, 828, 855, 929, 0, 2.4, go))
  mon('tham-2', (p) => hop(p, 955, 868, 1162, 992, 0, .018, be))
  mon('giuong-2', (p) => giuong(p, 988, 892, 1133, 1040))
  mon('tap-2', (p) => { hop(p, 945, 1010, 979, 1042, .1, .5, go, .02); tru(p, 962, 1027, .03, .5, .75, dongg); tru(p, 962, 1027, .14, .75, 1, be, .1) })
  mon('ban-2', (p) => { hop(p, 1143, 1000, 1230, 1042, .7, .75, go); hop(p, 1146, 1004, 1150, 1040, 0, .7, go); hop(p, 1222, 1004, 1226, 1040, 0, .7, go); tru(p, 1184, 985, .22, .42, .5, nau); tru(p, 1184, 985, .03, 0, .42, den) })
  mon('tam-2', (p) => { hop(p, 790, 1028, 826, 1042, 0, .85, suTrang); hop(p, 794, 995, 822, 1030, .1, .43, suTrang, .06); const k = hop(p, 849, 995, 852, 1042, 0, 2, kk); k.castShadow = false; hop(p, 657, 997, 768, 1043, 0, .85, go); hop(p, 656, 995, 769, 1044, .85, .89, da); tru(p, 710, 1020, .19, .89, 1, suTrang, .21) })
  return { G, san, tuong, kinh, do: do_, tran, cua }
}
export const DO = [PX(1252), CAO, PZ(1076)]
