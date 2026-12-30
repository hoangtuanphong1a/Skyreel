import { BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { VideoJobsService } from './video-jobs.service';

const BDS = `Kiểu video: Bản đồ 3D chung cư
Dự án: Savila
Toạ độ: 10.7749, 106.7293
Số tầng: 12
Điểm đến: Chợ Bến Thành; Chỗ lạ`;

function fakePrisma() {
  const rows = new Map<string, any>();
  let n = 0;
  const match = (j: any, where: any) =>
    Object.entries(where).every(([k, v]: [string, any]) => (v && typeof v === 'object' && 'in' in v ? v.in.includes(j[k]) : j[k] === v));
  return {
    rows,
    videoJob: {
      create: async ({ data }: any) => {
        const j = { id: `j${++n}`, style: 'can-ho', agent: 'rule', status: 'QUEUED', step: null, progress: 0, spec: null, error: null, createdAt: new Date(), updatedAt: new Date(), ...data };
        rows.set(j.id, j);
        return j;
      },
      findUnique: async ({ where }: any) => rows.get(where.id) ?? null,
      update: async ({ where, data }: any) => Object.assign(rows.get(where.id), data),
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const j of rows.values()) if (match(j, where)) { Object.assign(j, data); count++; }
        return { count };
      },
      findMany: async ({ where }: any) => [...rows.values()].filter((j) => match(j, where)),
    },
  };
}

function setup() {
  const prisma = fakePrisma();
  const storage = mkdtempSync(join(tmpdir(), 'skyreel-test-'));
  const config = { get: (k: string) => (k === 'STORAGE_DIR' ? storage : undefined) };
  const s = new VideoJobsService(prisma as any, config as any, {} as any, {} as any);
  s.geo = {
    geocodeNear: async (name: string) => (name === 'Chỗ lạ' ? null : [106.698, 10.7726]),
    reverseCity: async () => 'Sài Gòn',
  };
  const queued: string[] = [];
  jest.spyOn(s, 'enqueue').mockImplementation((id: string) => void queued.push(id));
  return { s, prisma, queued };
}

describe('VideoJobsService ban-do-3d', () => {
  it('create rejects unknown destination names', async () => {
    const { s } = setup();
    await expect(s.create(1, BDS, [])).rejects.toThrow(BadRequestException);
    await expect(s.create(1, BDS, [])).rejects.toThrow(/Chỗ lạ/);
  });

  it('create reports missing fields of the template', async () => {
    const { s } = setup();
    await expect(s.create(1, 'Kiểu video: Bản đồ 3D chung cư\nDự án: A', [])).rejects.toThrow(/Số tầng/);
  });

  it('create accepts ban-do-3d without images, stores input and destinations', async () => {
    const { s, prisma, queued } = setup();
    const v = await s.create(1, BDS.replace('; Chỗ lạ', ''), []);
    expect(v.style).toBe('ban-do-3d');
    expect(queued).toEqual([v.id]);
    const spec = prisma.rows.get(v.id).spec;
    expect(spec.input.project).toBe('Savila');
    expect(spec.dest).toEqual({ d1: [106.698, 10.7726] });
    expect(spec.names).toEqual({ d1: 'Chợ Bến Thành' });
  });

  it('apartment prompt still needs at least one image', async () => {
    const { s } = setup();
    await expect(s.create(1, 'Dự án: A\nẢnh 1: phối cảnh', [])).rejects.toThrow(/ít nhất 1 ảnh/);
  });

  it('approve only from REVIEW, second approve fails', async () => {
    const { s, prisma, queued } = setup();
    const v = await s.create(1, BDS.replace('; Chỗ lạ', ''), []);
    queued.length = 0;
    await expect(s.approve(1, v.id)).rejects.toThrow(BadRequestException); // còn QUEUED
    prisma.rows.get(v.id).status = 'REVIEW';
    const a = await s.approve(1, v.id);
    expect(a.status).toBe('QUEUED');
    expect(prisma.rows.get(v.id).spec.approved).toBe(true);
    expect(queued).toEqual([v.id]);
    await expect(s.approve(1, v.id)).rejects.toThrow(BadRequestException);
    prisma.rows.get(v.id).status = 'DONE';
    await expect(s.approve(1, v.id)).rejects.toThrow(BadRequestException);
  });

  it('approve checks the owner', async () => {
    const { s, prisma } = setup();
    const v = await s.create(1, BDS.replace('; Chỗ lạ', ''), []);
    prisma.rows.get(v.id).status = 'REVIEW';
    await expect(s.approve(2, v.id)).rejects.toThrow(/Không tìm thấy/);
  });

  it('restart keeps REVIEW jobs out of the queue', async () => {
    const { s, prisma, queued } = setup();
    for (const [id, status] of [['a', 'QUEUED'], ['b', 'RUNNING'], ['c', 'REVIEW'], ['d', 'DONE']])
      prisma.rows.set(id, { id, status, createdAt: new Date() });
    await s.resume();
    expect(queued.sort()).toEqual(['a', 'b']);
    expect(prisma.rows.get('c').status).toBe('REVIEW');
  });

  it('editor and agent edits are refused for ban-do-3d', async () => {
    const { s, prisma } = setup();
    const v = await s.create(1, BDS.replace('; Chỗ lạ', ''), []);
    prisma.rows.get(v.id).status = 'DONE';
    await expect(s.updateSpec(1, v.id, {} as any)).rejects.toThrow(BadRequestException);
    await expect(s.agentEdit(1, v.id, 'đổi màu')).rejects.toThrow(BadRequestException);
  });
});

