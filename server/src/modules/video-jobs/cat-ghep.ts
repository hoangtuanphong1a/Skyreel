import { BadRequestException } from '@nestjs/common';
import { execFile } from 'node:child_process';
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
export type PhotoMotion = 'pushIn' | 'pullOut' | 'pan' | 'flyThrough';
interface Cut {
  in: number; out: number; speed: number; volume: number; fit: 'contain' | 'cover';
  /** có = cảnh ảnh; amount là độ phóng, khớp photoTransform() ở web */
  motion?: { kind: PhotoMotion; amount: number };
}
/** x, y là góc trên trái (px theo khung xuất); rise là số px chữ trượt lên khi hiện */
interface Text { start: number; end: number; x: number; y: number; rise: number }
/** in là giây bắt đầu lấy trong tệp; loop cho nhạc nền ngắn hơn video */
interface Sound { start: number; duration: number; in: number; volume: number; fadeIn: number; fadeOut: number; loop: boolean }

export interface EditSpec {
  size: string;
  res: '720p' | '1080p';
  clips: (Cut & { src: EditSrc })[];
  texts: (Text & { file: number })[];
  audio: (Sound & { file: number })[];
}
export interface EditPlan {
  width: number;
  height: number;
  clips: (Cut & { path: string; audio: boolean })[];
  texts: (Text & { path: string })[];
  audio: (Sound & { path: string })[];
}

const MOTIONS: PhotoMotion[] = ['pushIn', 'pullOut', 'pan', 'flyThrough'];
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
    if (!src || !num(c.in, 0, 86400) || !num(c.out, 0, 86400) || c.out - c.in < 0.05 || !num(c.speed, 0.5, 2) || !num(c.volume, 0, 1)) return bad(`Đoạn ${i + 1} không hợp lệ`);
    const m = c.motion;
    if (m && ('job' in src || !MOTIONS.includes(m.kind) || !num(m.amount, 0, 0.5))) return bad(`Đoạn ${i + 1} không hợp lệ`);
    return { src, in: c.in, out: c.out, speed: c.speed, volume: c.volume, fit: c.fit === 'cover' ? 'cover' : 'contain', ...(m && { motion: { kind: m.kind, amount: m.amount } }) };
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
    if (!isFile(x?.file) || !num(x.start, 0, T) || !num(x.duration, 0.05, 86400) || !num(x.in, 0, 86400) || !num(x.volume, 0, 1) || !num(x.fadeIn, 0, 60) || !num(x.fadeOut, 0, 60)) return bad(`Âm thanh ${i + 1} không hợp lệ`);
    return { file: x.file, start: x.start, duration: x.duration, in: x.in, volume: x.volume, fadeIn: x.fadeIn, fadeOut: x.fadeOut, loop: x.loop === true };
  });
  return { size: e.size, res: e.res, clips, texts, audio };
}

