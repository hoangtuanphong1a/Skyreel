import { Module } from '@nestjs/common';
import { WebsiteSettingsController } from './website-settings.controller';
import { WebsiteSettingsService } from './website-settings.service';

@Module({
  controllers: [WebsiteSettingsController],
  providers: [WebsiteSettingsService],
})
export class WebsiteSettingsModule {}
