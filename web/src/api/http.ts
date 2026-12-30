/**
 * Gọi API server SkyReel (NestJS, tiền tố /api/v1).
 * Access token giữ trong bộ nhớ; refresh token nằm trong cookie httpOnly do server đặt,
 * nên tải lại trang chỉ cần gọi refresh() để lấy access token mới.
 */
import { DEMO, demoResponse } from './demo'

const BASE: string = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1'

/** fetch tới server; bản demo (VITE_DEMO=1) trả lời ngay trên trình duyệt. */
const net = (path: string, init: RequestInit): Promise<Response> =>
  DEMO ? Promise.resolve(demoResponse(path, init.method ?? 'GET')) : fetch(BASE + path, init)

let token: string | null = null
export const setToken = (t: string | null) => { token = t }
export const hasToken = () => token !== null

export class ApiError extends Error {
  name = 'ApiError'
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface Envelope<T> { status: string; message?: string | string[]; data: T }

function messageOf(body: unknown, status: number): string {
  const m = (body as Envelope<unknown> | null)?.message
  if (Array.isArray(m)) return m[0] ?? 'Lỗi máy chủ'
  if (typeof m === 'string' && m) return m
  return status === 0 ? 'Không kết nối được máy chủ' : 'Lỗi máy chủ'
}

async function send(path: string, method: string, body: unknown): Promise<Response> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  return net(path, { method, headers, credentials: 'include', body: body === undefined ? undefined : JSON.stringify(body) })
}

let refreshing: Promise<boolean> | null = null

/** Đổi cookie refresh lấy access token mới. Trả false khi chưa đăng nhập hoặc phiên đã hết. */
export function refresh(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const res = await send('/auth/refresh', 'POST', {})
      if (!res.ok) { token = null; return false }
      const json = (await res.json()) as Envelope<{ accessToken: string }>
      token = json.data.accessToken
      return true
    } catch {
      token = null
      return false
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

export interface ApiOptions { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown }

export interface PageMeta { page: number; limit: number; total: number; totalPages: number }

async function request<T>(path: string, opts: ApiOptions): Promise<Envelope<T> & { meta?: PageMeta }> {
  const method = opts.method ?? 'GET'
  let res: Response
  try {
    res = await send(path, method, opts.body)
    if (res.status === 401 && token && path !== '/auth/login' && path !== '/auth/refresh') {
      if (await refresh()) res = await send(path, method, opts.body)
    }
  } catch {
    throw new ApiError(messageOf(null, 0), 0)
  }
  const json = (await res.json().catch(() => null)) as (Envelope<T> & { meta?: PageMeta }) | null
  if (!res.ok) throw new ApiError(messageOf(json, res.status), res.status)
  return json as Envelope<T> & { meta?: PageMeta }
}

/** Trả về phần `data` của phản hồi. Gặp 401 thì thử refresh một lần rồi gọi lại. */
export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  return (await request<T>(path, opts)).data
}

/** Như api() nhưng giữ cả `meta` phân trang. */
export async function apiPage<T>(path: string, opts: ApiOptions = {}): Promise<{ data: T; meta: PageMeta }> {
  const r = await request<T>(path, opts)
  return { data: r.data, meta: r.meta ?? { page: 1, limit: 0, total: 0, totalPages: 1 } }
}

/** Gửi multipart (ảnh + trường chữ). Không đặt Content-Type để trình duyệt tự thêm boundary. */
export async function apiForm<T>(path: string, form: FormData): Promise<T> {
  const go = () => net(path, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: 'include', body: form })
  let res: Response
  try {
    res = await go()
    if (res.status === 401 && token && (await refresh())) res = await go()
  } catch {
    throw new ApiError(messageOf(null, 0), 0)
  }
  const json = (await res.json().catch(() => null)) as Envelope<T> | null
  if (!res.ok) throw new ApiError(messageOf(json, res.status), res.status)
  return (json as Envelope<T>).data
}

/** PUT nguyên một tệp (vd. video vừa render trên máy khách), không bọc multipart. */
export async function apiPutBlob<T>(path: string, blob: Blob): Promise<T> {
  const go = () => net(path, { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, credentials: 'include', body: blob })
  let res: Response
  try {
    res = await go()
    if (res.status === 401 && token && (await refresh())) res = await go()
  } catch {
    throw new ApiError(messageOf(null, 0), 0)
  }
  const json = (await res.json().catch(() => null)) as Envelope<T> | null
  if (!res.ok) throw new ApiError(messageOf(json, res.status), res.status)
  return (json as Envelope<T>).data
}

/** Tải tệp cần đăng nhập (video, ảnh) thành Blob: thẻ <video src> không gửi được header Authorization. */
export async function apiBlob(path: string): Promise<Blob> {
  let res = await send(path, 'GET', undefined)
  if (res.status === 401 && token && (await refresh())) res = await send(path, 'GET', undefined)
  if (!res.ok) throw new ApiError(messageOf(null, res.status), res.status)
  return res.blob()
}

/** Như apiForm() nhưng phản hồi thành công là tệp nhị phân (vd. ảnh PNG); lỗi vẫn đọc từ JSON. */
export async function apiFormBlob(path: string, form: FormData): Promise<Blob> {
  const go = () => net(path, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: 'include', body: form })
  let res: Response
  try {
    res = await go()
    if (res.status === 401 && token && (await refresh())) res = await go()
  } catch {
    throw new ApiError(messageOf(null, 0), 0)
  }
  if (!res.ok) throw new ApiError(messageOf(await res.json().catch(() => null), res.status), res.status)
  return res.blob()
}