/** Chỉ mở tệp trên đĩa và chỉ các định dạng này: danh sách phát (m3u8...) có thể trỏ sang tệp khác trên máy chủ. */
const SAFE_IN = ['-protocol_whitelist', 'file', '-format_whitelist', 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mpegts,mp3,wav,aac,ogg,flac,png_pipe,jpeg_pipe'];

export interface MediaInfo { duration: number; video: boolean; audio: boolean; width: number; height: number }

export async function probeMedia(file: string): Promise<MediaInfo> {
  const { stdout } = await promisify(execFile)('ffprobe', ['-v', 'error', ...SAFE_IN, '-show_entries', 'stream=codec_type,width,height:stream_disposition=attached_pic:format=duration', '-of', 'json', file], { timeout: 30000 });
  const r = JSON.parse(stdout), st: any[] = r.streams ?? [];
  const v = st.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  return { duration: +r.format?.duration || 0, video: !!v, audio: st.some((s) => s.codec_type === 'audio'), width: v?.width ?? 0, height: v?.height ?? 0 };
}

type PlanClip = EditPlan['clips'][number];
const joined = (a: PlanClip, b: PlanClip) => a.path === b.path && !a.motion && !b.motion && Math.abs(a.out - b.in) < 0.002 && a.speed === b.speed && a.volume === b.volume;

/** Chuyển động ảnh tĩnh, cùng công thức với photoTransform() ở web. k là tiến độ 0..1 của cảnh. */
function photoFilter(m: { kind: PhotoMotion; amount: number }, seconds: number, w: number, h: number): string {
  const a = m.amount, k = `min(1,on/${Math.max(1, Math.round(seconds * FPS))})`;
  const zoom = { pushIn: `1+${a}*${k}`, pullOut: `${1 + a}-${a}*${k}`, pan: `${1.12 + a / 3}`, flyThrough: `1+${2 * a}*${k}*${k}` }[m.kind];
  const dx = m.kind === 'pan' ? `-(-0.05+0.1*${k})*${a / 0.18}*iw` : '', dy = m.kind === 'flyThrough' ? `+0.02*${k}*ih` : '';
  // phóng ảnh to gấp 3 trước: zoompan làm tròn toạ độ theo điểm ảnh nên ảnh nhỏ sẽ rung
  return `scale=${w * 3}:${h * 3}:force_original_aspect_ratio=increase,crop=${w * 3}:${h * 3},format=yuv444p,loop=loop=-1:size=1:start=0,setpts=N/(${FPS}*TB),`
    + `zoompan=z='${zoom}':x='iw/2-iw/zoom/2${dx}':y='ih/2-ih/zoom/2${dy}':d=1:s=${w}x${h}:fps=${FPS}`;
}

export function editArgs(p: EditPlan, out: string): string[] {
  const { width: w, height: h } = p, n = p.clips.length, args: string[] = ['-nostdin'], f: string[] = [];
  const s = (v: number) => v.toFixed(4);
  const fmt = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
  p.clips.forEach((c, i) => {
    const d = s(clipSeconds(c));
    if (c.motion) {
      args.push(...SAFE_IN, '-i', c.path);
      f.push(`[${i}:v:0]${photoFilter(c.motion, +d, w, h)},setsar=1,format=yuv420p,trim=duration=${d},setpts=PTS-STARTPTS[v${i}]`);
    } else {
      args.push(...SAFE_IN, '-ss', s(c.in), '-t', s(c.out - c.in), '-i', c.path);
      const fit = c.fit === 'cover'
        ? `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`
        : `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=black`;
      f.push(`[${i}:v:0]setpts=(PTS-STARTPTS)/${c.speed},fps=${FPS},${fit},setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=2,trim=duration=${d},setpts=PTS-STARTPTS[v${i}]`);
    }
    // vuốt 30 ms ở chỗ nhảy hình để không có tiếng bụp; tách mà không bỏ gì thì để liền
    const fd = s(Math.min(0.03, +d / 2)), prev = p.clips[i - 1], next = p.clips[i + 1];
    const fades = (prev && joined(prev, c) ? '' : `,afade=t=in:d=${fd}`) + (next && joined(c, next) ? '' : `,afade=t=out:st=${s(+d - +fd)}:d=${fd}`);
    f.push(c.audio && c.volume > 0
      ? `[${i}:a:0]asetpts=PTS-STARTPTS,atempo=${c.speed},volume=${c.volume},${fmt},apad,atrim=duration=${d},asetpts=PTS-STARTPTS${fades}[a${i}]`
      : `anullsrc=r=48000:cl=stereo,${fmt},atrim=duration=${d}[a${i}]`);
  });
  f.push(`${p.clips.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${n}:v=1:a=1[cv][ca]`);
  const total = editSeconds(p.clips);
  let v = 'cv', a = 'ca', k = n;
  p.texts.forEach((t, i) => {
    args.push(...SAFE_IN, '-i', t.path);
    // hiện trong 0,45 giây, tắt trong 0,25 giây như cardMotion() ở web
    const d = t.end - t.start, fin = Math.min(0.45, d / 2), fout = Math.min(0.25, d / 2);
    f.push(`[${k}:v]format=rgba,loop=loop=-1:size=1:start=0,setpts=N/(${FPS}*TB),trim=duration=${s(d)},fade=t=in:st=0:d=${s(fin)}:alpha=1,fade=t=out:st=${s(d - fout)}:d=${s(fout)}:alpha=1,setpts=PTS+${s(t.start)}/TB[p${i}]`);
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
    f.push(`[${k}:a:0]${fmt},atrim=start=${s(m.in)}:duration=${s(d)},asetpts=PTS-STARTPTS,volume=${m.volume}`
      + (fin > 0 ? `,afade=t=in:d=${s(fin)}` : '') + (fout > 0 ? `,afade=t=out:st=${s(d - fout)}:d=${s(fout)}` : '')
      + `,adelay=${Math.round(m.start * 1000)}:all=1[m${k}]`);
    mix.push(`[m${k}]`); k++;
  }
  if (mix.length) {
    f.push(`[${a}]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0,alimiter=limit=0.95:level=0[mix]`);
    a = 'mix';
  }
  return [...args, '-filter_complex', f.join(';'), '-map', `[${v}]`, '-map', `[${a}]`, '-t', s(total),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-progress', 'pipe:1', out];
}
