import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { TextItem } from '../../api/types'
import { useT } from '../../i18n'
import { drawCard, prepareCard, type Drawn } from '../export/card'
import { cardMotion } from './playback'

/** Thẻ chữ hoặc nhãn dán trên khung xem, vẽ bằng đúng hàm của bản xuất. frame là cỡ khung dùng để vẽ (px). */
export function TextCard({ item, t, frame: [W, H], selected }: { item: TextItem; t: number; frame: [number, number]; selected?: boolean }) {
  const { tc } = useT()
  const host = useRef<HTMLDivElement>(null)
  const [d, setDrawn] = useState<Drawn | null>(null)
  const text = tc(item.text), sub = item.sub && tc(item.sub)
  // vẽ lại chỉ khi hình của thẻ đổi, không vẽ theo từng khung khi phát
  const { start: _s, duration: _d, anchor: _a, enter: _e, ...look } = item, key = JSON.stringify([look, text, sub, W, H])
  useEffect(() => {
    let on = true
    void prepareCard(item, text, sub).catch(() => undefined).then((img) => { if (on) setDrawn(drawCard(item, text, sub, W, H, img)); img?.close() })
    return () => { on = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (d) host.current?.replaceChildren(d.canvas) }, [d])
  // đang chọn để sửa thì hiện rõ, kể cả khi playhead đứng đúng lúc thẻ mới bắt đầu hiện
  const m = selected ? { opacity: 1, transform: undefined } : cardMotion(item.enter, t, item), u = (v: number) => `${(v / H) * 100}cqh`
  return (
    <div style={{ width: d ? u(d.w) : undefined, height: d ? u(d.h) : undefined, opacity: m.opacity, transform: m.transform }} className="relative">
      <span className="sr-only">{[sub, text].filter(Boolean).join(' ')}</span>
      <div ref={host} aria-hidden style={d ? { width: u(d.canvas.width), height: u(d.canvas.height) } : undefined}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [&>canvas]:h-full [&>canvas]:w-full" />
      {selected && <span aria-hidden style={{ transform: `rotate(${d?.angle ?? 0}deg)` }} className="pointer-events-none absolute inset-0 outline outline-1 outline-offset-4 outline-highlight" />}
    </div>
  )
}
