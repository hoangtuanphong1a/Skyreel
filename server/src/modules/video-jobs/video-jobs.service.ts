import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VideoJobStatus, type Prisma, type VideoJob } from '@prisma/client';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { AgentsService } from './agents';
import { CreditsService } from './credits';
import { stillsFromManifest } from './prompt-parser';
import type { SatStills, VideoSpec } from './spec';

export const MAX_IMAGES = 12;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

/** Dữ liệu trả cho khách: không lộ đường dẫn trên đĩa. */
export type JobView = Pick<VideoJob, 'id' | 'style' | 'prompt' | 'agent' | 'status' | 'step' | 'progress' | 'error' | 'createdAt' | 'updatedAt'> & {
  spec: VideoSpec | null;
  images: { name: string }[];
  hasVideo: boolean;
};

@Injectable()
export class VideoJobsService implements OnModuleInit {
  private readonly logger = new Logger(VideoJobsService.name);
  private readonly queue: string[] = [];
  private busy = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly agents: AgentsService,
    private readonly credits: CreditsService,
  ) {}

  /** Thư mục chứa media các job (gitignore). */
  root(): string {
    return resolve(this.config.get('STORAGE_DIR') || join(process.cwd(), 'storage'), 'jobs');
  }
  dir(id: string) {
    return join(this.root(), id);
  }
  engineDir(): string {
    return resolve(this.config.get('ENGINE_DIR') || join(process.cwd(), '..', 'engine'));
  }

  /** Khởi động lại server: job đang chạy dở quay về hàng đợi. */
  async onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    await this.prisma.videoJob.updateMany({ where: { status: VideoJobStatus.RUNNING }, data: { status: VideoJobStatus.QUEUED, step: null, progress: 0 } });
    const pending = await this.prisma.videoJob.findMany({ where: { status: VideoJobStatus.QUEUED }, orderBy: { createdAt: 'asc' }, select: { id: true } });
    pending.forEach((j) => this.enqueue(j.id));
  }

  view(j: VideoJob): JobView {
    const { userId: _u, images, spec, ...rest } = j;
    return {
      ...rest,
      spec: (spec as unknown as VideoSpec) ?? null,
      images: ((images as { name: string }[]) || []).map((i) => ({ name: i.name })),
      hasVideo: j.status === VideoJobStatus.DONE && existsSync(join(this.dir(j.id), 'output.mp4')),
    };
  }

  async create(userId: number, prompt: string, files: Express.Multer.File[]): Promise<JobView> {
    const text = (prompt || '').trim();
    if (!text) throw new BadRequestException('Thiếu prompt');
    if (text.length > 5000) throw new BadRequestException('Prompt quá dài (tối đa 5000 ký tự)');
    if (!files?.length) throw new BadRequestException('Cần ít nhất 1 ảnh');
    if (files.length > MAX_IMAGES) throw new BadRequestException(`Tối đa ${MAX_IMAGES} ảnh`);
    for (const f of files) {
      if (!IMAGE_TYPES[f.mimetype]) throw new BadRequestException(`Ảnh "${f.originalname}" không phải JPG, PNG hoặc WEBP`);
      if (f.size > MAX_IMAGE_BYTES) throw new BadRequestException(`Ảnh "${f.originalname}" lớn hơn 10 MB`);
    }
    const images = files.map((f, i) => ({ name: `input/${String(i + 1).padStart(2, '0')}${IMAGE_TYPES[f.mimetype]}`, original: f.originalname.slice(0, 200) }));
    const job = await this.prisma.videoJob.create({ data: { userId, prompt: text, images: images as Prisma.InputJsonValue } });
    const d = this.dir(job.id);
    mkdirSync(join(d, 'input'), { recursive: true });
    files.forEach((f, i) => writeFileSync(join(d, images[i].name), f.buffer));
    this.enqueue(job.id);
    return this.view(job);
  }

  async listMine(userId: number): Promise<JobView[]> {
    const rows = await this.prisma.videoJob.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return rows.map((j) => this.view(j));
  }

  async getOwned(userId: number, id: string): Promise<VideoJob> {
    const j = await this.prisma.videoJob.findUnique({ where: { id } });
    if (!j || j.userId !== userId) throw new NotFoundException('Không tìm thấy video');
    return j;
  }

  /** Đường dẫn file trong thư mục job, chặn ../ thoát ra ngoài. */
  async fileOf(userId: number, id: string, rel: string): Promise<string> {
    await this.getOwned(userId, id);
    const base = this.dir(id), p = resolve(base, rel);
    if (!p.startsWith(base + (process.platform === 'win32' ? '\\' : '/')) || !existsSync(p)) throw new NotFoundException('Không có tệp');
    return p;
  }

  /** Khách tự sửa spec trong editor rồi render lại (không tốn credit). */
  async updateSpec(userId: number, id: string, spec: VideoSpec): Promise<JobView> {
    const j = await this.getOwned(userId, id);
    if (j.status === VideoJobStatus.RUNNING || j.status === VideoJobStatus.QUEUED) throw new BadRequestException('Video đang làm, đợi xong rồi sửa');
    // ảnh vệ tinh do server chụp, khách không tự đặt; đổi toạ độ thì bỏ ảnh cũ để chụp lại
    const old = (j.spec as unknown as VideoSpec | null)?.place;
    const same = !!old?.center && JSON.stringify(old.center) === JSON.stringify(spec.place?.center);
    const clean = { ...spec, style: 'can-ho' as const, place: spec.place ? { ...spec.place, frames: undefined, stills: same ? old?.stills : undefined } : undefined };
    const upd = await this.prisma.videoJob.update({ where: { id }, data: { spec: clean as unknown as Prisma.InputJsonValue, status: VideoJobStatus.QUEUED, progress: 0, step: null, error: null } });
    this.enqueue(id);
    return this.view(upd);
  }

  /** Nhờ agent sửa bằng lời: kiểm credit, gọi Claude, trừ credit theo token thật, render lại. */
  async agentEdit(userId: number, id: string, instruction: string): Promise<JobView & { charged: number }> {
    const j = await this.getOwned(userId, id);
    if (!j.spec) throw new BadRequestException('Video chưa có spec để sửa');
    if (j.status === VideoJobStatus.RUNNING || j.status === VideoJobStatus.QUEUED) throw new BadRequestException('Video đang làm, đợi xong rồi sửa');
    const claude = this.agents.getClaude(); // cờ tắt thì dừng ở đây, không gọi API
    await this.credits.assertCanCall(userId);
    const r = await claude.edit(j.spec as unknown as VideoSpec, instruction.slice(0, 2000));
    const charged = r.usage ? await this.credits.charge(userId, id, r.usage.tokensIn, r.usage.tokensOut) : 0;
    const view = await this.updateSpec(userId, id, r.spec);
    return { ...view, charged };
  }

  enqueue(id: string) {
    if (!this.queue.includes(id)) this.queue.push(id);
    void this.drain();
  }

  private async drain() {
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.queue.length) {
        const id = this.queue.shift()!;
        await this.run(id).catch((e) => this.logger.error(`job ${id}: ${e?.message || e}`));
      }
    } finally {
      this.busy = false;
    }
  }

  /** async để lệnh luôn chạy: PrismaPromise chỉ gửi xuống DB khi có người gọi .then(). */
  private async set(id: string, data: Prisma.VideoJobUpdateInput) {
    return await this.prisma.videoJob.update({ where: { id }, data });
  }

  /** Cập nhật phần trăm giữa chừng, không chặn tiến trình; lỗi chỉ ghi log. */
  private async tick(id: string, progress: number) {
    try { await this.set(id, { progress }); } catch (e) { this.logger.warn(`Không ghi được tiến độ ${id}: ${e}`); }
  }

  /** Chạy một job: lập spec (nếu chưa có) → render MP4. */
  private async run(id: string) {
    const j = await this.prisma.videoJob.findUnique({ where: { id } });
    if (!j || j.status !== VideoJobStatus.QUEUED) return;
    const d = this.dir(id);
    try {
      await this.set(id, { status: VideoJobStatus.RUNNING, step: 'Đọc prompt và ảnh', progress: 2, error: null });
      let spec = j.spec as unknown as VideoSpec | null;
      if (!spec) {
        const files = (j.images as { name: string }[]).map((i) => i.name);
        const r = await this.agents.plan({ prompt: j.prompt, files, images: files.map((f) => join(d, f)) });
        spec = r.spec;
        await this.set(id, { spec: spec as unknown as Prisma.InputJsonValue, agent: r.agent, progress: 8 });
      }
      if (spec.place?.center && !spec.place.stills) {
        await this.set(id, { step: 'Quay vệ tinh', progress: 10 });
        const stills = await this.satellite(id, d, spec.place.center);
        if (stills) {
          spec = { ...spec, place: { ...spec.place, stills } };
          await this.set(id, { spec: spec as unknown as Prisma.InputJsonValue });
        }
      }
      writeFileSync(join(d, 'spec.json'), JSON.stringify(spec, null, 2));
      await this.set(id, { step: 'Ghép cảnh', progress: 20 });
      await this.render(id, d)
      await this.set(id, { status: VideoJobStatus.DONE, step: 'Xong', progress: 100 });
    } catch (e: any) {
      const msg = e?.response?.message || e?.message || String(e);
      await this.set(id, { status: VideoJobStatus.FAILED, step: null, error: String(msg).slice(0, 500) });
    }
  }

  /**
   * Gọi engine/satellite.mjs chụp ảnh vệ tinh tĩnh vào <job>/sat (10% → 19%).
   * Lỗi mạng hay thiếu tile thì bỏ cảnh vệ tinh, video vẫn làm tiếp.
   */
  private satellite(id: string, d: string, [lon, lat]: [number, number]) {
    const script = join(this.engineDir(), 'satellite.mjs');
    if (!existsSync(script)) return Promise.resolve(undefined);
    return new Promise<SatStills | undefined>((ok) => {
      const p = spawn(process.execPath, [script, '--lon', String(lon), '--lat', String(lat), '--zmin', '10', '--zmax', '18', '--out', join(d, 'sat')], { cwd: this.engineDir() });
      p.stdout.on('data', (b: Buffer) => {
        for (const line of b.toString().split(/\r?\n/)) {
          const m = line.match(/^progress (\d+) (\d+)/);
          if (m) void this.tick(id, 10 + Math.floor((+m[1] / +m[2]) * 9));
        }
      });
      p.on('error', (e) => { this.logger.warn(`Vệ tinh lỗi: ${e.message}`); ok(undefined); });
      p.on('close', (code) => {
        if (code !== 0) { this.logger.warn(`Vệ tinh thoát mã ${code}, bỏ cảnh vệ tinh`); return ok(undefined); }
        try { ok(stillsFromManifest(JSON.parse(readFileSync(join(d, 'sat', 'manifest.json'), 'utf8')))); } catch { ok(undefined); }
      });
    });
  }

  /** Gọi engine/render.mjs, đọc dòng "progress i n" để cập nhật phần trăm (20% → 99%). */
  private render(id: string, d: string): Promise<void> {
    const script = join(this.engineDir(), 'render.mjs');
    if (!existsSync(script)) return Promise.reject(new Error('Không thấy engine render'));
    return new Promise((ok, fail) => {
      const p = spawn(process.execPath, [script, '--spec', join(d, 'spec.json'), '--out', join(d, 'output.mp4')], { cwd: this.engineDir() });
      let last = 0, err = '';
      p.stdout.on('data', (b: Buffer) => {
        for (const line of b.toString().split(/\r?\n/)) {
          const m = line.match(/^progress (\d+) (\d+)/);
          if (m) {
            const pct = 20 + Math.floor((+m[1] / +m[2]) * 79);
            if (pct - last >= 3) { last = pct; void this.tick(id, pct); }
          }
          const e = line.match(/^error (.+)/);
          if (e) err = e[1];
        }
      });
      p.stderr.on('data', (b: Buffer) => { err = (err + b.toString()).slice(-500); });
      p.on('error', fail);
      p.on('close', (code) => (code === 0 ? ok() : fail(new Error(err || `render thoát mã ${code}`))));
    });
  }
}
