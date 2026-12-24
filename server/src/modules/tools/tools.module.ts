import { Module } from '@nestjs/common';
import { ToolsController } from './tools.controller';
import { UpscaleService } from './upscale.service';

/** Công cụ lẻ tính credit (làm nét ảnh...). */
@Module({
  controllers: [ToolsController],
  providers: [UpscaleService],
})
export class ToolsModule {}
