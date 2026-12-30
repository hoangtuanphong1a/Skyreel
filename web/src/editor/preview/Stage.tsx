import { CircleNotch, FilmStrip, ImageSquare, NavigationArrow, WarningCircle } from '@phosphor-icons/react'
import type { Map as MlMap } from 'maplibre-gl'
import { PlotDraw } from './PlotDraw'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useMediaFiles } from '../../api/media'
import type { CameraKey, PhotoScene, Project, TextItem } from '../../api/types'
import { useT } from '../../i18n'
import { ESRI_ATTRIBUTION, esriSnapshot } from '../../lib/esri'
import { cx } from '../../lib/format'
import { Button } from '../../ui/Button'
import { inkFor } from '../export/card'
import { useEditor } from '../store'
import { useAssetUrl } from '../timeline/Clip'
import { useUi } from '../uiStore'
import { MapStage } from './MapStage'
import { cameraNow, cardMotion, frameAt, landingVisual, photoTransform } from './playback'
import { VideoPlayer } from './videoPlayer'

function PhotoStage({ scene, localT }: { scene: PhotoScene; localT: number }) {
  const { t } = useT()
  const url = useAssetUrl(scene.assetId)
  if (!url) {
    return (
      <div className="contour-bg absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#141821] text-[2.2cqh] text-fg-3">
        <ImageSquare className="size-[6cqh]" />{t('editor.needsPhoto')}
      </div>
    )
  }
  return (
    <img
      src={url}
      alt=""
      draggable={false}
      style={{ transform: photoTransform(scene.motion, localT / Math.max(0.01, scene.duration), scene.speed) }}
      className="absolute inset-0 h-full w-full object-cover"
    />
  )
}

