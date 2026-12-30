import { BadRequestException } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { mkdir, readdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

/**
 * Xuất video từ editor dự án trên web: đọc bản dựng khách gửi và lập lệnh ffmpeg.
 * Cảnh là đoạn video hoặc ảnh có chuyển động. Chữ đã được web vẽ sẵn thành PNG trong suốt, ở đây chỉ phủ lên đúng chỗ, đúng lúc.
 */

export const EDIT_SIZES: Record<string, [number, number]> = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };
export const editFrame = (e: { size: string; res: string }): [number, number] => {
  const [w, h] = EDIT_SIZES[e.size];
  return e.res === '720p' ? [(w * 2) / 3, (h * 2) / 3] : [w, h];
};
/** 20 thẻ chữ cộng 1 logo của gói Free */
export const MAX_CLIPS = 40, MAX_TEXTS = 21, MAX_AUDIO = 10, MAX_EDIT_FILES = 80, MAX_EDIT_SECONDS = 600;
const FPS = 30;

/** Video nguồn: video SkyReel đã làm (id job) hoặc tệp thứ mấy trong lần gửi này. */
export type EditSrc = { job: string } | { file: number };
export type PhotoMotion = 'pushIn' | 'pullOut' | 'pan' | 'flyThrough' | 'still';
export type TransKind = 'fade' | 'black' | 'white' | 'slide' | 'up' | 'wipe' | 'zoom' | 'circle';
/** Chỗ đặt hình trong khung: cỡ và tâm tính theo phần của khung, xoay theo độ. Lật trước, xoay sau. */
export interface Box { w: number; h: number; x: number; y: number; rotate: number; flipH: boolean; flipV: boolean }
interface Cut {
  in: number; out: number; speed: number; volume: number; fit: 'contain' | 'cover';
  /** có = cảnh ảnh; amount là độ phóng, khớp photoTransform() ở web */
  motion?: { kind: PhotoMotion; amount: number };
  /** ma trận màu 3 hàng x 4 (r, g, b, phần cộng), web tính sẵn để bản xuất giống lúc xem thử */
  color?: number[];
  /** có = đặt hình theo khung này thay cho fit */
  box?: Box;
  /** nền lộ ra quanh hình khi có box */
  backdrop?: 'black' | 'white' | 'blur';
  reverse?: boolean;
  /** chuyển cảnh từ đoạn trước, nằm trọn trong những giây đầu của đoạn này nên tổng độ dài không đổi */
  trans?: { kind: TransKind; duration: number };
}
/** x, y là góc trên trái (px theo khung xuất); rise là số px chữ trượt lên khi hiện */
interface Text { start: number; end: number; x: number; y: number; rise: number }
/** in là giây bắt đầu lấy trong tệp; loop cho nhạc nền ngắn hơn video */
interface Sound { start: number; duration: number; in: number; volume: number; fadeIn: number; fadeOut: number; loop: boolean; /** các khoảng (giây tính từ start) hạ nhỏ để nhường giọng đọc */ dips?: [number, number][] }

export interface EditSpec {
  size: string;
  res: '720p' | '1080p';
  clips: (Cut & { src: EditSrc })[];
  texts: (Text & { file: number })[];
  audio: (Sound & EditSrc)[];
}
export interface EditPlan {
  width: number;
  height: number;
  /** matrix là hệ màu của video nguồn; frames là dãy ảnh đã phát ngược sẵn (xem reverseFrames) */
  clips: (Cut & { path: string; audio: boolean; matrix?: string; frames?: string })[];
  texts: (Text & { path: string })[];
  audio: (Sound & { path: string })[];
}

const MOTIONS: PhotoMotion[] = ['pushIn', 'pullOut', 'pan', 'flyThrough', 'still'];
/** tên hiệu ứng xfade của ffmpeg; công thức xem trước ở web/src/editor/preview/visual.ts */
const XFADE: Record<TransKind, string> = { fade: 'fade', black: 'fadeblack', white: 'fadewhite', slide: 'slideleft', up: 'slideup', wipe: 'wipeleft', zoom: 'zoomin', circle: 'circleopen' };
/** phát ngược phải ghi từng khung ra đĩa trước */
const MAX_REVERSE_SECONDS = 60;
/** phải khớp DUCK ở web/src/editor/preview/audioPlayer.ts */
const DUCK_LEVEL = 0.3, DUCK_RAMP = 0.3;
const num = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
/** độ dài sau khi đổi tốc độ, tròn khung để hình và tiếng không lệch dần qua nhiều đoạn */
const clipSeconds = (c: { in: number; out: number; speed: number }) => Math.max(1, Math.round(((c.out - c.in) / c.speed) * FPS)) / FPS;
export const editSeconds = (clips: { in: number; out: number; speed: number }[]) => clips.reduce((s, c) => s + clipSeconds(c), 0);

