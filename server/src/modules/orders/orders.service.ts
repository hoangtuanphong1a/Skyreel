import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, type Order } from '@prisma/client';
import { randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { PlansService } from '../plans/plans.service';
import type { CreateOrderDto } from './dto/create-order.dto';

type Actor = { id: number; username: string };

const HOUR = 60 * 60 * 1000;
/** Đơn chờ chuyển khoản tối đa 24 giờ. */
const ORDER_TTL = 24 * HOUR;
/** Bỏ chữ dễ nhầm (I, O, 0, 1) để khách gõ tay nội dung chuyển khoản không sai. */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_RE = /SR[A-HJ-NP-Z2-9]{6}/i;

export interface WebhookBody {
  id?: number | string;
  referenceCode?: string;
  reference?: string;
  content?: string;
  description?: string;
  addInfo?: string;
  transferType?: string;
  transferAmount?: number | string;
  amount?: number | string;
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly plans: PlansService,
    private readonly config: ConfigService,
  ) {}

  private newCode(): string {
    let s = 'SR';
    for (let i = 0; i < 6; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)];
    return s;
  }

  /** Đánh dấu hết hạn các đơn chờ quá giờ (gọi lúc đọc, không cần cron). */
  private async expireStale(where: { userId?: number } = {}) {
    await this.prisma.order.updateMany({
      where: { ...where, status: OrderStatus.PENDING, expiresAt: { lt: new Date() } },
      data: { status: OrderStatus.EXPIRED },
    });
  }

  private async payment() {
    const s = await this.prisma.websiteSetting.findFirst({ select: { bankCode: true, bankAccount: true, bankHolder: true } });
    return { bankCode: s?.bankCode ?? null, bankAccount: s?.bankAccount ?? null, bankHolder: s?.bankHolder ?? null };
  }

  async create(userId: number, dto: CreateOrderDto) {
    const plan = await this.prisma.plan.findUnique({ where: { code: dto.planCode } });
    if (!plan || !plan.active) throw new BadRequestException('Gói không tồn tại hoặc đã ngừng bán');
    const periods = dto.periods ?? 1;

    // Mỗi khách chỉ giữ một đơn chờ: đơn cũ chưa trả thì huỷ.
    await this.prisma.order.updateMany({ where: { userId, status: OrderStatus.PENDING }, data: { status: OrderStatus.CANCELLED } });

    let order: Order | null = null;
    for (let i = 0; i < 5 && !order; i++) {
      try {
        order = await this.prisma.order.create({
          data: { code: this.newCode(), userId, planCode: plan.code, periods, amountVnd: plan.priceVnd * periods, expiresAt: new Date(Date.now() + ORDER_TTL) },
        });
      } catch (e) {
        if ((e as { code?: string }).code !== 'P2002') throw e; // trùng mã thì thử mã khác
      }
    }
    if (!order) throw new ServiceUnavailableException('Không tạo được đơn, thử lại');
    return { message: 'Đã tạo đơn', data: { ...order, plan: { code: plan.code, name: plan.name, durationDays: plan.durationDays }, payment: await this.payment() } };
  }

  async listMine(userId: number) {
    await this.expireStale({ userId });
    const data = await this.prisma.order.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return { message: 'Đơn của bạn', data };
  }

  async getMine(userId: number, code: string) {
    await this.expireStale({ userId });
    const order = await this.prisma.order.findFirst({ where: { userId, code: code.toUpperCase() } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn');
    const plan = await this.prisma.plan.findUnique({ where: { code: order.planCode }, select: { code: true, name: true, durationDays: true } });
    return { message: 'Đơn hàng', data: { ...order, plan, payment: await this.payment() } };
  }

  async cancel(userId: number, code: string) {
    const r = await this.prisma.order.updateMany({ where: { userId, code: code.toUpperCase(), status: OrderStatus.PENDING }, data: { status: OrderStatus.CANCELLED } });
    if (!r.count) throw new BadRequestException('Đơn không còn chờ thanh toán');
    return { message: 'Đã huỷ đơn', data: null };
  }

  async adminList(status?: string) {
    await this.expireStale();
    const where = status && status in OrderStatus ? { status: status as OrderStatus } : {};
    const data = await this.prisma.order.findMany({
      where, orderBy: { createdAt: 'desc' }, take: 200,
      include: { user: { select: { id: true, username: true, fullName: true } } },
    });
    return { message: 'Danh sách đơn', data };
  }

  /**
   * Ghi nhận đã nhận tiền rồi cấp gói. Chỉ một lần cho mỗi đơn: đơn đã PAID thì bỏ qua.
   * Đơn đã hết hạn hoặc bị huỷ vẫn nhận nếu tiền thật sự về (khách chuyển trễ).
   */
  private async markPaid(order: Order, via: string, actor: Actor, bankRef?: string) {
    const r = await this.prisma.order.updateMany({
      where: { id: order.id, status: { not: OrderStatus.PAID } },
      data: { status: OrderStatus.PAID, paidAt: new Date(), paidVia: via, bankRef: bankRef ?? null },
    });
    if (!r.count) return false;
    await this.plans.grant(order.userId, { planCode: order.planCode, periods: order.periods, priceVnd: order.amountVnd, note: `Đơn ${order.code}` }, actor);
    return true;
  }

  async adminConfirm(code: string, actor: Actor, bankRef?: string) {
    const order = await this.prisma.order.findUnique({ where: { code: code.toUpperCase() } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn');
    if (order.status === OrderStatus.PAID) throw new BadRequestException('Đơn đã thanh toán');
    await this.markPaid(order, `admin:${actor.username}`, actor, bankRef);
    return { message: 'Đã xác nhận, gói đã được cấp', data: null };
  }

  private checkSecret(header: string | undefined) {
    const secret = this.config.get<string>('PAYMENT_WEBHOOK_SECRET');
    if (!secret) throw new ServiceUnavailableException('Chưa cấu hình PAYMENT_WEBHOOK_SECRET');
    const got = String(header ?? '').replace(/^(Apikey|Bearer)\s+/i, '').trim();
    const a = Buffer.from(got);
    const b = Buffer.from(secret);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ForbiddenException('Sai khoá webhook');
  }

  /**
   * Webhook báo có tiền vào tài khoản (SePay, Casso... cùng dạng: nội dung + số tiền).
   * Nội dung chứa mã đơn SRxxxxxx, số tiền đủ thì cấp gói.
   */
  async webhook(body: WebhookBody, auth: string | undefined) {
    this.checkSecret(auth);
    if (body.transferType && body.transferType !== 'in') return { message: 'Bỏ qua tiền ra', data: { success: true } };
    const content = String(body.content ?? body.description ?? body.addInfo ?? '');
    const amount = Number(body.transferAmount ?? body.amount ?? 0);
    const ref = String(body.referenceCode ?? body.reference ?? body.id ?? '') || undefined;
    const code = content.match(CODE_RE)?.[0]?.toUpperCase();
    if (!code) return { message: 'Không thấy mã đơn trong nội dung', data: { success: true } };

    if (ref && (await this.prisma.order.findFirst({ where: { bankRef: ref } }))) {
      return { message: 'Giao dịch đã xử lý', data: { success: true } };
    }
    const order = await this.prisma.order.findUnique({ where: { code } });
    if (!order) return { message: 'Không có đơn ' + code, data: { success: true } };
    if (amount < order.amountVnd) {
      this.logger.warn(`Đơn ${code} chuyển thiếu: ${amount}/${order.amountVnd}`);
      await this.prisma.order.update({ where: { id: order.id }, data: { note: `Chuyển thiếu ${amount}đ (ref ${ref ?? '-'})` } });
      return { message: 'Chuyển thiếu, chờ admin xử lý', data: { success: true } };
    }
    const done = await this.markPaid(order, 'webhook', { id: order.userId, username: 'webhook' }, ref);
    return { message: done ? 'Đã cấp gói' : 'Đơn đã thanh toán trước đó', data: { success: true } };
  }
}
