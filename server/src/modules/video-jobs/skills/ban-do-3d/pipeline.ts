import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { forward } from 'mgrs';
import { buildSpec, siteOf, type GeoInfo } from './khuon';
import { buildLoiDoc } from './loi-doc';
import type { BanDo3dInput } from './prompt';

/**
 * Đường làm video skill "Bản đồ 3D chung cư" bằng các script có sẵn trong engine/:
 * ban-do.py (ảnh Sentinel-2 + nhà, đường, cây) → duong-di.py → lời + spec → am-thanh.py → hieu-ung.py → anh-tinh.mjs.
 * Không gọi engine/satellite.mjs (ảnh Esri) cho skill này.
 */

/** Dữ liệu lưu trong cột spec của job từ lúc tạo tới lúc duyệt. */
export interface BanDo3dSetup {
  input: BanDo3dInput;
  /** d1, d2... -> [kinh, vĩ] */
  dest: Record<string, [number, number]>;
  names: Record<string, string>;
  approved?: boolean;
}

/** Mã ô Sentinel-2 theo cách đặt thư mục của kho ảnh: "48/P/XS". */
export function tileOf([lon, lat]: [number, number]): string {
  const m = forward([lon, lat], 0).match(/^(\d+)([A-Z])([A-Z]{2})$/)!;
  return `${m[1]}/${m[2]}/${m[3]}`;
}

export function banDoJson(input: BanDo3dInput, dest: Record<string, [number, number]>, year: number): Record<string, unknown> {
  const [lon, lat] = input.center;
  const dLon = 7 / (111.32 * Math.cos((lat * Math.PI) / 180)), dLat = 5.5 / 110.6;
  const r5 = (v: number) => Math.round(v * 1e5) / 1e5;
  const vung = [r5(lon - dLon), r5(lat - dLat), r5(lon + dLon), r5(lat + dLat)];
  // ô của tâm trước, thêm ô của 4 góc nếu vùng chạm mép ô; ban-do.py chọn ảnh ít mây nhất phủ đủ vùng
  const tiles = [...new Set([input.center, [vung[0], vung[1]], [vung[2], vung[1]], [vung[0], vung[3]], [vung[2], vung[3]]].map((p) => tileOf(p as [number, number])))];
  const site = siteOf(input.towers);
  const hasDest = Object.keys(dest).length > 0;
  return {
    lon,
    lat,
    vung,
    anh: { o: tiles.length === 1 ? tiles[0] : tiles, nam: [year - 1, year], thang: [1, 2, 3, 12] },
    khuDat: { at: site.at, angle: site.angle, len: site.len + 18, wid: site.wid + 14 },
    diem: dest,
    ...(hasDest ? { di: { tu: { site: [lon, lat] }, den: dest } } : {}),
  };
}

export function readDuongDi(jsText: string): Record<string, Record<string, { km: number; phut: number; pt: [number, number] }>> {
  const raw = JSON.parse(jsText.replace(/^\s*window\.DI\s*=\s*/, '').replace(/;\s*$/, ''));
  const out: Record<string, Record<string, { km: number; phut: number; pt: [number, number] }>> = {};
  for (const [tu, m] of Object.entries<any>(raw)) {
    out[tu] = {};
    for (const [den, v] of Object.entries<any>(m)) out[tu][den] = { km: v.km, phut: v.phut, pt: v.pt };
  }
  return out;
}

/** Năm của ảnh vệ tinh ban-do.py đã chọn (dòng "ảnh S2x_..." cuối cùng nó in). */
export function satYearFrom(stdout: string, fallback: number): number {
  const all = [...stdout.matchAll(/ảnh\s+S2[A-Z]_\w+?_(\d{4})\d{4}_/g)];
  return all.length ? +all[all.length - 1][1] : fallback;
}

/** Chạy tiến trình con; service cài đặt (spawn, cập nhật tiến độ). */
export interface Runner {
  /** chạy script Python trong engine/, trả stdout; band = khoảng phần trăm để báo tiến độ theo dòng "progress i n" */
  py(script: string, args: string[], band?: [number, number]): Promise<string>;
  node(script: string, args: string[], band?: [number, number]): Promise<string>;
  ffmpeg(args: string[]): Promise<string>;
  ffprobeDuration(file: string): Promise<number>;
  step(step: string, progress: number): Promise<void>;
}

export interface PrepareCtx {
  dir: string;
  cacheRoot: string;
  setup: BanDo3dSetup;
  images: { name: string }[];
  year: number;
  run: Runner;
  reverseCity: (c: [number, number]) => Promise<string>;
}

const BAN_DO_FILES = ['du-lieu.js', 've-tinh.jpg', 'sat-year.txt'];