/** Hai thẻ video thay phiên nhau, xem videoPlayer.ts. Luôn có mặt để cảnh kế được mở sẵn. */
function VideoStage({ project, playhead, playing }: { project: Project; playhead: number; playing: boolean }) {
  const { t } = useT()
  const a = useRef<HTMLVideoElement>(null), b = useRef<HTMLVideoElement>(null), player = useRef<VideoPlayer | null>(null)
  const scene = frameAt(project, playhead).scene
  const live = useMediaFiles((s) => (scene?.kind === 'video' ? s[scene.mediaId] : undefined))
  useEffect(() => {
    const p = (player.current = new VideoPlayer([a.current!, b.current!]))
    return () => { p.destroy(); player.current = null }
  }, [])
  useEffect(() => { if (!playing) player.current?.show(project, playhead) }, [project, playhead, playing, live?.url])
  return <>
    {[a, b].map((ref, i) => <video key={i} ref={ref} playsInline preload="auto" aria-hidden style={{ visibility: 'hidden' }} className="absolute inset-0 h-full w-full bg-black" />)}
    {scene?.kind === 'video' && !live?.url && (
      <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-[1.5cqh] bg-[#141821] px-[8cqw] text-center text-[2.2cqh] text-fg-2">
        {live?.state === 'error' ? <WarningCircle className="size-[6cqh] text-danger" /> : <CircleNotch className="size-[6cqh] motion-safe:animate-spin" />}
        {t(live?.state === 'error' ? 'vid.lost' : 'vid.opening')}
      </div>
    )}
  </>
}

function EmptyStage() {
  const { t } = useT()
  return (
    <div className="contour-bg absolute inset-0 z-[4] flex flex-col items-center justify-center gap-3 bg-[#141821] p-4 text-center">
      <FilmStrip size={28} className="text-accent" />
      <p className="text-sm font-semibold text-fg">{t('vid.emptyTitle')}</p>
      <p className="max-w-[30ch] text-xs leading-relaxed text-fg-2">{t('vid.emptyHint')}</p>
      <Button size="sm" onClick={() => useUi.getState().set({ sourceTab: 'videos', drawer: 'left' })}>{t('vid.pick')}</Button>
    </div>
  )
}

function Card({ item, t }: { item: TextItem; t: number }) {
  const { tc } = useT()
  const m = cardMotion(item.enter, t, item)
  const ink = inkFor(item.color)
  if (item.kind === 'title') {
    return (
      <div style={{ opacity: m.opacity, transform: m.transform }} className="w-[84cqw] text-center text-[#f7fbfd] [text-shadow:0_2px_12px_rgb(0_0_0/0.65)]">
        {item.sub && <small className="block text-[2cqh] font-semibold uppercase tracking-[0.14em] text-mist">{tc(item.sub)}</small>}
        <b className="block text-[4.6cqh] font-bold leading-[1.1]">{tc(item.text)}</b>
      </div>
    )
  }
  if (item.style === 'bare') {
    return (
      <div style={{ opacity: m.opacity, transform: m.transform }} className="whitespace-nowrap text-center text-[#f7fbfd] [text-shadow:0_2px_10px_rgb(0_0_0/0.7)]">
        <b className="block text-[4cqh] font-bold leading-none">{tc(item.text)}</b>
        {item.sub && <small className="mt-[0.6cqh] block text-[1.8cqh]">{tc(item.sub)}</small>}
      </div>
    )
  }
  const body = (
    <div style={{ background: item.color, color: ink }} className="whitespace-nowrap rounded-[1.2cqh] px-[2cqh] py-[1.2cqh] shadow-[0_1cqh_3cqh_rgb(0_0_0/0.35)]">
      <b className="block text-[3.6cqh] font-bold leading-none">{tc(item.text)}</b>
      {item.sub && <small className="mt-[0.6cqh] block text-[1.7cqh] opacity-80">{tc(item.sub)}</small>}
    </div>
  )
  if (item.style === 'pin') {
    return (
      <div style={{ opacity: m.opacity }} className="flex flex-col items-center">
        <div style={{ transform: m.transform }}>{body}</div>
        <span className="h-[4cqh] w-px bg-[#f7fbfd]" />
        <span className="size-[1.4cqh] rounded-full border border-[#f7fbfd]" />
      </div>
    )
  }
  return <div style={{ opacity: m.opacity, transform: `${m.transform} rotate(-3deg)` }}>{body}</div>
}

/** Thẻ chữ: geo theo map.project, screen theo % khung; kéo được khi dừng. */
function TextLayer({ texts, t, mapRef, mapVisible, editable }: { texts: TextItem[]; t: number; mapRef: React.MutableRefObject<MlMap | null>; mapVisible: boolean; editable: boolean }) {
  const layer = useRef<HTMLDivElement>(null)
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null)

  const place = () => {
    const root = layer.current
    const map = mapRef.current
    if (!root) return
    for (const el of root.querySelectorAll<HTMLElement>('[data-geo]')) {
      const [lng, lat] = el.dataset.geo!.split(',').map(Number)
      // Cảnh ảnh (không có bản đồ): thẻ gắn toạ độ rơi về giữa phía dưới khung.
      if (!map || !mapVisible) { el.style.visibility = 'visible'; el.style.left = '50%'; el.style.top = '72%'; continue }
      const p = map.project([lng, lat])
      el.style.visibility = 'visible'
      el.style.left = `${p.x}px`
      el.style.top = `${p.y}px`
    }
  }
  useLayoutEffect(place)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.on('move', place)
    return () => { map.off('move', place) }
  })

  const onDown = (e: RPointerEvent, item: TextItem) => {
    const ed = useEditor.getState()
    ed.select([{ track: 'texts', id: item.id }], e.shiftKey)
    if (!editable || item.anchor.type !== 'screen' || useUi.getState().lanes.t1.locked) return
    e.preventDefault()
    e.stopPropagation()
    const rect = layer.current!.getBoundingClientRect()
    const at = (ev: { clientX: number; clientY: number }) => ({
      id: item.id,
      x: Math.min(0.98, Math.max(0.02, (ev.clientX - rect.left) / rect.width)),
      y: Math.min(0.98, Math.max(0.02, (ev.clientY - rect.top) / rect.height)),
    })
    let moved = false
    const x0 = e.clientX, y0 = e.clientY
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3) return
      moved = true
      setDragPos(at(ev))
    }
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setDragPos(null)
      if (!moved) return
      const p = at(ev)
      useEditor.getState().updateItem({ track: 'texts', id: item.id }, { anchor: { type: 'screen', x: p.x, y: p.y } }, 'Dời thẻ')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const selection = useEditor((s) => s.selection)
  return (
    <div ref={layer} className="pointer-events-none absolute inset-0 z-[3]">
      {texts.map((item) => {
        const sel = selection.some((s) => s.id === item.id)
        const d = dragPos?.id === item.id ? dragPos : null
        const style = item.anchor.type === 'screen'
          ? { left: `${(d ? d.x : item.anchor.x) * 100}%`, top: `${(d ? d.y : item.anchor.y) * 100}%` }
          : undefined
        return (
          <div
            key={item.id}
            data-geo={item.anchor.type === 'geo' ? item.anchor.at.join(',') : undefined}
            style={style}
            onPointerDown={(e) => onDown(e, item)}
            className={cx(
              'pointer-events-auto absolute -translate-x-1/2',
              item.style === 'pin' && item.anchor.type === 'geo' ? '-translate-y-full' : '-translate-y-1/2',
              editable && item.anchor.type === 'screen' ? 'cursor-move' : 'cursor-default',
              sel && editable && 'outline outline-1 outline-offset-4 outline-highlight',
            )}
          >
            <Card item={item} t={t} />
          </div>
        )
      })}
    </div>
  )
}

