import { api, apiFormBlob } from './http'

export type UpscaleModel = 'photo' | 'art'
export interface UpscaleQuote { enabled: boolean; cost: number; credits: number; unlimited?: boolean; maxBytes: number; maxSide: number }

export const upscaleQuote = () => api<UpscaleQuote>('/tools/upscale/quote')

/** Gửi 1 ảnh lên làm nét x4, nhận lại PNG. Server chỉ trừ credit khi thành công. */
export function upscale(file: File, model: UpscaleModel): Promise<Blob> {
  const form = new FormData()
  form.append('image', file, file.name)
  form.append('model', model)
  return apiFormBlob('/tools/upscale', form)
}
