import { Body, Controller, Get, Param, Post, Put, Req, Res, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AgentsService } from './agents';
import { MAX_EDIT_FILES } from './cat-ghep';
import { CreditsService } from './credits';
import type { VideoSpec } from './spec';
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_VIDEO_BYTES, VideoJobsService } from './video-jobs.service';

type AuthRequest = Request & { user: { id: number; username: string } };

// JobView có trường `status` nên phải bọc { data }: ResponseInterceptor coi object có `status` là vỏ response.
const wrap = async <T>(p: T | Promise<T>) => ({ data: await p });

@ApiTags('Video jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('video-jobs')
export class VideoJobsController {
  constructor(
    private readonly jobs: VideoJobsService,
    private readonly agents: AgentsService,
    private readonly credits: CreditsService,
  ) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Gửi ảnh + prompt để làm video (đưa vào hàng đợi)' })
  @UseInterceptors(FilesInterceptor('images', MAX_IMAGES, { limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES } }))
  create(@Req() req: AuthRequest, @Body('prompt') prompt: string, @UploadedFiles() files: Express.Multer.File[]) {
    return wrap(this.jobs.create(req.user.id, prompt, files));
  }

  @Post('cat-ghep')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Xuất video từ editor: edit (JSON), files (video, ảnh, âm thanh, PNG chữ)' })
  @UseInterceptors(FilesInterceptor('files', MAX_EDIT_FILES, { dest: join(tmpdir(), 'skyreel-tai-len'), limits: { fileSize: MAX_VIDEO_BYTES, files: MAX_EDIT_FILES } }))
  createEdit(@Req() req: AuthRequest, @Body('edit') edit: string, @Body('name') name: string, @UploadedFiles() files: Express.Multer.File[]) {
    // tên tệp trong multipart được đọc theo latin1, đổi lại UTF-8 để câu báo lỗi có dấu đúng
    for (const f of files || []) f.originalname = Buffer.from(f.originalname, 'latin1').toString('utf8');
    return wrap(this.jobs.createEdit(req.user.id, edit, name, files));
  }

  @Get()
  @ApiOperation({ summary: 'Video của tôi' })
  list(@Req() req: AuthRequest) {
    return this.jobs.listMine(req.user.id);
  }

  @Get('status')
  @ApiOperation({ summary: 'Agent AI có bật không, số dư credit' })
  async status(@Req() req: AuthRequest) {
    return { agentAi: this.agents.claudeEnabled(), credits: await this.credits.balance(req.user.id), unlimited: await this.credits.unlimited(req.user.id) };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Trạng thái, tiến độ, spec của một video' })
  async get(@Req() req: AuthRequest, @Param('id') id: string) {
    return wrap(this.jobs.view(await this.jobs.getOwned(req.user.id, id)));
  }

  @Get(':id/video')
  @ApiOperation({ summary: 'Tải / phát file MP4' })
  async video(@Req() req: AuthRequest, @Param('id') id: string, @Res() res: Response) {
    res.sendFile(await this.jobs.fileOf(req.user.id, id, 'output.mp4'));
  }

  @Put(':id/video')
  @ApiConsumes('video/mp4')
  @ApiOperation({ summary: 'Nhận MP4 khách đã render trên trình duyệt (skill bản đồ 3D, khi chờ duyệt)' })
  uploadVideo(@Req() req: AuthRequest, @Param('id') id: string) {
    return wrap(this.jobs.acceptVideo(req.user.id, id, req));
  }

  @Get(':id/render/:name')
  @ApiOperation({ summary: 'Tệp để trình duyệt tự render (spec, bản đồ, tiếng)' })
  async renderFile(@Req() req: AuthRequest, @Param('id') id: string, @Param('name') name: string, @Res() res: Response) {
    res.sendFile(await this.jobs.renderFile(req.user.id, id, name));
  }

  @Get(':id/input/:name')
  @ApiOperation({ summary: 'Ảnh khách đã gửi (cho editor)' })
  async image(@Req() req: AuthRequest, @Param('id') id: string, @Param('name') name: string, @Res() res: Response) {
    res.sendFile(await this.jobs.fileOf(req.user.id, id, `input/${name}`));
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Duyệt ảnh tĩnh và giọng đọc, bắt đầu render (skill bản đồ 3D)' })
  approve(@Req() req: AuthRequest, @Param('id') id: string) {
    return wrap(this.jobs.approve(req.user.id, id));
  }

  @Get(':id/still/:name')
  @ApiOperation({ summary: 'Ảnh tĩnh chờ duyệt' })
  async still(@Req() req: AuthRequest, @Param('id') id: string, @Param('name') name: string, @Res() res: Response) {
    res.sendFile(await this.jobs.fileOf(req.user.id, id, `stills/${name}`));
  }

  @Get(':id/voice')
  @ApiOperation({ summary: 'Nghe giọng đọc và nhạc trước khi duyệt' })
  async voice(@Req() req: AuthRequest, @Param('id') id: string, @Res() res: Response) {
    res.sendFile(await this.jobs.fileOf(req.user.id, id, 'tieng.wav'));
  }

  @Put(':id/spec')
  @ApiOperation({ summary: 'Khách tự sửa spec trong editor, render lại (không tốn credit)' })
  updateSpec(@Req() req: AuthRequest, @Param('id') id: string, @Body() spec: VideoSpec) {
    return wrap(this.jobs.updateSpec(req.user.id, id, spec));
  }

  @Post(':id/agent-edit')
  @ApiOperation({ summary: 'Nhờ agent sửa bằng lời (trừ credit theo token thật)' })
  agentEdit(@Req() req: AuthRequest, @Param('id') id: string, @Body('instruction') instruction: string) {
    return wrap(this.jobs.agentEdit(req.user.id, id, instruction || ''));
  }
}
