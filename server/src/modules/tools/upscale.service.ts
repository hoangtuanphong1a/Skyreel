import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, InternalServerErrorException, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { isStaffRole } from '../../common/utils/user-role.util';

export const UPSCALE_MAX_BYTES = 10 * 1024 * 1024;
export const UPSCALE_MAX_SIDE = 2000;
// Ảnh 1080x1920 trên GPU tích hợp (Iris Xe) mất vài phút; 120 giây là không đủ.
const TIMEOUT_MS = 600_000;
const MIME_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MODELS = { photo: 'realesrgan-x4plus', art: 'realesrgan-x4plus-anime' } as const;
export type UpscaleModel = keyof typeof MODELS;
export const isUpscaleModel = (m: unknown): m is UpscaleModel => m === 'photo' || m === 'art';

export interface UpscaleQuote { enabled: boolean; cost: number; credits: number; unlimited: boolean; maxBytes: number; maxSide: number }
export interface UpscaleFile { buffer: Buffer; mimetype: string; size: number }
export type Runner = (bin: string, args: string[], timeoutMs: number, onProgress?: (percent: number) => void, signal?: AbortSignal) => Promise<void>;
export interface UpscaleProgress { state: 'idle' | 'queued' | 'running'; percent: number }
/** Mã do trình duyệt tự tạo để hỏi tiến độ của đúng lần làm nét đó. */
export const isTicket = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(t);

/** Engine in mỗi ô ảnh xong một dòng "12.50%" ra stderr; lấy số cuối cùng trong đoạn vừa nhận. */
export function lastPercent(chunk: string): number | null {
  const all = [...chunk.matchAll(/^\s*(\d{1,3}(?:\.\d+)?)%\s*$/gm)];
  return all.length ? Math.min(100, Number(all[all.length - 1][1])) : null;
}

/** Đọc rộng/cao từ header PNG, JPEG, WebP. Không nhận ra thì trả null. */
export function imageSize(b: Buffer): { w: number; h: number } | null {
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 && b.toString('ascii', 12, 16) === 'IHDR') {
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  if (b.length >= 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const [b0, b1, b2, b3] = [b[21], b[22], b[23], b[24]];
      return { w: 1 + (b0 | ((b1 & 0x3f) << 8)), h: 1 + ((b1 >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10)) };
    }
  }
  return null;
}

/** Chạy engine, giết tiến trình nếu quá thời gian, lỗi khi mã thoát khác 0. */
const spawnRunner: Runner = (bin, args, timeoutMs, onProgress, signal) =>
  new Promise((ok, fail) => {
    // signal: người dùng bấm dừng thì Node giết tiến trình engine
    const p = spawn(bin, args, { windowsHide: true, signal });
    let err = '';
    p.stderr.on('data', (d: Buffer) => {
      const text = d.toString();
      err = (err + text).slice(-2000);
      const pct = lastPercent(text);
      if (pct !== null) onProgress?.(pct);
    });
    const timer = setTimeout(() => { p.kill(); fail(new Error('quá thời gian')); }, timeoutMs);
    p.on('error', (e) => { clearTimeout(timer); fail(e); });
    p.on('close', (code) => { clearTimeout(timer); if (code === 0) ok(); else fail(new Error(`engine thoát mã ${code}: ${err}`)); });
  });

const noCredit = (bal: number, cost: number) =>
  new HttpException(`Không đủ credit (cần ${cost}, còn ${bal}). Gia hạn hoặc nâng gói để dùng công cụ.`, HttpStatus.PAYMENT_REQUIRED);

@Injectable()
export class UpscaleService {
  private readonly logger = new Logger(UpscaleService.name);
  /** Tiêm được để test thay engine thật. */
  runner: Runner = spawnRunner;
  private tail: Promise<unknown> = Promise.resolve();
  /** Tiến độ đang chạy, khóa "userId:ticket"; xóa khi xong hoặc lỗi. */
  private readonly progressMap = new Map<string, UpscaleProgress>();
  /** Nút dừng của từng lần làm nét đang chờ hoặc đang chạy, cùng khóa với progressMap. */
  private readonly stops = new Map<string, AbortController>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  cost(): number {
    return Number(this.config.get('CREDIT_UPSCALE') ?? 1) || 1;
  }

  timeoutMs(): number {
    return Number(this.config.get('UPSCALE_TIMEOUT_MS') ?? TIMEOUT_MS) || TIMEOUT_MS;
  }

  bin(): string {
    const own = this.config.get<string>('REALESRGAN_BIN');
    if (own) return resolve(own);
    const engine = resolve(this.config.get<string>('ENGINE_DIR') || join(process.cwd(), '..', 'engine'));
    return join(engine, 'bin', 'realesrgan', process.platform === 'win32' ? 'realesrgan-ncnn-vulkan.exe' : 'realesrgan-ncnn-vulkan');
  }

