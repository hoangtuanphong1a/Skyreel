import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { isStaffRole } from '../../common/utils/user-role.util';

/** Bảng quy đổi token Claude ra credit. Đọc từ env để admin chỉnh giá không cần sửa code. */
export interface CreditRates {
  /** credit cho 1 triệu token đầu vào */
  perMTokIn: number;
  /** credit cho 1 triệu token đầu ra */
  perMTokOut: number;
  /** số dư tối thiểu mới cho gọi agent (tránh âm quá sâu) */
  minToCall: number;
}

/** Credit phải trừ cho một lần gọi, làm tròn lên, tối thiểu 1 nếu có dùng token. */
export function creditCost(tokensIn: number, tokensOut: number, r: CreditRates): number {
  const raw = (tokensIn / 1e6) * r.perMTokIn + (tokensOut / 1e6) * r.perMTokOut;
  return tokensIn + tokensOut > 0 ? Math.max(1, Math.ceil(raw)) : 0;
}

@Injectable()
export class CreditsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  rates(): CreditRates {
    const n = (k: string, d: number) => Number(this.config.get(k) ?? d) || d;
    // Mặc định tạm (chờ chốt giá): Opus 5.5 = $4 / $20 mỗi triệu token.
    return { perMTokIn: n('CREDIT_PER_MTOK_IN', 200), perMTokOut: n('CREDIT_PER_MTOK_OUT', 1000), minToCall: n('CREDIT_MIN_TO_CALL', 5) };
  }

  async balance(userId: number): Promise<number> {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { credits: true } });
    return u.credits;
  }

  /** Admin và superadmin dùng không giới hạn, đọc quyền từ DB. */
  async unlimited(userId: number): Promise<boolean> {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    return isStaffRole(u.role);
  }

  /** Chặn trước khi gọi agent nếu không đủ credit. */
  async assertCanCall(userId: number): Promise<void> {
    if (await this.unlimited(userId)) return;
    const bal = await this.balance(userId);
    if (bal < this.rates().minToCall) throw new HttpException(`Không đủ credit (còn ${bal}). Gia hạn hoặc nâng gói để nhờ agent sửa.`, HttpStatus.PAYMENT_REQUIRED);
  }

  /** Trừ credit theo token thật đã dùng, ghi sổ trong cùng một transaction. Trả về số đã trừ. */
  async charge(userId: number, jobId: string, tokensIn: number, tokensOut: number): Promise<number> {
    const cost = creditCost(tokensIn, tokensOut, this.rates());
    if (!cost) return 0;
    if (await this.unlimited(userId)) {
      // Không trừ, vẫn ghi token để theo dõi chi phí thật.
      await this.prisma.creditTx.create({ data: { userId, delta: 0, reason: 'agent-edit', jobId, tokensIn, tokensOut } });
      return 0;
    }
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { credits: { decrement: cost } } }),
      this.prisma.creditTx.create({ data: { userId, delta: -cost, reason: 'agent-edit', jobId, tokensIn, tokensOut } }),
    ]);
    return cost;
  }
}
