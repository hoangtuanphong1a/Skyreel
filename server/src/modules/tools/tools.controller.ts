import { BadRequestException, Body, Controller, Get, Post, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { isUpscaleModel, UPSCALE_MAX_BYTES, UpscaleService } from './upscale.service';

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

  @Post('upscale')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Làm nét 1 ảnh (x4), trả PNG; chỉ trừ credit khi thành công' })
  // Giới hạn multer cao hơn một chút để service báo lỗi tiếng Việt rõ ràng thay vì 413 chung chung.
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: UPSCALE_MAX_BYTES + 1024 * 1024, files: 1 } }))
  async run(@Req() req: AuthRequest, @UploadedFile() file: Express.Multer.File | undefined, @Body('model') model: string | undefined, @Res() res: Response) {
    if (!file) throw new BadRequestException('Chưa chọn ảnh.');
    const m = model ?? 'photo';
    if (!isUpscaleModel(m)) throw new BadRequestException('Kiểu ảnh không hợp lệ.');
    const png = await this.upscale.run(req.user.id, file, m);
    res.type('image/png').setHeader('Cache-Control', 'no-store');
    res.send(png);
  }
}