describe('VideoJobsService: cắt ghép', () => {
  const clip = (src: object) => ({ src, in: 0, out: 1, speed: 1, volume: 1, fit: 'contain' });
  const sound = { file: 1, start: 0, duration: 5, in: 0, volume: 0.4, fadeIn: 0, fadeOut: 0, loop: true };
  const edit = (over: object) => JSON.stringify({ size: '9:16', res: '1080p', clips: [clip({ file: 0 })], texts: [], audio: [], ...over });
  const video = { duration: 3, video: true, audio: true, width: 1080, height: 1920, matrix: 'bt709' };
  function files(...names: string[]) {
    const d = mkdtempSync(join(tmpdir(), 'tai-len-'));
    return names.map((n) => { writeFileSync(join(d, n), n); return { path: join(d, n), originalname: n, size: n.length } as Express.Multer.File; });
  }
  const make = () => { const x = setup(); x.s.probeMedia = async () => video; return x; };

  it('tạo job cat-ghep, chép tệp vào thư mục job, dọn tệp tạm, vào hàng nhẹ', async () => {
    const { s, prisma } = make();
    const lanes: unknown[] = [];
    jest.spyOn(s, 'enqueue').mockImplementation((id: string, style?: string) => void lanes.push([id, style]));
    const up = files('a.mp4', 'nhac.mp3');
    const v = await s.createEdit(1, edit({ audio: [sound] }), 'Phim thử', up);
    expect(v.style).toBe('cat-ghep');
    expect(v.prompt).toBe('Phim thử');
    expect(lanes).toEqual([[v.id, 'cat-ghep']]);
    expect(readFileSync(join(s.dir(v.id), 'nguon', '1'), 'utf8')).toBe('nhac.mp3');
    expect(up.some((f) => existsSync(f.path))).toBe(false);
    expect(prisma.rows.get(v.id).spec.audio).toEqual([true]);
  });

  it('chỉ lấy được video đã xong của chính mình', async () => {
    const { s, prisma } = make();
    prisma.rows.set('cua-toi', { id: 'cua-toi', userId: 1, status: 'DONE' });
    prisma.rows.set('nguoi-khac', { id: 'nguoi-khac', userId: 2, status: 'DONE' });
    for (const id of ['cua-toi', 'nguoi-khac']) { mkdirSync(s.dir(id), { recursive: true }); writeFileSync(join(s.dir(id), 'output.mp4'), 'x'); }
    await expect(s.createEdit(1, edit({ clips: [clip({ job: 'nguoi-khac' })] }), '', [])).rejects.toThrow(/Không tìm thấy/);
    expect((await s.createEdit(1, edit({ clips: [clip({ job: 'cua-toi' })] }), '', [])).status).toBe('QUEUED');
    prisma.rows.get('cua-toi').status = 'RUNNING';
    await expect(s.createEdit(1, edit({ clips: [clip({ job: 'cua-toi' })] }), '', [])).rejects.toThrow(/chưa xong/);
  });

  it('tệp hỏng hoặc không phải video: báo lỗi, không tạo job, vẫn dọn tệp tạm', async () => {
    const { s, prisma } = make();
    s.probeMedia = async () => ({ ...video, video: false });
    const up = files('a.txt');
    await expect(s.createEdit(1, edit({}), '', up)).rejects.toThrow(/a\.txt.*không phải video/);
    expect(prisma.rows.size).toBe(0);
    expect(existsSync(up[0].path)).toBe(false);
  });

  it('ảnh làm cảnh: không bị coi là video hỏng, giữ đủ thời lượng', async () => {
    const { s, prisma } = make();
    s.probeMedia = async () => ({ ...video, duration: 0.04, audio: false });
    const v = await s.createEdit(1, edit({ clips: [{ ...clip({ file: 0 }), out: 2.5, motion: { kind: 'pan', amount: 0.18 } }] }), '', files('a.jpg'));
    expect(prisma.rows.get(v.id).spec.edit.clips[0].out).toBe(2.5);
  });

  it('cắt quá cuối video nguồn thì thu lại đúng cuối', async () => {
    const { s, prisma } = make();
    const v = await s.createEdit(1, edit({ clips: [{ ...clip({ file: 0 }), in: 2, out: 9 }] }), '', files('a.mp4'));
    expect(prisma.rows.get(v.id).spec.edit.clips[0].out).toBe(3);
  });
});

