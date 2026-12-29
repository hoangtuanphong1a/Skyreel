import { hasExample, phutKhoang, type LoiDoc, type RouteInfo, type SectionId } from './loi-doc';
import type { BanDo3dInput } from './prompt';

/**
 * Ráp spec.json cho engine `ban-do-3d` từ khuôn cố định (đổi từ mẫu Savila, engine/samples/savila/spec.json).
 * Đoạn nào khách không có dữ liệu thì loi-doc đã bỏ; ở đây chỉ ghép mảnh của các đoạn còn lại.
 * Mốc thời gian dạng "id(.n)?(±s)?": `.n` chỉ dùng khi đoạn chắc có ít nhất n dòng (engine báo lỗi nếu quá).
 * Toạ độ là mét quanh gốc, gốc tại điểm khách chấm; điểm dạng [x (đông), n (bắc)], pin dạng [x, cao, n].
 */
export interface GeoInfo {
  city: string;
  satYear: number;
  /** key = tên điểm trong du-lieu.js (d1, d2...), pt = mét quanh gốc */
  routes: (RouteInfo & { key: string; pt: [number, number] })[];
}

type Ref = string | number;
type Spec = Record<string, unknown>;

/** Lô đất mặc định: cùng góc với Savila để giữ bố cục máy quay; dài theo số toà (2 toà = 214 m như Savila). */
export function siteOf(towers: number) {
  return { at: [0, 0] as [number, number], angle: 27.3, len: 60 + 77 * towers, wid: 30 };
}

const MAX_FLOORS = 24;
const CLOUDS = [[-2600, 1700, 7600, 4200], [1500, 2600, 8300, 4600], [600, -2700, 7000, 3800], [-3300, -1500, 6200, 3600], [1300, -300, 5400, 2600], [-1600, 3300, 9000, 5000]];

const up = (s: string) => s.toLocaleUpperCase('vi');
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const trunc = (s: string, n = 22) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const vn = (n: number) => String(n).replace('.', ',');
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Cộng thêm giây vào một mốc: "gia.2+0.1" + 1.5 -> "gia.2+1.6". */
function shift(ref: Ref, d: number): Ref {
  if (typeof ref === 'number') return +(ref + d).toFixed(2);
  const m = ref.match(/^([a-z]+(?:\.\d+)?)([+-][\d.]+)?$/)!;
  const o = +((+(m[2] || 0)) + d).toFixed(2);
  return o ? `${m[1]}${o > 0 ? '+' : ''}${o}` : m[1];
}

