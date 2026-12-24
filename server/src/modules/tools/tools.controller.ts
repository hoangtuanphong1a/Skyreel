import { BadRequestException, Body, Controller, Get, Param, Post, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { isTicket, isUpscaleModel, UPSCALE_MAX_BYTES, UpscaleService } from './upscale.service';

type AuthRequest = Request & { user: { id: number; username: string } };

@ApiTags('Tools')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tools')
export class ToolsController {
  constructor(private readonly upscale: UpscaleService) {}

  @Get('upscale/quote')
  @ApiOperation({ summary: 'Giá, số dư, giới hạn ảnh và engine có bật không' })
  quote(@Req() req: AuthRequest) {
    return this.upscale.quote(req.user.id);
  }

  @Get('upscale/progress/:ticket')
  @ApiOperation({ summary: 'Tiến độ (%) của lần làm nét đang chạy, theo mã ticket trình duyệt gửi kèm' })
  progress(@Req() req: AuthRequest, @Param('ticket') ticket: string) {
    if (!isTicket(ticket)) throw new BadRequestException('Mã tiến độ không hợp lệ.');
    return this.upscale.progress(req.user.id, ticket);
  }

  @Post('upscale/cancel/:ticket')
  @ApiOperation({ summary: 'Dừng lần làm nét đang chờ hoặc đang chạy; không trừ credit' })
  cancel(@Req() req: AuthRequest, @Param('ticket') ticket: string) {
    if (!isTicket(ticket)) throw new BadRequestException('Mã tiến độ không hợp lệ.');
    return this.upscale.cancel(req.user.id, ticket);
  }

  @Post('upscale')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Làm nét 1 ảnh (x4), trả PNG; chỉ trừ credit khi thành công' })
  // Giới hạn multer cao hơn một chút để service báo lỗi tiếng Việt rõ ràng thay vì 413 chung chung.
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: UPSCALE_MAX_BYTES + 1024 * 1024, files: 1 } }))
  async run(@Req() req: AuthRequest, @UploadedFile() file: Express.Multer.File | undefined, @Body('model') model: string | undefined, @Body('ticket') ticket: string | undefined, @Res() res: Response) {
    if (!file) throw new BadRequestException('Chưa chọn ảnh.');
    const m = model ?? 'photo';
    if (!isUpscaleModel(m)) throw new BadRequestException('Kiểu ảnh không hợp lệ.');
    const png = await this.upscale.run(req.user.id, file, m, isTicket(ticket) ? ticket : undefined);
    res.type('image/png').setHeader('Cache-Control', 'no-store');
    res.send(png);
  }
}
