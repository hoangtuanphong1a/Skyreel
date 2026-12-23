import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { Request } from 'express';

import { currentRequest } from '../../common/context/request-context';
import { describeDevice } from '../../common/utils/device.util';
import { PrismaService } from '../prisma/prisma.service';
import { GetAuditLogsQueryDto } from './dto/get-audit-logs-query.dto';

export type AuditLogInput = {
  userId?: number;
  username?: string;
  action: AuditAction;
  entityType: string;
  entityId?: string | number;
  summary: string;
  metadata?: Record<string, unknown>;
  req?: Request;
};

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async log(input: AuditLogInput) {
    const req = input.req ?? currentRequest();
    const ipAddress =
      req?.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      req?.socket?.remoteAddress ||
      undefined;
    const userAgent = req?.headers['user-agent']?.toString().slice(0, 512);
    const device = describeDevice(userAgent, req?.headers['x-device']);

    return this.prisma.auditLog.create({
      data: {
        userId: input.userId,
        username: input.username,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId?.toString(),
        summary: input.summary.slice(0, 500),
        metadata: input.metadata as Prisma.InputJsonValue | undefined,
        ipAddress,
        userAgent,
        device: device?.label,
        deviceType: device?.type,
      },
    });
  }

  async findAll(query: GetAuditLogsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      message: 'Lấy nhật ký hệ thống thành công',
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