/** Đọc và kiểm bản sửa; mọi số đều phải là số thật vì sẽ vào lệnh ffmpeg. */
export function parseEdit(raw: string, files: number): EditSpec {
  const bad = (m: string): never => { throw new BadRequestException(m); };
  let e: any;
  try { e = JSON.parse(raw); } catch { return bad('Không đọc được bản sửa'); }
  if (!e || typeof e !== 'object') return bad('Không đọc được bản sửa');
  if (typeof e.size !== 'string' || !Object.hasOwn(EDIT_SIZES, e.size)) bad('Khung hình không hợp lệ');
  if (e.res !== '720p' && e.res !== '1080p') bad('Độ phân giải không hợp lệ');
  if (!Array.isArray(e.clips) || !e.clips.length) bad('Cần ít nhất 1 đoạn video hoặc ảnh');
  if (e.clips.length > MAX_CLIPS) bad(`Tối đa ${MAX_CLIPS} đoạn`);
  const isFile = (v: unknown) => Number.isInteger(v) && num(v, 0, files - 1);
  const clips: EditSpec['clips'] = e.clips.map((c: any, i: number) => {
    const job = c?.src?.job, file = c?.src?.file;
    const src: EditSrc | null = typeof job === 'string' && /^[\w-]{1,40}$/.test(job) ? { job } : isFile(file) ? { file } : null;
    if (!src || !num(c.in, 0, 86400) || !num(c.out, 0, 86400) || c.out - c.in < 0.05 || !num(c.speed, 0.25, 4) || !num(c.volume, 0, 1)) return bad(`Đoạn ${i + 1} không hợp lệ`);
    const m = c.motion;
    if (m && ('job' in src || !MOTIONS.includes(m.kind) || !num(m.amount, 0, 0.5))) return bad(`Đoạn ${i + 1} không hợp lệ`);
    const b = c.box, t = c.trans, color = c.color;
    if (color && !(Array.isArray(color) && color.length === 12 && color.every((v) => num(v, -2, 2)))) return bad(`Màu của đoạn ${i + 1} không hợp lệ`);
    if (b && (m || !num(b.w, 0.01, 60) || !num(b.h, 0.01, 60) || !num(b.x, -3, 3) || !num(b.y, -3, 3) || !num(b.rotate, -360, 360))) return bad(`Khung hình của đoạn ${i + 1} không hợp lệ`);
    if (t && (!i || typeof t.kind !== 'string' || !Object.hasOwn(XFADE, t.kind) || !num(t.duration, 0.05, 5))) return bad(`Chuyển cảnh trước đoạn ${i + 1} không hợp lệ`);
    if (c.reverse === true && (c.out - c.in) / c.speed > MAX_REVERSE_SECONDS) return bad(`Đoạn ${i + 1} phát ngược dài quá ${MAX_REVERSE_SECONDS} giây, cắt ngắn lại`);
    return {
      src, in: c.in, out: c.out, speed: c.speed, volume: c.volume, fit: c.fit === 'cover' ? 'cover' : 'contain',
      ...(m && { motion: { kind: m.kind, amount: m.amount } }),
      ...(color && { color }),
      ...(b && { box: { w: b.w, h: b.h, x: b.x, y: b.y, rotate: b.rotate, flipH: b.flipH === true, flipV: b.flipV === true }, backdrop: c.backdrop === 'white' || c.backdrop === 'blur' ? c.backdrop : 'black' }),
      ...(c.reverse === true && !m && { reverse: true }),
      ...(t && { trans: { kind: t.kind, duration: t.duration } }),
    };
  });
  clips.forEach((c, i) => {
    // hai chuyển cảnh không được chồng lên nhau
    if (c.trans && c.trans.duration > Math.min(clipSeconds(c), clipSeconds(clips[i - 1])) * 0.75) bad(`Chuyển cảnh trước đoạn ${i + 1} dài hơn cảnh`);
  });
  if (editSeconds(clips) > MAX_EDIT_SECONDS) bad('Video dài quá 10 phút, cắt bớt rồi xuất lại');
  const list = (v: unknown, max: number, what: string): any[] => {
    const l = Array.isArray(v) ? v : [];
    return l.length > max ? bad(`Tối đa ${max} ${what}`) : l;
  };
  const T = MAX_EDIT_SECONDS;
  const texts = list(e.texts, MAX_TEXTS, 'chữ').map((x, i) => {
    if (!isFile(x?.file) || !num(x.start, 0, T) || !num(x.end, 0, T) || x.end <= x.start || !num(x.x, -4000, 4000) || !num(x.y, -4000, 4000) || !num(x.rise, 0, 2000)) return bad(`Chữ ${i + 1} không hợp lệ`);
    return { file: x.file, start: x.start, end: x.end, x: Math.round(x.x), y: Math.round(x.y), rise: x.rise };
  });
  const audio = list(e.audio, MAX_AUDIO, 'đoạn âm thanh').map((x, i) => {
    const src = typeof x?.job === 'string' && /^[\w-]{1,40}$/.test(x.job) ? { job: x.job } : isFile(x?.file) ? { file: x.file } : null;
    if (!src || !num(x.start, 0, T) || !num(x.duration, 0.05, 86400) || !num(x.in, 0, 86400) || !num(x.volume, 0, 1) || !num(x.fadeIn, 0, 60) || !num(x.fadeOut, 0, 60)) return bad(`Âm thanh ${i + 1} không hợp lệ`);
    const dips = x.dips;
    if (dips && !(Array.isArray(dips) && dips.length <= MAX_AUDIO && dips.every((d: any) => Array.isArray(d) && d.length === 2 && num(d[0], -T, T) && num(d[1], d[0], 2 * T)))) return bad(`Âm thanh ${i + 1} không hợp lệ`);
    return { ...src, start: x.start, duration: x.duration, in: x.in, volume: x.volume, fadeIn: x.fadeIn, fadeOut: x.fadeOut, loop: x.loop === true, ...(dips?.length && { dips }) };
  });
  return { size: e.size, res: e.res, clips, texts, audio };
}

