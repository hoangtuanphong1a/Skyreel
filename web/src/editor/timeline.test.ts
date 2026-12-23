import { buildDemoProject } from '../api/seed'
import type { PhotoScene, Project } from '../api/types'
import { chapters, duplicateItem, MIN_DUR, moveItem, moveLanding, projectDuration, removeItems, splitAt, trimItem } from './timeline'

const demo = () => buildDemoProject()
const sceneIds = (p: Project) => p.scenes.map((s) => s.id)
const contiguous = (p: Project) => {
  let t = 0
  for (const s of p.scenes) { expect(s.start).toBeCloseTo(t, 6); t += s.duration }
}

describe('cảnh trên V1', () => {
  it('trim về dưới 0,5s thì kẹp 0,5s và các cảnh sau dồn theo', () => {
    const p = demo()
    const s = p.scenes[0]
    const q = trimItem(p, { track: 'scenes', id: s.id }, 'end', s.start + 0.1)
    expect(q.scenes[0].duration).toBe(MIN_DUR)
    contiguous(q)
  })

  it('kéo cảnh thời gian âm thì về đầu, đổi thứ tự', () => {
    const p = demo()
    const third = p.scenes[2]
    const q = moveItem(p, { track: 'scenes', id: third.id }, -5)
    expect(q.scenes[0].id).toBe(third.id)
    expect(q.scenes[0].start).toBe(0)
    contiguous(q)
  })

  it('cắt ngay mép clip thì không đổi', () => {
    const p = demo()
    const s = p.scenes[1]
    expect(splitAt(p, { track: 'scenes', id: s.id }, s.start)).toBe(p)
    expect(splitAt(p, { track: 'scenes', id: s.id }, s.start + s.duration)).toBe(p)
  })

  it('cắt giữa clip bản đồ: 2 cảnh liền nhau, camera ở chỗ cắt khớp', () => {
    const p = demo()
    const s = p.scenes[0]
    const q = splitAt(p, { track: 'scenes', id: s.id }, 1.2)
    expect(q.scenes).toHaveLength(p.scenes.length + 1)
    const [a, b] = q.scenes
    expect(a.duration).toBeCloseTo(1.2)
    expect(b.start).toBeCloseTo(1.2)
    if (a.kind === 'map' && b.kind === 'map') {
      expect(a.keys[a.keys.length - 1].altitude).toBeCloseTo(b.keys[0].altitude)
      expect(b.keys[0].t).toBe(0)
    }
    contiguous(q)
  })

  it('nhân bản chèn ngay sau', () => {
    const p = demo()
    const q = duplicateItem(p, { track: 'scenes', id: p.scenes[3].id })
    expect(q.scenes).toHaveLength(p.scenes.length + 1)
    expect((q.scenes[4] as PhotoScene).label).toBe((p.scenes[3] as PhotoScene).label)
    contiguous(q)
  })
})

describe('cờ Hạ cánh', () => {
  it('kéo cờ co giãn hai cảnh kề', () => {
    const p = demo()
    expect(p.landing?.t).toBe(8)
    const q = moveLanding(p, 9)
    expect(q.landing?.t).toBe(9)
    expect(q.scenes[2].duration).toBeCloseTo(3)
    expect(q.scenes[3].start).toBeCloseTo(9)
    expect(q.scenes[3].duration).toBeCloseTo(1.5)
    expect(projectDuration(q)).toBeCloseTo(projectDuration(p))
  })

  it('kéo vượt cảnh ảnh đầu thì kẹp để cảnh đó còn 0,5s', () => {
    const p = demo()
    const q = moveLanding(p, 30)
    expect(q.scenes[3].duration).toBeCloseTo(MIN_DUR)
    expect(q.landing?.t).toBeCloseTo(10.5 - MIN_DUR)
  })

  it('kéo lùi quá cảnh bản đồ cuối thì kẹp', () => {
    const q = moveLanding(demo(), -3)
    expect(q.scenes[2].duration).toBeCloseTo(MIN_DUR)
    expect(q.landing?.t).toBeCloseTo(6 + MIN_DUR)
  })

  it('xoá hết cảnh bản đồ thì landing null và chỉ còn chương Vào nhà', () => {
    const p = demo()
    const maps = p.scenes.filter((s) => s.kind === 'map').map((s) => ({ track: 'scenes' as const, id: s.id }))
    const q = removeItems(p, maps)
    expect(q.landing).toBeNull()
    const ch = chapters(q)
    expect(ch.sky).toBeNull()
    expect(ch.home).toEqual([0, projectDuration(q)])
    expect(moveLanding(q, 2)).toBe(q)
  })

  it('giữ kiểu chuyển cảnh khi sửa', () => {
    const p = { ...demo() }
    p.landing = { ...p.landing!, style: 'flip' }
    const q = trimItem(p, { track: 'scenes', id: p.scenes[0].id }, 'end', 2)
    expect(q.landing?.style).toBe('flip')
    expect(q.landing?.t).toBeCloseTo(7)
  })
})

describe('lớp chữ/âm thanh', () => {
  it('kẹp start âm và độ dài tối thiểu', () => {
    const p = demo()
    const tx = p.texts[0]
    const q = moveItem(p, { track: 'texts', id: tx.id }, -2)
    expect(q.texts[0].start).toBe(0)
    const r = trimItem(q, { track: 'texts', id: tx.id }, 'start', 999)
    expect(r.texts[0].duration).toBe(MIN_DUR)
  })
  it('xoá chọn nhiều', () => {
    const p = demo()
    const q = removeItems(p, p.texts.map((t) => ({ track: 'texts' as const, id: t.id })))
    expect(q.texts).toHaveLength(0)
    expect(sceneIds(q)).toEqual(sceneIds(p))
  })
})
