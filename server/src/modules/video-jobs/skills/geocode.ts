/**
 * Tra địa điểm bằng Nominatim (OpenStreetMap). Theo luật dùng của Nominatim: tối đa 1 lời gọi mỗi giây,
 * User-Agent riêng. User-Agent chung "SkyReel/1.0", không gửi email hay thông tin khách.
 */
const BASE = 'https://nominatim.openstreetmap.org';
const UA = 'SkyReel/1.0';

export interface GeoOptions {
  fetcher?: typeof fetch;
  /** khoảng cách tối thiểu giữa hai lời gọi, mặc định 1100 ms */
  gapMs?: number;
}

let lastCall = 0;
async function call(url: string, o: GeoOptions): Promise<any> {
  const gap = o.gapMs ?? 1100;
  const wait = lastCall + gap - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const res = await (o.fetcher ?? fetch)(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi' } });
  if (!res.ok) throw new Error(`Không tra được địa điểm (Nominatim trả ${res.status})`);
  return res.json();
}

/** Tìm một tên trong khung ±15 km quanh dự án. Không có kết quả thì null, không lấy chỗ xa. */
export async function geocodeNear(name: string, [lon, lat]: [number, number], o: GeoOptions = {}): Promise<[number, number] | null> {
  const dLat = 15 / 111.32, dLon = 15 / (111.32 * Math.cos((lat * Math.PI) / 180));
  const q = new URLSearchParams({
    q: name,
    format: 'jsonv2',
    limit: '1',
    bounded: '1',
    viewbox: [lon - dLon, lat + dLat, lon + dLon, lat - dLat].map((v) => v.toFixed(5)).join(','),
  });
  const r = await call(`${BASE}/search?${q}`, o);
  if (!Array.isArray(r) || !r.length) return null;
  return [Number(r[0].lon), Number(r[0].lat)];
}

/** Tên thành phố hoặc tỉnh để đọc trong câu mở đầu. Lỗi mạng thì trả "đây" ("Bay từ trên cao xuống đây nhé!"). */
export async function reverseCity([lon, lat]: [number, number], o: GeoOptions = {}): Promise<string> {
  try {
    const q = new URLSearchParams({ lat: String(lat), lon: String(lon), format: 'jsonv2', zoom: '10' });
    const a = (await call(`${BASE}/reverse?${q}`, o))?.address ?? {};
    const raw: string | undefined = a.city || a.state || a.province || a.county;
    if (!raw) return 'đây';
    const name = raw.replace(/^(Thành phố|Tỉnh|TP\.?)\s+/i, '').trim();
    return /^Hồ Chí Minh$/i.test(name) ? 'Sài Gòn' : name;
  } catch {
    return 'đây';
  }
}
