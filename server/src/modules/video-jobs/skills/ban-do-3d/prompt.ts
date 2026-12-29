import { norm } from '../../prompt-parser';

/**
 * Đọc prompt skill "Bản đồ 3D chung cư" (mỗi dòng "Nhãn: giá trị") bằng code thường, không gọi AI.
 * Chỉ giữ số khách điền: dòng trống thì trường đó trống, đoạn tương ứng trong video sẽ bị bỏ.
 */
export type PhotoRole = 'phoi-canh' | 'tien-ich' | 'mat-bang';

export interface BanDo3dInput {
  project: string;
  area?: string;
  /** [kinh độ, vĩ độ] */
  center: [number, number];
  towers: number;
  floors: number;
  units?: number;
  /** tối đa 3 tên */
  destinations: string[];
  amenities: string[];
  /** 184, "triệu/m²", "01/12/2026" */
  price?: { value: number; unit: string; since?: string };
  /** m², từ dòng "Diện tích ví dụ" */
  sampleArea?: number;
  handover?: string;
  /** vai trò ảnh theo thứ tự upload (index 0 = Ảnh 1) */
  roles: (PhotoRole | undefined)[];
}

const list = (v: string) => v.split(/[;,]/).map((x) => x.trim()).filter(Boolean);
const num = (v: string) => {
  const m = v.match(/\d+(?:[.,]\d+)?/);
  return m ? Number(m[0].replace(',', '.')) : NaN;
};

function roleOf(text: string): PhotoRole | undefined {
  const n = norm(text);
  if (/phoi canh|toa nha|ngoai that/.test(n)) return 'phoi-canh';
  if (/tien ich/.test(n)) return 'tien-ich';
  if (/mat bang/.test(n)) return 'mat-bang';
  return undefined;
}

export function parseBanDo3d(text: string): { input?: BanDo3dInput; missing: string[]; errors: string[] } {
  const missing: string[] = [], errors: string[] = [];
  const p: Partial<BanDo3dInput> & { roles: (PhotoRole | undefined)[] } = { roles: [], destinations: [], amenities: [] };
  let towersRaw: string | undefined;

  for (const line of text.split(/\r?\n/)) {
    const imgParts = [...line.matchAll(/(?:ảnh|anh)\s*(\d+)\s*:\s*([^|]+)/gi)];
    if (imgParts.length) {
      for (const m of imgParts) p.roles[+m[1] - 1] = roleOf(m[2]);
      continue;
    }
    const m = line.match(/^\s*([^:]{2,40}?)\s*:\s*(.+?)\s*$/);
    if (!m) continue;
    const key = norm(m[1]), v = m[2];
    if (key === 'du an' || key === 'ten du an') p.project = v;
    else if (key === 'khu vuc') p.area = v;
    else if (key === 'toa do') {
      const nums = v.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
      if (nums && nums.length >= 2 && Math.abs(nums[0]) <= 90 && Math.abs(nums[1]) <= 180) p.center = [nums[1], nums[0]];
      else errors.push('Toạ độ phải là "vĩ độ, kinh độ"');
    } else if (key === 'so toa') towersRaw = v;
    else if (key === 'so tang') {
      const n = num(v);
      if (Number.isInteger(n) && n > 0) p.floors = n;
      else errors.push('Số tầng phải là số nguyên dương');
    } else if (key === 'so can') {
      const n = num(v);
      if (Number.isInteger(n) && n > 0) p.units = n;
    } else if (key === 'diem den') p.destinations = list(v);
    else if (key === 'tien ich') p.amenities = list(v);
    else if (key === 'gia') {
      const g = v.match(/^\s*(\d+(?:[.,]\d+)?)\s*([^(]*?)\s*(?:\(\s*(?:áp dụng|ap dung)?\s*(?:từ|tu)\s*([^)]+?)\s*\))?\s*$/i);
      if (g) p.price = { value: Number(g[1].replace(',', '.')), unit: g[2].trim(), ...(g[3] ? { since: g[3] } : {}) };
      else errors.push('Giá phải bắt đầu bằng số, ví dụ "184 triệu/m²"');
    } else if (key === 'dien tich vi du') {
      const n = num(v);
      if (n > 0) p.sampleArea = n;
    } else if (key === 'ban giao') p.handover = v;
  }

  if (towersRaw === undefined) p.towers = 1;
  else {
    const n = num(towersRaw);
    if (Number.isInteger(n) && n >= 1 && n <= 4) p.towers = n;
    else errors.push('Số toà từ 1 đến 4');
  }
  if ((p.destinations?.length ?? 0) > 3) errors.push('Tối đa 3 điểm đến');

  if (!p.project) missing.push('Dự án');
  if (!p.floors) missing.push('Số tầng');
  if (!p.center) missing.push('Toạ độ');
  if (missing.length || errors.length) return { missing, errors };
  return { input: p as BanDo3dInput, missing, errors };
}
