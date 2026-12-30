import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { editArgs, parseEdit, probeMedia, type EditPlan, type PhotoMotion } from './cat-ghep';

const ok = { size: '9:16', res: '1080p', clips: [{ src: { file: 0 }, in: 0, out: 2, speed: 1, volume: 1, fit: 'contain' }], texts: [], audio: [] };
const sound = { file: 2, start: 0, duration: 5, in: 0, volume: 0.5, fadeIn: 0.5, fadeOut: 1, loop: true };
const parse = (over: object, files = 3) => parseEdit(JSON.stringify({ ...ok, ...over }), files);

describe('parseEdit', () => {
  it('nhận bản sửa hợp lệ, bỏ trường lạ', () => {
    const text = { file: 1, start: 0.5, end: 1, x: 10, y: -4, rise: 20 };
    const e = parse({ texts: [{ ...text, la: 1 }], audio: [{ ...sound, la: 1 }] });
    expect(e.texts).toEqual([text]);
    expect(e.audio).toEqual([sound]);
  });

  it('ảnh làm cảnh chỉ nhận tệp gửi kèm và chuyển động có sẵn', () => {
    const photo = { src: { file: 0 }, in: 0, out: 2, speed: 1, volume: 0, fit: 'cover', motion: { kind: 'pan', amount: 0.18 } };
    expect(parse({ clips: [photo] }).clips[0].motion).toEqual({ kind: 'pan', amount: 0.18 });
    expect(() => parse({ clips: [{ ...photo, motion: { kind: 'x', amount: 0.18 } }] })).toThrow(/Đoạn 1/);
    expect(() => parse({ clips: [{ ...photo, src: { job: 'abc' } }] })).toThrow(/Đoạn 1/);
  });

  it.each([
    ['không phải JSON', 'x{', /không đọc được/i],
    ['không có đoạn nào', JSON.stringify({ ...ok, clips: [] }), /ít nhất 1 đoạn/],
    ['cuối trước đầu', JSON.stringify({ ...ok, clips: [{ ...ok.clips[0], in: 3 }] }), /Đoạn 1/],
    ['số không hợp lệ', JSON.stringify({ ...ok, clips: [{ ...ok.clips[0], out: '2;rm' }] }), /Đoạn 1/],
    ['tốc độ quá lớn', JSON.stringify({ ...ok, clips: [{ ...ok.clips[0], speed: 50 }] }), /Đoạn 1/],
    ['trỏ tệp không có', JSON.stringify({ ...ok, clips: [{ ...ok.clips[0], src: { file: 9 } }] }), /Đoạn 1/],
    ['nhạc sai số', JSON.stringify({ ...ok, audio: [{ ...sound, start: 'x' }] }), /Âm thanh 1/],
    ['độ phân giải lạ', JSON.stringify({ ...ok, res: '4K' }), /Độ phân giải/],
    ['khung lạ', JSON.stringify({ ...ok, size: '3:2' }), /Khung/],
    ['quá dài', JSON.stringify({ ...ok, clips: [{ ...ok.clips[0], out: 700 }] }), /10 phút/],
    ['quá nhiều đoạn', JSON.stringify({ ...ok, clips: Array(41).fill(ok.clips[0]) }), /40 đoạn/],
  ])('từ chối: %s', (_n, raw, msg) => {
    expect(() => parseEdit(raw, 3)).toThrow(msg);
  });
});

describe('âm thanh ở chỗ cắt', () => {
  const c = { path: 'a.mp4', audio: true, in: 0, out: 1, speed: 1, volume: 1, fit: 'contain' as const };
  const filters = (clips: EditPlan['clips']) => {
    const a = editArgs({ width: 1080, height: 1920, clips, texts: [], audio: [] }, 'o.mp4');
    return a[a.indexOf('-filter_complex') + 1].split(';').filter((x) => /\[a\d\]$/.test(x));
  };

  it('nhảy đoạn thì vuốt 30 ms hai bên để không có tiếng bụp', () => {
    const [x, y] = filters([c, { ...c, in: 2, out: 3 }]);
    expect(x).toContain('afade=t=out:st=0.9700:d=0.0300');
    expect(y).toContain('afade=t=in:d=0.0300');
  });

  it('chỉ tách mà không bỏ gì thì tiếng liền, không vuốt ở chỗ tách', () => {
    const [x, y] = filters([c, { ...c, in: 1, out: 2 }]);
    expect(x).not.toContain('afade=t=out');
    expect(y).not.toContain('afade=t=in');
  });
});

