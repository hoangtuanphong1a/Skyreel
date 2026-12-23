import { api } from './http'
import type { PaidPlanId, Plan, PlanId, User } from './types'

const RES_ORDER = ['720p', '1080p', '4K'] as const

/** Nhãn xuất = độ phân giải cao nhất của gói. */
export function exportLabelOf(resolutions: Plan['resolutions']): string {
  const top = [...resolutions].sort((a, b) => RES_ORDER.indexOf(b) - RES_ORDER.indexOf(a))[0]
  return top ?? '-'
}

type Seed = Omit<Plan, 'exportLabel'>
const make = (p: Seed): Plan => ({ ...p, exportLabel: exportLabelOf(p.resolutions) })

/**
 * Bản sao giá trong server/prisma/seed.ts, dùng khi chưa tải được GET /plans.
 * Admin sửa gói trên server thì loadPlans() ghi đè lên đây.
 */
export const PLANS: Record<PlanId, Plan> = {
  free: make({ id: 'free', name: 'Free', tagline: 'Đủ editor để làm thử, chưa có clip AI', priceVnd: 0, compareVnd: null, durationDays: 0, maxProjects: 1, maxSeconds: 10, resolutions: ['720p'], watermark: true, aiClips: 0, brand: false, clientWork: 'no', storageMb: 500, highlight: false }),
  day: make({ id: 'day', name: 'Ngày', tagline: 'Làm gấp một video trong ngày', priceVnd: 29000, compareVnd: null, durationDays: 1, maxProjects: 2, maxSeconds: 30, resolutions: ['720p'], watermark: false, aiClips: 0, brand: false, clientWork: 'no', storageMb: 1000, highlight: false }),
  week: make({ id: 'week', name: 'Tuần', tagline: 'Chạy thử một đợt quảng cáo', priceVnd: 99000, compareVnd: null, durationDays: 7, maxProjects: 5, maxSeconds: 60, resolutions: ['720p', '1080p'], watermark: false, aiClips: 2, brand: false, clientWork: 'no', storageMb: 3000, highlight: false }),
  month: make({ id: 'month', name: 'Tháng', tagline: 'Đăng video đều mỗi tuần', priceVnd: 249000, compareVnd: null, durationDays: 30, maxProjects: 20, maxSeconds: 90, resolutions: ['720p', '1080p'], watermark: false, aiClips: 10, brand: true, clientWork: 'yes', storageMb: 10000, highlight: true }),
  year: make({ id: 'year', name: 'Năm', tagline: 'Rẻ nhất mỗi tháng, giữ giá cả năm', priceVnd: 1990000, compareVnd: 2988000, durationDays: 365, maxProjects: null, maxSeconds: 180, resolutions: ['720p', '1080p', '4K'], watermark: false, aiClips: 150, brand: true, clientWork: 'multi', storageMb: 100000, highlight: false }),
}

export const PLAN_ORDER: PaidPlanId[] = ['day', 'week', 'month', 'year']

interface ServerPlan extends Omit<Seed, 'id' | 'tagline' | 'resolutions' | 'clientWork'> {
  code: string
  tagline: string | null
  resolutions: string[]
  clientWork: string
  active: boolean
}

const isPaid = (c: string): c is PaidPlanId => (PLAN_ORDER as string[]).includes(c)
const isKnown = (c: string): c is PlanId => c === 'free' || isPaid(c)

/** Lấy gói từ server, ghi đè bản sao trên máy. Lỗi mạng thì giữ bản sao. */
export async function loadPlans(): Promise<PaidPlanId[]> {
  const list = await api<ServerPlan[]>('/plans')
  const order: PaidPlanId[] = []
  for (const s of list) {
    if (!isKnown(s.code) || (!s.active && s.code !== 'free')) continue
    const resolutions = s.resolutions.filter((r): r is Plan['resolutions'][number] => (RES_ORDER as readonly string[]).includes(r))
    PLANS[s.code] = make({
      id: s.code, name: s.name, tagline: s.tagline ?? '', priceVnd: s.priceVnd, compareVnd: s.compareVnd, durationDays: s.durationDays,
      maxProjects: s.maxProjects, maxSeconds: s.maxSeconds, resolutions, watermark: s.watermark, aiClips: s.aiClips, brand: s.brand,
      clientWork: s.clientWork === 'yes' || s.clientWork === 'multi' ? s.clientWork : 'no', storageMb: s.storageMb, highlight: s.highlight,
    })
    if (isPaid(s.code)) order.push(s.code)
  }
  return order
}

export const isStaff = (u: User | null) => u?.role === 'ADMIN' || u?.role === 'SUPERADMIN'

/** Gói đang có hiệu lực. Admin dựng video cho khách nên dùng hạn mức gói Năm. */
export function effectivePlan(u: User | null, now = Date.now()): Plan {
  if (!u) return PLANS.free
  if (isStaff(u)) return PLANS.year
  if (!u.planCode || !u.planExpiresAt || new Date(u.planExpiresAt).getTime() <= now) return PLANS.free
  return PLANS[u.planCode] ?? PLANS.free
}

export function checkDuration(plan: Plan, seconds: number): boolean {
  return seconds <= plan.maxSeconds + 1e-6
}

/** Giá quy ra mỗi tháng, làm tròn nghìn. */
export function perMonthVnd(p: Plan): number {
  if (p.durationDays <= 0) return 0
  return Math.round((p.priceVnd / p.durationDays) * 30 / 1000) * 1000
}
