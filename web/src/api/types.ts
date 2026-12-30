import type { Feature } from 'geojson'

export type LngLat = [number, number]

export interface CameraKey {
  /** giây, tính từ đầu cảnh */
  t: number
  center: LngLat
  /** mét */
  altitude: number
  pitch: number
  bearing: number
}

export type Easing = 'linear' | 'easeInOut' | 'fast'

interface Timed { id: string; start: number; duration: number }

export interface MapScene extends Timed {
  kind: 'map'
  keys: CameraKey[]
  easing: Easing
  label: string
}

export type PhotoMotion = 'pushIn' | 'pullOut' | 'pan' | 'flyThrough' | 'still'

export type LookId = 'none' | 'warm' | 'cool' | 'crisp' | 'vivid' | 'film' | 'bright' | 'mono' | 'sepia' | 'night'
/** Màu của một cảnh: kiểu có sẵn (độ đậm 0..1) cộng chỉnh tay (-1..1). */
export interface Look { preset: LookId; strength: number; bright: number; contrast: number; sat: number; warm: number }
/** Phóng, dời (theo phần của khung), xoay (độ), lật hình trong khung. */
export interface Placement { zoom: number; x: number; y: number; rotate: number; flipH?: boolean; flipV?: boolean }
export type Backdrop = 'black' | 'white' | 'blur'
export type TransKind = 'fade' | 'black' | 'white' | 'slide' | 'up' | 'wipe' | 'zoom' | 'circle'

/** Công cụ hình dùng chung cho cảnh ảnh và cảnh video. */
interface Styled {
  look?: Look
  place?: Placement
  /** nền quanh hình khi hình không phủ kín khung */
  backdrop?: Backdrop
  /** chuyển cảnh từ cảnh trước, chạy trong những giây đầu của cảnh này */
  trans?: { kind: TransKind; duration: number }
}

export interface PhotoScene extends Timed, Styled {
  kind: 'photo'
  /** rỗng = chỗ trống chờ thả ảnh */
  assetId: string
  motion: PhotoMotion
  speed: number
  /** mặc định cover */
  fit?: 'contain' | 'cover'
  label: string
}

/** Đoạn cắt từ một video có sẵn. Phần lấy là [in, in + duration * speed] giây của video gốc. */
export interface VideoScene extends Timed, Styled {
  kind: 'video'
  mediaId: string
  in: number
  /** độ dài video gốc, để không kéo quá cuối */
  srcDur: number
  speed: number
  volume: number
  fit: 'contain' | 'cover'
  /** phát ngược, không có tiếng */
  reverse?: boolean
  label: string
}

export type Scene = MapScene | PhotoScene | VideoScene

export interface Overlay extends Timed {
  kind: 'plot' | 'route' | 'pin'
  name: string
  geojson: Feature
  color: string
  width?: number
  estimated?: boolean
  /** cho tuyến: phút di chuyển */
  minutes?: number
}

export type TextAnchor = { type: 'geo'; at: LngLat } | { type: 'screen'; x: number; y: number }
export type CardStyle = 'tilt' | 'pin' | 'bare' | 'box' | 'strip'
export type FontId = 'sans' | 'serif' | 'script' | 'mono'

export interface TextItem extends Timed {
  /** sticker: text là hình biểu tượng, hoặc rỗng nếu dùng ảnh tải lên */
  kind: 'title' | 'stat' | 'price' | 'cta' | 'sticker'
  text: string
  sub?: string
  anchor: TextAnchor
  color: string
  style: CardStyle
  enter: 'pop' | 'slide' | 'fade'
  font?: FontId
  /** hệ số phóng, 1 = cỡ gốc */
  size?: number
  /** màu chữ; để trống thì tự chọn theo nền */
  ink?: string
  outline?: boolean
  /** độ */
  rotate?: number
  /** ảnh của nhãn dán */
  assetId?: string
}

export interface AudioItem extends Timed {
  track: 'voice' | 'music'
  source: string
  /** có = tệp khách tải lên; không có = nhãn trong thư viện mẫu, chưa có tiếng thật */
  mediaId?: string
  /** giây bắt đầu lấy trong tệp */
  in?: number
  srcDur?: number
  label: string
  volume: number
  fadeIn: number
  fadeOut: number
}

export type LandingStyle = 'clouds' | 'zoomPhoto' | 'cut' | 'flip'
export interface Landing { t: number; style: LandingStyle; duration: number }

export type Aspect = '9:16' | '4:5' | '1:1' | '16:9'

export interface Project {
  id: string
  schemaVersion: 1
  name: string
  address: string
  center: LngLat
  aspect: Aspect
  templateId?: string
  scenes: Scene[]
  overlays: Overlay[]
  texts: TextItem[]
  audio: AudioItem[]
  /** hạ nhạc nền khi có giọng đọc */
  duck?: boolean
  landing: Landing | null
  coverAssetId?: string
  /** ảnh bìa lấy từ video đầu tiên (data URL nhỏ) */
  cover?: string
  /** mã các video đã xuất từ dự án này, để từ trang video quay lại đúng chỗ sửa */
  exports?: string[]
  status: 'draft' | 'exported'
  createdAt: number
  updatedAt: number
}

export type ProjectBody = Omit<Project, 'id' | 'name' | 'address' | 'createdAt' | 'updatedAt'>

export type AssetLabel = 'phoi-canh' | 'mat-bang' | 'can-mau' | 'tien-ich' | 'khac'

export interface Asset {
  id: string
  projectId: string
  name: string
  label: AssetLabel
  blob: Blob
  type: string
  size: number
  width: number
  height: number
  createdAt: number
}

/** 'free' = chưa mua gói hoặc gói đã hết hạn: dùng được editor với hạn mức nhỏ, có logo SkyReel. */
export type PlanId = 'free' | 'day' | 'week' | 'month' | 'year'
export type PaidPlanId = Exclude<PlanId, 'free'>
export interface Plan {
  id: PlanId
  name: string
  tagline: string
  priceVnd: number
  /** giá gốc để so (gói năm = 12 x gói tháng) */
  compareVnd: number | null
  durationDays: number
  maxProjects: number | null
  maxSeconds: number
  exportLabel: string
  resolutions: ('720p' | '1080p' | '4K')[]
  watermark: boolean
  aiClips: number
  brand: boolean
  clientWork: 'no' | 'yes' | 'multi'
  storageMb: number
  highlight: boolean
}

export type Role = 'SUPERADMIN' | 'ADMIN' | 'USER'

export interface User {
  /** id số bên server, đổi sang chuỗi */
  id: string
  username: string
  name: string
  email: string | null
  role: Role
  planCode: PaidPlanId | null
  /** ISO */
  planExpiresAt: string | null
  /** lưu trên máy theo từng tài khoản */
  brand: { company: string; color: string; logoAssetId?: string }
}

/** Loại video: bất động sản, review sản phẩm, review địa điểm. Làm trước 2 hướng BĐS và review. */
export type VideoCategory = 'bds' | 'review' | 'place'

export interface Template {
  id: string
  category: VideoCategory
  name: string
  description: string
  previewImage: string
  tags: string[]
  build(center: LngLat): ProjectBody
}

export class DataError extends Error { name = 'DataError' }
export class LimitError extends Error { name = 'LimitError' }
export class UploadError extends Error {
  name = 'UploadError'
  reason: 'type' | 'size' | 'quota'
  constructor(reason: 'type' | 'size' | 'quota', message: string) {
    super(message)
    this.reason = reason
  }
}
