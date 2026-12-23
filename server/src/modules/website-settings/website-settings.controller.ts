import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';

import { WebsiteSettingsService } from './website-settings.service';
import { UpdateWebsiteSettingDto } from './dto/update-website-setting.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

type AuthRequest = Request & { user: { id: number; username: string } };

@ApiTags('Website Settings')
@Controller('website-settings')
export class WebsiteSettingsController {
  constructor(
    private readonly websiteSettingsService: WebsiteSettingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lấy cấu hình website (công khai, gồm QR Zalo)' })
  get() {
    return this.websiteSettingsService.get();
  }

  @Patch()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cập nhật cấu hình website' })
  update(@Req() req: AuthRequest, @Body() dto: UpdateWebsiteSettingDto) {
    return this.websiteSettingsService.update(dto, req.user);
  }
}
