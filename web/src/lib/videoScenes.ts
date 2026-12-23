/**
 * Dòng thời gian cảnh của kiểu video "can-ho", tính y như engine/styles/can-ho/compose.html
 * để editor nhảy video tới đúng đầu cảnh. Đổi thời lượng ở compose thì đổi cả ở đây.
 */
export type SceneId = 'sat' | 'hero' | 'plan' | 'rooms' | 'price'

export interface SceneSpan { id: SceneId; start: number; end: number }

interface Spec {
  place?: { stills?: { levels?: unknown[]; dur?: number }; frames?: { count: number; fps: number } }
  hero?: { img?: string }
  plan?: { img?: string; floor?: string }
  rooms?: unknown[]
  price?: { value?: string }
}

const OVER = 0.25
const STOP = 1.5

export function sceneTimeline(raw: unknown): SceneSpan[] {
  const s = (raw ?? {}) as Spec
  const durs: [SceneId, number][] = []
  const still = s.place?.stills?.levels?.length ? s.place.stills : null
  const frames = still ? null : s.place?.frames
  if (still) durs.push(['sat', (still.dur || 6) + 0.3])
  else if (frames) durs.push(['sat', frames.count / frames.fps + 0.3])
  if (s.hero?.img) durs.push(['hero', 4.6])
  if (s.plan?.img || s.plan?.floor) durs.push(['plan', 3.8])
  const rooms = s.plan?.img && s.rooms?.length ? s.rooms.length : 0
  if (rooms) durs.push(['rooms', 0.3 + rooms * STOP + 0.3])
  if (s.price?.value) durs.push(['price', 4])

  let cur = 0
  return durs.map(([id, d]) => {
    const span = { id, start: +cur.toFixed(3), end: +(cur + d).toFixed(3) }
    cur += d - OVER
    return span
  })
}

/** Cảnh đang chiếu ở giây t (vùng chồng nhau tính cho cảnh sau). */
export function sceneAt(spans: SceneSpan[], t: number): SceneId | null {
  let hit: SceneId | null = null
  for (const s of spans) if (t >= s.start) hit = s.id
  return hit
}
