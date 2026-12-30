/**
 * Render video Bản đồ 3D ngay trên máy khách bằng card đồ hoạ (engine/trinh-duyet/render.js).
 * Tệp của job cần đăng nhập nên tải thành blob trước; khuôn hình do Vite phục vụ ở /khuon/ban-do-3d/ (vite.config.ts).
 */
import type { Capability } from '../../../engine/trinh-duyet/render.js'
import { apiBlob } from '../api/http'

const engine = () => import('../../../engine/trinh-duyet/render.js')

export type { Capability }
export interface RenderMapOptions {
  signal?: AbortSignal
  onProgress?: (done: number, total: number, frame: HTMLCanvasElement) => void
}
interface MapSpec { audio?: string; map: Record<string, string>; photos?: { img: string }[]; [k: string]: unknown }

export const canRender = async (): Promise<Capability> => (await engine()).check()

export async function renderMap(id: string, { signal, onProgress }: RenderMapOptions): Promise<Blob> {
  const base = `/video-jobs/${encodeURIComponent(id)}/`
  const file = (name: string) => apiBlob(`${base}render/${encodeURIComponent(name)}`)
  const made: string[] = []
  const url = async (b: Promise<Blob>) => { const u = URL.createObjectURL(await b); made.push(u); return u }
  try {
    const spec = JSON.parse(await (await file('spec.json')).text()) as MapSpec
    // chờ hết cả nhóm rồi mới đi tiếp, để lỗi giữa chừng không bỏ sót blob chưa thu hồi
    const loads = await Promise.allSettled([
      ...Object.keys(spec.map).map(async (k) => { spec.map[k] = await url(file(spec.map[k])) }),
      ...(spec.photos ?? []).filter((p) => p.img).map(async (p) => { p.img = await url(apiBlob(`${base}input/${encodeURIComponent(p.img.replace(/^input\//, ''))}`)) }),
    ])
    for (const l of loads) if (l.status === 'rejected') throw l.reason
    const audio = spec.audio ? await (await file(spec.audio)).arrayBuffer() : undefined
    signal?.throwIfAborted()
    const { render } = await engine()
    return (await render({ spec, template: `${import.meta.env.BASE_URL}khuon/ban-do-3d/`, audio, signal, onProgress })).blob
  } finally {
    made.forEach((u) => URL.revokeObjectURL(u))
  }
}
