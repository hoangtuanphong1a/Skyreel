/**
 * Làm video thật trên server: gửi ảnh + prompt, theo dõi tiến độ, tải MP4.
 * Server đọc prompt mẫu bằng luật (miễn phí); agent AI chỉ chạy khi server bật cờ.
 */
import { api, apiBlob, apiForm, apiPutBlob } from './http'

/** REVIEW: skill bản đồ 3D đã có ảnh tĩnh và giọng, chờ khách duyệt rồi mới render. */
export type JobStatus = 'QUEUED' | 'RUNNING' | 'REVIEW' | 'DONE' | 'FAILED'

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
  /** tên ảnh tĩnh chờ duyệt (vd. "012.50.jpg" là giây 12,5); rỗng với skill căn hộ */
  stills: string[]
  hasVoice: boolean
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

/** Tên dễ đọc của một video: tên dự án đã xuất, hoặc dòng "Dự án" trong prompt. */
export const jobName = (j: Pick<VideoJob, 'style' | 'prompt'>) =>
  (j.style === 'cat-ghep' ? j.prompt : (j.prompt.match(/^\s*Dự án\s*:\s*(.+)$/im)?.[1] ?? j.prompt.split('\n')[0])).trim().slice(0, 60) || 'Video'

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

/** Ảnh khách đã gửi, tải lại thành File để soạn job mới ("Sửa prompt"). */
export async function inputFile(id: string, path: string): Promise<File> {
  const name = path.replace(/^input\//, '') // server lưu "input/01.jpg", route tự thêm "input/"
  const blob = await apiBlob(`/video-jobs/${encodeURIComponent(id)}/input/${encodeURIComponent(name)}`)
  return new File([blob], name, { type: blob.type || 'image/jpeg' })
}

/** Khách duyệt ảnh tĩnh và giọng: server đưa job vào hàng đợi render. */
export const approveJob = (id: string) => api<VideoJob>(`/video-jobs/${encodeURIComponent(id)}/approve`, { method: 'POST' })

/** Gửi video khách vừa render trên máy họ. Hỏi job trước để phiên hết hạn được làm mới, khỏi gửi tệp lớn hai lần. */
export async function uploadVideo(id: string, blob: Blob): Promise<VideoJob> {
  await getJob(id)
  return apiPutBlob<VideoJob>(`/video-jobs/${encodeURIComponent(id)}/video`, blob)
}

/** URL tạm (blob:) của một ảnh tĩnh chờ duyệt; route cần đăng nhập nên không dùng URL thẳng. */
export async function stillUrl(id: string, name: string): Promise<string> {
  return URL.createObjectURL(await apiBlob(`/video-jobs/${encodeURIComponent(id)}/still/${encodeURIComponent(name)}`))
}

/** URL tạm (blob:) của lời đọc để nghe thử trước khi duyệt. */
export async function voiceUrl(id: string): Promise<string> {
  return URL.createObjectURL(await apiBlob(`/video-jobs/${encodeURIComponent(id)}/voice`))
}

export const isWorking =(s: JobStatus) => s === 'QUEUED' || s === 'RUNNING'