/** Chỉ mở tệp trên đĩa và chỉ các định dạng này: danh sách phát (m3u8...) có thể trỏ sang tệp khác trên máy chủ. */
const SAFE_IN = ['-protocol_whitelist', 'file', '-format_whitelist', 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mpegts,mp3,wav,aac,ogg,flac,png_pipe,jpeg_pipe'];

export interface MediaInfo { duration: number; video: boolean; audio: boolean; width: number; height: number; /** hệ màu khi đổi sang RGB, tên theo bộ lọc scale của ffmpeg */ matrix: string }

export async function probeMedia(file: string): Promise<MediaInfo> {
  const { stdout } = await promisify(execFile)('ffprobe', ['-v', 'error', ...SAFE_IN, '-show_entries', 'stream=codec_type,width,height,color_space:stream_disposition=attached_pic:format=duration', '-of', 'json', file], { timeout: 30000 });
  const r = JSON.parse(stdout), st: any[] = r.streams ?? [];
  const v = st.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  return { duration: +r.format?.duration || 0, video: !!v, audio: st.some((s) => s.codec_type === 'audio'), width: v?.width ?? 0, height: v?.height ?? 0,
    // video không ghi hệ màu: đoán theo độ nét, giống trình duyệt
    matrix: { bt709: 'bt709', smpte170m: 'smpte170m', bt470bg: 'smpte170m', bt2020nc: 'bt2020' }[v?.color_space as string] ?? (Math.min(v?.width ?? 0, v?.height ?? 0) >= 720 ? 'bt709' : 'smpte170m') };
}

type PlanClip = EditPlan['clips'][number];
const joined = (a: PlanClip, b: PlanClip) => a.path === b.path && !a.motion && !b.motion && !a.reverse && !b.reverse && Math.abs(a.out - b.in) < 0.002 && a.speed === b.speed && a.volume === b.volume;

/** Chuyển động ảnh tĩnh, cùng công thức với photoTransform() ở web. k là tiến độ 0..1 của cảnh. */
function photoFilter(m: { kind: PhotoMotion; amount: number }, seconds: number, w: number, h: number): string {
  const a = m.amount, k = `min(1,on/${Math.max(1, Math.round(seconds * FPS))})`;
  const zoom = { pushIn: `1+${a}*${k}`, pullOut: `${1 + a}-${a}*${k}`, pan: `${1.12 + a / 3}`, flyThrough: `1+${2 * a}*${k}*${k}`, still: '1' }[m.kind];
  const dx = m.kind === 'pan' ? `-(-0.05+0.1*${k})*${a / 0.18}*iw` : '', dy = m.kind === 'flyThrough' ? `+0.02*${k}*ih` : '';
  // phóng ảnh to gấp 3 trước: zoompan làm tròn toạ độ theo điểm ảnh nên ảnh nhỏ sẽ rung
  return `scale=${w * 3}:${h * 3}:force_original_aspect_ratio=increase:out_color_matrix=bt709:out_range=tv,crop=${w * 3}:${h * 3},format=yuv444p,loop=loop=-1:size=1:start=0,setpts=N/(${FPS}*TB),`
    + `zoompan=z='${zoom}':x='iw/2-iw/zoom/2${dx}':y='ih/2-ih/zoom/2${dy}':d=1:s=${w}x${h}:fps=${FPS}`;
}

const TV = 'out_color_matrix=bt709:out_range=tv';
const mixer = (m: number[]) => `colorchannelmixer=${['r', 'g', 'b'].flatMap((o, i) => ['r', 'g', 'b', 'a'].map((c, j) => `${o}${c}=${m[i * 4 + j].toFixed(5)}`)).join(':')}`;

/**
 * Đặt hình theo box: cắt sẵn phần nhìn thấy trong video gốc rồi mới phóng, nên phóng to 4 lần cũng không phải xử lý ảnh khổng lồ.
 * Trả về chuỗi bộ lọc RGBA cỡ đúng bằng khung, đầu vào là khung hình gốc.
 */
function boxFilter(c: PlanClip, w: number, h: number, tag: string): string {
  const b = c.box!, bw = b.w * w, bh = b.h * h, cx = (0.5 + b.x) * w, cy = (0.5 + b.y) * h, r = (b.rotate * Math.PI) / 180;
  // góc khung nhìn từ hình chưa xoay, gốc ở tâm hình
  const pts = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => [(x - cx) * Math.cos(r) + (y - cy) * Math.sin(r), -(x - cx) * Math.sin(r) + (y - cy) * Math.cos(r)]);
  const span = (i: number, half: number) => [Math.max(-half, Math.min(...pts.map((p) => p[i]))), Math.min(half, Math.max(...pts.map((p) => p[i])))];
  const [x0, x1] = span(0, bw / 2), [y0, y1] = span(1, bh / 2);
  const color = c.color ? `,${mixer(c.color)}` : '', rgba = `scale=in_color_matrix=${c.matrix ?? 'bt709'},format=rgba${color}`;
  const fill = c.backdrop === 'blur'
    ? `scale=${Math.round(w / 16)}:${Math.round(h / 16)}:force_original_aspect_ratio=increase,crop=${Math.round(w / 16)}:${Math.round(h / 16)},gblur=sigma=3,scale=${w}:${h}`
    : `scale=${w}:${h}:flags=neighbor,drawbox=color=${c.backdrop ?? 'black'}:t=fill`;
  if (x1 - x0 < 1 || y1 - y0 < 1) return `${rgba},${fill}`;
  const rw = Math.round(x1 - x0), rh = Math.round(y1 - y0), n = (v: number) => v.toFixed(6);
  const fx = b.flipH ? 0.5 - x1 / bw : 0.5 + x0 / bw, fy = b.flipV ? 0.5 - y1 / bh : 0.5 + y0 / bh;
  const pick = `crop=w='max(2,iw*${n((x1 - x0) / bw)})':h='max(2,ih*${n((y1 - y0) / bh)})':x='iw*${n(fx)}':y='ih*${n(fy)}':exact=1,scale=${rw}:${rh}${b.flipH ? ',hflip' : ''}${b.flipV ? ',vflip' : ''}`;
  if (!r && rw >= w - 1 && rh >= h - 1) return `${rgba},${pick},scale=${w}:${h}`;
  const turn = r ? `,rotate=${n(r)}:ow='rotw(${n(r)})':oh='roth(${n(r)})':c=none` : '';
  // tâm phần nhìn thấy sau khi xoay
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, px = cx + mx * Math.cos(r) - my * Math.sin(r), py = cy + mx * Math.sin(r) + my * Math.cos(r);
  return `${rgba},split[${tag}a][${tag}b];[${tag}a]${fill}[${tag}c];[${tag}b]${pick}${turn}[${tag}d];[${tag}c][${tag}d]overlay=x='${n(px)}-w/2':y='${n(py)}-h/2':format=rgb`;
}

