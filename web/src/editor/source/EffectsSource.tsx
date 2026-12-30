import { ArrowFatLeft, ArrowFatUp, CircleDashed, CircleHalf, MagnifyingGlassPlus, Moon, Prohibit, SquareHalf, Sun } from '@phosphor-icons/react'
import { useMediaFiles } from '../../api/media'
import type { LookId, TransKind } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { NumField } from '../inspector/fields'
import { smallBtn } from '../inspector/VisualProps'
import { isPlain, lookMatrix, LOOKS, PLAIN, svgMatrix, TRANS, TRANS_MAX, TRANS_MIN, transAt } from '../preview/visual'
import { useEditor } from '../store'
import { useAssetUrl } from '../timeline/Clip'
import { joinOf, setTrans, styleAll, styleScene, useTarget } from '../tools'

const ICON: Record<TransKind, typeof Sun> = { fade: CircleHalf, black: Moon, white: Sun, slide: ArrowFatLeft, up: ArrowFatUp, wipe: SquareHalf, zoom: MagnifyingGlassPlus, circle: CircleDashed }
const h3 = 'text-[11.5px] font-semibold text-fg'
const tile = (on: boolean) => cx('flex flex-col gap-1 rounded-ctl border p-1 text-center text-[11px]', on ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:border-line-strong hover:text-fg')

/** Bộ lọc màu xem ngay trên hình của cảnh đang chọn, và chuyển cảnh ở chỗ nối. */
export function EffectsSource() {
  const { t, num } = useT()
  const scene = useTarget()
  const project = useEditor((s) => s.project)!
  const thumbs = useMediaFiles((s) => (scene?.kind === 'video' ? s[scene.mediaId]?.thumbs : undefined))
  const photo = useAssetUrl(scene?.kind === 'photo' ? scene.assetId : '')
  const picture = scene?.kind === 'video' ? thumbs?.[Math.floor(((scene.in + (scene.duration * scene.speed) / 2) / scene.srcDur) * thumbs.length)] ?? thumbs?.[0] : photo
  const look = scene?.look ?? PLAIN, many = project.scenes.length > 1

  const at = joinOf(project, scene), into = at === null ? null : project.scenes[at], now = at === null ? null : transAt(project, at)
  const want = into && into.kind !== 'map' ? into.trans : undefined
  const trans = (kind: TransKind | null, duration = want?.duration ?? 0.6) => {
    if (at === null || !into) return
    const ed = useEditor.getState()
    ed.apply((p) => setTrans(p, at, kind ? { kind, duration } : undefined), 'Đổi chuyển cảnh')
    ed.setPlaying(false)
    // đứng giữa chỗ chuyển để thấy ngay kiểu vừa chọn
    const real = transAt(useEditor.getState().project!, at)
    ed.setPlayhead(into.start + (real ? real.duration / 2 : 0))
  }

  if (!scene) return <p className="p-4 text-center text-xs leading-relaxed text-fg-3">{t('fx.none')}</p>
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-2.5">
      <section className="flex flex-col gap-2">
        <h3 className={h3}>{t('fx.looks')}</h3>
        <svg aria-hidden width="0" height="0" className="absolute">
          {LOOKS.map((id) => <filter key={id} id={`thu-${id}`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={svgMatrix(lookMatrix({ ...PLAIN, preset: id }))} /></filter>)}
        </svg>
        <div role="radiogroup" aria-label={t('fx.looks')} className="grid grid-cols-3 gap-1.5">
          {LOOKS.map((id: LookId) => (
            <button key={id} type="button" role="radio" aria-checked={look.preset === id} onClick={() => styleScene(scene.id, { look: { ...look, preset: id } }, 'Đổi bộ lọc màu')} className={tile(look.preset === id)}>
              <span style={{ filter: id === 'none' ? undefined : `url(#thu-${id})`, ...(picture && { backgroundImage: `url("${picture}")` }) }}
                className="h-14 rounded-[4px] bg-[linear-gradient(135deg,#90e0ef,#0077b6_45%,#8a6f55)] bg-cover bg-center" />
              {t(`look.${id}`)}
            </button>
          ))}
        </div>
        {many && !isPlain(scene.look) && <button type="button" onClick={() => styleAll({ look: scene.look }, 'Áp màu cho mọi cảnh')} className={smallBtn}>{t('fx.lookAll')}</button>}
      </section>
      <section className="flex flex-col gap-2">
        <h3 className={h3}>{t('fx.trans')}</h3>
        {at === null || !into ? <p className="text-[11px] leading-snug text-fg-3">{t('fx.noJoin')}</p> : <>
          <p className="truncate text-[11px] text-fg-3">{t('fx.joinInto', { name: 'label' in into ? into.label : '' })}</p>
          <div role="radiogroup" aria-label={t('fx.trans')} className="grid grid-cols-3 gap-1.5">
            {[null, ...TRANS].map((k) => {
              const Icon = k ? ICON[k] : Prohibit, on = (want?.kind ?? null) === k
              return (
                <button key={k ?? 'none'} type="button" role="radio" aria-checked={on} onClick={() => trans(k)} className={tile(on)}>
                  <span className="grid h-10 place-items-center rounded-[4px] bg-surface-3 text-fg-2"><Icon size={18} /></span>
                  {t(`trans.${k ?? 'none'}`)}
                </button>
              )
            })}
          </div>
          {want && <>
            <NumField label={t('fx.length')} value={want.duration} min={TRANS_MIN} max={TRANS_MAX} step={0.1} unit="s" onCommit={(v) => trans(want.kind, v)} />
            {now && want.duration - now.duration > 0.05 && <p className="text-[11px] leading-snug text-fg-3">{t('fx.short', { n: num(now.duration, 1) })}</p>}
            {project.scenes.length > 2 && <button type="button" onClick={() => useEditor.getState().apply((p) => setTrans(p, 'all', want), 'Áp chuyển cảnh cho mọi chỗ nối')} className={smallBtn}>{t('fx.transAll')}</button>}
          </>}
        </>}
      </section>
    </div>
  )
}
