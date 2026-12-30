import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VideoJobStatus, type Prisma, type VideoJob } from '@prisma/client';
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { copyFile, rm } from 'node:fs/promises';
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { PrismaService } from '../prisma/prisma.service';
import { AgentsService } from './agents';
import { editArgs, editFrame, editSeconds, parseEdit, probeMedia, reverseFrames, type EditPlan, type EditSpec, type EditSrc } from './cat-ghep';
import { CreditsService } from './credits';
import { detectSkill, stillsFromManifest } from './prompt-parser';
import { prepare, renderFinal, type BanDo3dSetup, type Runner } from './skills/ban-do-3d/pipeline';
import { parseBanDo3d } from './skills/ban-do-3d/prompt';
import { geocodeNear, reverseCity } from './skills/geocode';
import type { SatStills, VideoSpec } from './spec';

export const MAX_IMAGES = 12;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

/** Video khách render trên máy họ rồi gửi lên. 12 Mbps thì 46 giây khoảng 70 MB. */
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
/** Tệp trong thư mục job mà trình duyệt cần để tự render; tệp khác không đưa ra. */
const RENDER_FILES = ['spec.json', 'du-lieu.js', 've-tinh.jpg', 'tieng.wav'];

export interface VideoInfo { codec: string; width: number; height: number; duration: number }

/** Dữ liệu trả cho khách: không lộ đường dẫn trên đĩa. */
export type JobView = Pick<VideoJob, 'id' | 'style' | 'prompt' | 'agent' | 'status' | 'step' | 'progress' | 'error' | 'createdAt' | 'updatedAt'> & {
  spec: VideoSpec | null;
  images: { name: string }[];
  hasVideo: boolean;
  /** ảnh tĩnh chờ duyệt (skill bản đồ 3D), tên file trong stills/ */
  stills: string[];
  hasVoice: boolean;
};

/** Bước ghi khi khách đã duyệt, để run() biết chỉ còn render. */
const APPROVED_STEP = 'Đã duyệt, chờ dựng video';

@Injectable()
export class VideoJobsService implements OnModuleInit {
  private readonly logger = new Logger(VideoJobsService.name);
  /** hai hàng: bản cắt ghép (vài chục giây) không phải chờ sau job dựng video chạy lâu */
  private readonly lanes = { dung: { queue: [] as string[], busy: false }, cat: { queue: [] as string[], busy: false } };
  /** tra địa điểm; test thay bằng bản giả để không gọi mạng */
  geo: { geocodeNear: (name: string, c: [number, number]) => Promise<[number, number] | null>; reverseCity: (c: [number, number]) => Promise<string> } = {
    geocodeNear: (n, c) => geocodeNear(n, c),
    reverseCity: (c) => reverseCity(c),
  };

  /** đọc thông số mp4; ép đúng bộ đọc mp4 vì tệp do khách gửi lên. Test thay bằng bản giả. */
  probe: (file: string) => Promise<VideoInfo> = async (file) => {
    const { stdout } = await promisify(execFile)('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file', '-f', 'mov', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height:format=duration', '-of', 'json', file], { timeout: 30000 });
    const r = JSON.parse(stdout), v = r.streams?.[0] ?? {};
    return { codec: v.codec_name, width: v.width, height: v.height, duration: +r.format?.duration };
  };

  /** test thay bằng bản giả */
  probeMedia = probeMedia;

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

  async onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    await this.resume();
  }

  /** Khởi động lại server: job đang chạy dở quay về hàng đợi. Job chờ duyệt (REVIEW) giữ nguyên. */
  async resume() {
    await this.prisma.videoJob.updateMany({ where: { status: VideoJobStatus.RUNNING }, data: { status: VideoJobStatus.QUEUED, step: null, progress: 0 } });
    const pending = await this.prisma.videoJob.findMany({ where: { status: VideoJobStatus.QUEUED }, orderBy: { createdAt: 'asc' }, select: { id: true, style: true } });
    pending.forEach((j) => this.enqueue(j.id, j.style));
  }

  view(j: VideoJob): JobView {
    const { userId: _u, images, spec, ...rest } = j;
    return {
      ...rest,
      spec: (spec as unknown as VideoSpec) ?? null,
      images: ((images as { name: string }[]) || []).map((i) => ({ name: i.name })),
      hasVideo: j.status === VideoJobStatus.DONE && existsSync(join(this.dir(j.id), 'output.mp4')),
      stills: this.stillsOf(j),
      hasVoice: j.style === 'ban-do-3d' && existsSync(join(this.dir(j.id), 'tieng.wav')),
    };
  }

