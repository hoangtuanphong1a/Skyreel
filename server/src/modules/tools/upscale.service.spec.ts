/// <reference types="jest" />
import { BadRequestException, HttpException, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { imageSize, UpscaleService } from './upscale.service';

function png(w: number, h: number): Buffer {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}
function jpeg(w: number, h: number): Buffer {
  return Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
}
function webpX(w: number, h: number): Buffer {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'ascii');
  b.write('WEBP', 8, 'ascii');
  b.write('VP8X', 12, 'ascii');
  b.writeUIntLE(w - 1, 24, 3);
  b.writeUIntLE(h - 1, 27, 3);
  return b;
}

describe('imageSize', () => {
  it('đọc kích thước PNG, JPEG, WebP', () => {
    expect(imageSize(png(170, 86))).toEqual({ w: 170, h: 86 });
    expect(imageSize(jpeg(640, 480))).toEqual({ w: 640, h: 480 });
    expect(imageSize(webpX(1200, 900))).toEqual({ w: 1200, h: 900 });
  });
  it('header hỏng trả null', () => {
    expect(imageSize(Buffer.from('not an image at all'))).toBeNull();
  });
});

describe('UpscaleService', () => {
  const dir = mkdtempSync(join(tmpdir(), 'upscale-spec-'));
  const bin = join(dir, 'fake-engine');
  writeFileSync(bin, '');
  let credits: number;
  let role: string;
  let updateCount: number;
  let tx: { user: { updateMany: jest.Mock }; creditTx: { create: jest.Mock } };
  let prisma: Record<string, unknown>;
  const cfg = (env: Record<string, string>) => ({ get: (k: string) => env[k] }) as unknown as ConfigService;
  const make = (env: Record<string, string> = { REALESRGAN_BIN: bin }) => {
    const svc = new UpscaleService(prisma as never, cfg(env));
    svc.runner = jest.fn(async (_b: string, args: string[]) => {
      writeFileSync(args[args.indexOf('-o') + 1], 'PNGDATA');
    });
    return svc;
  };
  const file = (buffer: Buffer, mimetype = 'image/png') => ({ buffer, mimetype, size: buffer.length });

  beforeEach(() => {
    credits = 5;
    role = 'USER';
    updateCount = 1;
    tx = {
      user: { updateMany: jest.fn(async () => ({ count: updateCount })) },
      creditTx: { create: jest.fn(async () => ({})) },
    };
    prisma = {
      user: { findUniqueOrThrow: jest.fn(async () => ({ credits, role })) },
      $transaction: jest.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };
  });

  it('quote báo giá, số dư, giới hạn và engine có bật', async () => {
    expect(await make().quote(1)).toEqual({ enabled: true, cost: 1, credits: 5, unlimited: false, maxBytes: 10 * 1024 * 1024, maxSide: 2000 });
    expect((await make({ REALESRGAN_BIN: join(dir, 'missing') }).quote(1)).enabled).toBe(false);
  });

  it('thành công: chạy engine đúng model, trừ credit có điều kiện, ghi sổ', async () => {
    const svc = make();
    const out = await svc.run(7, file(png(170, 86)), 'art');
    expect(out.toString()).toBe('PNGDATA');
    const args = (svc.runner as jest.Mock).mock.calls[0][1] as string[];
    expect(args).toEqual(expect.arrayContaining(['-n', 'realesrgan-x4plus-anime', '-s', '4']));
    expect(tx.user.updateMany).toHaveBeenCalledWith({ where: { id: 7, credits: { gte: 1 } }, data: { credits: { decrement: 1 } } });
    expect(tx.creditTx.create).toHaveBeenCalledWith({ data: { userId: 7, delta: -1, reason: 'tool:upscale' } });
  });

  it('admin, superadmin: không giới hạn, 0 credit vẫn chạy, không trừ, ghi sổ 0', async () => {
    for (const r of ['ADMIN', 'SUPERADMIN']) {
      role = r;
      credits = 0;
      tx.user.updateMany.mockClear();
      (prisma.creditTx as { create: jest.Mock } | undefined)?.create.mockClear();
      prisma.creditTx = { create: jest.fn(async () => ({})) };
      const svc = make();
      expect((await svc.quote(3)).unlimited).toBe(true);
      expect((await svc.run(3, file(png(20, 20)), 'photo')).toString()).toBe('PNGDATA');
      expect(tx.user.updateMany).not.toHaveBeenCalled();
      expect((prisma.creditTx as { create: jest.Mock }).create).toHaveBeenCalledWith({ data: { userId: 3, delta: 0, reason: 'tool:upscale' } });
    }
  });

  it('ảnh sai định dạng, quá nặng, quá lớn, hỏng: 400 và không chạy engine', async () => {
    const svc = make();
    await expect(svc.run(1, file(png(10, 10), 'image/gif'), 'photo')).rejects.toThrow(BadRequestException);
    await expect(svc.run(1, { ...file(png(10, 10)), size: 11 * 1024 * 1024 }, 'photo')).rejects.toThrow(BadRequestException);
    await expect(svc.run(1, file(png(2001, 100)), 'photo')).rejects.toThrow(BadRequestException);
    await expect(svc.run(1, file(Buffer.from('xxxxxxxxxxxxxxxxxxxxxxxxxxxx')), 'photo')).rejects.toThrow(BadRequestException);
    expect(svc.runner).not.toHaveBeenCalled();
  });

  it('không có engine: 503, không trừ', async () => {
    const svc = make({ REALESRGAN_BIN: join(dir, 'missing') });
    await expect(svc.run(1, file(png(10, 10)), 'photo')).rejects.toThrow(ServiceUnavailableException);
    expect(tx.user.updateMany).not.toHaveBeenCalled();
  });

  it('thiếu credit: 402, không chạy engine', async () => {
    credits = 0;
    const svc = make();
    await expect(svc.run(1, file(png(10, 10)), 'photo')).rejects.toMatchObject({ status: 402 });
    expect(svc.runner).not.toHaveBeenCalled();
  });

  it('engine lỗi: báo lỗi, không trừ credit', async () => {
    const svc = make();
    svc.runner = jest.fn(async () => { throw new Error('vulkan fail'); });
    await expect(svc.run(1, file(png(10, 10)), 'photo')).rejects.toThrow(HttpException);
    expect(tx.user.updateMany).not.toHaveBeenCalled();
  });

  it('số dư hụt lúc trừ (count 0): 402, không trả ảnh', async () => {
    updateCount = 0;
    await expect(make().run(1, file(png(10, 10)), 'photo')).rejects.toMatchObject({ status: 402 });
    expect(tx.creditTx.create).not.toHaveBeenCalled();
  });

  it('hai yêu cầu chạy lần lượt, không song song', async () => {
    const svc = make();
    let running = 0;
    let peak = 0;
    svc.runner = jest.fn(async (_b: string, args: string[]) => {
      running++; peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 20));
      writeFileSync(args[args.indexOf('-o') + 1], 'X');
      running--;
    });
    await Promise.all([svc.run(1, file(png(10, 10)), 'photo'), svc.run(2, file(png(10, 10)), 'photo')]);
    expect(peak).toBe(1);
  });
});
