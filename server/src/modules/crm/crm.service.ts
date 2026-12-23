import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateTagDto, CreateTaskDto, UpdateTaskDto } from './dto/crm.dto';

type Actor = { id: number; username: string };
const DAY = 24 * 60 * 60 * 1000;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

@Injectable()
export class CrmService {
  constructor(private readonly prisma: PrismaService) {}

  /** Số liệu cho trang tổng quan quản trị. */
  async stats() {
    const now = new Date();
    const since = new Date(now.getTime() - 29 * DAY);
    since.setUTCHours(0, 0, 0, 0);
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const soon = new Date(now.getTime() + 3 * DAY);
    const customers = { role: UserRole.USER };

    const [total, locked, activePlan, newUsers, subs, pendingOrders, shortOrders, expiring, openTasks, orders] = await Promise.all([
      this.prisma.user.count({ where: customers }),
      this.prisma.user.count({ where: { ...customers, status: { not: UserStatus.ACTIVE } } }),
      this.prisma.user.count({ where: { ...customers, planExpiresAt: { gt: now } } }),
      this.prisma.user.findMany({ where: { ...customers, createdAt: { gte: since } }, select: { createdAt: true } }),
      this.prisma.subscription.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, priceVnd: true } }),
      this.prisma.order.count({ where: { status: OrderStatus.PENDING, expiresAt: { gt: now } } }),
      this.prisma.order.findMany({
        where: { status: { not: OrderStatus.PAID }, note: { startsWith: 'Chuyển thiếu' } },
        select: { code: true, amountVnd: true, note: true, user: { select: { id: true, username: true } } }, take: 10,
      }),
      this.prisma.user.findMany({
        where: { ...customers, planExpiresAt: { gt: now, lte: soon } },
        select: { id: true, username: true, fullName: true, planCode: true, planExpiresAt: true }, orderBy: { planExpiresAt: 'asc' }, take: 10,
      }),
      this.prisma.crmTask.findMany({
        where: { doneAt: null, OR: [{ dueAt: null }, { dueAt: { lte: soon } }] },
        include: { user: { select: { id: true, username: true, fullName: true } } }, orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }], take: 10,
      }),
      this.prisma.order.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    ]);
    const [monthRevenue, totalRevenue] = await Promise.all([
      this.prisma.subscription.aggregate({ where: { createdAt: { gte: monthStart } }, _sum: { priceVnd: true } }),
      this.prisma.subscription.aggregate({ _sum: { priceVnd: true } }),
    ]);

    const days: { date: string; users: number; revenue: number; orders: number }[] = [];
    for (let i = 0; i < 30; i++) days.push({ date: dayKey(new Date(since.getTime() + i * DAY)), users: 0, revenue: 0, orders: 0 });
    const idx = new Map(days.map((d, i) => [d.date, i]));
    for (const u of newUsers) { const i = idx.get(dayKey(u.createdAt)); if (i !== undefined) days[i].users++; }
    for (const s of subs) { const i = idx.get(dayKey(s.createdAt)); if (i !== undefined) days[i].revenue += s.priceVnd; }
    for (const o of orders) { const i = idx.get(dayKey(o.createdAt)); if (i !== undefined) days[i].orders++; }

    return {
      message: 'Tổng quan',
      data: {
        customers: { total, locked, activePlan },
        monthRevenue: monthRevenue._sum.priceVnd ?? 0,
        totalRevenue: totalRevenue._sum.priceVnd ?? 0,
        system: { uptime: Math.round(process.uptime()), heapMb: Math.round(process.memoryUsage().heapUsed / 1048576) },
        pendingOrders, shortOrders, expiring, openTasks, days,
      },
    };
  }

  /* ---------- Thẻ ---------- */
  async listTags() {
    const data = await this.prisma.tag.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { users: true } } } });
    return { message: 'Thẻ', data };
  }

  async createTag(dto: CreateTagDto) {
    const name = dto.name.trim();
    if (await this.prisma.tag.findUnique({ where: { name } })) throw new BadRequestException('Thẻ đã có');
    const data = await this.prisma.tag.create({ data: { name, color: dto.color ?? '#0077b6' } });
    return { message: 'Đã tạo thẻ', data };
  }

  async deleteTag(id: number) {
    await this.prisma.tag.delete({ where: { id } }).catch(() => { throw new NotFoundException('Không tìm thấy thẻ'); });
    return { message: 'Đã xoá thẻ', data: null };
  }

  /** Gán đúng danh sách thẻ cho khách (thay toàn bộ). */
  async setUserTags(userId: number, tagIds: number[]) {
    await this.prisma.$transaction([
      this.prisma.userTag.deleteMany({ where: { userId } }),
      this.prisma.userTag.createMany({ data: [...new Set(tagIds)].map((tagId) => ({ userId, tagId })), skipDuplicates: true }),
    ]);
    return { message: 'Đã lưu thẻ', data: null };
  }

  /* ---------- Việc cần làm ---------- */
  async listTasks(open?: boolean) {
    const data = await this.prisma.crmTask.findMany({
      where: open ? { doneAt: null } : {},
      include: { user: { select: { id: true, username: true, fullName: true } } },
      orderBy: [{ doneAt: { sort: 'desc', nulls: 'first' } }, { dueAt: { sort: 'asc', nulls: 'last' } }],
      take: 300,
    });
    return { message: 'Việc cần làm', data };
  }

  async userTasks(userId: number) {
    const data = await this.prisma.crmTask.findMany({ where: { userId }, orderBy: [{ doneAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }] });
    return { message: 'Việc cần làm', data };
  }

  async createTask(userId: number, dto: CreateTaskDto, actor: Actor) {
    if (!(await this.prisma.user.findUnique({ where: { id: userId } }))) throw new NotFoundException('Không tìm thấy tài khoản');
    const data = await this.prisma.crmTask.create({
      data: { userId, title: dto.title.trim(), dueAt: dto.dueAt ? new Date(dto.dueAt) : null, createdBy: actor.username },
    });
    return { message: 'Đã thêm việc', data };
  }

  async updateTask(id: number, dto: UpdateTaskDto) {
    const data = await this.prisma.crmTask.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.dueAt !== undefined ? { dueAt: dto.dueAt ? new Date(dto.dueAt) : null } : {}),
        ...(dto.done !== undefined ? { doneAt: dto.done ? new Date() : null } : {}),
      },
    }).catch(() => { throw new NotFoundException('Không tìm thấy việc'); });
    return { message: 'Đã cập nhật', data };
  }

  async deleteTask(id: number) {
    await this.prisma.crmTask.delete({ where: { id } }).catch(() => { throw new NotFoundException('Không tìm thấy việc'); });
    return { message: 'Đã xoá', data: null };
  }

  async userOrders(userId: number) {
    const data = await this.prisma.order.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return { message: 'Đơn của khách', data };
  }
}
