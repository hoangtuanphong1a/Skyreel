import { buildSpec, siteOf, type GeoInfo } from './khuon';
import { buildLoiDoc } from './loi-doc';
import type { BanDo3dInput } from './prompt';

const FULL: BanDo3dInput = {
  project: 'Savila',
  area: 'Khu đô thị Sala, Thủ Thiêm',
  center: [106.7293, 10.7749],
  towers: 2,
  floors: 12,
  units: 56,
  destinations: ['Chợ Bến Thành', 'Phố đi bộ Nguyễn Huệ'],
  amenities: ['Hồ bơi tràn bờ', 'Vườn trên không', 'Phòng gym'],
  price: { value: 184, unit: 'triệu/m²', since: '01/12/2026' },
  sampleArea: 72,
  handover: 'Quý 4/2027',
  roles: ['phoi-canh', 'tien-ich', 'mat-bang'],
};
const MIN: BanDo3dInput = { project: 'X', center: [106.7, 10.7], towers: 1, floors: 10, destinations: [], amenities: [], roles: [] };
const GEO: GeoInfo = {
  city: 'Sài Gòn',
  satYear: 2026,
  routes: [
    { key: 'd1', name: 'Chợ Bến Thành', km: 4.2, minutes: 8, pt: [-3400, -290] },
    { key: 'd2', name: 'Phố đi bộ Nguyễn Huệ', km: 3.9, minutes: 12, pt: [-3100, 200] },
  ],
};
const NOGEO: GeoInfo = { city: 'Sài Gòn', satYear: 2025, routes: [] };
const PHOTOS = [
  { role: 'phoi-canh', file: 'anh-1.jpg' },
  { role: 'tien-ich', file: 'anh-2.jpg' },
  { role: 'mat-bang', file: 'anh-3.jpg' },
];

function make(input: BanDo3dInput, geo: GeoInfo, photos: { role: string; file: string }[]) {
  const loi = buildLoiDoc(input, geo.city, geo.routes, photos.map((p) => p.role));
  return { loi, spec: buildSpec(input, loi, geo, photos) as any };
}

/** Mọi chuỗi mốc thời gian trong spec, như engine đọc (compose.html, hàm fix). */
function refs(o: any, out: string[] = []): string[] {
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'string' && ['t', 'from', 'to', 'at', 'lot', 'rise'].includes(k) && /^[a-z]+(\.\d+)?([+-][\d.]+)?$/.test(v)) out.push(v);
    else if (v && typeof v === 'object') refs(v, out);
  }
  return out;
}

describe('buildSpec', () => {
  it.each([
    ['full', FULL, GEO, PHOTOS],
    ['minimal', MIN, NOGEO, []],
    ['one route, photos only', { ...FULL, price: undefined, handover: undefined, destinations: ['Chợ Bến Thành'] }, { ...GEO, routes: GEO.routes.slice(0, 1) }, PHOTOS],
  ] as const)('every time reference points to an existing section and line (%s)', (_, input, geo, photos) => {
    const { loi, spec } = make(input as BanDo3dInput, geo as GeoInfo, photos as any);
    const r = refs(spec);
    expect(r.length).toBeGreaterThan(5);
    for (const x of r) {
      const [, id, n] = x.match(/^([a-z]+)(?:\.(\d+))?/)!;
      const s = loi.sections.find((q) => q.id === id);
      expect({ ref: x, ok: !!s }).toEqual({ ref: x, ok: true });
      if (n) expect({ ref: x, ok: +n <= s!.lines.length }).toEqual({ ref: x, ok: true });
    }
  });

  it('site is at origin and len grows with towers', () => {
    const { spec } = make(FULL, GEO, PHOTOS);
    expect(spec.site.at).toEqual([0, 0]);
    expect(siteOf(1).len).toBeLessThan(siteOf(3).len);
    expect(siteOf(2).len).toBe(214);
    expect(spec.build.towers).toBe(2);
  });

  it('floors above 24 are drawn as 24 but heads say the real number', () => {
    const { spec } = make({ ...MIN, floors: 45 }, NOGEO, []);
    expect(spec.build.floors).toBe(24);
    const texts = spec.heads.flatMap((h: any) => h.lines.map((l: any) => l.text.toLowerCase()));
    expect(texts.some((t: string) => t.includes('45 tầng'))).toBe(true);
  });

  it('price cards only when price, example cards only with sampleArea', () => {
    expect(make(MIN, NOGEO, []).spec.price).toBeUndefined();
    expect(make({ ...FULL, sampleArea: undefined }, GEO, PHOTOS).spec.price.cards).toHaveLength(1);
    const cards = make(FULL, GEO, PHOTOS).spec.price.cards;
    expect(cards).toHaveLength(4);
    expect(cards[0]).toMatchObject({ num: 184, suf: ' triệu/m²' });
    expect(cards[3]).toMatchObject({ num: 13.2, suf: ' tỷ' });
  });

  it('source line has the required credits', () => {
    const a = make(FULL, GEO, PHOTOS).spec.source;
    expect(a).toContain('Copernicus Sentinel data 2026');
    expect(a).toContain('Overture Maps');
    expect(a).toContain('mô hình minh hoạ');
    expect(a).toContain('chưa tính kẹt xe');
    const b = make(MIN, NOGEO, []).spec.source;
    expect(b).toContain('Copernicus Sentinel data 2025');
    expect(b).not.toContain('kẹt xe');
  });

  it('photos map to their sections', () => {
    const { spec } = make(FULL, GEO, PHOTOS);
    const by = (f: string) => spec.photos.find((p: any) => p.img === f);
    expect(by('anh-1.jpg').from).toMatch(/^anh/);
    expect(by('anh-2.jpg').from).toMatch(/^tien/);
    expect(by('anh-3.jpg').from).toMatch(/^gia/);
  });

  it('routes use the data keys from du-lieu.js', () => {
    const { spec } = make(FULL, GEO, PHOTOS);
    expect(spec.routes.map((r: any) => r.pts)).toEqual(['d1', 'd2']);
    expect(make(MIN, NOGEO, []).spec.routes).toEqual([]);
  });

  it('long names are shortened', () => {
    const name = 'Khu căn hộ cao cấp ven sông có tên rất dài để thử cắt chữ trên hình';
    const { spec } = make({ ...MIN, project: name }, NOGEO, []);
    const big = spec.heads.flatMap((h: any) => h.lines).filter((l: any) => l.kind === 'to');
    expect(big.length).toBeGreaterThan(0);
    for (const l of big) expect(l.text.length).toBeLessThanOrEqual(22);
    expect(big.some((l: any) => l.text.endsWith('…'))).toBe(true);
  });

  it('html characters pass through as plain text', () => {
    const { spec } = make({ ...MIN, project: 'A<b>&C' }, NOGEO, []);
    expect(JSON.stringify(spec)).toContain('A<B>&C');
  });
});
