import { AirplaneLanding, Eye, EyeSlash, GlobeHemisphereEast, HouseLine, LockSimple, LockSimpleOpen, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import type { AudioItem, Project } from '../../api/types'
import { useT, type Key } from '../../i18n'
import { cx } from '../../lib/format'
import { useEditor } from '../store'
import { chapters, findItem, MIN_DUR, moveItem, moveLanding, projectDuration, trimItem, type ItemRef, type Track } from '../timeline'
import { openSource } from '../layout'
import { canJoin, transAt } from '../preview/visual'
import { useUi, type LaneId } from '../uiStore'
import { Clip, type ClipItem, type DragMode } from './Clip'
import { packRows, rulerStep, snap, snapRange, timeToX, xToTime } from './geometry'
import { Toolbar } from './Toolbar'
import { ASSET_DRAG_TYPE, placePhoto } from '../source/PhotoSource'
import { MEDIA_DRAG_TYPE, placeVideo } from '../source/VideoSource'

const HEAD_W = 172
const PAD = 10
const CHAPTER_H = 28
const RULER_H = 22
const SNAP_PX = 8

interface LaneDef { id: LaneId; track: Track; name: Key; audio?: boolean; pick?(i: ClipItem): boolean }
const LANES: LaneDef[] = [
  { id: 't1', track: 'texts', name: 'editor.lane.t1' },
  { id: 'v2', track: 'overlays', name: 'editor.lane.v2' },
  { id: 'v1', track: 'scenes', name: 'editor.lane.v1' },
  { id: 'a1', track: 'audio', name: 'editor.lane.a1', audio: true, pick: (i) => (i as AudioItem).track === 'voice' },
  { id: 'a2', track: 'audio', name: 'editor.lane.a2', audio: true, pick: (i) => (i as AudioItem).track === 'music' },
]

interface Row { def: LaneDef; items: ClipItem[]; row: Record<string, number>; rows: number; h: number }

function buildRows(p: Project): Row[] {
  // dự án chỉ có video, ảnh thì không cần track lớp bản đồ
  const lanes = LANES.filter((l) => l.id !== 'v2' || p.overlays.length || p.scenes.some((s) => s.kind === 'map'))
  return lanes.map((def) => {
    const items = (p[def.track] as ClipItem[]).filter((i) => !def.pick || def.pick(i))
    if (def.track === 'scenes') return { def, items, row: {}, rows: 1, h: 60 }
    const { row, rows } = packRows(items)
    return { def, items, row, rows, h: rows === 1 ? 30 : rows * 18 + 6 }
  })
}

/** Khoảng log độ cao của mọi cảnh bản đồ, để đường độ cao các clip cùng một thang. */
function altRange(p: Project): [number, number] {
  const alts = p.scenes.flatMap((s) => (s.kind === 'map' ? s.keys.map((k) => Math.max(1, k.altitude)) : []))
  if (!alts.length) return [0, 1]
  return [Math.log(Math.min(...alts)), Math.log(Math.max(...alts))]
}

interface Drag { ref: ItemRef; mode: DragMode; x0: number; start: number; dur: number; moved: boolean }
interface View { id: string; start: number; dur: number }

/** Kéo theo con trỏ trên cả cửa sổ cho tới khi nhả. */
function track(e: RPointerEvent, move: (dx: number, ev: PointerEvent) => void, up: (dx: number) => void) {
  const x0 = e.clientX
  const onMove = (ev: PointerEvent) => move(ev.clientX - x0, ev)
  const onUp = (ev: PointerEvent) => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    up(ev.clientX - x0)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

function LaneHead({ def, h, active }: { def: LaneDef; h: number; active: boolean }) {
  const { t } = useT()
  const st = useUi((s) => s.lanes[def.id])
  const setLane = useUi((s) => s.setLane)
  const hasMap = useEditor((s) => !!s.project?.scenes.some((x) => x.kind === 'map'))
  const name = t(def.name)
  const btn = 'grid h-6 w-6 place-items-center rounded-[4px] text-fg-3 hover:bg-surface-3 hover:text-fg'
  return (
    <div style={{ height: h }} className="sticky left-0 z-[27] flex w-[172px] shrink-0 items-center gap-1 border-b border-r border-line bg-surface pl-2.5 pr-1">
      <span className={cx('grid h-[18px] w-[22px] shrink-0 place-items-center rounded-[4px] font-mono text-[10px]', active ? 'bg-accent font-semibold text-accent-fg' : 'bg-surface-3 text-fg-2')}>
        {def.id.toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col text-[11.5px] leading-tight text-fg">
        <span className="truncate">{name}</span>
        {def.id === 'v1' && hasMap && <small className="truncate text-[10px] text-fg-3">{t('editor.lane.v1Hint')}</small>}
      </span>
      {def.audio
        ? <button type="button" aria-label={t(st.muted ? 'editor.lane.unmute' : 'editor.lane.mute', { name })} aria-pressed={st.muted} className={cx(btn, st.muted && 'text-accent')} onClick={() => setLane(def.id, { muted: !st.muted })}>
            {st.muted ? <SpeakerSlash size={13} /> : <SpeakerHigh size={13} />}
          </button>
        : <button type="button" aria-label={t(st.hidden ? 'editor.lane.show' : 'editor.lane.hide', { name })} aria-pressed={st.hidden} className={cx(btn, st.hidden && 'text-accent')} onClick={() => setLane(def.id, { hidden: !st.hidden })}>
            {st.hidden ? <EyeSlash size={13} /> : <Eye size={13} />}
          </button>}
      <button type="button" aria-label={t(st.locked ? 'editor.lane.unlock' : 'editor.lane.lock', { name })} aria-pressed={st.locked} className={cx(btn, st.locked && 'text-accent')} onClick={() => setLane(def.id, { locked: !st.locked })}>
        {st.locked ? <LockSimple size={13} /> : <LockSimpleOpen size={13} />}
      </button>
    </div>
  )
}

function StickyHead({ h, children }: { h: number; children?: ReactNode }) {
  return <div style={{ height: h }} className="sticky left-0 z-20 flex w-[172px] shrink-0 items-center border-b border-r border-line bg-surface px-2.5 text-[11px] text-fg-3">{children}</div>
}

export function Timeline() {
  const { t, tc, num } = useT()
  const project = useEditor((s) => s.project)!
  const zoom = useEditor((s) => s.zoom)
  const [dropOver, setDropOver] = useState(false)
  const playhead = useEditor((s) => s.playhead)
  const selection = useEditor((s) => s.selection)
  const landingSelected = useEditor((s) => s.landingSelected)
  const snapping = useEditor((s) => s.snapping)
  const lanes = useUi((s) => s.lanes)
  const scroller = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View | null>(null)
  const [landingView, setLandingView] = useState<number | null>(null)

  const dur = projectDuration(project)
  const rows = useMemo(() => buildRows(project), [project])
  const range = useMemo(() => altRange(project), [project])
  const ch = chapters(project)
  const CH_H = ch.sky || ch.home ? CHAPTER_H : 0
  const x = (time: number) => HEAD_W + PAD + timeToX(time, zoom)
  const width = HEAD_W + PAD + timeToX(dur, zoom) + 240

  // Ctrl + lăn chuột: thu phóng (cần listener không passive để chặn zoom trang).
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const ed = useEditor.getState()
      ed.setZoom(ed.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // Đang phát: playhead chạy ra ngoài vùng nhìn thì cuộn theo.
  const playing = useEditor((s) => s.playing)
  useEffect(() => {
    const el = scroller.current
    if (!el || !playing) return
    const px = HEAD_W + PAD + timeToX(playhead, zoom)
    if (px > el.scrollLeft + el.clientWidth - 40 || px < el.scrollLeft + HEAD_W) el.scrollLeft = Math.max(0, px - HEAD_W - 40)
  }, [playhead, playing, zoom])

  const candidates = (exceptId: string) => {
    const c = [0, useEditor.getState().playhead]
    if (project.landing) c.push(project.landing.t)
    for (const r of rows) for (const i of r.items) if (i.id !== exceptId) c.push(i.start, i.start + i.duration)
    return c
  }

  const onClipDown = (e: RPointerEvent, def: LaneDef, item: ClipItem, mode: DragMode) => {
    if (e.button !== 0) return
    e.preventDefault()
    const ed = useEditor.getState()
    const ref: ItemRef = { track: def.track, id: item.id }
    if (e.shiftKey) { ed.select([ref], true); return }
    if (!ed.selection.some((r) => r.id === item.id)) ed.select([ref])
    if (lanes[def.id].locked) return
    ed.setPlaying(false)
    const d: Drag = { ref, mode, x0: e.clientX, start: item.start, dur: item.duration, moved: false }
    const cands = snapping ? candidates(item.id) : []
    const end = d.start + d.dur
    // hiện đúng giới hạn thật khi kéo: hết video gốc thì mép clip dừng lại
    const limit = (at: number): View => {
      const got = findItem(trimItem(project, ref, mode as 'start' | 'end', at), ref)!.duration
      return { id: item.id, start: mode === 'start' ? end - got : d.start, dur: got }
    }
    const compute = (dx: number): View => {
      const dt = xToTime(dx, zoom)
      if (mode === 'move') {
        const s = Math.max(0, d.start + dt)
        return { id: item.id, start: snapping ? Math.max(0, snapRange(s, d.dur, cands, SNAP_PX, zoom)) : s, dur: d.dur }
      }
      if (mode === 'start') {
        let s = Math.min(Math.max(0, d.start + dt), end - MIN_DUR)
        if (snapping) s = Math.min(snap(s, cands, SNAP_PX, zoom), end - MIN_DUR)
        return limit(s)
      }
      let en = Math.max(d.start + MIN_DUR, end + dt)
      if (snapping) en = Math.max(d.start + MIN_DUR, snap(en, cands, SNAP_PX, zoom))
      return limit(en)
    }
    track(e, (dx) => {
      if (!d.moved && Math.abs(dx) < 3) return
      d.moved = true
      setView(compute(dx))
    }, (dx) => {
      setView(null)
      if (!d.moved) return
      const v = compute(dx)
      const st = useEditor.getState()
      if (mode === 'move') st.apply((p) => moveItem(p, ref, v.start), 'Dời clip')
      else st.apply((p) => trimItem(p, ref, mode, mode === 'start' ? v.start : v.start + v.dur), 'Đổi độ dài clip')
    })
  }

  const seekFrom = (e: RPointerEvent) => {
    if (e.button !== 0) return
    const ed = useEditor.getState()
    ed.setPlaying(false)
    const box = scroller.current!.getBoundingClientRect()
    const at = (clientX: number) => xToTime(clientX - box.left + scroller.current!.scrollLeft - HEAD_W - PAD, zoom)
    ed.setPlayhead(at(e.clientX))
    track(e, (_dx, ev) => useEditor.getState().setPlayhead(at(ev.clientX)), () => {})
  }

  const onLandingDown = (e: RPointerEvent) => {
    if (e.button !== 0 || !project.landing) return
    e.preventDefault()
    e.stopPropagation()
    const ed = useEditor.getState()
    ed.selectLanding()
    const t0 = project.landing.t
    let moved = false
    const cands = snapping ? candidates('').filter((c) => Math.abs(c - t0) > 1e-6) : []
    const compute = (dx: number) => {
      const tt = Math.min(Math.max(0, t0 + xToTime(dx, zoom)), dur)
      return snapping ? snap(tt, cands, SNAP_PX, zoom) : tt
    }
    track(e, (dx) => {
      if (!moved && Math.abs(dx) < 3) return
      moved = true
      setLandingView(compute(dx))
    }, (dx) => {
      setLandingView(null)
      if (moved) useEditor.getState().apply((p) => moveLanding(p, compute(dx)), 'Đổi điểm hạ cánh')
    })
  }

  const step = rulerStep(zoom)
  const ticks: number[] = []
  for (let s = 0; s <= dur + step * 2 && ticks.length < 400; s += step) ticks.push(Math.round(s * 1000) / 1000)
  const skyShots = project.scenes.filter((s) => s.kind === 'map').length
  const homeShots = project.scenes.filter((s) => s.kind === 'photo').length
  const landingT = landingView ?? project.landing?.t ?? null
  const secs1 = (v: number) => `${num(v, 1)}s`

  return (
    <section aria-label={t('editor.panel.timeline')} className="flex h-full min-h-0 flex-col overflow-hidden rounded-card border border-line bg-surface">
      <Toolbar />
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto overscroll-contain">
        <div style={{ width, minWidth: '100%' }} className="relative">
          {/* Hàng chương + thước dính trên cùng */}
          <div className="sticky top-0 z-30 bg-surface">
            {CH_H > 0 && <div className="flex">
              <StickyHead h={CH_H}>{t('editor.lane.chapters')}</StickyHead>
              <div className="relative flex-1 border-b border-line" style={{ height: CH_H }}>
                {ch.sky && (
                  <div style={{ left: x(ch.sky[0]) - HEAD_W, width: timeToX(ch.sky[1] - ch.sky[0], zoom) }}
                    className="absolute inset-y-1 flex items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-[5px] bg-gradient-to-r from-[var(--chapter-sky)] to-[rgb(3_4_94/0.45)] px-2.5 text-[11px] font-semibold text-highlight">
                    <GlobeHemisphereEast size={13} />{t('editor.sky')}
                    <small className="font-normal text-[rgb(202_240_248/0.65)]">{t('editor.chapter.skySub', { n: skyShots })}</small>
                  </div>
                )}
                {ch.home && (
                  <div style={{ left: x(ch.home[0]) - HEAD_W, width: timeToX(ch.home[1] - ch.home[0], zoom) }}
                    className={cx('absolute inset-y-1 flex items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-[5px] bg-gradient-to-r from-[var(--chapter-home)] to-[rgb(58_53_48/0.4)] pr-2.5 text-[11px] font-semibold text-fg', project.landing ? 'pl-24' : 'pl-2.5')}>
                    <HouseLine size={13} />{t('editor.home')}
                    <small className="font-normal text-fg-2">{t('editor.chapter.homeSub', { n: homeShots })}</small>
                  </div>
                )}
                {landingT !== null && (
                  <>
                    <span style={{ left: x(landingT) - HEAD_W }} className="pointer-events-none absolute inset-y-0 border-l-[1.5px] border-dashed border-accent" />
                    <button
                      type="button"
                      title={t('editor.landingDrag')}
                      aria-pressed={landingSelected}
                      onPointerDown={onLandingDown}
                      style={{ left: x(landingT) - HEAD_W }}
                      className={cx(
                        'absolute top-1 z-10 flex -translate-x-1/2 cursor-ew-resize items-center gap-1 whitespace-nowrap rounded-full bg-accent py-0.5 pl-1.5 pr-2 text-[10.5px] font-semibold text-accent-fg shadow-[var(--shadow)]',
                        landingSelected && 'outline outline-2 outline-offset-1 outline-highlight',
                      )}
                    >
                      <AirplaneLanding size={13} weight="bold" />{t('editor.landing', { t: secs1(landingT) })}
                    </button>
                  </>
                )}
              </div>
            </div>}
            <div className="flex">
              <StickyHead h={RULER_H} />
              <div
                role="slider"
                aria-label={t('editor.ruler')}
                aria-valuemin={0}
                aria-valuemax={dur}
                aria-valuenow={Math.round(playhead * 10) / 10}
                tabIndex={-1}
                onPointerDown={seekFrom}
                style={{ height: RULER_H }}
                className="relative flex-1 cursor-pointer border-b border-line font-mono text-[10px] text-fg-3"
              >
                {ticks.map((s) => (
                  <span key={s} style={{ left: x(s) - HEAD_W }} className="absolute bottom-0 top-0">
                    <span className="absolute bottom-0 h-1.5 w-px bg-line-strong" />
                    <span className="absolute top-0.5 -translate-x-1/2">{s}s</span>
                  </span>
                ))}
                <span style={{ left: x(playhead) - HEAD_W }} className="pointer-events-none absolute bottom-0 top-0 w-[1.5px] -translate-x-[0.25px] bg-highlight">
                  <span className="absolute -left-[6px] top-0 h-[13px] w-[13px] bg-highlight [clip-path:polygon(0_0,100%_0,100%_60%,50%_100%,0_60%)]" />
                </span>
              </div>
            </div>
          </div>

          {rows.map((r) => {
            const st = lanes[r.def.id]
            const active = selection.some((s) => s.track === r.def.track && r.items.some((i) => i.id === s.id))
            return (
              <div key={r.def.id} className="flex">
                <LaneHead def={r.def} h={r.h} active={active} />
                <div
                  data-lane={r.def.id}
                  style={{ height: r.h }}
                  className={cx('relative flex-1 border-b border-line', dropOver && r.def.id === 'v1' && 'bg-accent-soft outline-dashed outline-1 -outline-offset-2 outline-accent')}
                  onPointerDown={(e) => { if (e.target === e.currentTarget) useEditor.getState().clearSelection() }}
                  {...(r.def.id === 'v1' && !st.locked ? {
                    onDragOver: (e: React.DragEvent) => { if (![ASSET_DRAG_TYPE, MEDIA_DRAG_TYPE].some((x) => e.dataTransfer.types.includes(x))) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setDropOver(true) },
                    onDragLeave: () => setDropOver(false),
                    onDrop: (e: React.DragEvent<HTMLDivElement>) => {
                      setDropOver(false)
                      const raw = e.dataTransfer.getData(ASSET_DRAG_TYPE), media = e.dataTransfer.getData(MEDIA_DRAG_TYPE)
                      if (!raw && !media) return
                      e.preventDefault()
                      const at = Math.max(0, xToTime(e.clientX - e.currentTarget.getBoundingClientRect().left - PAD, zoom))
                      if (media) { placeVideo(media, at); return }
                      const { id, label } = JSON.parse(raw) as { id: string; label: string }
                      placePhoto(id, label, at)
                    },
                  } : {})}
                >
                  {r.items.map((item) => {
                    const v = view?.id === item.id ? view : null
                    const start = v ? v.start : item.start
                    const d = v ? v.dur : item.duration
                    const rowH = r.def.track === 'scenes' ? r.h - 6 : (r.h - 6) / r.rows
                    const top = 3 + (r.row[item.id] ?? 0) * rowH
                    const name = 'label' in item ? item.label : 'name' in item ? item.name : 'text' in item ? item.text : ''
                    return (
                      <Clip
                        key={item.id}
                        item={item}
                        left={x(start) - HEAD_W}
                        width={timeToX(d, zoom)}
                        top={top}
                        height={rowH - (r.def.track === 'scenes' ? 0 : 2)}
                        selected={selection.some((s) => s.id === item.id && s.track === r.def.track)}
                        locked={st.locked}
                        hidden={st.hidden || st.muted}
                        altRange={range}
                        label={t('editor.clip', { name, start: secs1(start), end: secs1(start + d) })}
                        onPointerDown={(e, mode) => onClipDown(e, r.def, item, mode)}
                      />
                    )
                  })}
                  {/* nút chuyển cảnh ở từng chỗ nối; đang kéo clip thì ẩn vì vị trí chưa chốt */}
                  {r.def.id === 'v1' && !view && !st.locked && project.scenes.map((s, i) => canJoin(project, i) && (
                    <button key={s.id} type="button" aria-label={t('editor.join', { name: tc(s.label) })} title={t('editor.join', { name: tc(s.label) })} aria-pressed={!!transAt(project, i)}
                      onClick={() => { useEditor.getState().select([{ track: 'scenes', id: s.id }]); openSource({ sourceTab: 'effects' }) }}
                      style={{ left: x(s.start) - HEAD_W }}
                      className="group absolute top-1/2 z-[4] grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center">
                      <span className={cx('size-3 rotate-45 rounded-[2px] border shadow transition-colors', transAt(project, i) ? 'border-highlight bg-accent' : 'border-line-strong bg-surface group-hover:bg-accent')} />
                    </button>
                  ))}
                </div>
              </div>
            )
          })}

          {/* Vạch Hạ cánh và playhead xuyên các track (phần đầu nằm trong hàng chương/thước) */}
          {landingT !== null && (
            <div style={{ left: x(landingT), top: CH_H + RULER_H }} className="pointer-events-none absolute bottom-0 z-[25] border-l-[1.5px] border-dashed border-accent" />
          )}
          <div style={{ left: x(playhead), top: CH_H + RULER_H }} data-testid="playhead" className="pointer-events-none absolute bottom-0 z-[26] w-[1.5px] bg-highlight" />
        </div>
      </div>
    </section>
  )
}