  private stillsOf(j: VideoJob): string[] {
    const d = join(this.dir(j.id), 'stills');
    if (j.style !== 'ban-do-3d' || !existsSync(d)) return [];
    return readdirSync(d).filter((f) => /^\d[\d.]*\.jpg$/.test(f)).sort();
  }

  async create(userId: number, prompt: string, files: Express.Multer.File[]): Promise<JobView> {
    const text = (prompt || '').trim();
    if (!text) throw new BadRequestException('Thiếu prompt');
    if (text.length > 5000) throw new BadRequestException('Prompt quá dài (tối đa 5000 ký tự)');
    files = files || [];
    const style = detectSkill(text);
    // skill bản đồ 3D: đọc và kiểm khuôn, tra điểm đến ngay lúc tạo để báo lỗi sớm; ảnh không bắt buộc
    let setup: BanDo3dSetup | undefined;
    if (style === 'ban-do-3d') setup = await this.setupBanDo3d(text);
    else if (!files.length) throw new BadRequestException('Cần ít nhất 1 ảnh');
    if (files.length > MAX_IMAGES) throw new BadRequestException(`Tối đa ${MAX_IMAGES} ảnh`);
    for (const f of files) {
      if (!IMAGE_TYPES[f.mimetype]) throw new BadRequestException(`Ảnh "${f.originalname}" không phải JPG, PNG hoặc WEBP`);
      if (f.size > MAX_IMAGE_BYTES) throw new BadRequestException(`Ảnh "${f.originalname}" lớn hơn 10 MB`);
    }
    const images = files.map((f, i) => ({ name: `input/${String(i + 1).padStart(2, '0')}${IMAGE_TYPES[f.mimetype]}`, original: f.originalname.slice(0, 200) }));
    const job = await this.prisma.videoJob.create({
      data: { userId, prompt: text, style, images: images as Prisma.InputJsonValue, ...(setup ? { spec: setup as unknown as Prisma.InputJsonValue } : {}) },
    });
    const d = this.dir(job.id);
    mkdirSync(join(d, 'input'), { recursive: true });
    files.forEach((f, i) => writeFileSync(join(d, images[i].name), f.buffer));
    this.enqueue(job.id);
    return this.view(job);
  }

  /** Nhận bản dựng từ editor dự án: kiểm nguồn ngay để báo lỗi sớm, rồi đưa vào hàng đợi ffmpeg. */
  async createEdit(userId: number, raw: string, name: string, files: Express.Multer.File[]): Promise<JobView> {
    files = files || [];
    try {
      const edit = parseEdit(raw || '', files.length);
      const [w, h] = editFrame(edit);
      const label = (i: number) => files[i].originalname.slice(0, 80);
      const read = async (path: string, what: string) => {
        try { return await this.probeMedia(path); } catch { throw new BadRequestException(`Không đọc được ${what}`); }
      };
      const seen = new Map<string, Awaited<ReturnType<typeof probeMedia>>>();
      const nameOf = (src: EditSrc) => ('job' in src ? 'video nguồn' : `"${label(src.file)}"`);
      const open = async (src: EditSrc) => {
        const key = 'job' in src ? src.job : String(src.file) + '#';
        let info = seen.get(key);
        if (!info) {
          if ('job' in src && (await this.getOwned(userId, src.job)).status !== VideoJobStatus.DONE) throw new BadRequestException('Video nguồn chưa xong');
          info = await read('job' in src ? await this.fileOf(userId, src.job, 'output.mp4') : files[src.file].path, nameOf(src));
          seen.set(key, info);
        }
        return info;
      };
      const audio: boolean[] = [], matrix: string[] = [];
      for (const [i, c] of edit.clips.entries()) {
        const info = await open(c.src);
        if (!info.video) throw new BadRequestException(`${nameOf(c.src)} không phải ${c.motion ? 'ảnh' : 'video'}`);
        matrix.push(info.matrix);
        if (c.motion) { audio.push(false); continue; } // ảnh tĩnh, dài bao nhiêu cũng được
        if (info.duration > 0) c.out = Math.min(c.out, info.duration);
        if (c.out - c.in < 0.05) throw new BadRequestException(`Đoạn ${i + 1} nằm ngoài video nguồn`);
        audio.push(info.audio);
      }
      for (const [i, t] of edit.texts.entries()) {
        const info = await read(files[t.file].path, `chữ ${i + 1}`);
        if (!info.video || info.width > w * 2 || info.height > h * 2) throw new BadRequestException(`Chữ ${i + 1} quá lớn so với khung`);
      }
      for (const a of edit.audio) {
        if (!(await open(a)).audio) throw new BadRequestException(`${nameOf(a)} không có tiếng`);
      }

      const job = await this.prisma.videoJob.create({
        data: { userId, prompt: (name || '').trim().slice(0, 120) || 'Video cắt ghép', style: 'cat-ghep', images: [], spec: { edit, audio, matrix } as unknown as Prisma.InputJsonValue },
      });
      const src = join(this.dir(job.id), 'nguon');
      mkdirSync(src, { recursive: true });
      try {
        for (const [i, f] of files.entries()) await copyFile(f.path, join(src, String(i)));
      } catch (e) {
        await this.set(job.id, { status: VideoJobStatus.FAILED, error: 'Không lưu được tệp tải lên' });
        throw e;
      }
      this.enqueue(job.id, 'cat-ghep');
      return this.view(job);
    } finally {
      await Promise.all(files.map((f) => rm(f.path, { force: true }).catch(() => {})));
    }
  }

