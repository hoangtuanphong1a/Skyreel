import type { AudioItem, Project, VideoScene } from '../api/types'
import { chapters, projectDuration, removeItems, setSpeed, splitAt, trimItem } from './timeline'

const clip = (id: string, p: Partial<VideoScene> = {}): VideoScene => ({ id, kind: 'video', mediaId: 'm1', start: 0, duration: 10, in: 0, srcDur: 10, speed: 1, volume: 1, fit: 'contain', label: id, ...p })
const project = (scenes: VideoScene[], audio: AudioItem[] = []): Project => ({
  id: 'p', schemaVersion: 1, name: 'P', address: '', center: [106.7, 10.77], aspect: '9:16', scenes, overlays: [], texts: [], audio, landing: null, status: 'draft', createdAt: 0, updatedAt: 0,
})
const v = (p: Project, i = 0) => p.scenes[i] as VideoScene
const S = (id: string) => ({ track: 'scenes' as const, id })

it('tách video: nửa sau tiếp đúng chỗ trong video gốc, kể cả khi đổi tốc độ', () => {
  const q = splitAt(project([clip('a', { in: 2, duration: 4, speed: 2 })]), S('a'), 1)
  expect(q.scenes.map((s) => [(s as VideoScene).in, s.start, s.duration])).toEqual([[2, 0, 1], [4, 1, 3]])
})

it('cắt đầu thì bỏ phần đầu của video gốc, kéo ngược lại thì lấy lại được', () => {
  const p = trimItem(project([clip('a')]), S('a'), 'start', 3)
  expect([v(p).in, v(p).duration, v(p).start]).toEqual([3, 7, 0])
  const back = trimItem(p, S('a'), 'start', -99)
  expect([v(back).in, v(back).duration]).toEqual([0, 10])
})

it('kéo cuối không vượt quá video gốc', () => {
  const p = trimItem(project([clip('a', { in: 4, duration: 2, speed: 2 })]), S('a'), 'end', 60)
  expect(v(p).duration).toBe(3)
})

it('đổi tốc độ giữ nguyên đoạn gốc, các cảnh sau dồn theo', () => {
  const p = setSpeed(project([clip('a', { in: 1, duration: 8 }), clip('b', { start: 8 })]), 'a', 2)
  expect([v(p).in, v(p).duration, v(p, 1).start]).toEqual([1, 4, 4])
})

it('video ngắn hơn 0,5 giây vẫn giữ đúng độ dài', () => {
  const p = setSpeed(project([clip('a', { srcDur: 0.4, duration: 0.4 })]), 'a', 1)
  expect(v(p).duration).toBe(0.4)
})

it('âm thanh tải lên: tách và cắt đầu giữ đúng chỗ trong bài', () => {
  const a: AudioItem = { id: 'n', track: 'voice', source: 'x', mediaId: 'm2', srcDur: 8, start: 1, duration: 8, label: 'x', volume: 1, fadeIn: 0, fadeOut: 0 }
  const ref = { track: 'audio' as const, id: 'n' }
  const q = splitAt(project([clip('a')], [a]), ref, 4)
  expect(q.audio.map((x) => [x.in ?? 0, x.start, x.duration])).toEqual([[0, 1, 3], [3, 4, 5]])
  const t = trimItem(project([clip('a')], [a]), ref, 'start', 3)
  expect([t.audio[0].in, t.audio[0].start, t.audio[0].duration]).toEqual([2, 3, 6])
  expect(trimItem(project([clip('a')], [a]), ref, 'end', 99).audio[0].duration).toBe(8)
})

it('xoá hết cảnh vẫn là dự án hợp lệ', () => {
  const p = removeItems(project([clip('a')]), [S('a')])
  expect([p.scenes.length, projectDuration(p)]).toEqual([0, 0])
  expect(chapters(project([clip('a')]))).toEqual({ sky: null, home: null })
})

it('dự án ghép video với ảnh không có chương bay hay vào nhà', () => {
  const photo = { ...clip('b'), kind: 'photo' } as never
  expect(chapters(project([clip('a'), photo]))).toEqual({ sky: null, home: null })
})
