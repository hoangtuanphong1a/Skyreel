import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { GrantPlanDto } from './dto/grant-plan.dto';

type Actor = { id: number; username: string };
const DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogsService,
  ) {}

  async listPublic() {
    const data = await this.prisma.plan.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } });
    return { message: 'Danh sách gói', data };
  }

  async listAll() {
    const data = await this.prisma.plan.findMany({ orderBy: { sortOrder: 'asc' } });
    return { message: 'Danh sách gói', data };
  }

  async update(code: string, dto: UpdatePlanDto, actor: Actor) {
    const cur = await this.prisma.plan.findUnique({ where: { code } });
    if (!cur) throw new NotFoundException('Không tìm thấy gói');
    const data = await this.prisma.plan.update({ where: { code }, data: dto });
    await this.audit.log({
      userId: actor.id, username: actor.username, action: AuditAction.UPDATE,
      entityType: 'Plan', entityId: code, summary: `Sửa gói ${cur.name}`, metadata: { ...dto },
    });
    return { message: 'Đã lưu gói', data };
  }

  /**
   * Cấp hoặc gia hạn gói. Còn hạn cùng gói thì cộng nối tiếp từ ngày hết hạn,
   * khác gói hoặc đã hết hạn thì tính từ bây giờ.
   */
  async grant(userId: number, dto: GrantPlanDto, actor: Actor) {
    const [user, plan] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.plan.findUnique({ where: { code: dto.planCode } }),
    ]);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    if (!plan) throw new BadRequestException('Gói không tồn tại');
    if (plan.durationDays <= 0) throw new BadRequestException('Gói Free có sẵn cho mọi tài khoản, không cần cấp');
    const periods = dto.periods ?? 1;
    const now = new Date();
    const extend = user.planCode === plan.code && !!user.planExpiresAt && user.planExpiresAt > now;
    const startsAt = extend ? user.planExpiresAt! : now;
    const endsAt = new Date(startsAt.getTime() + plan.durationDays * periods * DAY);
    const priceVnd = dto.priceVnd ?? plan.priceVnd * periods;

    const [sub] = await this.prisma.$transaction([
      this.prisma.subscription.create({
        data: { userId, planCode: plan.code, startsAt, endsAt, priceVnd, note: dto.note, createdBy: actor.username },
      }),
      this.prisma.user.update({ where: { id: userId }, data: { planCode: plan.code, planExpiresAt: endsAt } }),
    ]);
    await this.audit.log({
      userId: actor.id, username: actor.username, action: AuditAction.UPDATE,
      entityType: 'User', entityId: userId,
      summary: `${extend ? 'Gia hạn' : 'Cấp'} gói ${plan.name} x${periods} cho ${user.username}, hết hạn ${endsAt.toISOString().slice(0, 10)}`,
      metadata: { planCode: plan.code, periods, priceVnd },
    });
    return { message: extend ? 'Đã gia hạn gói' : 'Đã cấp gói', data: sub };
  }

  /** Dừng gói đang dùng ngay lập tức (giữ lịch sử). */
  async revoke(userId: number, actor: Actor) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    await this.prisma.user.update({ where: { id: userId }, data: { planExpiresAt: new Date() } });
    await this.audit.log({
      userId: actor.id, username: actor.username, action: AuditAction.UPDATE,
      entityType: 'User', entityId: userId, summary: `Dừng gói của ${user.username}`,
    });
    return { message: 'Đã dừng gói', data: null };
  }

  async history(userId: number) {
    const data = await this.prisma.subscription.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return { message: 'Lịch sử gói', data };
  }

  /**
   * Doanh thu cho trang quản trị trong khoảng `days` ngày gần nhất (30, 90 hoặc 365).
   * Chuỗi theo ngày (30), theo tuần (90) hoặc theo tháng (365); kèm kỳ trước cùng độ dài để so sánh.
   */
  async revenue(days = 30) {
    const span = [30, 90, 365].includes(days) ? days : 30;
    const now = new Date();
    const since = new Date(now.getTime() - (span - 1) * DAY);
    since.setUTCHours(0, 0, 0, 0);
    const prevSince = new Date(since.getTime() - span * DAY);
    const bucket: 'day' | 'week' | 'month' = span === 365 ? 'month' : span === 90 ? 'week' : 'day';

    const [subs, prev, active] = await Promise.all([
      this.prisma.subscription.findMany({
        where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' },
        select: { id: true, createdAt: true, priceVnd: true, planCode: true, note: true, createdBy: true, user: { select: { id: true, username: true, fullName: true } } },
      }),
      this.prisma.subscription.aggregate({ where: { createdAt: { gte: prevSince, lt: since } }, _sum: { priceVnd: true }, _count: true }),
      this.prisma.user.count({ where: { role: UserRole.USER, planExpiresAt: { gt: now } } }),
    ]);

    // Mốc đầu mỗi ô: ngày (YYYY-MM-DD), tuần (ngày đầu tuần tính từ `since`), tháng (YYYY-MM).
    const keyOf = (d: Date) => {
      if (bucket === 'month') return d.toISOString().slice(0, 7);
      if (bucket === 'week') return new Date(since.getTime() + Math.floor((d.getTime() - since.getTime()) / (7 * DAY)) * 7 * DAY).toISOString().slice(0, 10);
      return d.toISOString().slice(0, 10);
    };
    const series: { start: string; revenue: number; count: number }[] = [];
    for (let d = new Date(since); d <= now; d = new Date(d.getTime() + DAY)) {
      const k = keyOf(d);
      if (series[series.length - 1]?.start !== k) series.push({ start: k, revenue: 0, count: 0 });
    }
    const idx = new Map(series.map((s, i) => [s.start, i]));
    const byPlan: Record<string, { revenue: number; count: number }> = {};
    for (const s of subs) {
      const i = idx.get(keyOf(s.createdAt));
      if (i !== undefined) { series[i].revenue += s.priceVnd; series[i].count++; }
      const p = (byPlan[s.planCode] ??= { revenue: 0, count: 0 });
      p.revenue += s.priceVnd; p.count++;
    }

    return {
      message: 'Doanh thu',
      data: {
        days: span, bucket, series,
        total: subs.reduce((a, s) => a + s.priceVnd, 0), count: subs.length,
        prevTotal: prev._sum.priceVnd ?? 0, prevCount: prev._count,
        byPlan: Object.entries(byPlan).map(([code, v]) => ({ code, ...v })).sort((a, b) => b.revenue - a.revenue),
        activeSubscribers: active,
        recent: subs.slice(0, 10),
      },
    };
  }
}
