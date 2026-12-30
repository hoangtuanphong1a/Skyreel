import type { AudioItem } from '../../api/types'
import { audioPos, audioVolume } from './audioPlayer'
const a: AudioItem = { id: 'n', track: 'music', source: 'm', mediaId: 'm', srcDur: 4, in: 1, start: 2, duration: 10, label: '', volume: 0.8, fadeIn: 1, fadeOut: 2 }

it('nhạc lặp lại từ đầu tệp, giọng đọc hết tệp là im', () => {
  expect([audioPos(a, 1), audioPos(a, 2), audioPos(a, 6), audioPos(a, 12)]).toEqual([null, 1, 1, null])
  expect(audioPos({ ...a, track: 'voice' }, 6)).toBeNull()
  expect(audioPos({ ...a, mediaId: undefined }, 3)).toBeNull()
})
it('mờ vào, mờ ra', () => {
  expect([audioVolume(a, 2.5), audioVolume(a, 6), audioVolume(a, 11)].map((v) => +v.toFixed(2))).toEqual([0.4, 0.8, 0.4])
})