export function buildSpec(input: BanDo3dInput, loi: LoiDoc, geo: GeoInfo, photos: { role: string; file: string }[]): Spec {
  const ids = loi.sections.map((s) => s.id);
  const has = (id: SectionId) => ids.includes(id);
  const nl = (id: SectionId) => loi.sections.find((s) => s.id === id)?.lines.length ?? 0;
  const next = (id: SectionId) => ids[ids.indexOf(id) + 1];
  /** hết đoạn: 0,1 giây trước đoạn sau; đoạn cuối thì tới hết video */
  const endOf = (id: SectionId): Ref => (next(id) ? `${next(id)}-0.1` : 999);

  const site = siteOf(input.towers);
  const k = site.len / 214;
  const S = (x: number, n: number): [number, number] => [Math.round(x * k), Math.round(n * k)];
  const floorsDrawn = Math.min(MAX_FLOORS, input.floors);
  const topY = 3 * 4.4 + floorsDrawn * 3.7 + 5;
  const project = trunc(up(input.project));

  const cam: Spec[] = [], heads: Spec[] = [], pins: Spec[] = [], photoOut: Spec[] = [];
  const L = nl('toa');

  // ---- mo: bay từ trên cao xuống thành phố
  cam.push({ t: 0, at: [-1217, 529], dist: 13800, pitch: 88, head: -14 });
  cam.push({ t: 'mo+1.2', at: [-817, -21], dist: 9000, pitch: 84, head: -6 });
  cam.push({ t: 'dat-0.3', at: [-347, -321], dist: 3300, pitch: 58, head: 14 });
  heads.push({
    from: 0.1,
    to: nl('mo') >= 2 ? 'mo.2-0.1' : 'dat-0.1',
    lines: [{ text: 'Bay từ trên cao xuống', kind: 'nho' }, { text: trunc(up(geo.city)), kind: 'to', tone: 'xanh', at: 0.5 }],
  });
  if (input.area) heads.push({ from: 'mo.2+0.1', to: 'dat-0.1', lines: [{ text: trunc(input.area, 34), kind: 'nho' }] });

  // ---- dat: mảnh đất, tên dự án
  cam.push({ t: 'dat+0.3', at: S(-17, -31), dist: 1050, pitch: 50, head: 2 });
  cam.push({ t: 'dat+2.4', at: [0, 0], dist: Math.round(640 * k), pitch: 42, head: -26 });
  heads.push({
    from: 'dat+0.1',
    to: 'toa-0.1',
    lines: [{ text: input.area ? trunc(input.area, 34) : 'Dự án', kind: 'nho' }, { text: project, kind: 'to', tone: 'xanh', at: 'dat+1' }],
  });
  pins.push({ local: [0, Math.round(topY + 22), 0], main: project, from: 'dat+1', to: 'toa-0.1', tone: 'vang', stem: 60 });

  // ---- toa: số toà, số tầng, lên đèn
  cam.push({ t: 'toa+0.2', at: [0, 0], y: 14, dist: Math.round(470 * k), pitch: 30, head: -52 });
  cam.push({ t: `toa.${L}-0.3`, at: S(-7, -3), y: 32, dist: Math.round(390 * k), pitch: 14, head: -78 });
  cam.push({ t: `toa.${L}+2.2`, at: S(78, 45), y: 30, dist: Math.round(205 * k), pitch: 13, head: -76 });
  heads.push({
    from: 'toa+0.1',
    to: `toa.${L}-0.1`,
    lines: [
      { text: `${input.towers} toà tháp, cao`, kind: 'nho' },
      { text: `${input.floors} TẦNG`, kind: 'to', at: 'toa+0.9' },
      ...(input.units ? [{ text: `${input.units} căn hộ`, kind: 'but', at: 'toa.2+0.1' }] : []),
    ],
  });

  // ---- anh: phối cảnh của khách
  if (has('anh')) {
    cam.push({ t: 'anh+0.2', at: [0, 0], y: 30, dist: Math.round(520 * k), pitch: 20, head: -110 });
    cam.push({ t: 'anh+2.2', at: [0, 0], y: 30, dist: Math.round(560 * k), pitch: 20, head: -130 });
  }

  // ---- duong: mỗi điểm đến một cảnh
  const R = has('duong') ? geo.routes.slice(0, nl('duong')) : [];
  R.forEach((r, i) => {
    const d = Math.hypot(r.pt[0], r.pt[1]);
    const head = Math.round((Math.atan2(r.pt[0], r.pt[1]) * 180) / Math.PI);
    const dist = Math.round(Math.min(9000, Math.max(1800, 1.7 * d)));
    const at = (f: number): [number, number] => [Math.round(r.pt[0] * f), Math.round(r.pt[1] * f)];
    const line = `duong.${i + 1}`;
    cam.push({ t: `${line}+0.2`, at: at(0.3), dist: Math.round(dist * 0.75), pitch: 56, head });
    cam.push({ t: `${line}+2.4`, at: at(0.5), dist, pitch: 62, head });
    heads.push({
      from: `${line}+0.1`,
      to: i + 1 < R.length ? `duong.${i + 2}-0.1` : endOf('duong'),
      lines: [
        { text: trunc(`Tới ${r.name}`, 34), kind: 'nho' },
        { text: `≈ ${vn(round1(r.km))} KM`, kind: 'to', at: `${line}+1` },
        { text: `khoảng ${phutKhoang(r.minutes)} phút`, kind: 'but', at: `${line}+1.8` },
      ],
    });
    pins.push({ at: [Math.round(r.pt[0]), 2, Math.round(r.pt[1])], main: trunc(up(r.name)), from: `${line}+1.8`, to: endOf('duong'), stem: 36, tone: 'vang' });
  });
  if (R.length) pins.push({ at: [0, 60, 0], main: project, from: 'duong+0.6', to: endOf('duong'), tone: 'vang', stem: 80 });
  const routes = R.map((r, i) => ({ pts: r.key, from: `duong.${i + 1}+0.6`, dur: 2.6, to: endOf('duong'), color: '#ffb52e', w: 0.006 }));

  // ---- tien: nhấc toà nhà lên xem tiện ích
  const nT = nl('tien');
  if (has('tien')) {
    cam.push({ t: 'tien+1.2', at: S(7, 4), y: 38, dist: Math.round(400 * k), pitch: 19, head: -76 });
    cam.push({ t: nT >= 2 ? 'tien.2+0.2' : 'tien+2.2', at: S(13, 7), y: 42, dist: Math.round(370 * k), pitch: 23, head: -74 });
    if (nT >= 2) cam.push({ t: 'tien.2+1.6', at: S(33, 17), y: 72, dist: Math.round(330 * k), pitch: 36, head: -90 });
    const a = input.amenities;
    if (a.length)
      heads.push({
        from: 'tien+0.1',
        to: endOf('tien'),
        lines: [
          { text: 'Tiện ích', kind: 'nho' },
          { text: trunc(up(a[0])), kind: 'to', tone: 'xanh', at: nT >= 2 ? 'tien.2+0.1' : 'tien+1' },
          ...(a.length > 1 ? [{ text: trunc(a.slice(1).map(low).join(' · '), 34), kind: 'but', at: nT >= 2 ? 'tien.2+0.9' : 'tien+1.8' }] : []),
        ],
      });
  }

  // ---- gia: thẻ giá, bàn giao
  const nG = nl('gia');
  const p = input.price;
  const hl = has('gia') && input.handover ? nG : 0; // câu bàn giao luôn là câu cuối đoạn gia
  const priceEnd: Ref = hl ? `gia.${hl}-0.1` : endOf('gia');
  let price: Spec | undefined;
  if (has('gia')) {
    const blur = p ? 1 : 0;
    cam.push({ t: 'gia+0.6', at: [0, 0], y: 30, dist: Math.round(430 * k), pitch: 24, head: -138, blur: blur * 0.9 });
    cam.push({ t: `gia.${nG}+0.8`, at: [0, 0], y: 30, dist: Math.round(470 * k), pitch: 22, head: -158, blur });
    if (p) {
      heads.push({ from: 'gia+0.1', to: priceEnd, lines: [{ text: p.since ? `Áp dụng từ ${p.since}` : 'Còn giá thì sao?', kind: 'nho' }] });
      const dec = (v: number) => (Number.isInteger(v) ? {} : { dec: 1 });
      const cards: Spec[] = [
        { box: [160, 470, 760, 250], tone: 'vang', top: 'Giá mở bán từ', num: p.value, ...dec(p.value), count: 1.2, suf: ` ${p.unit}`, from: 'gia+0.7' },
      ];
      if (hasExample(input)) {
        const total = round1((input.sampleArea! * p.value) / 1000);
        cards.push(
          { box: [160, 790, 360, 190], top: 'Ví dụ một căn', main: `${vn(input.sampleArea!)} m²`, from: 'gia.2+0.2' },
          { box: [560, 790, 360, 190], top: 'Nhân với đơn giá', main: `× ${vn(p.value)} triệu`, from: 'gia.2+1' },
          { box: [160, 1050, 760, 270], tone: 'vang', top: 'Thành tiền, chỉ là ví dụ', num: total, dec: 1, count: 1.1, suf: ' tỷ', from: 'gia.2+1.7' },
        );
      }
      price = { to: priceEnd, cards };
    }
    if (hl)
      heads.push({
        from: `gia.${hl}+0.1`,
        to: endOf('gia'),
        lines: [{ text: 'Dự kiến bàn giao', kind: 'nho' }, { text: trunc(up(input.handover!)), kind: 'to', at: `gia.${hl}+0.5` }],
      });
  }

  // ---- ket: câu hỏi cuối
  cam.push({ t: 'ket+0.6', at: [0, 0], y: 34, dist: Math.round(500 * k), pitch: 22, head: -166, blur: 0 });
  cam.push({ t: 'ket+3.5', at: S(-57, -61), y: 30, dist: Math.round(520 * k), pitch: 25, head: -162 });
  cam.push({ t: 'ket+7', at: [0, 0], y: 40, dist: 900, pitch: 34, head: -150 });
  const dd = input.destinations;
  heads.push({
    from: 'ket+0.1',
    to: 999,
    lines:
      dd.length >= 2
        ? [
            { text: 'Bạn hay ra', kind: 'nho' },
            { text: trunc(up(dd[0])), kind: 'to', tone: 'xanh', at: 'ket+1.2' },
            { text: 'hay', kind: 'but', at: 'ket+2.2' },
            { text: trunc(up(dd[1]) + '?'), kind: 'to', at: 'ket+2.6' },
          ]
        : [
            { text: 'Bạn chọn căn', kind: 'nho' },
            { text: 'TẦNG THẤP', kind: 'to', tone: 'xanh', at: 'ket+1.2' },
            { text: 'hay', kind: 'but', at: 'ket+2.2' },
            { text: 'TẦNG CAO?', kind: 'to', at: 'ket+2.6' },
          ],
  });

  // ---- ảnh khách: mỗi vai trò một khung; nhiều ảnh cùng vai trò thì hiện nối nhau cách 1,6 giây
  const windows: Record<string, [Ref, Ref, string] | undefined> = {
    'phoi-canh': has('anh') ? ['anh+0.1', endOf('anh'), `Phối cảnh ${input.project}`] : undefined,
    'tien-ich': has('tien') ? [nT >= 2 ? 'tien.2+0.1' : 'tien+1.6', endOf('tien'), 'Tiện ích'] : undefined,
    // mặt bằng không đè thẻ giá
    'mat-bang': !has('gia')
      ? ['ket+0.1', 'ket+3.5', 'Mặt bằng']
      : !p
        ? ['gia+0.1', endOf('gia'), 'Mặt bằng']
        : hl
          ? [`gia.${hl}+0.1`, endOf('gia'), 'Mặt bằng']
          : ['ket+0.1', 'ket+3.5', 'Mặt bằng'],
  };
  const count: Record<string, number> = {};
  for (const ph of photos) {
    const w = windows[ph.role];
    if (!w) continue;
    const j = (count[ph.role] = (count[ph.role] ?? -1) + 1);
    photoOut.push({ img: ph.file, from: shift(w[0], j * 1.6), to: w[1], caption: trunc(w[2], 40), ...(ph.role === 'mat-bang' ? { tone: 'vang' } : {}) });
  }

  // ---- trời: tối xuống ở câu lên đèn, sáng lại ở đoạn sau, tối lại ở đoạn cuối có giá
  const nx = next('toa')!;
  const last: SectionId = has('gia') ? 'gia' : 'ket';
  const sky: Spec[] = [{ t: 0, night: 0 }, { t: `toa.${L}-0.1`, night: 0 }, { t: `toa.${L}+0.9`, night: 0.5 }, { t: `toa.${L}+2`, night: 1 }];
  if (nx !== last) sky.push({ t: nx, night: 1 }, { t: `${nx}+1.2`, night: 0 }, { t: `${last}+0.2`, night: 0 }, { t: `${last}+1.6`, night: 1 });
  sky.push({ t: 999, night: 1 });

  const lift = has('tien')
    ? [{ t: 0, v: 0 }, { t: 'tien-0.1', v: 0 }, { t: 'tien+1.5', v: 26 }, { t: `${next('tien')}-0.5`, v: 26 }, { t: `${next('tien')}-0.1`, v: 0 }, { t: 999, v: 0 }]
    : [{ t: 0, v: 0 }, { t: 999, v: 0 }];

  // ---- tiếng: gió lúc chuyển đoạn, "trầm" lúc toà mọc và lúc hiện giá, "bật" lúc chữ to và pin hiện
  const sfx: Spec[] = [{ t: 0, kind: 'gio', dur: 2.6, vol: 0.2 }];
  for (const id of ids.slice(1)) sfx.push({ t: `${id}-0.4`, kind: 'gio', dur: 2, vol: 0.18 });
  sfx.push({ t: 'toa-0.9', kind: 'tram', vol: 0.35 });
  if (price) sfx.push({ t: 'gia+0.7', kind: 'tram', vol: 0.3 });
  const pops = new Set<Ref>();
  for (const h of heads) for (const l of h.lines as Spec[]) if (l.kind === 'to' && l.at !== undefined) pops.add(l.at as Ref);
  for (const q of pins) pops.add(q.from as Ref);
  for (const t of pops) sfx.push({ t, kind: 'bat', vol: 0.1 });

  const source =
    `Contains modified Copernicus Sentinel data ${geo.satYear} · © OpenStreetMap contributors, Overture Maps · Toà nhà: mô hình minh hoạ` +
    (R.length ? ' · Thời gian ước tính theo đường bộ, chưa tính kẹt xe' : '');

  return {
    style: 'ban-do-3d',
    fps: 30,
    map: { data: 'du-lieu.js', sat: 've-tinh.jpg' },
    site,
    chip: 'SkyReel · Bản đồ 3D',
    source,
    cam,
    sky,
    clouds: CLOUDS,
    areas: [],
    routes,
    build: {
      towers: input.towers,
      floors: floorsDrawn,
      lot: 'dat+0.2',
      rise: 'toa-0.9',
      step: 0.21,
      lift,
      glow: [
        { part: 'de', from: `toa.${L}+0.3`, to: `toa.${L}+1.2`, color: '#ffb43a' },
        { part: 'thap', from: `toa.${L}+1.2`, to: endOf('toa'), color: '#3fe0d2' },
      ],
    },
    pins,
    heads,
    ...(price ? { price } : {}),
    photos: photoOut,
    sfx,
  };
}