function Hud({ cam, center }: { cam: CameraKey; center: [number, number] }) {
  const { t, num } = useT()
  const SPAN = 0.3
  const dx = ((cam.center[0] - center[0]) / SPAN) * 100 + 50
  const dy = 50 - ((cam.center[1] - center[1]) / (SPAN * 0.625)) * 100
  return (
    <div className="pointer-events-none absolute left-2.5 top-2.5 z-[4] flex w-[150px] flex-col gap-1.5 rounded-[6px] bg-[rgb(5_7_11/0.62)] p-1.5 text-[10px] text-highlight backdrop-blur-sm">
      <div className="relative h-[94px] overflow-hidden rounded-[4px]">
        <img src={esriSnapshot(center, SPAN, 150, 94)} alt="" className="h-full w-full object-cover opacity-80" />
        <span style={{ left: `${Math.min(96, Math.max(4, dx))}%`, top: `${Math.min(94, Math.max(6, dy))}%` }} className="absolute -translate-x-1/2 -translate-y-1/2">
          <NavigationArrow weight="fill" size={13} style={{ transform: `rotate(${cam.bearing + 45}deg)` }} className="text-highlight drop-shadow" />
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="relative grid size-7 shrink-0 place-items-center rounded-full border border-[rgb(202_240_248/0.4)]" style={{ transform: `rotate(${-cam.bearing}deg)` }}>
          <b className="absolute top-0 text-[8px] leading-none">N</b>
          <span className="h-3 w-0.5 rounded-full bg-highlight" />
        </span>
        <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-1.5 whitespace-nowrap font-mono leading-tight">
          <dt className="opacity-70">{t('editor.hud.alt')}</dt><dd className="text-right">{num(Math.round(cam.altitude))} m</dd>
          <dt className="opacity-70">{t('editor.hud.pitch')}</dt><dd className="text-right">{Math.round(cam.pitch)}°</dd>
          <dt className="opacity-70">{t('editor.hud.bearing')}</dt><dd className="text-right">{Math.round(cam.bearing)}°</dd>
        </dl>
      </div>
    </div>
  )
}

