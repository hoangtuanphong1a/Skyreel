import type { ImageRole, SatStills, VideoSpec } from './spec';

/**
 * Đọc prompt mẫu SkyReel (mỗi dòng "Nhãn: giá trị") bằng code thường: miễn phí, tức thì, không gọi AI.
 * Prompt viết tự do không theo khuôn thì `missing` sẽ có trường bắt buộc; lúc đó cần agent Claude (nếu bật).
 */
export interface ParsedPrompt {
  style: 'can-ho';
  project?: string;
  address?: string;
  center?: [number, number];
  note?: string;
  unit: { code?: string; floor?: string; bedrooms?: string; area?: string; direction?: string; view?: string };
  price?: { value: string; unit: string };
  /** Vai trò ảnh theo số thứ tự (index 0 = Ảnh 1). Ô trống = chưa gán. */
  roles: (ImageRole | undefined)[];
  /** Tên trường bắt buộc chưa có (để báo khách). */
  missing: string[];
}

/** Bỏ dấu, chữ thường, gộp khoảng trắng: so nhãn không phụ thuộc cách gõ. */
export const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();

export type SkillId = 'can-ho' | 'ban-do-3d';

/** Chọn skill theo dòng "Kiểu video". Không có dòng hoặc không khớp thì là căn hộ (khuôn cũ). */
export function detectSkill(text: string): SkillId {
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([^:]{2,40}?)\s*:\s*(.+?)\s*$/);
    if (!m) continue;
    const key = norm(m[1]);
    if ((key === 'kieu video' || key === 'kieu') && /ban do 3d/.test(norm(m[2]))) return 'ban-do-3d';
  }
  return 'can-ho';
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function roleOf(text: string): ImageRole {
  const n = norm(text);
  if (/phoi canh|toa nha|ngoai that|hero/.test(n)) return { kind: 'hero' };
  if (/mat bang tang|vi tri can/.test(n)) return { kind: 'floor' };
  if (/layout|mat bang can|bo tri/.test(n)) return { kind: 'layout' };
  return { kind: 'room', name: cap(text.trim()) };
}

/** "P1-12B.07 | Tầng 12B | 2 phòng ngủ | 72 m² | Hướng Đông Nam | View sông Hàn" */
function parseUnit(v: string): ParsedPrompt['unit'] {
  const u: ParsedPrompt['unit'] = {};
  for (const raw of v.split('|').map((x) => x.trim()).filter(Boolean)) {
    const n = norm(raw);
    if (n.startsWith('tang ')) u.floor = raw.slice(5).trim();
    else if (/phong ngu|\bpn\b/.test(n)) u.bedrooms = raw;
    else if (/m2|m²/.test(raw.toLowerCase())) u.area = raw.replace(/m2\b/i, 'm²');
    else if (n.startsWith('huong ')) u.direction = raw.slice(6).trim();
    else if (n.startsWith('view ')) u.view = raw.slice(5).trim();
    else if (!u.code) u.code = raw;
  }
  return u;
}

export function parsePrompt(text: string): ParsedPrompt {
  const p: ParsedPrompt = { style: 'can-ho', unit: {}, roles: [], missing: [] };
  for (const line of text.split(/\r?\n/)) {
    // một dòng có thể chứa nhiều "Ảnh N: ..." ngăn bằng |
    const imgParts = [...line.matchAll(/(?:ảnh|anh)\s*(\d+)\s*:\s*([^|]+)/gi)];
    if (imgParts.length) {
      for (const m of imgParts) p.roles[+m[1] - 1] = roleOf(m[2]);
      continue;
    }
    const m = line.match(/^\s*([^:]{2,40}?)\s*:\s*(.+?)\s*$/);
    if (!m) continue;
    const key = norm(m[1]), v = m[2];
    if (key === 'kieu video' || key === 'kieu') { if (/can ho|chung cu/.test(norm(v))) p.style = 'can-ho'; }
    else if (key === 'du an' || key === 'ten du an') p.project = v;
    else if (key === 'dia chi') p.address = v;
    else if (key === 'toa do') {
      const nums = v.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
      if (nums && nums.length >= 2 && Math.abs(nums[0]) <= 90 && Math.abs(nums[1]) <= 180) p.center = [nums[1], nums[0]];
    } else if (key === 'ghi chu' || key === 'vi tri' || key === 'diem noi bat') p.note = v;
    else if (key === 'can' || key === 'thong tin can') p.unit = parseUnit(v);
    else if (key === 'gia' || key === 'tong gia') {
      const g = v.match(/^([\d.,]+)\s*(.*)$/);
      p.price = g ? { value: g[1], unit: g[2].trim() } : { value: v, unit: '' };
    }
  }
  if (!p.project) p.missing.push('Dự án');
  if (!p.roles.some(Boolean)) p.missing.push('Ảnh');
  return p;
}

