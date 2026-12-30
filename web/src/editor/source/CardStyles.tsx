import type { CardStyle } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { useEditor } from '../store'
import { addCard } from './actions'

const STYLES: CardStyle[] = ['tilt', 'box', 'strip', 'bare', 'pin']

/** Hình mẫu nhỏ của từng kiểu thẻ, vẽ bằng CSS giống thẻ trên khung xem. */
function Sample({ style, text }: { style: CardStyle; text: string }) {
  if (style === 'tilt') return <span className="-rotate-3 rounded-[4px] bg-accent px-2 py-1 text-[11px] font-bold text-accent-fg shadow">{text}</span>
  if (style === 'pin') return (
    <span className="flex items-center gap-1.5 rounded-full bg-white py-0.5 pl-0.5 pr-2 text-[11px] font-semibold text-[#03045e] shadow">
      <span className="size-4 rounded-full bg-accent" />{text}
    </span>
  )
  if (style === 'box') return <span className="rounded-[4px] bg-accent px-2 py-1 text-[11px] font-bold text-accent-fg shadow">{text}</span>
  if (style === 'strip') return <span className="rounded-[3px] bg-[rgb(5_7_11/0.72)] px-2 py-1 text-[11px] font-semibold text-white">{text}</span>
  return <span className="text-[13px] font-bold text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.7)]">{text}</span>
}

export function CardStyles() {
  const { t } = useT()
  const selection = useEditor((s) => s.selection)
  const texts = useEditor((s) => s.project?.texts ?? [])
  const picked = selection.filter((r) => r.track === 'texts').map((r) => r.id)
  const current = new Set(texts.filter((x) => picked.includes(x.id)).map((x) => x.style))

  const choose = (style: CardStyle) => {
    const ed = useEditor.getState()
    if (picked.length) {
      ed.apply((p) => ({ ...p, texts: p.texts.map((x) => (picked.includes(x.id) ? { ...x, style } : x)) }), 'Đổi kiểu thẻ')
      return
    }
    let id = ''
    ed.apply((p) => { const r = addCard(p, style, t('src.card.sample'), ed.playhead); id = r.id; return r.project }, 'Thêm thẻ')
    ed.select([{ track: 'texts', id }])
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-2.5">
      <p className="text-[11px] leading-snug text-fg-3">{t('src.cardsHint')}</p>
      {STYLES.map((s) => (
        <button key={s} type="button" aria-pressed={current.has(s)} onClick={() => choose(s)}
          className={cx('flex flex-col gap-2 rounded-card border p-2 text-left transition-colors', current.has(s) ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong')}>
          <span className="grid h-16 place-items-center rounded-[4px] bg-[linear-gradient(135deg,#0b3a52,#05070b)]">
            <Sample style={s} text={t('src.card.sample')} />
          </span>
          <span className="flex flex-col text-xs leading-tight">
            <b className="font-semibold text-fg">{t(`src.card.${s}`)}</b>
            <small className="text-[10.5px] text-fg-3">{t(`src.card.${s}Hint`)}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
