import { Injectable } from '@nestjs/common';
import { AuditAction } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UpdateWebsiteSettingDto } from './dto/update-website-setting.dto';

type Actor = { id: number; username: string };

@Injectable()
export class WebsiteSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async getOrCreate() {
    const existed = await this.prisma.websiteSetting.findFirst();
    if (existed) return existed;

    return this.prisma.websiteSetting.create({
      data: { siteName: 'SkyReel' },
    });
  }

  async get() {
    return {
      message: 'Lấy cấu hình website thành công',
      data: await this.getOrCreate(),
    };
  }

  async update(dto: UpdateWebsiteSettingDto, actor?: Actor) {
    const setting = await this.getOrCreate();

    const updated = await this.prisma.websiteSetting.update({
      where: { id: setting.id },
      data: dto,
    });

    await this.auditLogsService.log({
      userId: actor?.id,
      username: actor?.username,
      action: AuditAction.UPDATE,
      entityType: 'WebsiteSetting',
      entityId: setting.id,
      summary: 'Cập nhật cài đặt website',
      metadata: { fields: Object.keys(dto) },
    });

    return {
      message: 'Cập nhật cấu hình website thành công',
      data: updated,
    };
  }
}