/** Ráp spec từ prompt đã đọc + tên file ảnh theo thứ tự upload. */
export function buildSpec(p: ParsedPrompt, files: string[]): VideoSpec {
  const s: VideoSpec = { style: 'can-ho', fps: 30 };
  const parts = (p.address || '').split(',').map((x) => x.trim()).filter(Boolean);
  const city = parts.at(-1);

  if (p.project) {
    const name = p.project.trim();
    if (city && norm(name).endsWith(norm(city)) && norm(name) !== norm(city)) s.title = [name.slice(0, name.length - city.length).trim(), city];
    else s.title = [name, city];
  }
  if (parts.length || p.center || p.note) {
    s.place = {};
    if (parts.length) s.place.label = parts.slice(-3).join(', ');
    if (p.center) s.place.center = p.center;
    if (p.note) s.place.note = p.note;
  }

  // gán ảnh theo vai trò; ảnh chưa gán vai trò thành ảnh phòng
  const roles = files.map((_, i) => p.roles[i]);
  const idx = (k: ImageRole['kind']) => roles.findIndex((r) => r?.kind === k);
  let heroI = idx('hero');
  if (heroI < 0 && files.length) heroI = roles.findIndex((r) => !r);
  const floorI = idx('floor'), layoutI = idx('layout');
  const u = p.unit;

  if (heroI >= 0) {
    s.hero = { img: files[heroI] };
    if (u.code) s.hero.chip = `Căn ${u.code}`;
    const l1 = u.floor ? `Tầng ${u.floor}` : u.bedrooms;
    const l2 = u.view ? `view ${u.view}` : u.area;
    if (l1 || l2) s.hero.lines = [l1 || l2!, l1 ? l2 : undefined];
  }
  if (floorI >= 0 || layoutI >= 0) {
    s.plan = {};
    if (floorI >= 0) s.plan.floor = files[floorI];
    if (layoutI >= 0) s.plan.img = files[layoutI];
    if (u.bedrooms) s.plan.caption = `Bố trí ${u.bedrooms}`;
    if (u.bedrooms || u.area) s.plan.headline = [u.bedrooms || u.area!, u.bedrooms ? u.area : undefined];
  }
  const rooms = files
    .map((f, i) => ({ f, i, r: roles[i] }))
    .filter(({ i, r }) => i !== heroI && i !== floorI && i !== layoutI && (!r || r.kind === 'room' || r.kind === 'unknown'))
    .map(({ f, i, r }) => ({ name: r?.kind === 'room' ? r.name : `Ảnh ${i + 1}`, img: f }));
  if (rooms.length) s.rooms = rooms;

  if (p.price) {
    s.price = { value: p.price.value, unit: p.price.unit };
    if (u.code) s.price = { code: `Mã căn ${u.code}`, ...s.price };
  }
  const specs: [string, string][] = [];
  if (u.bedrooms) specs.push(['Loại căn', u.bedrooms]);
  if (u.floor) specs.push(['Tầng', u.floor]);
  if (u.direction) specs.push(['Hướng', u.direction]);
  if (u.view) specs.push(['Tầm view', cap(u.view)]);
  if (u.area) specs.push(['Diện tích', u.area]);
  if (specs.length) s.specs = specs;
  return s;
}

/** Mức zoom Esri hay dính lớp phủ biển mép bậc thang (ven biển Việt Nam, soi ngày 2026-12-23): không dùng các mức này. */
export const SAT_BAD_LEVELS = [11, 12, 13];

/**
 * Từ manifest của engine/satellite.mjs ra phần stills của spec: bỏ mức lỗi, đường dẫn ảnh tính từ thư mục job (sat/zNN.jpg).
 * Camera bay từ mức xa nhất xuống zEnd (lẻ một chút cho khung không trùng hẳn ảnh chụp).
 */
export function stillsFromManifest(m: { levels: { z: number; img: string }[] }, dir = 'sat'): SatStills | undefined {
  const levels = m.levels
    .filter((l, i) => i === 0 || !SAT_BAD_LEVELS.includes(l.z))
    .map((l) => ({ z: l.z, img: `${dir}/${l.img}` }));
  if (levels.length < 2) return undefined;
  const top = levels[levels.length - 1].z;
  return { levels, zStart: levels[0].z, zEnd: Math.min(top, 17.3), dur: 6, landAt: 0.82 };
}