describe('ffmpeg thật', () => {
  const d = mkdtempSync(join(tmpdir(), 'cat-ghep-'));
  const ff = (...a: string[]) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a]);
  const f = (n: string) => join(d, n);
  const pixel = (t: number, x: number, y: number) =>
    [...execFileSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', f('out.mp4'), '-frames:v', '1', '-vf', `crop=2:2:${x}:${y},scale=1:1`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])];
  const loud = (a: number, b: number) => {
    const o = execFileSync('ffmpeg', ['-hide_banner', '-ss', String(a), '-to', String(b), '-i', f('out.mp4'), '-af', 'astats=metadata=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-', '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    return +[...o.matchAll(/RMS_level=(-?[\d.]+|-inf)/g)].pop()![1].replace('-inf', '-200');
  };

  beforeAll(() => {
    ff('-f', 'lavfi', '-i', 'color=red:s=320x180:r=25:d=3', '-f', 'lavfi', '-i', 'sine=440:d=3', '-shortest', '-pix_fmt', 'yuv420p', f('a.mp4'));
    ff('-f', 'lavfi', '-i', 'color=blue:s=180x320:r=30:d=3', '-pix_fmt', 'yuv420p', f('b.mp4')); // không có tiếng
    ff('-f', 'lavfi', '-i', 'color=lime:s=400x100', '-frames:v', '1', f('t.png'));
    ff('-f', 'lavfi', '-i', 'sine=880:d=1', f('m.wav'));
    ff('-f', 'lavfi', '-i', 'color=blue:s=1080x1920,drawbox=x=0:y=0:w=54:h=1920:color=red:t=fill', '-frames:v', '1', '-c:v', 'mjpeg', '-f', 'image2pipe', f('anh')); // máy chủ lưu tệp không có đuôi
  }, 30000);

  const vid = { audio: true, in: 0, out: 1, speed: 1, volume: 1, fit: 'contain' as const };
  const base = { width: 1080, height: 1920, texts: [], audio: [] };
  const track = { start: 0, duration: 99, in: 0, volume: 0.5, fadeIn: 0, fadeOut: 0, loop: false };

  it('ghép, đổi tốc độ, phủ chữ đúng chỗ đúng lúc, nhạc lặp cho đủ dài', async () => {
    const plan: EditPlan = {
      ...base,
      clips: [
        { ...vid, path: f('a.mp4'), in: 1, out: 3, speed: 2 }, // 1 giây đỏ
        { ...vid, path: f('b.mp4'), audio: false, out: 1.5 }, // 1,5 giây xanh dương
      ],
      texts: [{ path: f('t.png'), start: 1.2, end: 2.2, x: 100, y: 200, rise: 0 }],
      audio: [{ ...track, path: f('m.wav'), loop: true }],
    };
    ff(...editArgs(plan, f('out.mp4')));
    const i = await probeMedia(f('out.mp4'));
    expect(i.duration).toBeCloseTo(2.5, 1);
    expect([i.width, i.height, i.audio]).toEqual([1080, 1920, true]);
    const [r, g, b] = pixel(0.5, 540, 960);
    expect(r).toBeGreaterThan(200); expect(g + b).toBeLessThan(60);
    expect(Math.max(...pixel(0.5, 540, 100))).toBeLessThan(20); // viền đen của video ngang
    expect(pixel(1.1, 200, 250)[1]).toBeLessThan(60);
    expect(pixel(1.8, 200, 250)[1]).toBeGreaterThan(200); // PNG chữ 400x100 đặt ở 100,200
    expect(pixel(1.8, 200, 350)[1]).toBeLessThan(60);
    expect(pixel(2.3, 200, 250)[1]).toBeLessThan(60);
    expect(loud(1.6, 2.2)).toBeGreaterThan(-40); // đoạn không tiếng vẫn có nhạc, dù nhạc chỉ dài 1 giây
  }, 60000);

  it('chữ hiện dần và trượt lên tới chỗ', () => {
    ff(...editArgs({ ...base, clips: [{ ...vid, path: f('b.mp4'), audio: false, out: 2 }], texts: [{ path: f('t.png'), start: 0.5, end: 1.8, x: 100, y: 200, rise: 300 }] }, f('out.mp4')));
    const early = pixel(0.57, 200, 250)[1], late = pixel(1.2, 200, 250)[1];
    expect(early).toBeLessThan(40);
    expect(late).toBeGreaterThan(200);
    expect(pixel(1.2, 200, 420)[1]).toBeLessThan(60);
  }, 60000);

  it('âm thanh vào đúng giây, không lặp thì hết là im', () => {
    ff(...editArgs({ ...base, clips: [{ ...vid, path: f('b.mp4'), audio: false, out: 3 }], audio: [{ ...track, path: f('m.wav'), start: 1, duration: 5 }] }, f('out.mp4')));
    expect(loud(0.2, 0.8)).toBeLessThan(-90);
    expect(loud(1.2, 1.8)).toBeGreaterThan(-40);
    expect(loud(2.3, 2.9)).toBeLessThan(-90);
  }, 60000);

  it('ảnh làm cảnh: phóng dần vào giữa, đúng cỡ khung', async () => {
    const photo = (motion: PhotoMotion) => ({ ...vid, path: f('anh'), audio: false, out: 1, motion: { kind: motion, amount: 0.18 } });
    ff(...editArgs({ ...base, width: 720, height: 1280, clips: [photo('pushIn'), photo('pullOut')] }, f('out.mp4')));
    const i = await probeMedia(f('out.mp4'));
    expect([i.width, i.height]).toEqual([720, 1280]);
    expect(i.duration).toBeCloseTo(2, 1);
    // ảnh thử: nửa trái đỏ hết ở 5% bề ngang; phóng vào 18% thì mép đỏ trôi khỏi khung
    expect(pixel(0, 10, 640)[0]).toBeGreaterThan(200);
    expect(pixel(0.9, 10, 640)[0]).toBeLessThan(60);
    expect(pixel(1.9, 10, 640)[0]).toBeGreaterThan(200);
  }, 60000);

  it('cover lấp đầy khung, không nhạc thì đoạn câm im lặng', () => {
    ff(...editArgs({ ...base, clips: [{ ...vid, path: f('a.mp4'), volume: 0, fit: 'cover' }] }, f('out.mp4')));
    expect(pixel(0.5, 540, 100)[0]).toBeGreaterThan(200);
    expect(loud(0.2, 0.8)).toBeLessThan(-90);
  }, 60000);

  it('probeMedia từ chối tệp danh sách phát trỏ sang tệp khác', async () => {
    require('node:fs').writeFileSync(f('x.mp4'), '#EXTM3U\n#EXTINF:3,\na.mp4\n#EXT-X-ENDLIST\n');
    await expect(probeMedia(f('x.mp4'))).rejects.toThrow();
  });
});
