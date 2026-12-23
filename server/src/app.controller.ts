import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  // Health check (Render dùng để biết server đã sẵn sàng).
  @Get()
  health() {
    return { message: 'ok', data: { service: 'skyreel-server' } };
  }
}