  /** Số dư và quyền dùng không giới hạn (admin, superadmin), đọc từ DB chứ không tin JWT. */
  private async account(userId: number): Promise<{ credits: number; unlimited: boolean }> {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { credits: true, role: true } });
    return { credits: u.credits, unlimited: isStaffRole(u.role) };
  }

  async quote(userId: number): Promise<UpscaleQuote> {
    const acc = await this.account(userId);
    return { enabled: existsSync(this.bin()), cost: this.cost(), credits: acc.credits, unlimited: acc.unlimited, maxBytes: UPSCALE_MAX_BYTES, maxSide: UPSCALE_MAX_SIDE };
  }

  /** Mỗi lúc chỉ một engine chạy; yêu cầu sau đợi yêu cầu trước xong (dù lỗi). */
  private queue<T>(job: () => Promise<T>): Promise<T> {
    const next = this.tail.then(job, job);
    this.tail = next.catch(() => undefined);
    return next;
  }

  /** Tiến độ một lần làm nét của chính user đó; không có (chưa gửi hoặc đã xong) thì idle. */
  progress(userId: number, ticket: string): UpscaleProgress {
    return this.progressMap.get(`${userId}:${ticket}`) ?? { state: 'idle', percent: 0 };
  }

  /** Dừng lần làm nét của chính user đó (đang chờ lượt thì bỏ lượt, đang chạy thì giết engine). Không trừ credit. */
  cancel(userId: number, ticket: string): { stopped: boolean } {
    const c = this.stops.get(`${userId}:${ticket}`);
    if (!c) return { stopped: false };
    c.abort();
    return { stopped: true };
  }

  async run(userId: number, file: UpscaleFile, model: UpscaleModel, ticket?: string): Promise<Buffer> {
    const ext = MIME_EXT[file.mimetype];
    if (!ext) throw new BadRequestException('Chỉ nhận ảnh JPG, PNG hoặc WebP.');
    if (file.size > UPSCALE_MAX_BYTES) throw new BadRequestException('Ảnh nặng quá 10 MB, thu nhỏ rồi thử lại.');
    const dim = imageSize(file.buffer);
    if (!dim || !dim.w || !dim.h) throw new BadRequestException('Không đọc được ảnh, file có thể bị hỏng.');
    if (Math.max(dim.w, dim.h) > UPSCALE_MAX_SIDE) throw new BadRequestException(`Cạnh dài tối đa ${UPSCALE_MAX_SIDE} px, ảnh này ${Math.max(dim.w, dim.h)} px. Thu nhỏ rồi thử lại.`);
    const bin = this.bin();
    if (!existsSync(bin)) throw new ServiceUnavailableException('Công cụ làm nét đang tạm tắt.');
    const cost = this.cost();
    const acc = await this.account(userId);
    if (!acc.unlimited && acc.credits < cost) throw noCredit(acc.credits, cost);

    const key = ticket ? `${userId}:${ticket}` : null;
    const track = (p: UpscaleProgress) => { if (key) this.progressMap.set(key, p); };
    const stop = new AbortController();
    if (key) this.stops.set(key, stop);
    const stopped = () => new ConflictException('Đã dừng làm nét. Credit chưa bị trừ.');
    track({ state: 'queued', percent: 0 });
    return this.queue(async () => {
      if (stop.signal.aborted) throw stopped();
      track({ state: 'running', percent: 0 });
      const now = await this.account(userId);
      if (!now.unlimited && now.credits < cost) throw noCredit(now.credits, cost);
      const dir = await mkdtemp(join(tmpdir(), 'skyreel-upscale-'));
      try {
        const input = join(dir, `in.${ext}`);
        const output = join(dir, 'out.png');
        await writeFile(input, file.buffer);
        try {
          await this.runner(bin, ['-i', input, '-o', output, '-n', MODELS[model], '-s', '4'], this.timeoutMs(), (percent) => track({ state: 'running', percent }), stop.signal);
        } catch (e) {
          if (stop.signal.aborted) throw stopped();
          this.logger.warn(`Làm nét lỗi (user ${userId}): ${e}`);
          throw new InternalServerErrorException('Làm nét không thành công, thử lại sau.');
        }
        const out = await readFile(output);
        if (now.unlimited) {
          // Admin không bị trừ, vẫn ghi sổ 0 credit để biết đã dùng bao nhiêu lần.
          await this.prisma.creditTx.create({ data: { userId, delta: 0, reason: 'tool:upscale' } });
          return out;
        }
        await this.prisma.$transaction(async (tx) => {
          const r = await tx.user.updateMany({ where: { id: userId, credits: { gte: cost } }, data: { credits: { decrement: cost } } });
          if (r.count === 0) throw noCredit(0, cost);
          await tx.creditTx.create({ data: { userId, delta: -cost, reason: 'tool:upscale' } });
        });
        return out;
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }).finally(() => { if (key) { this.progressMap.delete(key); this.stops.delete(key); } });
  }
}