  private async runEdit(j: VideoJob) {
    const id = j.id, d = this.dir(id), { edit, audio, matrix } = j.spec as unknown as { edit: EditSpec; audio: boolean[]; matrix?: string[] };
    const at = (src: EditSrc) => ('job' in src ? join(this.dir(src.job), 'output.mp4') : join(d, 'nguon', String(src.file))), total = editSeconds(edit.clips);
    const [width, height] = editFrame(edit);
    try {
      await this.set(id, { status: VideoJobStatus.RUNNING, step: 'Ghép video', progress: 1, error: null });
      const clips: EditPlan['clips'] = edit.clips.map((c, i) => ({ ...c, path: at(c.src), audio: audio[i], matrix: matrix?.[i] }));
      for (const [i, c] of clips.entries()) if (c.reverse) c.frames = await reverseFrames(c, join(d, 'nguon', `nguoc-${i}`), width, height);
      const args = editArgs({
        width, height, clips,
        texts: edit.texts.map((t) => ({ ...t, path: at(t) })),
        audio: edit.audio.map((t) => ({ ...t, path: at(t) })),
      }, join(d, 'dang-ghep.mp4'));
      await new Promise<void>((ok, fail) => {
        const p = spawn('ffmpeg', ['-y', '-v', 'error', ...args], { cwd: d });
        let err = '', last = 0;
        p.stdout.on('data', (b: Buffer) => {
          const m = [...b.toString().matchAll(/out_time_us=(\d+)/g)].pop();
          const pct = m ? Math.min(99, Math.floor((+m[1] / 1e6 / total) * 100)) : 0;
          if (pct - last >= 2) { last = pct; void this.tick(id, pct); }
        });
        p.stderr.on('data', (b: Buffer) => { err = (err + b.toString()).slice(-800); });
        p.on('error', fail);
        p.on('close', (code) => {
          if (code === 0) return ok();
          this.logger.warn(`Cắt ghép ${id} thoát mã ${code}: ${err}`);
          fail(new Error('Không ghép được video, thử lại hoặc đổi video nguồn'));
        });
      });
      renameSync(join(d, 'dang-ghep.mp4'), join(d, 'output.mp4'));
      await this.set(id, { status: VideoJobStatus.DONE, step: 'Xong', progress: 100 });
    } catch (e: any) {
      await this.set(id, { status: VideoJobStatus.FAILED, step: null, error: String(e?.message || e).slice(0, 500) });
    } finally {
      // bản gốc vẫn ở máy khách; giữ lại chỉ tốn ổ đĩa
      await rm(join(d, 'nguon'), { recursive: true, force: true }).catch(() => {});
    }
  }

  private async setupBanDo3d(text: string): Promise<BanDo3dSetup> {
    const { input, missing, errors } = parseBanDo3d(text);
    if (missing.length) throw new BadRequestException(`Prompt còn thiếu: ${missing.join(', ')}`);
    if (errors.length || !input) throw new BadRequestException(errors.join('. '));
    const dest: BanDo3dSetup['dest'] = {}, names: BanDo3dSetup['names'] = {}, notFound: string[] = [];
    for (const [i, name] of input.destinations.entries()) {
      let pt: [number, number] | null;
      try {
        pt = await this.geo.geocodeNear(name, input.center);
      } catch {
        throw new BadRequestException('Chưa tra được điểm đến, thử lại sau ít phút');
      }
      if (!pt) notFound.push(name);
      else {
        dest[`d${i + 1}`] = pt;
        names[`d${i + 1}`] = name;
      }
    }
    if (notFound.length) throw new BadRequestException(`Không tìm thấy điểm đến trong vòng 15 km quanh dự án: ${notFound.join(', ')}. Ghi tên đầy đủ hơn hoặc bỏ dòng đó.`);
    return { input, dest, names };
  }

