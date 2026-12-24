import { api, apiFormBlob } from './http'

export type UpscaleModel = 'photo' | 'art'
export interface UpscaleQuote { enabled: boolean; cost: number; credits: number; unlimited?: boolean; maxBytes: number; maxSide: number }

export const upscaleQuote = () => api<UpscaleQuote>('/tools/upscale/quote')

/** Gửi 1 ảnh lên làm nét x4, nhận lại PNG. Server chỉ trừ credit khi thành công. */
export function upscale(file: File, model: UpscaleModel, ticket?: string): Promise<Blob> {
  const form = new FormData()
  form.append('image', file, file.name)
  form.append('model', model)
  if (ticket) form.append('ticket', ticket)
  return apiFormBlob('/tools/upscale', form)
}

export interface UpscaleProgress { state: 'idle' | 'queued' | 'running'; percent: number }

/** Tiến độ (%) của lần làm nét gửi kèm ticket này; engine báo theo từng ô ảnh. */
export const upscaleProgress = (ticket: string) => api<UpscaleProgress>(`/tools/upscale/progress/${ticket}`)

/** Dừng lần làm nét đang chờ hoặc đang chạy (server giết engine, không trừ credit). */
export const upscaleCancel = (ticket: string) => api<{ stopped: boolean }>(`/tools/upscale/cancel/${ticket}`, { method: 'POST' })
