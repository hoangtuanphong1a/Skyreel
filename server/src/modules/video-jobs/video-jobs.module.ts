import { Module } from '@nestjs/common';
import { AgentsService } from './agents';
import { CreditsService } from './credits';
import { VideoJobsController } from './video-jobs.controller';
import { VideoJobsService } from './video-jobs.service';

@Module({
  controllers: [VideoJobsController],
  providers: [VideoJobsService, AgentsService, CreditsService],
  exports: [CreditsService],
})
export class VideoJobsModule {}
