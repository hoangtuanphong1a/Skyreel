import type { Feature, Polygon } from 'geojson'
import type { Map as MlMap } from 'maplibre-gl'
import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode } from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'
import { useT } from '../../i18n'
import { toast } from '../../ui/Toast'
import { addPlot } from '../source/actions'
import { useEditor } from '../store'
import { useUi } from '../uiStore'

/**
 * Tô khu đất ngay trên khung xem: bấm từng góc, khép lại thì chuyển sang sửa góc.
 * Enter lưu (hoặc khép đa giác đang vẽ), Esc huỷ.
 */
export function PlotDraw({ mapRef }: { mapRef: MutableRefObject<MlMap | null> }) {
  const { t } = useT()
  const drawRef = useRef<TerraDraw | null>(null)
  const [done, setDone] = useState(false)
  const doneRef = useRef(false)
  doneRef.current = done

  useEffect(() => {
    let draw: TerraDraw | null = null
    let timer = 0
    const start = () => {
      const map = mapRef.current
      if (!map || !map.isStyleLoaded()) { timer = window.setTimeout(start, 200); return }
      draw = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map }),
        modes: [
          new TerraDrawPolygonMode({ styles: { fillColor: '#00b4d8', fillOpacity: 0.35, outlineColor: '#ffffff', outlineWidth: 2, closingPointColor: '#00b4d8', closingPointOutlineColor: '#ffffff' } }),
          new TerraDrawSelectMode({
            flags: { polygon: { feature: { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } } } },
            styles: { selectedPolygonColor: '#00b4d8', selectedPolygonFillOpacity: 0.35, selectedPolygonOutlineColor: '#ffffff', selectionPointColor: '#ffffff', selectionPointOutlineColor: '#0077b6', midPointColor: '#90e0ef' },
          }),
        ],
      })
      draw.start()
      draw.setMode('polygon')
      draw.on('finish', (id, ctx) => {
        if (ctx.action !== 'draw' || !draw) return
        draw.setMode('select')
        draw.selectFeature(id)
        setDone(true)
      })
      drawRef.current = draw
    }
    start()
    return () => {
      clearTimeout(timer)
      try { draw?.stop() } catch { /* map đã bị huỷ */ }
      drawRef.current = null
    }
  }, [mapRef])

  const cancel = () => useUi.getState().set({ drawing: false })

  const save = () => {
    const f = drawRef.current?.getSnapshot().find((x) => x.geometry.type === 'Polygon')
    if (!f || !doneRef.current) { toast(t('plot.empty'), 'error'); return }
    const poly: Feature<Polygon> = { type: 'Feature', properties: {}, geometry: f.geometry as Polygon }
    const ed = useEditor.getState()
    let id = ''
    ed.apply((p) => { const r = addPlot(p, t('src.plotName'), poly); id = r.id; return r.project }, 'Tô khu đất')
    ed.select([{ track: 'overlays', id }])
    toast(t('plot.saved'), 'success')
    cancel()
  }
  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); cancel() }
      // Đang vẽ dở: để terra-draw tự khép đa giác bằng Enter.
      else if (e.key === 'Enter' && doneRef.current) { e.preventDefault(); saveRef.current() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="absolute inset-x-[1.5cqh] top-[1.5cqh] z-[6] flex flex-wrap items-center gap-1.5 rounded-ctl bg-[rgb(3_4_94/0.88)] px-2 py-1.5 text-[11px] text-white shadow-[var(--shadow)]">
      <span className="min-w-0 flex-1 leading-snug">{t('plot.hint')}</span>
      <button type="button" onClick={cancel} className="h-6 rounded-ctl px-2 text-white/80 hover:bg-white/10 hover:text-white">{t('plot.cancel')}</button>
      <button type="button" onClick={save} disabled={!done} className="h-6 rounded-ctl bg-accent px-2 font-semibold text-accent-fg disabled:opacity-45">{t('plot.save')}</button>
    </div>
  )
}
