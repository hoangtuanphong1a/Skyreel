import { Body, Controller, Get, Headers, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { OrdersService, type WebhookBody } from './orders.service';
import { ConfirmOrderDto, CreateOrderDto } from './dto/create-order.dto';

type AuthRequest = Request & { user: { id: number; username: string } };

@ApiTags('Orders')
@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('orders')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Tạo đơn mua gói, trả thông tin chuyển khoản' })
  create(@Req() req: AuthRequest, @Body() dto: CreateOrderDto) {
    return this.orders.create(req.user.id, dto);
  }

  @Get('orders')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Đơn của tôi' })
  listMine(@Req() req: AuthRequest) {
    return this.orders.listMine(req.user.id);
  }

  @Get('orders/:code')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Trạng thái một đơn (trang thanh toán hỏi định kỳ)' })
  getMine(@Req() req: AuthRequest, @Param('code') code: string) {
    return this.orders.getMine(req.user.id, code);
  }

  @Post('orders/:code/cancel')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Huỷ đơn đang chờ' })
  cancel(@Req() req: AuthRequest, @Param('code') code: string) {
    return this.orders.cancel(req.user.id, code);
  }

  @Get('admin/orders')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mọi đơn, lọc theo trạng thái' })
  adminList(@Query('status') status?: string) {
    return this.orders.adminList(status);
  }

  @Post('admin/orders/:code/confirm')
  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Xác nhận đã nhận tiền (khi không có webhook), cấp gói' })
  confirm(@Req() req: AuthRequest, @Param('code') code: string, @Body() dto: ConfirmOrderDto) {
    return this.orders.adminConfirm(code, req.user, dto.bankRef);
  }

  @Post('payments/webhook')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ngân hàng báo tiền vào (SePay/Casso), khoá trong header Authorization' })
  webhook(@Body() body: WebhookBody, @Headers('authorization') auth?: string, @Headers('x-webhook-secret') secret?: string) {
    return this.orders.webhook(body, auth ?? secret);
  }
}