async function mapData(ctx: PrepareCtx, year: number): Promise<number> {
  const { dir, setup, run } = ctx;
  const bd = banDoJson(setup.input, setup.dest, year);
  writeFileSync(join(dir, 'ban-do.json'), JSON.stringify(bd, null, 2));
  const [lon, lat] = setup.input.center;
  const key = `${lat.toFixed(4)}_${lon.toFixed(4)}_${createHash('sha1').update(JSON.stringify(bd)).digest('hex').slice(0, 8)}`;
  const cache = join(ctx.cacheRoot, key);
  if (BAN_DO_FILES.every((f) => existsSync(join(cache, f)))) {
    for (const f of BAN_DO_FILES) copyFileSync(join(cache, f), join(dir, f));
  } else {
    await run.step('Lấy ảnh vệ tinh và bản đồ', 5);
    const out = await run.py('ban-do.py', [dir], [5, 35]);
    writeFileSync(join(dir, 'sat-year.txt'), String(satYearFrom(out, year)));
    mkdirSync(cache, { recursive: true });
    for (const f of BAN_DO_FILES) copyFileSync(join(dir, f), join(cache, f));
  }
  return +readFileSync(join(dir, 'sat-year.txt'), 'utf8');
}

/** Ảnh tĩnh mỗi đoạn một tấm, mốc giữa đoạn. Trả tên file theo thứ tự đoạn. */
async function stills(ctx: PrepareCtx): Promise<string[]> {
  const spec = JSON.parse(readFileSync(join(ctx.dir, 'spec.json'), 'utf8'));
  const marks = (spec.sections as { start: number; end: number }[]).map((s) => (Math.round(((s.start + s.end) / 2) * 100) / 100).toFixed(2));
  await ctx.run.node('anh-tinh.mjs', ['--spec', join(ctx.dir, 'spec.json'), '--out', join(ctx.dir, 'stills'), ...marks], [80, 95]);
  return readdirSync(join(ctx.dir, 'stills')).filter((f) => /^\d.*\.jpg$/.test(f)).sort();
}

/** Độ sáng trung bình vùng giữa khung (0..1) bằng ffmpeg, để phát hiện ảnh vệ tinh trắng mây. */
async function centerBrightness(run: Runner, file: string): Promise<number> {
  const out = await run.ffmpeg(['-v', 'error', '-i', file, '-vf', 'crop=iw/2:ih/3,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-']);
  const m = out.match(/YAVG=([\d.]+)/);
  return m ? +m[1] / 255 : 0;
}

export async function prepare(ctx: PrepareCtx): Promise<void> {
  const { dir, setup, run } = ctx;
  const input = setup.input;
  let satYear = await mapData(ctx, ctx.year);

  for (let attempt = 0; attempt < 2; attempt++) {
    // đường đi
    const routes: GeoInfo['routes'] = [];
    const keys = Object.keys(setup.dest);
    if (keys.length) {
      await run.step('Tính đường đi', 35);
      await run.py('duong-di.py', [dir], [35, 45]);
      const di = readDuongDi(readFileSync(join(dir, 'duong-di.js'), 'utf8')).site ?? {};
      for (const k of keys) if (di[k]) routes.push({ key: k, name: setup.names[k], km: di[k].km, minutes: di[k].phut, pt: di[k].pt });
    }
    // lời đọc + spec
    const city = await ctx.reverseCity(input.center);
    const photos = ctx.images.map((im, i) => ({ role: input.roles[i] as string, file: im.name })).filter((p) => p.role);
    const loi = buildLoiDoc(input, city, routes, photos.map((p) => p.role));
    const spec = buildSpec(input, loi, { city, satYear, routes }, photos);
    writeFileSync(join(dir, 'loi-doc.json'), JSON.stringify(loi, null, 2));
    writeFileSync(join(dir, 'spec.json'), JSON.stringify(spec, null, 2));
    await run.step('Thu giọng đọc', 45);
    await run.py('am-thanh.py', [dir], [45, 75]);
    await run.step('Thêm tiếng động', 75);
    await run.py('hieu-ung.py', [dir], [75, 80]);
    await run.step('Chụp ảnh tĩnh để duyệt', 80);
    const files = await stills(ctx);
    // ảnh vệ tinh trắng mây ở cảnh mảnh đất: lấy lại ảnh năm trước, tối đa 1 lần
    const datIdx = loi.sections.findIndex((s) => s.id === 'dat');
    if (attempt === 0 && files[datIdx] && (await centerBrightness(run, join(dir, 'stills', files[datIdx]))) > 0.85) {
      satYear = await mapData(ctx, ctx.year - 1);
      continue;
    }
    return;
  }
}

export async function renderFinal(dir: string, run: Runner, parts = 3): Promise<void> {
  const spec = JSON.parse(readFileSync(join(dir, 'spec.json'), 'utf8'));
  const end: number = spec.end;
  const cut = (i: number) => (Math.round(((end * i) / parts) * 30) / 30).toFixed(3); // cắt đúng khung hình
  await run.step('Dựng video', 5);
  const files = Array.from({ length: parts }, (_, i) => join(dir, `part-${i + 1}.mp4`));
  await Promise.all(
    files.map((f, i) => run.node('render.mjs', ['--spec', join(dir, 'spec.json'), '--out', f, '--from', cut(i), '--to', cut(i + 1), '--mute', '1'], i === 0 ? [5, 92] : undefined)),
  );
  writeFileSync(join(dir, 'parts.txt'), files.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
  await run.step('Lồng tiếng', 93);
  await run.ffmpeg(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'parts.txt'), '-i', join(dir, spec.audio || 'tieng.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', join(dir, 'output.mp4')]);
  const dur = await run.ffprobeDuration(join(dir, 'output.mp4'));
  if (Math.abs(dur - end) >= 0.2) throw new Error(`Video dài ${dur.toFixed(2)} giây, lệch so với ${end} giây`);
}
