import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PlansModule } from './modules/plans/plans.module';
import { OrdersModule } from './modules/orders/orders.module';
import { CrmModule } from './modules/crm/crm.module';
import { WebsiteSettingsModule } from './modules/website-settings/website-settings.module';
import { VideoJobsModule } from './modules/video-jobs/video-jobs.module';
import { ToolsModule } from './modules/tools/tools.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditLogsModule,
    AuthModule,
    UsersModule,
    PlansModule,
    OrdersModule,
    CrmModule,
    WebsiteSettingsModule,
    VideoJobsModule,
    ToolsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