  /** Khách duyệt ảnh tĩnh và giọng: đưa job lại hàng đợi để render. Chỉ từ REVIEW, duyệt hai lần thì lần sau báo lỗi. */
  async approve(userId: number, id: string): Promise<JobView> {
    const j = await this.getOwned(userId, id);
    const spec = { ...((j.spec as object) || {}), approved: true };
    const r = await this.prisma.videoJob.updateMany({
      where: { id, status: VideoJobStatus.REVIEW },
      data: { status: VideoJobStatus.QUEUED, step: APPROVED_STEP, progress: 0, error: null, spec: spec as Prisma.InputJsonValue },
    });
    if (!r.count) throw new BadRequestException('Video này không ở bước chờ duyệt');
    this.enqueue(id);
    return this.view((await this.prisma.videoJob.findUnique({ where: { id } }))!);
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

  /** Tệp để trình duyệt của khách tự render (skill bản đồ 3D). */
  async renderFile(userId: number, id: string, name: string): Promise<string> {
    if (!RENDER_FILES.includes(name)) throw new NotFoundException('Không có tệp');
    return this.fileOf(userId, id, name);
  }

  /**
   * Nhận video khách đã render trên máy họ: ghi tệp tạm, kiểm đúng khuôn rồi mới thay output.mp4.
   * Chỉ nhận khi job còn chờ duyệt, để không đè lên bản server đang render.
   */
  async acceptVideo(userId: number, id: string, body: Readable, max = MAX_VIDEO_BYTES): Promise<JobView> {
    const j = await this.getOwned(userId, id);
    const notReview = 'Video này không ở bước chờ duyệt';
    if (j.style !== 'ban-do-3d' || j.status !== VideoJobStatus.REVIEW) throw new BadRequestException(notReview);
    const d = this.dir(id), tmp = join(d, `tai-len-${randomUUID()}.mp4`);
    let size = 0, head = Buffer.alloc(0);
    const guard = new Transform({
      transform(chunk: Buffer, _enc, next) {
        size += chunk.length;
        if (size > max) return next(new BadRequestException('Video quá lớn'));
        if (head.length < 8) {
          head = Buffer.concat([head, chunk]).subarray(0, 8);
          if (head.length === 8 && head.toString('latin1', 4) !== 'ftyp') return next(new BadRequestException('Tệp gửi lên không phải MP4'));
        }
        next(null, chunk);
      },
    });
    try {
      await pipeline(body, guard, createWriteStream(tmp));
      if (head.length < 8) throw new BadRequestException('Tệp gửi lên không phải MP4');
      const info = await this.probe(tmp).catch(() => { throw new BadRequestException('Không đọc được video gửi lên'); });
      if (info.codec !== 'h264' || info.width !== 1080 || info.height !== 1920) throw new BadRequestException('Video gửi lên phải là H.264 1080x1920');
      const end = +JSON.parse(readFileSync(join(d, 'spec.json'), 'utf8')).end;
      if (!(Math.abs(info.duration - end) < 0.2)) throw new BadRequestException(`Video dài ${info.duration.toFixed(2)} giây, lệch so với ${end} giây`);
      const spec = { ...((j.spec as object) || {}), approved: true };
      const r = await this.prisma.videoJob.updateMany({
        where: { id, status: VideoJobStatus.REVIEW },
        data: { status: VideoJobStatus.DONE, step: 'Xong', progress: 100, error: null, spec: spec as Prisma.InputJsonValue },
      });
      if (!r.count) throw new BadRequestException(notReview);
      try {
        renameSync(tmp, join(d, 'output.mp4'));
      } catch (e) {
        await this.set(id, { status: VideoJobStatus.REVIEW, step: j.step, spec: j.spec as Prisma.InputJsonValue });
        throw e;
      }
    } finally {
      rmSync(tmp, { force: true });
    }
    return this.view(await this.getOwned(userId, id));
  }

  /** Khách tự sửa spec trong editor rồi render lại (không tốn credit). */
  async updateSpec(userId: number, id: string, spec: VideoSpec): Promise<JobView> {
    const j = await this.getOwned(userId, id);
    if (j.style !== 'can-ho') throw new BadRequestException('Kiểu video này sửa bằng cách sửa prompt rồi làm lại');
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
    if (j.style !== 'can-ho') throw new BadRequestException('Kiểu video này sửa bằng cách sửa prompt rồi làm lại');
    if (!j.spec) throw new BadRequestException('Video chưa có spec để sửa');
    if (j.status === VideoJobStatus.RUNNING || j.status === VideoJobStatus.QUEUED) throw new BadRequestException('Video đang làm, đợi xong rồi sửa');
    const claude = this.agents.getClaude(); // cờ tắt thì dừng ở đây, không gọi API
    await this.credits.assertCanCall(userId);
    const r = await claude.edit(j.spec as unknown as VideoSpec, instruction.slice(0, 2000));
    const charged = r.usage ? await this.credits.charge(userId, id, r.usage.tokensIn, r.usage.tokensOut) : 0;
    const view = await this.updateSpec(userId, id, r.spec);
    return { ...view, charged };
  }

  enqueue(id: string, style?: string) {
    const lane = style === 'cat-ghep' ? this.lanes.cat : this.lanes.dung;
    if (!lane.queue.includes(id)) lane.queue.push(id);
    void this.drain(lane);
  }

  private async drain(lane: { queue: string[]; busy: boolean }) {
    if (lane.busy) return;
    lane.busy = true;
    try {
      while (lane.queue.length) {
        const id = lane.queue.shift()!;
        await this.run(id).catch((e) => this.logger.error(`job ${id}: ${e?.message || e}`));
      }
    } finally {
      lane.busy = false;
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
    if (j.style === 'ban-do-3d') return this.runBanDo3d(j);
    if (j.style === 'cat-ghep') return this.runEdit(j);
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
   * Skill bản đồ 3D. Chưa duyệt: lấy dữ liệu, lời, giọng, ảnh tĩnh rồi dừng ở REVIEW.
   * Đã duyệt: render 3 phần song song không tiếng, ghép, lồng tiếng một lần.
   */
  private async runBanDo3d(j: VideoJob) {
    const id = j.id, d = this.dir(id), setup = j.spec as unknown as BanDo3dSetup;
    const run = this.runner(id);
    try {
      await this.set(id, { status: VideoJobStatus.RUNNING, error: null });
      if (setup.approved) {
        await renderFinal(d, run);
        await this.set(id, { status: VideoJobStatus.DONE, step: 'Xong', progress: 100 });
      } else {
        mkdirSync(d, { recursive: true });
        await prepare({
          dir: d,
          cacheRoot: resolve(this.root(), '..', 'ban-do-cache'),
          setup,
          images: (j.images as { name: string }[]) || [],
          year: new Date().getFullYear(),
          run,
          reverseCity: (c) => this.geo.reverseCity(c),
        });
        await this.set(id, { status: VideoJobStatus.REVIEW, step: 'Chờ duyệt ảnh tĩnh', progress: 100 });
      }
    } catch (e: any) {
      const msg = e?.response?.message || e?.message || String(e);
      await this.set(id, { status: VideoJobStatus.FAILED, step: null, error: String(msg).slice(0, 500) });
    }
  }

  /** Cài đặt Runner cho pipeline: chạy script trong engine/, đọc "progress i n", gom lỗi. */
  private runner(id: string): Runner {
    const engine = this.engineDir();
    const python = this.config.get('PYTHON') || 'python';
    const exec = (cmd: string, args: string[], band?: [number, number]) =>
      new Promise<string>((ok, fail) => {
        const p = spawn(cmd, args, { cwd: engine, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
        let out = '', err = '', last = 0;
        p.stdout.on('data', (b: Buffer) => {
          const s = b.toString();
          out += s;
          if (!band) return;
          for (const line of s.split(/\r?\n/)) {
            const m = line.match(/^progress (\d+) (\d+)/);
            if (!m) continue;
            const pct = band[0] + Math.floor((+m[1] / +m[2]) * (band[1] - band[0]));
            if (pct - last >= 2) { last = pct; void this.tick(id, pct); }
          }
        });
        p.stderr.on('data', (b: Buffer) => { err = (err + b.toString()).slice(-800); });
        p.on('error', fail);
        p.on('close', (code) => {
          if (code === 0) return ok(out);
          const lastLine = (err.trim().split(/\r?\n/).pop() || '').slice(0, 300);
          this.logger.warn(`${args[0]} thoát mã ${code}: ${err}`);
          fail(new Error(`${args[0].split(/[\\/]/).pop()} lỗi: ${lastLine || 'mã ' + code}`));
        });
      });
    return {
      py: (script, args, band) => exec(python, [join(engine, script), ...args], band),
      node: (script, args, band) => exec(process.execPath, [join(engine, script), ...args], band),
      ffmpeg: (args) => exec('ffmpeg', args),
      ffprobeDuration: async (file) => +(await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])).trim(),
      step: async (step, progress) => { await this.set(id, { step, progress }); },
    };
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
