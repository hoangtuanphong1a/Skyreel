import type { AudioItem, MapScene, PhotoScene, Project, TextItem, VideoScene } from '../../api/types'
import { buildEdit, exportIssues, type Lanes } from './build'

const video = (id: string, p: Partial<VideoScene> = {}): VideoScene => ({ id, kind: 'video', mediaId: 'm1', start: 0, duration: 2, in: 0, srcDur: 10, speed: 1, volume: 1, fit: 'contain', label: id, ...p })
const photo = (p: Partial<PhotoScene> = {}): PhotoScene => ({ id: 'p1', kind: 'photo', assetId: 'a1', start: 0, duration: 2.5, motion: 'pan', speed: 2, label: 'Ảnh', ...p })
const map: MapScene = { id: 'b', kind: 'map', start: 0, duration: 3, keys: [], easing: 'linear', label: 'Bay' }
const text = (p: Partial<TextItem> = {}): TextItem => ({ id: 't1', kind: 'stat', text: 'Giá', start: 0.5, duration: 1, anchor: { type: 'screen', x: 0.5, y: 0.5 }, color: '#00b4d8', style: 'tilt', enter: 'pop', ...p })
const music = (p: Partial<AudioItem> = {}): AudioItem => ({ id: 'n1', track: 'music', source: 'm3', mediaId: 'm3', label: 'Nhạc', start: 0, duration: 2, volume: 0.6, fadeIn: 0.5, fadeOut: 1, ...p })
const project = (p: Partial<Project>): Project => ({
  id: 'p', schemaVersion: 1, name: 'P', address: '', center: [106.7, 10.77], aspect: '4:5', scenes: [video('a')], overlays: [], texts: [], audio: [], landing: null, status: 'draft', createdAt: 0, updatedAt: 0, ...p,
})
const on: Lanes = { t1: { hidden: false }, a1: { muted: false }, a2: { muted: false } }
const jobs = { m2: { job: 'j9' } }

it('một video dùng nhiều đoạn chỉ gửi một tệp, video SkyReel không phải gửi lại', () => {
  const { edit, files } = buildEdit(project({ scenes: [video('a'), video('b', { mediaId: 'm2', start: 2 }), video('c', { start: 4, in: 5 })] }), jobs, on, '1080p')
  expect(files).toEqual([{ media: 'm1' }])
  expect(edit.clips.map((c) => [c.src, c.in, c.out])).toEqual([[{ file: 0 }, 0, 2], [{ job: 'j9' }, 0, 2], [{ file: 0 }, 5, 7]])
  expect([edit.size, edit.res]).toEqual(['4:5', '1080p'])
})

it('mốc cắt lẻ khung không làm chữ lệch dần: tổng số khung đúng bằng độ dài dự án', () => {
  const d = 1.017, n = 30
  const { edit } = buildEdit(project({ scenes: Array.from({ length: n }, (_, i) => video('v' + i, { start: i * d, duration: d, in: i * d, srcDur: 60 })) }), {}, on, '720p')
  const frames = edit.clips.map((c) => Math.round((c.out - c.in) * 30))
  expect(frames.reduce((a, b) => a + b, 0)).toBe(Math.round(n * d * 30))
  // các đoạn liền nhau vẫn liền nhau để tiếng không bị vuốt
  edit.clips.slice(1).forEach((c, i) => expect(c.in).toBeCloseTo(edit.clips[i].out, 5))
})

it('ảnh kèm chuyển động, chữ và nhạc theo đúng giờ; bỏ nhạc mẫu chưa có tệp', () => {
  const { edit, files, samples } = buildEdit(project({ scenes: [photo()], texts: [text(), text({ id: 't2', start: 2, duration: 9 }), text({ id: 't3', start: 5 })], audio: [music(), music({ id: 'g', track: 'voice', mediaId: undefined, source: 'giong-nu-bac' })] }), {}, on, '1080p')
  expect(edit.clips[0]).toMatchObject({ in: 0, out: 2.5, fit: 'cover', motion: { kind: 'pan', amount: 0.36 } })
  expect(files).toEqual([{ photo: 'a1' }, { text: 't1' }, { text: 't2' }, { media: 'm3' }])
  expect(edit.texts).toEqual([{ file: 1, start: 0.5, end: 1.5 }, { file: 2, start: 2, end: 2.5 }])
  expect(edit.audio).toEqual([{ file: 3, start: 0, duration: 2, in: 0, volume: 0.6, fadeIn: 0.5, fadeOut: 1, loop: true }])
  expect(samples).toBe(1)
})

it('ẩn track chữ, tắt tiếng track nhạc thì bản xuất cũng không có', () => {
  const { edit } = buildEdit(project({ texts: [text()], audio: [music()] }), {}, { ...on, t1: { hidden: true }, a2: { muted: true } }, '1080p')
  expect([edit.texts, edit.audio]).toEqual([[], []])
})

it('nói rõ vì sao chưa xuất được', () => {
  const keys = (p: Partial<Project>, bad: string[] = []) => exportIssues(project(p), new Set(bad)).map((i) => i.key)
  expect(keys({})).toEqual([])
  expect(keys({ scenes: [] })).toEqual(['empty'])
  expect(keys({ scenes: [map, video('a')] })).toEqual(['map'])
  expect(keys({ scenes: [photo({ assetId: '' })] })).toEqual(['slot'])
  expect(keys({}, ['m1'])).toEqual(['media'])
  expect(keys({ audio: [music()] }, ['m3'])).toEqual(['media'])
  expect(keys({ scenes: Array.from({ length: 41 }, (_, i) => video('v' + i)) })).toEqual(['clips'])
  expect(keys({ texts: Array.from({ length: 21 }, (_, i) => text({ id: 't' + i })) })).toEqual(['texts'])
  expect(keys({ scenes: [video('a', { duration: 601 })] })).toEqual(['long'])
})

it('màu, khung hình, nền, chuyển cảnh, phát ngược và hạ nhạc đi theo bản xuất', () => {
  const { edit } = buildEdit(project({
    scenes: [
      video('a', { reverse: true, look: { preset: 'mono', strength: 1, bright: 0, contrast: 0, sat: 0, warm: 0 } }),
      video('b', { start: 2, backdrop: 'blur', place: { zoom: 1.5, x: 0.1, y: 0, rotate: 90 }, trans: { kind: 'fade', duration: 0.6 } }),
    ],
    audio: [music({ duration: 4 }), music({ id: 'v', track: 'voice', mediaId: 'm4', start: 1, duration: 1 })], duck: true,
  }), { m1: { width: 1920, height: 1080 } }, on, '1080p')
  expect(edit.clips[0]).toMatchObject({ reverse: true })
  expect(edit.clips[0].color).toHaveLength(12)
  expect(edit.clips[0].trans).toBeUndefined()
  expect(edit.clips[1]).toMatchObject({ backdrop: 'blur', box: { x: 0.1, rotate: 90 }, trans: { kind: 'fade', duration: 0.6 } })
  expect(edit.audio[0].dips).toEqual([[1, 2]])
  expect(edit.audio[1].dips).toBeUndefined()
})
