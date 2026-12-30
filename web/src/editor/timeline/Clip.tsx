import { ArrowsHorizontal, ArrowsIn, ArrowsOut, CurrencyCircleDollar, FilmStrip, GlobeHemisphereEast, ImageSquare, MapPin, Microphone, MusicNote, Path, Pause, PersonSimpleWalk, Polygon, Rewind, Smiley, Sparkle, TextT } from '@phosphor-icons/react'
import { useEffect, useState, type PointerEvent as RPointerEvent } from 'react'
import { getAssetUrl } from '../../api/assets'
import { useMediaFiles } from '../../api/media'
import type { AudioItem, MapScene, Overlay, PhotoMotion, Scene, TextItem, VideoScene } from '../../api/types'
import { useT, type Key } from '../../i18n'
import { esriSnapshot } from '../../lib/esri'
import { cx } from '../../lib/format'
import { altitudeProfile } from '../camera'
import { isPlain, sourceAt } from '../preview/visual'

export type ClipItem = Scene | Overlay | TextItem | AudioItem
export type DragMode = 'move' | 'start' | 'end'

/** Màu cố định theo nghĩa track (bảng màu + xám, spec mục 9). */
const TONE = {
  map: 'bg-[#0077b6] text-[#f4fbfe]',
  photo: 'bg-[#343c4b] text-[#e6edf3]',
  overlay: 'bg-[#0b5f73] text-[#e6f9fd]',
  text: 'bg-[#90e0ef] text-[#03045e]',
  audio: 'bg-[#2b3442] text-fg',
} as const

const MOTION: Record<PhotoMotion, { key: Key; Icon: typeof ArrowsIn }> = {
  pushIn: { key: 'editor.motion.pushIn', Icon: ArrowsIn },
  pullOut: { key: 'editor.motion.pullOut', Icon: ArrowsOut },
  pan: { key: 'editor.motion.pan', Icon: ArrowsHorizontal },
  flyThrough: { key: 'editor.motion.flyThrough', Icon: PersonSimpleWalk },
  still: { key: 'editor.motion.still', Icon: Pause },
}

export function useAssetUrl(id: string) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    if (!id) { setUrl(null); return }
    getAssetUrl(id).then((u) => { if (alive) setUrl(u) })
    return () => { alive = false }
  }, [id])
  return url
}