const atempo = (v: number) => (v < 0.5 ? `atempo=0.5,atempo=${v / 0.5}` : `atempo=${v}`);

/**
 * Phát ngược: ghi từng khung ra đĩa rồi đánh số ngược lại. Bộ lọc reverse của ffmpeg giữ cả đoạn trong bộ nhớ,
 * vài chục giây là hết bộ nhớ máy chủ. Trả về mẫu tên tệp cho EditPlan.clips[].frames.
 */
export async function reverseFrames(c: PlanClip, dir: string, w: number, h: number): Promise<string> {
  await mkdir(dir, { recursive: true });
  const n = Math.round(clipSeconds(c) * FPS), k = `min(1,max(${w}/iw,${h}/ih)*${Math.max(1, Math.min(2, c.box?.w ?? 1))})`;
  await promisify(execFile)('ffmpeg', ['-nostdin', '-y', '-v', 'error', ...SAFE_IN, '-ss', c.in.toFixed(4), '-t', (c.out - c.in).toFixed(4), '-i', c.path, '-an',
    '-vf', `setpts=(PTS-STARTPTS)/${c.speed},fps=${FPS},scale=w='trunc(iw*${k}/2)*2':h='trunc(ih*${k}/2)*2':in_color_matrix=${c.matrix ?? 'bt709'}:out_color_matrix=smpte170m:out_range=pc,format=yuvj420p,tpad=stop_mode=clone:stop_duration=2`,
    '-frames:v', String(n), '-q:v', '2', join(dir, 'x%05d.jpg')], { timeout: 600000 });
  const all = (await readdir(dir)).filter((x) => x.startsWith('x')).sort();
  await Promise.all(all.map((x, i) => rename(join(dir, x), join(dir, `n${String(all.length - i).padStart(5, '0')}.jpg`))));
  return join(dir, 'n%05d.jpg');
}

