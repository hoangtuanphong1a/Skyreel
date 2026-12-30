// node --test engine/trinh-duyet/mp4.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
const { mp4 } = await import('data:text/javascript;base64,' + readFileSync(new URL('./mp4.js', import.meta.url)).toString('base64'))

const sample = (tag, i, dur, key) => ({ data: new Uint8Array(3 + (i % 4)).fill(tag + (i % 50)), dur, key })
const video = () => ({ kind: 'video', width: 1080, height: 1920, timescale: 30, description: new Uint8Array([1, 2, 3]), samples: Array.from({ length: 75 }, (_, i) => sample(1, i, 1, i % 60 === 0)) })
const audio = () => ({ kind: 'audio', channels: 1, bitrate: 192000, timescale: 48000, description: new Uint8Array([17, 136]), samples: Array.from({ length: 118 }, (_, i) => sample(100, i, 1024)), play: 120000 })

/** đọc các hộp cùng tên ở mọi tầng */
function find(b, name, from = 0, to = b.length, out = []) {
  for (let p = from; p + 8 <= to;) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8); if (n < 8) break; if (t === name) out.push(b.subarray(p + 8, p + n)); if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(t)) find(b, name, p + 8, p + n, out); p += n }
  return out
}

test('bảng chỉ mục trỏ đúng dữ liệu từng khung hình và gói tiếng', () => {
  const tracks = [video(), audio()], b = Buffer.concat(mp4(tracks))
  const co = find(b, 'stco'), sz = find(b, 'stsz'), sc = find(b, 'stsc')
  tracks.forEach((t, k) => {
    const chunks = co[k].readUInt32BE(4), rows = sc[k].readUInt32BE(4); let i = 0
    for (let c = 1; c <= chunks; c++) {
      let per = 0; for (let r = 0; r < rows; r++) if (sc[k].readUInt32BE(8 + r * 12) <= c) per = sc[k].readUInt32BE(12 + r * 12)
      let at = co[k].readUInt32BE(4 + c * 4)
      for (let q = 0; q < per; q++, i++) { const n = sz[k].readUInt32BE(12 + i * 4); assert.deepEqual([...b.subarray(at, at + n)], [...t.samples[i].data]); at += n }
    }
    assert.equal(i, t.samples.length)
  })
})

test('moov đứng trước mdat, thời lượng và khung khoá đúng', () => {
  const b = Buffer.concat(mp4([video(), audio()]))
  assert.ok(b.indexOf('moov') < b.indexOf('mdat'))
  assert.equal(find(b, 'mvhd')[0].readUInt32BE(16), 2500)
  assert.deepEqual([4, 8, 12].map((o) => find(b, 'stss')[0].readUInt32BE(o)), [2, 1, 61])
})