/** HUD bay đặt ở góc vùng xem trước (ngoài khung video), chỉ hiện trên cảnh bản đồ. */
export function HudOverlay() {
  const project = useEditor((s) => s.project)
  const playhead = useEditor((s) => s.playhead)
  const playing = useEditor((s) => s.playing)
  const hud = useEditor((s) => s.hud)
  const liveCam = useUi((s) => s.liveCam)
  if (!project || !hud) return null
  const now = cameraNow(project, playhead, playing ? null : liveCam)
  return now ? <Hud cam={now.cam} center={project.center} /> : null
}

function SafeArea() {
  return <div aria-hidden className="pointer-events-none absolute inset-x-[6%] bottom-[18%] top-[11%] z-[4] rounded-[4px] border border-dashed border-[rgb(202_240_248/0.6)]" />
}

/** Toàn bộ nội dung một khung hình tại playhead. `editor` = có HUD, vùng an toàn, kéo thẻ/bản đồ. */
export function Stage({ editor }: { editor: boolean }) {
  const project = useEditor((s) => s.project)!
  const playhead = useEditor((s) => s.playhead)
  const playing = useEditor((s) => s.playing)
  const safeArea = useEditor((s) => s.safeArea)
  const liveCam = useUi((s) => s.liveCam)
  const lanes = useUi((s) => s.lanes)
  const drawing = useUi((s) => s.drawing)
  const mapRef = useRef<MlMap | null>(null)

  const frame = frameAt(project, playhead)
  const editable = editor && !playing
  const now = cameraNow(project, playhead, editable ? liveCam : null)
  const isMap = frame.scene?.kind === 'map'
  const lv = landingVisual(project.landing?.style ?? 'cut', frame.landingProgress)
  const v1Hidden = lanes.v1.hidden
  const hasMap = project.scenes.some((s) => s.kind === 'map')
  const hasVideo = project.scenes.some((s) => s.kind === 'video')

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#05070b] [container-type:size]">
      <div style={{ transform: lv.transform, visibility: v1Hidden ? 'hidden' : 'visible' }} className="absolute inset-0">
        {hasMap && <MapStage
          cam={now?.cam ?? null}
          overlays={lanes.v2.hidden ? [] : frame.visibleOverlays}
          interactive={editable && isMap}
          visible={isMap}
          mapRef={mapRef}
          onUserMove={(cam) => useUi.getState().set({ liveCam: cam })}
        />}
        {hasVideo && <VideoStage project={project} playhead={playhead} playing={playing} />}
        {frame.scene?.kind === 'photo' && <PhotoStage scene={frame.scene} localT={frame.localT} />}
      </div>
      {lv.veilKind && (
        <div
          aria-hidden
          style={{ opacity: lv.veil }}
          className={cx('pointer-events-none absolute inset-0 z-[2]', lv.veilKind === 'cloud'
            ? 'bg-[radial-gradient(ellipse_at_30%_40%,#ffffff_0%,rgb(255_255_255/0.85)_35%,rgb(230_240_246/0.6)_70%),radial-gradient(ellipse_at_75%_65%,#ffffff_0%,transparent_60%)]'
            : 'bg-[#05070b]')}
        />
      )}
      {!lanes.t1.hidden && <TextLayer texts={frame.visibleTexts} t={playhead} mapRef={mapRef} mapVisible={isMap} editable={editable} />}
      {editable && isMap && drawing && <PlotDraw mapRef={mapRef} />}
      {editor && !project.scenes.length && <EmptyStage />}
      {editor && safeArea && <SafeArea />}
      {isMap && <span className="pointer-events-none absolute bottom-[0.8cqh] right-[1.2cqh] z-[4] text-[1.25cqh] text-[rgb(255_255_255/0.7)] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">© {ESRI_ATTRIBUTION}</span>}
    </div>
  )
}
