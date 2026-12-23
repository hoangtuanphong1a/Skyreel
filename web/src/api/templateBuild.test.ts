import { TEMPLATE_DEFS } from './templates'
import { deriveLanding, instantiate } from './templateBuild'
import type { Scene } from './types'

it('cùng mẫu ở 2 tâm: toạ độ lệch đúng, cấu trúc giống nhau', () => {
  for (const def of TEMPLATE_DEFS) {
    const a = instantiate(def, [107, 10.8])
    const b = instantiate(def, [106, 21])
    expect(a.scenes.length).toBe(b.scenes.length)
    expect(a.overlays.length).toBe(b.overlays.length)
    a.scenes.forEach((s, i) => {
      const t = b.scenes[i]
      if (s.kind === 'map' && t.kind === 'map') {
        expect(t.keys[0].center[0] - s.keys[0].center[0]).toBeCloseTo(-1, 5)
        expect(t.keys[0].center[1] - s.keys[0].center[1]).toBeCloseTo(10.2, 5)
      }
    })
  }
})

it('cảnh xếp liền nhau từ 0', () => {
  const p = instantiate(TEMPLATE_DEFS[0], [107, 10.8])
  let t = 0
  for (const s of p.scenes) { expect(s.start).toBeCloseTo(t); t += s.duration }
  expect(p.landing?.t).toBe(8)
})

it('deriveLanding null khi chỉ có một loại cảnh', () => {
  const photos: Scene[] = [{ id: 'a', kind: 'photo', start: 0, duration: 2, assetId: '', motion: 'pan', speed: 1, label: '' }]
  expect(deriveLanding(photos)).toBeNull()
  expect(deriveLanding([])).toBeNull()
})
