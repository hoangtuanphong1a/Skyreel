import { CheckCircle, FileArrowUp, Flag, GraduationCap, Hospital, MagnifyingGlass, MapPin, Path, PlusCircle, Polygon, ShoppingBag, Storefront, Tree, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AMENITY_LABEL, findAmenities, routeTo, searchPlaces, type Amenity, type AmenityKind, type PlaceResult } from '../../api/geo'
import type { LngLat, Overlay } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { toast } from '../../ui/Toast'
import { useEditor } from '../store'
import { removeItems } from '../timeline'
import { useUi } from '../uiStore'
import { addPin, addPlot, addRoute } from './actions'
import { parsePlotFile } from './importPlot'

const KIND_ICON: Record<AmenityKind, ReactNode> = {
  school: <GraduationCap size={14} />, mall: <ShoppingBag size={14} />, hospital: <Hospital size={14} />, park: <Tree size={14} />, market: <Storefront size={14} />,
}
const KINDS = Object.keys(AMENITY_LABEL) as AmenityKind[]
const RADII = [1000, 2000, 5000]

function useDistance() {
  const { num } = useT()
  return (m: number) => (m < 1000 ? `${num(Math.round(m / 10) * 10)} m` : `${num(m / 1000, 1)} km`)
}

/** Đưa playhead vào cảnh bản đồ (nếu đang ở cảnh ảnh) để vẽ được trên bản đồ. */
export function ensureMapView() {
  const ed = useEditor.getState()
  const p = ed.project
  if (!p) return false
  const cur = p.scenes.find((s) => ed.playhead >= s.start && ed.playhead < s.start + s.duration)
  if (cur?.kind === 'map') return true
  const maps = p.scenes.filter((s) => s.kind === 'map')
  const last = maps[maps.length - 1]
  if (!last) return false
  ed.setPlaying(false)
  ed.setPlayhead(last.start + last.duration * 0.8)
  return true
}

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="flex items-center justify-between px-0.5 text-[11.5px] text-fg-2"><b className="font-semibold text-fg">{title}</b>{count !== undefined && <span>{count}</span>}</h3>
      {children}
    </section>
  )
}

function Row({ icon, main, title, sub, actions }: { icon: ReactNode; main?: boolean; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-ctl border border-line bg-surface-2 px-2 py-1.5">
      <span className={cx('grid size-7 shrink-0 place-items-center rounded-full', main ? 'bg-accent text-accent-fg' : 'bg-surface-3 text-fg-2')}>{icon}</span>
      <div className="flex min-w-0 flex-1 flex-col text-xs leading-tight">
        <span className="truncate text-fg">{title}</span>
        {sub && <small className="truncate text-[10.5px] text-fg-3">{sub}</small>}
      </div>
      {actions}
    </div>
  )
}

function IconAct({ label, onClick, children, danger }: { label: string; onClick(): void; children: ReactNode; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={cx('grid size-7 shrink-0 place-items-center rounded-ctl text-fg-2 hover:bg-surface-3', danger ? 'hover:text-danger' : 'hover:text-accent')}>
      {children}
    </button>
  )
}