describe('VideoJobsService: video render trên máy khách', () => {
  const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(64)]);
  const good = { codec: 'h264', width: 1080, height: 1920, duration: 46.1 };

  async function inReview() {
    const x = setup();
    const v = await x.s.create(1, BDS.replace('; Chỗ lạ', ''), []);
    const d = x.s.dir(v.id);
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, 'spec.json'), JSON.stringify({ end: 46.11 }));
    writeFileSync(join(d, 've-tinh.jpg'), 'anh');
    writeFileSync(join(d, 'loi-doc.json'), '{}');
    x.prisma.rows.get(v.id).status = 'REVIEW';
    x.queued.length = 0;
    x.s.probe = async () => good;
    return { ...x, id: v.id, d };
  }
  const leftovers = (d: string) => readdirSync(d).filter((f) => f.startsWith('tai-len-'));

  it('chỉ đưa ra các tệp cần để render, đúng chủ', async () => {
    const { s, id, d } = await inReview();
    expect(await s.renderFile(1, id, 've-tinh.jpg')).toBe(join(d, 've-tinh.jpg'));
    await expect(s.renderFile(1, id, 'loi-doc.json')).rejects.toThrow(/Không có tệp/);
    await expect(s.renderFile(1, id, '../spec.json')).rejects.toThrow(/Không có tệp/);
    await expect(s.renderFile(2, id, 've-tinh.jpg')).rejects.toThrow(/Không tìm thấy/);
  });

  it('nhận video hợp lệ thì xong luôn, không vào hàng render của server', async () => {
    const { s, id, d, queued } = await inReview();
    const v = await s.acceptVideo(1, id, Readable.from([MP4]));
    expect(v.status).toBe('DONE');
    expect(v.hasVideo).toBe(true);
    expect(readFileSync(join(d, 'output.mp4'))).toEqual(MP4);
    expect(queued).toEqual([]);
    expect(leftovers(d)).toEqual([]);
  });

  it.each([
    ['không phải mp4', Buffer.from('<html>xin chào</html>'), good, /không phải MP4/],
    ['sai độ dài', MP4, { ...good, duration: 5 }, /dài 5\.00 giây/],
    ['sai cỡ khung', MP4, { ...good, width: 640 }, /1080x1920/],
  ])('từ chối video %s, job vẫn chờ duyệt', async (_n, body, info, msg) => {
    const { s, id, d, prisma } = await inReview();
    s.probe = async () => info;
    await expect(s.acceptVideo(1, id, Readable.from([body]))).rejects.toThrow(msg);
    expect(prisma.rows.get(id).status).toBe('REVIEW');
    expect(existsSync(join(d, 'output.mp4'))).toBe(false);
    expect(leftovers(d)).toEqual([]);
  });

  it('từ chối video quá lớn', async () => {
    const { s, id, d } = await inReview();
    await expect(s.acceptVideo(1, id, Readable.from([MP4, MP4]), MP4.length + 1)).rejects.toThrow(/quá lớn/);
    expect(leftovers(d)).toEqual([]);
  });

  it('chỉ nhận khi job đang chờ duyệt, đúng chủ', async () => {
    const { s, id, prisma } = await inReview();
    await expect(s.acceptVideo(2, id, Readable.from([MP4]))).rejects.toThrow(/Không tìm thấy/);
    prisma.rows.get(id).status = 'QUEUED';
    await expect(s.acceptVideo(1, id, Readable.from([MP4]))).rejects.toThrow(/không ở bước chờ duyệt/);
  });

  it('job bị duyệt render trên server giữa lúc tải lên thì không ghi đè', async () => {
    const { s, id, d, prisma } = await inReview();
    s.probe = async () => { prisma.rows.get(id).status = 'QUEUED'; return good; };
    await expect(s.acceptVideo(1, id, Readable.from([MP4]))).rejects.toThrow(/không ở bước chờ duyệt/);
    expect(prisma.rows.get(id).status).toBe('QUEUED');
    expect(existsSync(join(d, 'output.mp4'))).toBe(false);
  });
});
