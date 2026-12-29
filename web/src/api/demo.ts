/**
 * Bản demo tĩnh (Netlify, không có server): build với VITE_DEMO=1.
 * Mọi lời gọi /api/v1 được trả lời ngay trên trình duyệt: tự vào bằng khách xem thử,
 * danh sách trống; việc cần máy chủ (tạo video, thanh toán, làm nét) báo DEMO_MSG.
 */
export const DEMO = import.meta.env.VITE_DEMO === '1'

export const DEMO_MSG = 'Bản demo chưa nối máy chủ nên chưa làm được việc này'

const USER = { id: 0, fullName: 'Khách xem thử', username: 'demo', email: null, role: 'USER', planCode: 'month', planExpiresAt: '2099-01-01T00:00:00.000Z' }

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const ok = (data: unknown) => json(200, { status: 'success', data })

export function demoResponse(path: string, method: string): Response {
  const p = path.split('?')[0]
  if (p === '/auth/refresh') return ok({ accessToken: 'demo' })
  if (p === '/auth/login') return ok({ accessToken: 'demo', user: USER })
  if (p === '/auth/logout') return ok(null)
  if (p === '/auth/me' && method === 'GET') return ok(USER)
  if (method === 'GET' && (p === '/video-jobs' || p === '/orders')) return ok([])
  if (method === 'GET' && p === '/video-jobs/status') return ok({ agentAi: false, credits: 0 })
  return json(503, { status: 'error', message: DEMO_MSG })
}
