import type { Plan, PlanId } from './types'

/** Số liệu tạm theo spec mục 8, chờ user chốt. */
export const PLANS: Record<PlanId, Plan> = {
  free: { id: 'free', name: 'Miễn phí', priceVnd: 0, maxProjects: 3, maxSeconds: 15, exportLabel: '720p, có logo SkyReel', resolutions: ['720p'], watermark: true, aiClips: 0, brand: false, clientWork: 'no', storageMb: 200 },
  basic: { id: 'basic', name: 'Cơ bản', priceVnd: 299000, maxProjects: 15, maxSeconds: 60, exportLabel: '1080p', resolutions: ['720p', '1080p'], watermark: false, aiClips: 20, brand: true, clientWork: 'no', storageMb: 2000 },
  pro: { id: 'pro', name: 'Chuyên nghiệp', priceVnd: 699000, maxProjects: 50, maxSeconds: 120, exportLabel: '1080p và 4K', resolutions: ['720p', '1080p', '4K'], watermark: false, aiClips: 80, brand: true, clientWork: 'yes', storageMb: 10000 },
  agency: { id: 'agency', name: 'Đại lý', priceVnd: 1990000, maxProjects: null, maxSeconds: 180, exportLabel: '4K', resolutions: ['720p', '1080p', '4K'], watermark: false, aiClips: 250, brand: true, clientWork: 'multi', storageMb: 50000 },
}

export const PLAN_ORDER: PlanId[] = ['free', 'basic', 'pro', 'agency']

export function checkDuration(plan: Plan, seconds: number): boolean {
  return seconds <= plan.maxSeconds + 1e-6
}

export function formatPlanSeconds(s: number): string {
  return s < 60 ? `${s} giây` : s % 60 === 0 ? `${s / 60} phút` : `${Math.floor(s / 60)} phút ${s % 60} giây`
}
