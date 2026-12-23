import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CrmService } from './crm.service';
import { CreateTagDto, CreateTaskDto, SetTagsDto, UpdateTaskDto } from './dto/crm.dto';

type AuthRequest = Request & { user: { id: number; username: string } };

@ApiTags('Admin CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller()
export class CrmController {
  constructor(private readonly crm: CrmService) {}

  @Get('admin/stats') @ApiOperation({ summary: 'Số liệu tổng quan' })
  stats() { return this.crm.stats(); }

  @Get('admin/tags') listTags() { return this.crm.listTags(); }
  @Post('admin/tags') createTag(@Body() dto: CreateTagDto) { return this.crm.createTag(dto); }
  @Delete('admin/tags/:id') deleteTag(@Param('id', ParseIntPipe) id: number) { return this.crm.deleteTag(id); }
  @Put('users/:id/tags') setTags(@Param('id', ParseIntPipe) id: number, @Body() dto: SetTagsDto) { return this.crm.setUserTags(id, dto.tagIds); }

  @Get('admin/tasks') listTasks(@Query('open') open?: string) { return this.crm.listTasks(open === '1' || open === 'true'); }
  @Patch('admin/tasks/:id') updateTask(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto) { return this.crm.updateTask(id, dto); }
  @Delete('admin/tasks/:id') deleteTask(@Param('id', ParseIntPipe) id: number) { return this.crm.deleteTask(id); }
  @Get('users/:id/tasks') userTasks(@Param('id', ParseIntPipe) id: number) { return this.crm.userTasks(id); }
  @Post('users/:id/tasks') createTask(@Req() req: AuthRequest, @Param('id', ParseIntPipe) id: number, @Body() dto: CreateTaskDto) { return this.crm.createTask(id, dto, req.user); }

  @Get('users/:id/orders') userOrders(@Param('id', ParseIntPipe) id: number) { return this.crm.userOrders(id); }
}
