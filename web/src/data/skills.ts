/**
 * Skill video BĐS khách chọn ở trang chủ. Mỗi skill có một prompt mẫu dạng "Nhãn: giá trị".
 * Server chỉ đọc nhãn tiếng Việt, nên prompt mẫu giữ tiếng Việt ở cả hai ngôn ngữ giao diện.
 */
import { PROMPT_CAN_HO } from '../api/videoJobs'

export type BdsSkillId = 'can-ho' | 'ban-do-3d'

export interface BdsSkill {
  id: BdsSkillId
  name: { vi: string; en: string }
  desc: { vi: string; en: string }
  prompt: { vi: string; en: string }
  needsImage: boolean
}

const PROMPT_BAN_DO_3D = `Kiểu video: Bản đồ 3D chung cư
Dự án: Tên dự án
Khu vực: Tên khu đô thị, Quận
Toạ độ: vĩ độ, kinh độ
Số toà: 2
Số tầng: 25
Số căn: 300
Điểm đến: Chợ Bến Thành; Sân bay Tân Sơn Nhất
Tiện ích: Hồ bơi; Vườn trên không; Phòng gym
Giá: 65 triệu/m² (áp dụng từ 01/12/2026)
Diện tích ví dụ: 72 m²
Bàn giao: Quý 4/2027
Ảnh 1: phối cảnh | Ảnh 2: tiện ích | Ảnh 3: mặt bằng`

export const BDS_SKILLS: BdsSkill[] = [
  {
    id: 'can-ho',
    name: { vi: 'Căn hộ', en: 'Apartment' },
    desc: { vi: 'Đi qua từng phòng theo ảnh layout', en: 'Room by room from the floor plan' },
    prompt: { vi: PROMPT_CAN_HO, en: PROMPT_CAN_HO },
    needsImage: true,
  },
  {
    id: 'ban-do-3d',
    name: { vi: 'Bản đồ 3D chung cư', en: '3D map, apartment tower' },
    desc: { vi: 'Bay từ vệ tinh xuống, dựng toà nhà, vẽ đường đi', en: 'Fly down from satellite, raise the tower, draw routes' },
    prompt: { vi: PROMPT_BAN_DO_3D, en: PROMPT_BAN_DO_3D },
    needsImage: false,
  },
]

export const skillById = (id: string): BdsSkill => BDS_SKILLS.find((s) => s.id === id) ?? BDS_SKILLS[0]

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

/** Skill theo dòng "Kiểu video" (giống server); null khi không có dòng đó. */
export function skillOf(text: string): BdsSkillId | null {
  const m = norm(text).match(/^\s*kieu(?: video)?\s*:\s*(.+)$/m)
  if (!m) return null
  return /ban do 3d/.test(m[1]) ? 'ban-do-3d' : 'can-ho'
}

/** Chữ trong ô đúng bằng một prompt mẫu (chưa sửa gì) thì đổi skill không cần hỏi. */
export const isTemplate = (text: string) => BDS_SKILLS.some((s) => s.prompt.vi === text || s.prompt.en === text)

/** Vị trí chọn trên bản đồ thay giá trị dòng "Toạ độ", chưa có dòng thì thêm cuối. */
export function withPlace(text: string, center: [number, number]): string {
  const line = `Toạ độ: ${center[1]}, ${center[0]}`
  const re = /^[ \t]*to[aạ]\s*đ[oộ][ \t]*:.*$/im
  return re.test(text) ? text.replace(re, line) : `${text}\n${line}`
}
