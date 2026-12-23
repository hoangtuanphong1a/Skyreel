import { del, stores } from './db'
import { getTemplate } from './templates'
import type { Project } from './types'

export const DEMO_CENTER: [number, number] = [107.02, 10.785]

/** Dự án demo: tên và số liệu đều là minh hoạ. */
export function buildDemoProject(): Project {
  const tpl = getTemplate('ve-tinh-can-ho')!
  const body = tpl.build(DEMO_CENTER)
  const texts = body.texts.map((t) => {
    if (t.kind === 'title') return { ...t, text: 'Aurora Residence', sub: 'Long Thành, Đồng Nai' }
    if (t.kind === 'stat') return { ...t, text: '1.200 CĂN', sub: 'số liệu minh hoạ', start: 5, duration: 3.5 }
    if (t.kind === 'price') return { ...t, text: 'Từ 2,8 tỷ', sub: 'giá minh hoạ' }
    return t
  })
  texts.push({
    id: 'tx_demo_cao_toc', kind: 'stat', text: '5 PHÚT', sub: 'ra cao tốc (minh hoạ)', start: 1.5, duration: 2.5,
    anchor: { type: 'screen', x: 0.5, y: 0.74 }, color: '#00b4d8', style: 'tilt', enter: 'slide',
  })
  const now = Date.now()
  return { ...body, id: 'p_demo_aurora', name: 'Aurora Residence (demo)', address: 'Long Thành, Đồng Nai', texts, createdAt: now, updatedAt: now }
}

/** Xoá dự án demo mà bản cũ từng tự tạo trong trình duyệt. buildDemoProject chỉ còn dùng cho test. */
export async function purgeDemo() {
  await del('p_demo_aurora', stores.projects)
}
