import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { editArgs, parseEdit, probeMedia, reverseFrames, type EditPlan, type PhotoMotion, type TransKind } from './cat-ghep';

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

describe('parseEdit: màu, khung, chuyển cảnh', () => {
  const c = ok.clips[0], ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const box = { w: 1, h: 1, x: 0, y: 0, rotate: 0, flipH: true, flipV: false };
  it('giữ đủ các công cụ hợp lệ', () => {
    const second = { ...c, color: ID, box, backdrop: 'blur', reverse: true, trans: { kind: 'fade', duration: 0.5 } };
    expect(parse({ clips: [c, second] }).clips[1]).toEqual(second);
  });
  it.each([
    ['tốc độ 4x', { speed: 4 }, null], ['tốc độ 0,25x', { speed: 0.25 }, null], ['tốc độ 5x', { speed: 5 }, /Đoạn 2/],
    ['ma trận màu có chữ', { color: [...ID.slice(1), '1;x'] }, /Màu/], ['ma trận thiếu số', { color: [1] }, /Màu/],
    ['khung không phải số', { box: { ...box, w: 'iw' } }, /Khung hình/],
    ['kiểu chuyển cảnh lạ', { trans: { kind: 'constructor', duration: 0.5 } }, /Chuyển cảnh/],
    ['chuyển cảnh dài hơn cảnh', { trans: { kind: 'fade', duration: 1.9 } }, /Chuyển cảnh/],
    ['phát ngược quá dài', { reverse: true, out: 70 }, /phát ngược/],
  ])('%s', (_n, over, msg) => {
    const run = () => parse({ clips: [c, { ...c, ...over }] });
    if (msg) expect(run).toThrow(msg); else expect(run).not.toThrow();
  });
  it('đoạn đầu không có chuyển cảnh', () => expect(() => parse({ clips: [{ ...c, trans: { kind: 'fade', duration: 0.5 } }] })).toThrow(/Chuyển cảnh/));
  it('tiếng lấy từ video đã làm, có khoảng hạ nhỏ', () => {
    const { file: _bỏ, ...rest } = sound;
    expect(parse({ audio: [{ ...rest, job: 'j1', dips: [[1, 2]] }] }).audio[0]).toEqual({ ...rest, job: 'j1', dips: [[1, 2]] });
    expect(() => parse({ audio: [{ ...sound, dips: [['0)', 2]] }] })).toThrow(/Âm thanh 1/);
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

  const near = (got: number[], want: number[], by = 14) => got.forEach((v, i) => expect(Math.abs(v - want[i])).toBeLessThan(by));
  const small = { ...base, width: 360, height: 640 };
  /** nửa trái đỏ, nửa phải xanh dương, 1/4 trên xanh lá */
  const tri = () => ff('-f', 'lavfi', '-i', 'color=red:s=360x640:r=30:d=2,drawbox=x=180:y=0:w=180:h=640:color=blue:t=fill,drawbox=x=0:y=0:w=360:h=160:color=lime:t=fill', '-pix_fmt', 'yuv420p', f('c.mp4'));
  const box = { w: 1, h: 1, x: 0, y: 0, rotate: 0, flipH: false, flipV: false };

  it('màu: ma trận đổi đúng màu, viền đen không bị sáng theo', () => {
    // đổi chỗ đỏ và xanh dương, cộng thêm 0,2
    ff(...editArgs({ ...base, clips: [{ ...vid, path: f('a.mp4'), matrix: 'smpte170m', color: [0, 0, 1, 0.2, 0, 1, 0, 0.2, 1, 0, 0, 0] }] }, f('out.mp4')));
    near(pixel(0.5, 540, 960), [51, 51, 254]);
    near(pixel(0.5, 540, 100), [0, 0, 0]);
  }, 60000);

  it('khung hình: lật, phóng, dời, xoay và nền', () => {
    tri();
    const shot = (over: object, backdrop: 'black' | 'white' | 'blur' = 'black') => ff(...editArgs({ ...small, clips: [{ ...vid, path: f('c.mp4'), audio: false, matrix: 'smpte170m', backdrop, box: { ...box, ...over } }] }, f('out.mp4')));
    shot({ flipH: true });
    near(pixel(0.5, 60, 400), [0, 0, 255]); near(pixel(0.5, 300, 400), [255, 0, 0]); near(pixel(0.5, 60, 60), [0, 255, 0]);
    shot({ flipV: true });
    near(pixel(0.5, 60, 600), [0, 255, 0]); near(pixel(0.5, 60, 60), [255, 0, 0]);
    shot({ w: 2, h: 2, x: 0.5 }); // phóng gấp đôi, dời sang phải nửa khung: chỉ còn nửa trái
    near(pixel(0.5, 20, 400), [255, 0, 0]); near(pixel(0.5, 340, 400), [255, 0, 0]);
    shot({ w: 0.5, h: 0.5, x: 0.25, y: 0.25 }, 'white'); // thu nhỏ vào góc dưới phải
    near(pixel(0.5, 40, 40), [255, 255, 255]); near(pixel(0.5, 200, 600), [255, 0, 0]); near(pixel(0.5, 340, 600), [0, 0, 255]);
    shot({ rotate: 90 }); // xoay phải: phần trên quay sang bên phải
    near(pixel(0.5, 180, 200), [255, 0, 0]); near(pixel(0.5, 180, 440), [0, 0, 255]); near(pixel(0.5, 340, 320), [0, 255, 0]);
    shot({ w: 0.4, h: 0.4 }, 'blur');
    expect(pixel(0.5, 180, 620)[1]).toBeLessThan(40); expect(Math.max(...pixel(0.5, 20, 500))).toBeGreaterThan(150);
  }, 90000);

  it('chuyển cảnh: đủ 8 kiểu, tổng độ dài giữ nguyên, đúng lúc', async () => {
    const run = (kind: TransKind) => ff(...editArgs({ ...small, clips: [{ ...vid, path: f('a.mp4'), fit: 'cover', out: 1 }, { ...vid, path: f('b.mp4'), audio: false, out: 1, trans: { kind, duration: 0.6 } }, { ...vid, path: f('a.mp4'), fit: 'cover', in: 2, out: 3 }] }, f('out.mp4')));
    for (const kind of ['black', 'white', 'slide', 'up', 'wipe', 'zoom', 'circle', 'fade'] as TransKind[]) {
      run(kind);
      expect((await probeMedia(f('out.mp4'))).duration).toBeCloseTo(3, 1);
      const before = pixel(0.9, 180, 320), after = pixel(1.7, 180, 320), third = pixel(2.5, 180, 320);
      expect(before[0]).toBeGreaterThan(200); expect(after[2]).toBeGreaterThan(200); expect(after[0]).toBeLessThan(60); expect(third[0]).toBeGreaterThan(200);
      if (kind === 'fade') near(pixel(1.3, 180, 320), [127, 0, 127], 25);
      if (kind === 'black') expect(Math.max(...pixel(1.13, 180, 320))).toBeLessThan(40);
      if (kind === 'slide') { expect(pixel(1.3, 60, 320)[0]).toBeGreaterThan(200); expect(pixel(1.3, 300, 320)[2]).toBeGreaterThan(200); }
    }
  }, 120000);

  it('phát ngược: khung cuối ra trước, đúng độ dài', async () => {
    ff('-i', f('a.mp4'), '-i', f('b.mp4'), '-filter_complex', '[0:v]scale=180:320,setsar=1,fps=30,trim=duration=1[x];[1:v]fps=30,trim=duration=1[y];[x][y]concat=n=2:v=1', '-pix_fmt', 'yuv420p', f('d.mp4')); // đỏ rồi xanh
    const c = { ...vid, path: f('d.mp4'), audio: false, out: 2, reverse: true, matrix: 'smpte170m' };
    ff(...editArgs({ ...small, clips: [{ ...c, frames: await reverseFrames(c, f('nguoc'), 360, 640) }] }, f('out.mp4')));
    expect((await probeMedia(f('out.mp4'))).duration).toBeCloseTo(2, 1);
    near(pixel(0.3, 180, 320), [0, 0, 255]); near(pixel(1.7, 180, 320), [255, 0, 0]);
  }, 60000);

  it('chậm 0,25x và nhanh 4x vẫn khớp độ dài và có tiếng', async () => {
    ff(...editArgs({ ...small, clips: [{ ...vid, path: f('a.mp4'), out: 0.5, speed: 0.25 }, { ...vid, path: f('a.mp4'), out: 2, speed: 4 }] }, f('out.mp4')));
    expect((await probeMedia(f('out.mp4'))).duration).toBeCloseTo(2.5, 1);
    expect(loud(0.5, 1.5)).toBeGreaterThan(-40); expect(loud(2.1, 2.4)).toBeGreaterThan(-40);
  }, 60000);

  it('nhạc nhỏ đi khi có giọng đọc rồi to lại', () => {
    ff(...editArgs({ ...small, clips: [{ ...vid, path: f('b.mp4'), audio: false, out: 3 }], audio: [{ ...track, path: f('m.wav'), loop: true, dips: [[1.2, 1.8]] }] }, f('out.mp4')));
    const full = loud(0.2, 0.7), low = loud(1.3, 1.7), back = loud(2.3, 2.8);
    expect(full - low).toBeGreaterThan(9); expect(full - low).toBeLessThan(12); expect(Math.abs(full - back)).toBeLessThan(1);
  }, 60000);

  it('probeMedia từ chối tệp danh sách phát trỏ sang tệp khác', async () => {
    require('node:fs').writeFileSync(f('x.mp4'), '#EXTM3U\n#EXTINF:3,\na.mp4\n#EXT-X-ENDLIST\n');
    await expect(probeMedia(f('x.mp4'))).rejects.toThrow();
  });
});
