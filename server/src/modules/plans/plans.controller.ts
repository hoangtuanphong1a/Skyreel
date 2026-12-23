import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PlansService } from './plans.service';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { GrantPlanDto } from './dto/grant-plan.dto';

type AuthRequest = Request & { user: { id: number; username: string } };

@ApiTags('Plans')
@Controller()
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Get('plans')
  @ApiOperation({ summary: 'Bảng giá công khai' })
  listPublic() {
    return this.plans.listPublic();
  }

  @Get('admin/plans')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mọi gói, kể cả đang ẩn' })
  listAll() {
    return this.plans.listAll();
  }

  @Patch('admin/plans/:code')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Sửa giá, quyền lợi của gói' })
  update(@Param('code') code: string, @Body() dto: UpdatePlanDto, @Req() req: AuthRequest) {
    return this.plans.update(code, dto, req.user);
  }

  @Get('admin/revenue')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Doanh thu trong 30, 90 hoặc 365 ngày gần nhất' })
  revenue(@Query('days') days?: string) {
    return this.plans.revenue(Number(days) || 30);
  }

  @Get('users/:id/subscriptions')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Lịch sử gói của tài khoản' })
  history(@Param('id', ParseIntPipe) id: number) {
    return this.plans.history(id);
  }

  @Post('users/:id/subscriptions')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cấp hoặc gia hạn gói' })
  grant(@Param('id', ParseIntPipe) id: number, @Body() dto: GrantPlanDto, @Req() req: AuthRequest) {
    return this.plans.grant(id, dto, req.user);
  }

  @Post('users/:id/subscriptions/stop')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Dừng gói đang dùng' })
  revoke(@Param('id', ParseIntPipe) id: number, @Req() req: AuthRequest) {
    return this.plans.revoke(id, req.user);
  }
}