/** Đường độ cao của cảnh bản đồ; trục dọc theo log để thấy rõ cả độ cao lớn lẫn nhỏ. */
function AltitudeLine({ scene, range }: { scene: MapScene; range: [number, number] }) {
  const prof = altitudeProfile(scene, 24)
  const [lo, hi] = range
  const y = (a: number) => (hi - lo < 1e-6 ? 50 : 12 + (1 - (Math.log(Math.max(1, a)) - lo) / (hi - lo)) * 76)
  const pts = prof.map((a, i) => `${(i / (prof.length - 1)) * 100},${y(a).toFixed(1)}`).join(' ')
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[1] h-full w-full">
      <polyline points={pts} fill="none" stroke="#caf0f8" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

function MapBody({ scene, range }: { scene: MapScene; range: [number, number] }) {
  const { tc } = useT()
  const k = scene.keys[0]
  const strip = k ? esriSnapshot(k.center, Math.min(3, Math.max(0.004, k.altitude / 60000)), 96, 64) : null
  return <>
    {strip && <div aria-hidden className="absolute inset-0 bg-[length:auto_100%] bg-repeat-x opacity-45" style={{ backgroundImage: `url("${strip}")` }} />}
    <AltitudeLine scene={scene} range={range} />
    <span className="relative z-[2] flex items-center gap-1 px-1.5 pt-1 [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]"><GlobeHemisphereEast size={12} />{tc(scene.label)}</span>
  </>
}

function PhotoBody({ scene }: { scene: Extract<Scene, { kind: 'photo' }> }) {
  const { t, tc } = useT()
  const url = useAssetUrl(scene.assetId)
  const m = MOTION[scene.motion]
  return <>
    {url
      ? <div aria-hidden className="absolute inset-x-0 bottom-0 top-5 bg-[length:auto_100%] bg-repeat-x opacity-85" style={{ backgroundImage: `url("${url}")` }} />
      : <div aria-hidden className="absolute inset-x-1 bottom-1 top-5 flex items-center justify-center gap-1 rounded-[3px] border border-dashed border-[rgb(255_255_255/0.25)] text-[10px] opacity-80"><ImageSquare size={12} />{t('editor.needsPhoto')}</div>}
    <span className="relative z-[2] flex items-center gap-1 px-1.5 pt-1 [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]"><m.Icon size={12} />{tc(scene.label)}, {t(m.key)}{!isPlain(scene.look) && <Sparkle size={11} />}</span>
  </>
}

/** Dải khung hình lấy từ đúng đoạn đang dùng của video gốc. */
function VideoBody({ scene, width, height }: { scene: VideoScene; width: number; height: number }) {
  const live = useMediaFiles((s) => s[scene.mediaId])
  const list = live?.thumbs, f = live?.file, tile = Math.max(16, (height - 20) * (f?.width && f.height ? f.width / f.height : 9 / 16))
  const n = list?.length ? Math.min(80, Math.ceil(width / tile)) : 0
  return <>
    <div aria-hidden className="absolute inset-x-0 bottom-0 top-5 flex overflow-hidden">
      {Array.from({ length: n }, (_, i) => {
        const at = sourceAt(scene, Math.min(1, ((i + 0.5) * tile) / width) * scene.duration)
        return <img key={i} src={list![Math.min(list!.length - 1, Math.floor((at / scene.srcDur) * list!.length))]} alt="" draggable={false} style={{ width: tile }} className="h-full shrink-0 object-cover" />
      })}
    </div>
    <span className={cx('relative z-[2] flex items-center gap-1 px-1.5 pt-1', live?.state === 'error' && 'text-danger')}>
      <FilmStrip size={12} className="shrink-0" />{scene.label}{scene.speed !== 1 && ` ${scene.speed}x`}{scene.reverse && <Rewind size={12} />}{!isPlain(scene.look) && <Sparkle size={11} />}
    </span>
  </>
}

function LayerBody({ item }: { item: Overlay | TextItem | AudioItem }) {
  const { t, tc } = useT()
  let Icon = TextT
  let label = ''
  if ('geojson' in item) { Icon = item.kind === 'route' ? Path : item.kind === 'pin' ? MapPin : Polygon; label = item.name }
  else if ('text' in item) { Icon = item.kind === 'price' ? CurrencyCircleDollar : item.kind === 'sticker' ? Smiley : TextT; label = item.text || t('insp.sticker') }
  else { Icon = item.track === 'voice' ? Microphone : MusicNote; label = item.label }
  return <span className="relative z-[2] flex h-full items-center gap-1 px-1.5"><Icon size={12} className="shrink-0" />{tc(label)}</span>
}

export function toneOf(item: ClipItem) {
  if ('kind' in item && item.kind === 'map') return TONE.map
  if ('kind' in item && (item.kind === 'photo' || item.kind === 'video')) return TONE.photo
  if ('geojson' in item) return TONE.overlay
  if ('text' in item) return TONE.text
  return TONE.audio
}

interface Props {
  item: ClipItem
  left: number
  width: number
  top: number
  height: number
  selected: boolean
  locked: boolean
  hidden: boolean
  altRange: [number, number]
  label: string
  onPointerDown(e: RPointerEvent, mode: DragMode): void
}

export function Clip({ item, left, width, top, height, selected, locked, hidden, altRange, label, onPointerDown }: Props) {
  const { t } = useT()
  const edge = 'absolute inset-y-0 z-[3] w-1.5 cursor-ew-resize hover:bg-[rgb(255_255_255/0.35)]'
  return (
    <div
      role="button"
      tabIndex={-1}
      aria-label={label}
      aria-pressed={selected}
      data-clip={item.id}
      onPointerDown={(e) => onPointerDown(e, 'move')}
      style={{ left, width: Math.max(4, width), top, height }}
      className={cx(
        'absolute select-none overflow-hidden whitespace-nowrap rounded-[5px] text-[11px] font-medium',
        toneOf(item),
        selected ? 'z-[2] outline outline-2 outline-offset-[-1px] outline-highlight' : 'outline outline-1 outline-offset-[-1px] outline-[rgb(255_255_255/0.08)]',
        locked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
        hidden && 'opacity-35',
      )}
    >
      {'kind' in item && item.kind === 'map' && <MapBody scene={item} range={altRange} />}
      {'kind' in item && item.kind === 'photo' && <PhotoBody scene={item} />}
      {'kind' in item && item.kind === 'video' && <VideoBody scene={item} width={width} height={height} />}
      {!('kind' in item && (item.kind === 'map' || item.kind === 'photo' || item.kind === 'video')) && <LayerBody item={item as Overlay | TextItem | AudioItem} />}
      {!locked && width > 14 && <>
        <span aria-label={t('editor.trimStart')} className={cx(edge, 'left-0')} onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e, 'start') }} />
        <span aria-label={t('editor.trimEnd')} className={cx(edge, 'right-0')} onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e, 'end') }} />
      </>}
    </div>
  )
}