export function editArgs(p: EditPlan, out: string): string[] {
  const { width: w, height: h } = p, args: string[] = ['-nostdin'], f: string[] = [];
  const s = (v: number) => v.toFixed(4);
  const fmt = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
  p.clips.forEach((c, i) => {
    const d = s(clipSeconds(c)), tail = p.clips[i + 1]?.trans?.duration ?? 0; // hình chạy thêm để chồng vào cảnh sau
    const end = `setsar=1,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709,tpad=stop_mode=clone:stop_duration=${s(2 + tail)},trim=duration=${s(+d + tail)},setpts=PTS-STARTPTS[v${i}]`;
    const recolor = (from: string) => (c.color ? `scale=in_color_matrix=${from},format=rgba,${mixer(c.color)},scale=${TV},` : '');
    if (c.motion) {
      args.push(...SAFE_IN, '-i', c.path);
      f.push(`[${i}:v:0]${photoFilter(c.motion, +d, w, h)},trim=duration=${s(+d + tail)},${recolor('bt709')}${end}`);
    } else {
      if (c.frames) args.push('-framerate', String(FPS), '-start_number', '1', '-i', c.frames);
      else args.push(...SAFE_IN, '-ss', s(c.in), '-t', s(c.out - c.in + tail * c.speed), '-i', c.path);
      const from = c.frames ? 'smpte170m' : (c.matrix ?? 'bt709'), time = c.frames ? 'setpts=PTS-STARTPTS' : `setpts=(PTS-STARTPTS)/${c.speed},fps=${FPS}`;
      const cover = c.fit === 'cover', scale = `scale=${w}:${h}:force_original_aspect_ratio=${cover ? 'increase' : 'decrease'}`;
      const view = c.box
        ? `${boxFilter({ ...c, matrix: from }, w, h, `b${i}`)},scale=${TV},`
        : `${scale}:in_color_matrix=${from}:${TV},${recolor('bt709')}format=yuv420p,${cover ? `crop=${w}:${h}` : `pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=black`},`;
      f.push(`[${i}:v:0]${time},${view}${end}`);
    }
    // vuốt 30 ms ở chỗ nhảy hình để không có tiếng bụp; tách mà không bỏ gì thì để liền
    const fd = s(Math.min(0.03, +d / 2)), prev = p.clips[i - 1], next = p.clips[i + 1];
    const fades = (prev && joined(prev, c) ? '' : `,afade=t=in:d=${fd}`) + (next && joined(c, next) ? '' : `,afade=t=out:st=${s(+d - +fd)}:d=${fd}`);
    f.push(c.audio && c.volume > 0 && !c.reverse
      ? `[${i}:a:0]asetpts=PTS-STARTPTS,${atempo(c.speed)},volume=${c.volume},${fmt},apad,atrim=duration=${d},asetpts=PTS-STARTPTS${fades}[a${i}]`
      : `anullsrc=r=48000:cl=stereo,${fmt},atrim=duration=${d}[a${i}]`);
  });
  const n = p.clips.length;
  // các đoạn cắt thẳng nối thành từng khúc, khúc này chuyển sang khúc kia bằng xfade
  const runs: { at: number; ids: number[] }[] = [];
  let at = 0;
  p.clips.forEach((c, i) => {
    if (!i || c.trans) runs.push({ at, ids: [i] }); else runs[runs.length - 1].ids.push(i);
    at += clipSeconds(c);
  });
  runs.forEach((r, j) => f.push(`${r.ids.map((i) => `[v${i}]`).join('')}concat=n=${r.ids.length}:v=1:a=0,fps=${FPS},settb=AVTB[r${j}]`));
  let v = 'r0';
  runs.slice(1).forEach((r, j) => {
    const t = p.clips[r.ids[0]].trans!;
    f.push(`[${v}][r${j + 1}]xfade=transition=${XFADE[t.kind]}:duration=${s(t.duration)}:offset=${s(r.at)}[x${j + 1}]`);
    v = `x${j + 1}`;
  });
  f.push(`${p.clips.map((_, i) => `[a${i}]`).join('')}concat=n=${n}:v=0:a=1[ca]`);
  const total = editSeconds(p.clips);
  let a = 'ca', k = n;
  p.texts.forEach((t, i) => {
    args.push(...SAFE_IN, '-i', t.path);
    // hiện trong 0,45 giây, tắt trong 0,25 giây như cardMotion() ở web
    const d = t.end - t.start, fin = Math.min(0.45, d / 2), fout = Math.min(0.25, d / 2);
    f.push(`[${k}:v]scale=${TV},format=yuva420p,loop=loop=-1:size=1:start=0,setpts=N/(${FPS}*TB),trim=duration=${s(d)},fade=t=in:st=0:d=${s(fin)}:alpha=1,fade=t=out:st=${s(d - fout)}:d=${s(fout)}:alpha=1,setpts=PTS+${s(t.start)}/TB[p${i}]`);
    const y = t.rise > 0 ? `${t.y}+${s(t.rise)}*pow(1-min(1,max(0,t-${s(t.start)})/0.45),3)` : t.y;
    f.push(`[${v}][p${i}]overlay=x=${t.x}:y='${y}':eof_action=pass:enable='gte(t,${s(t.start)})*lt(t,${s(t.end)})'[t${i}]`);
    v = `t${i}`; k++;
  });
  const mix: string[] = [];
  for (const m of p.audio) {
    const d = Math.min(m.duration, total - m.start);
    if (d < 0.05) continue;
    if (m.loop) args.push(...SAFE_IN, '-stream_loop', '-1', '-i', m.path);
    else args.push(...SAFE_IN, '-i', m.path);
    const fin = Math.min(m.fadeIn, d / 2), fout = Math.min(m.fadeOut, d / 2);
    const dip = m.dips?.map(([x, y]) => `min(t-${s(x - DUCK_RAMP)},${s(y + DUCK_RAMP)}-t)/${DUCK_RAMP}`).reduce((x, y) => `max(${x},${y})`);
    f.push(`[${k}:a:0]${fmt},atrim=start=${s(m.in)}:duration=${s(d)},asetpts=PTS-STARTPTS,volume=${m.volume}`
      + (dip ? `,asetnsamples=n=480,volume='1-${s(1 - DUCK_LEVEL)}*min(1,max(0,${dip}))':eval=frame` : '')
      + (fin > 0 ? `,afade=t=in:d=${s(fin)}` : '') + (fout > 0 ? `,afade=t=out:st=${s(d - fout)}:d=${s(fout)}` : '')
      + `,adelay=${Math.round(m.start * 1000)}:all=1[m${k}]`);
    mix.push(`[m${k}]`); k++;
  }
  if (mix.length) {
    f.push(`[${a}]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0,alimiter=limit=0.95:level=0[mix]`);
    a = 'mix';
  }
  return [...args, '-filter_complex', f.join(';'), '-map', `[${v}]`, '-map', `[${a}]`, '-t', s(total),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-progress', 'pipe:1', out];
}