export function MapSource() {
  const { t, tc } = useT()
  const dist = useDistance()
  const project = useEditor((s) => s.project)!
  const picking = useUi((s) => s.routePicking)
  const drawing = useUi((s) => s.drawing)
  const amenitiesOpen = useUi((s) => s.amenitiesOpen)
  const setUi = useUi((s) => s.set)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<PlaceResult[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [err, setErr] = useState('')
  const [radius, setRadius] = useState(2000)
  const [kinds, setKinds] = useState<AmenityKind[]>(['school', 'mall', 'hospital'])
  const [amen, setAmen] = useState<Amenity[] | null>(null)
  const [amenBusy, setAmenBusy] = useState(false)
  const [amenErr, setAmenErr] = useState('')
  const searchBox = useRef<HTMLInputElement>(null)
  const amenBox = useRef<HTMLElement>(null)
  const fileIn = useRef<HTMLInputElement>(null)
  const hasMap = project.scenes.some((s) => s.kind === 'map')

  // Tìm sau khi ngừng gõ 500ms (Nominatim giới hạn 1 lần/giây).
  useEffect(() => {
    const query = q.trim()
    if (query.length < 2) { setResults(null); setErr(''); return }
    let alive = true
    const timer = setTimeout(() => {
      setSearching(true)
      searchPlaces(query)
        .then((r) => { if (alive) { setResults(r); setErr('') } })
        .catch((e: Error) => { if (alive) { setResults(null); setErr(e.message) } })
        .finally(() => { if (alive) setSearching(false) })
    }, 500)
    return () => { alive = false; clearTimeout(timer) }
  }, [q])

  useEffect(() => { if (picking) searchBox.current?.focus() }, [picking])

  const runAmenities = () => {
    setAmenBusy(true)
    setAmenErr('')
    findAmenities(project.center, radius, kinds)
      .then(setAmen)
      .catch((e: Error) => setAmenErr(e.message))
      .finally(() => setAmenBusy(false))
  }
  useEffect(() => {
    if (!amenitiesOpen) return
    amenBox.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    if (!amen && !amenBusy) runAmenities()
    setUi({ amenitiesOpen: false })
    // chỉ chạy khi bấm nút nhanh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amenitiesOpen])

  const pin = (name: string, at: LngLat) => {
    const ed = useEditor.getState()
    let id = ''
    ed.apply((p) => { const r = addPin(p, name, at, ed.playhead); id = r.id; return r.project }, 'Thêm ghim')
    ed.select([{ track: 'overlays', id }])
    toast(t('src.added', { name }), 'success')
  }

  const route = async (name: string, to: LngLat) => {
    setUi({ routePicking: false })
    toast(t('src.measuring', { name }))
    const r = await routeTo(useEditor.getState().project!.center, to, 'drive')
    const ed = useEditor.getState()
    const label = t('src.routeName', { name })
    let id = ''
    ed.apply((p) => { const x = addRoute(p, label, r, ed.playhead); id = x.id; return x.project }, 'Đo đường')
    ed.select([{ track: 'overlays', id }])
    toast(t('src.added', { name: label }), 'success')
  }

  const startDraw = () => {
    if (drawing) { setUi({ drawing: false }); return }
    if (ensureMapView()) setUi({ drawing: true, routePicking: false })
  }

  const importFile = async (f: File) => {
    try {
      const poly = parsePlotFile(f.name, await f.text())
      const ed = useEditor.getState()
      let id = ''
      ed.apply((p) => { const r = addPlot(p, t('src.plotName'), poly); id = r.id; return r.project }, 'Nhập khu đất')
      ed.select([{ track: 'overlays', id }])
      ensureMapView()
      toast(t('plot.saved'), 'success')
    } catch (e) {
      toast(tc((e as Error).message), 'error')
    }
  }

  const sub = (o: Overlay): ReactNode => {
    if (o.kind === 'route') return <>{t('src.kind.route', { m: o.minutes ?? '?' })}{o.estimated && <span className="ml-1 rounded-full bg-surface-3 px-1.5 text-[10px] text-fg-2">{t('src.estimated')}</span>}</>
    return t(o.kind === 'plot' ? 'src.kind.plot' : 'src.kind.pin')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-2.5">
      {!hasMap && <p className="rounded-ctl border border-line bg-surface-2 p-2 text-xs text-fg-2">{t('src.noMap')}</p>}

      <div className="flex flex-col gap-1.5">
        {picking && (
          <div className="flex items-center gap-2 rounded-ctl border border-accent bg-accent-soft px-2 py-1.5 text-xs text-fg">
            <Path size={14} className="shrink-0 text-accent" /><span className="flex-1">{t('src.picking')}</span>
            <button type="button" onClick={() => setUi({ routePicking: false })} className="text-fg-2 hover:text-fg">{t('src.cancel')}</button>
          </div>
        )}
        <label className="flex h-8 items-center gap-2 rounded-ctl border border-line bg-bg px-2 text-xs focus-within:border-accent">
          <MagnifyingGlass size={14} className="shrink-0 text-fg-3" />
          <input ref={searchBox} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('src.search')} aria-label={t('src.search')}
            className="min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-3" />
          {searching && <span className="text-[10.5px] text-fg-3">{t('src.searching')}</span>}
        </label>
        {err && <p role="alert" className="text-xs text-danger">{tc(err)}</p>}
        {results && !results.length && <p className="text-xs text-fg-3">{t('src.noResult')}</p>}
        {results?.map((r, i) => (
          <Row key={i + r.address} icon={<MapPin size={14} />} title={r.name} sub={r.address} actions={<>
            {!picking && <IconAct label={t('src.pinOn', { name: r.name })} onClick={() => pin(r.name, r.center)}><PlusCircle size={17} /></IconAct>}
            <IconAct label={t('src.routeOn', { name: r.name })} onClick={() => route(r.name, r.center)}><Path size={17} /></IconAct>
          </>} />
        ))}
      </div>

      <Section title={t('src.points')} count={project.overlays.length + 1}>
        <Row main icon={<Flag size={14} weight="fill" />} title={t('src.project')} sub={tc(project.address)} actions={<CheckCircle size={17} className="mr-1.5 text-accent" />} />
        {project.overlays.map((o) => (
          <Row key={o.id}
            icon={o.kind === 'plot' ? <Polygon size={14} /> : o.kind === 'route' ? <Path size={14} /> : <MapPin size={14} />}
            title={tc(o.name)} sub={sub(o)}
            actions={<IconAct danger label={t('src.remove', { name: tc(o.name) })} onClick={() => useEditor.getState().apply((p) => removeItems(p, [{ track: 'overlays', id: o.id }]), 'Bỏ điểm')}><X size={15} /></IconAct>}
          />
        ))}
        <div className="flex flex-col gap-1.5">
          <button type="button" aria-pressed={drawing} onClick={startDraw}
            className={cx('flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border text-xs', drawing ? 'border-accent bg-accent-soft text-fg' : 'border-line-strong text-fg hover:bg-surface-2')}>
            <Polygon size={14} className="text-accent" />{drawing ? t('src.drawing') : t('src.drawPlot')}
          </button>
          <button type="button" onClick={() => fileIn.current?.click()} className="flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border border-line-strong text-xs text-fg hover:bg-surface-2">
            <FileArrowUp size={14} className="text-accent" />{t('src.importPlot')}
          </button>
          <input ref={fileIn} type="file" accept=".kml,.geojson,.json" className="hidden" data-testid="plot-input"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = '' }} />
        </div>
      </Section>

      <section ref={amenBox} className="flex flex-col gap-1.5">
        <h3 className="px-0.5 text-[11.5px] font-semibold text-fg">{t('src.amenities')}</h3>
        <div className="flex flex-wrap gap-1">
          {KINDS.map((k) => {
            const on = kinds.includes(k)
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => setKinds(on ? kinds.filter((x) => x !== k) : [...kinds, k])}
                className={cx('flex h-6 items-center gap-1 rounded-full border px-2 text-[11px]', on ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:text-fg')}>
                {KIND_ICON[k]}{tc(AMENITY_LABEL[k])}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="whitespace-nowrap text-[11px] text-fg-2">{t('src.radius')}</span>
          <div role="radiogroup" aria-label={t('src.radius')} className="flex rounded-ctl border border-line bg-bg p-0.5">
            {RADII.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={radius === r} onClick={() => setRadius(r)}
                className={cx('whitespace-nowrap rounded-[4px] px-2 py-0.5 text-[11px]', radius === r ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:text-fg')}>{dist(r)}</button>
            ))}
          </div>
        </div>
        <button type="button" disabled={!kinds.length || amenBusy} onClick={runAmenities}
          className="h-8 whitespace-nowrap rounded-ctl bg-accent px-2.5 text-xs font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-45">
          {amenBusy ? t('src.searching') : t('src.findAmenities')}
        </button>
        {amenErr && <p role="alert" className="text-xs text-danger">{tc(amenErr)}</p>}
        {amen && !amen.length && <p className="text-xs text-fg-3">{t('src.noAmenities')}</p>}
        {amen?.map((a) => (
          <Row key={a.name + a.center.join()} icon={KIND_ICON[a.kind]} title={a.name} sub={`${tc(AMENITY_LABEL[a.kind])}, ${dist(a.distanceM)}`} actions={<>
            <IconAct label={t('src.pinOn', { name: a.name })} onClick={() => pin(a.name, a.center)}><PlusCircle size={17} /></IconAct>
            <IconAct label={t('src.routeOn', { name: a.name })} onClick={() => route(a.name, a.center)}><Path size={17} /></IconAct>
          </>} />
        ))}
      </section>
    </div>
  )
}
