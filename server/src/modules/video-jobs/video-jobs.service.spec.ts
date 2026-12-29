import { BadRequestException } from '@nestjs/common';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
