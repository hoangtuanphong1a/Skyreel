/**
 * Làm video thật trên server: gửi ảnh + prompt, theo dõi tiến độ, tải MP4.
 * Server đọc prompt mẫu bằng luật (miễn phí); agent AI chỉ chạy khi server bật cờ.
 */
import { api, apiBlob, apiForm } from './http'

export type JobStatus = 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED'

export interface VideoJob {
  id: string
  style: string
  prompt: string
  agent: 'rule' | 'claude'
  status: JobStatus
  step: string | null
  progress: number
  error: string | null
  spec: Record<string, unknown> | null
  images: { name: string }[]
  hasVideo: boolean
  createdAt: string
  updatedAt: string
}

/** Prompt mẫu căn hộ. Nhãn bên trái giữ nguyên để server đọc được; khách sửa phần bên phải. */
export const PROMPT_CAN_HO = `Kiểu video: Căn hộ
Dự án: Tên dự án, Thành phố
Địa chỉ: Số nhà đường, Phường, Quận, Thành phố
Toạ độ: vĩ độ, kinh độ (không bắt buộc; bấm chuột phải vào vị trí trên Google Maps để chép, có dòng này video mở đầu bằng cảnh bay từ vệ tinh)
Ghi chú: Điểm nổi bật của vị trí (vd. cách sông 200 m)
Căn: Mã căn | Tầng 12 | 2 phòng ngủ | 72 m² | Hướng Đông Nam | View sông
Giá: 4,3 tỷ
Ảnh 1: phối cảnh
Ảnh 2: mặt bằng tầng
Ảnh 3: layout căn
Ảnh 4: phòng khách | Ảnh 5: bếp | Ảnh 6: phòng ngủ | Ảnh 7: phòng tắm`

export function createJob(prompt: string, files: File[]): Promise<VideoJob> {
  const form = new FormData()
  form.append('prompt', prompt)
  for (const f of files) form.append('images', f, f.name)
  return apiForm<VideoJob>('/video-jobs', form)
}

export const getJob = (id: string) => api<VideoJob>(`/video-jobs/${encodeURIComponent(id)}`)
export const listJobs = () => api<VideoJob[]>('/video-jobs')
export const jobStatus = () => api<{ agentAi: boolean; credits: number; unlimited?: boolean }>('/video-jobs/status')
export const agentEdit = (id: string, instruction: string) =>
  api<VideoJob & { charged: number }>(`/video-jobs/${encodeURIComponent(id)}/agent-edit`, { method: 'POST', body: { instruction } })

/** URL tạm (blob:) để phát và tải video; nhớ URL.revokeObjectURL khi bỏ. */
export async function videoUrl(id: string): Promise<string> {
  return URL.createObjectURL(await apiBlob(`/video-jobs/${encodeURIComponent(id)}/video`))
}

/** Khách sửa spec (vd. khoanh phòng) rồi render lại; không tốn credit. */
export const updateSpec = (id: string, spec: Record<string, unknown>) =>
  api<VideoJob>(`/video-jobs/${encodeURIComponent(id)}/spec`, { method: 'PUT', body: spec })

/** URL tạm cho một ảnh khách đã gửi; path như trong spec, vd. "input/03.png". */
export async function inputUrl(id: string, path: string): Promise<string> {
  const name = path.replace(/^input\//, '')
  return URL.createObjectURL(await apiBlob(`/video-jobs/${encodeURIComponent(id)}/input/${encodeURIComponent(name)}`))
}

export const isWorking = (s: JobStatus) => s === 'QUEUED' || s === 'RUNNING'
