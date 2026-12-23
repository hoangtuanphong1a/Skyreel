/** px mỗi giây = zoom */
export const timeToX = (t: number, zoom: number) => t * zoom
export const xToTime = (x: number, zoom: number) => x / zoom

/** Hít vào mốc gần nhất nếu cách dưới ngưỡng (px). */
export function snap(t: number, candidates: number[], thresholdPx: number, zoom: number): number {
  let best = t
  let bestPx = thresholdPx
  for (const c of candidates) {
    const d = Math.abs(c - t) * zoom
    if (d <= bestPx) { best = c; bestPx = d }
  }
  return best
}

/** Bước vạch thước theo mức zoom. */
export function rulerStep(zoom: number): number {
  const steps = [0.5, 1, 2, 5, 10, 15, 30, 60]
  return steps.find((s) => s * zoom >= 64) ?? 60
}

/** Hít cả mép đầu lẫn mép cuối của một đoạn; chọn mép gần mốc hơn. Trả về start mới. */
export function snapRange(start: number, dur: number, candidates: number[], thresholdPx: number, zoom: number): number {
  const a = snap(start, candidates, thresholdPx, zoom)
  const endSnap = snap(start + dur, candidates, thresholdPx, zoom)
  const hitA = a !== start
  const hitB = endSnap !== start + dur
  if (!hitA && !hitB) return start
  if (!hitB) return a
  const b = endSnap - dur
  if (!hitA) return b
  return Math.abs(a - start) <= Math.abs(b - start) ? a : b
}

/** Xếp các đoạn chồng nhau vào hàng con (tham lam). Trả về chỉ số hàng theo id và số hàng. */
export function packRows(items: { id: string; start: number; duration: number }[]): { row: Record<string, number>; rows: number } {
  const ends: number[] = []
  const row: Record<string, number> = {}
  for (const it of [...items].sort((x, y) => x.start - y.start)) {
    let r = ends.findIndex((e) => e <= it.start + 1e-6)
    if (r < 0) { r = ends.length; ends.push(0) }
    ends[r] = it.start + it.duration
    row[it.id] = r
  }
  return { row, rows: Math.max(1, ends.length) }
}
