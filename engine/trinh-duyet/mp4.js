/** Đóng gói mp4 (một luồng H.264, một luồng AAC tuỳ chọn) từ các gói WebCodecs. moov đứng trước mdat để phát được ngay khi tải. */

const u8 = (...v) => new Uint8Array(v)
const u16 = (v) => u8(v >> 8 & 255, v & 255)
const u32 = (v) => u8(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255)
const str = (s) => new TextEncoder().encode(s)
const cat = (a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length } return o }
const box = (type, ...parts) => { const b = cat(parts); return cat([u32(b.length + 8), str(type), b]) }
const full = (type, ver, flags, ...parts) => box(type, u32(ver << 24 | flags), ...parts)
const list = (a) => cat(a.map(u32))
const MATRIX = list([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000])
const TS = 1000 // đơn vị thời gian chung của phim: mili giây

/** Gom các giá trị liền nhau giống nhau: [5,5,5,6] -> [[3,5],[1,6]] */
const runs = (a) => a.reduce((o, v) => { const l = o.at(-1); if (l && l[1] === v) l[0]++; else o.push([1, v]); return o }, [])

/** Độ dài mô tả trong esds luôn viết 4 byte. */
const desc = (tag, ...parts) => { const b = cat(parts), n = b.length; return cat([u8(tag, n >> 21 & 127 | 128, n >> 14 & 127 | 128, n >> 7 & 127 | 128, n & 127), b]) }

function entry(t) {
  if (t.kind === 'video') {
    return box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(t.width), u16(t.height), list([0x480000, 0x480000, 0]), u16(1), new Uint8Array(32), u16(24), u16(0xffff),
      box('avcC', t.description), box('colr', str('nclx'), u16(1), u16(1), u16(1), u8(0)))
  }
  const esds = full('esds', 0, 0, desc(3, u16(1), u8(0), desc(4, u8(0x40, 0x15, 0, 0, 0), u32(t.bitrate), u32(t.bitrate), desc(5, t.description)), desc(6, u8(2))))
  return box('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(t.channels), u16(16), u32(0), u32(t.timescale * 65536), esds)
}

function trak(t, id) {
  const dur = t.samples.reduce((n, s) => n + s.dur, 0), skip = t.skip || 0
  const ms = Math.round((t.play ?? dur - skip) / t.timescale * TS), v = t.kind === 'video'
  const keys = t.samples.flatMap((s, i) => (s.key ? [i + 1] : [])), stts = runs(t.samples.map((s) => s.dur))
  const per = t.chunks.map((c) => c.count), stsc = per.flatMap((n, i) => (i && per[i - 1] === n ? [] : [[i + 1, n, 1]]))
  const stbl = box('stbl', full('stsd', 0, 0, u32(1), entry(t)),
    full('stts', 0, 0, u32(stts.length), list(stts.flat())),
    ...(v ? [full('stss', 0, 0, u32(keys.length), list(keys))] : []),
    full('stsc', 0, 0, u32(stsc.length), list(stsc.flat())),
    full('stsz', 0, 0, u32(0), u32(t.samples.length), list(t.samples.map((s) => s.data.length))),
    full('stco', 0, 0, u32(t.chunks.length), list(t.chunks.map((c) => c.offset))))
  return { ms, bytes: box('trak',
    full('tkhd', 0, 3, list([0, 0, id, 0, ms, 0, 0]), u16(0), u16(0), u16(v ? 0 : 0x100), u16(0), MATRIX, u32((t.width || 0) * 65536), u32((t.height || 0) * 65536)),
    box('edts', full('elst', 0, 0, list([1, ms, skip, 0x10000]))),
    box('mdia', full('mdhd', 0, 0, list([0, 0, t.timescale, dur]), u16(0x55c4), u16(0)),
      full('hdlr', 0, 0, u32(0), str(v ? 'vide' : 'soun'), new Uint8Array(12), str('SkyReel\0')),
      box('minf', v ? full('vmhd', 0, 1, new Uint8Array(8)) : full('smhd', 0, 0, u32(0)),
        box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl))) }
}

/**
 * tracks: [{kind:'video', width, height, timescale, description, samples:[{data, dur, key}]},
 *          {kind:'audio', channels, bitrate, timescale, description, samples, skip: số mẫu đệm đầu cần bỏ, play: số mẫu được phát}]
 * Trả về mảng Uint8Array để đưa thẳng vào Blob.
 */
export function mp4(tracks) {
  // xếp xen kẽ hình và tiếng theo từng giây
  const order = []
  for (const t of tracks) {
    t.chunks = []; let at = 0, c = null
    for (const s of t.samples) {
      const sec = Math.floor(at / t.timescale)
      if (!c || c.sec !== sec) { c = { sec, count: 0, size: 0, data: [], offset: 0 }; t.chunks.push(c); order.push(c) }
      c.count++; c.size += s.data.length; c.data.push(s.data); at += s.dur
    }
  }
  order.sort((a, b) => a.sec - b.sec)
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'))
  const moov = () => {
    const tr = tracks.map((t, i) => trak(t, i + 1)), ms = Math.max(...tr.map((x) => x.ms))
    return box('moov', full('mvhd', 0, 0, list([0, 0, TS, ms, 0x10000]), u16(0x100), new Uint8Array(10), MATRIX, new Uint8Array(24), u32(tracks.length + 1)), ...tr.map((x) => x.bytes))
  }
  let at = ftyp.length + moov().length + 8 // kích thước moov không đổi khi điền offset thật
  const size = order.reduce((n, c) => n + c.size, 0)
  for (const c of order) { c.offset = at; at += c.size }
  return [ftyp, moov(), u32(size + 8), str('mdat'), ...order.flatMap((c) => c.data)]
}
