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
