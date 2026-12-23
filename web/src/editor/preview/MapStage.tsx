import 'maplibre-gl/dist/maplibre-gl.css'
import type { GeoJSONSource, Map as MlMap } from 'maplibre-gl'
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react'
import type { CameraKey, Overlay } from '../../api/types'
import { altitudeToZoom, zoomToAltitude } from '../camera'
import { mapStyle } from './mapStyle'
// Vite gom maplibre vào .vite/deps nên đường dẫn worker mặc định (cạnh file gốc) không còn đúng: chỉ rõ file worker.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

interface Props {
  cam: CameraKey | null
  overlays: Overlay[]
  /** cho kéo/xoay bản đồ (khi đang dừng) */
  interactive: boolean
  visible: boolean
  mapRef: MutableRefObject<MlMap | null>
  onUserMove?(cam: CameraKey): void
}

const EMPTY = { type: 'FeatureCollection' as const, features: [] }

function overlayData(list: Overlay[]) {
  return {
    type: 'FeatureCollection' as const,
    features: list.map((o) => ({ ...o.geojson, properties: { ...(o.geojson.properties ?? {}), kind: o.kind, color: o.color, width: o.width ?? 4, name: o.name } })),
  }
}

/** Bản đồ vệ tinh MapLibre: camera theo playhead, lớp khu đất/tuyến vẽ trong map để bám đất khi nghiêng. */
export function MapStage({ cam, overlays, interactive, visible, mapRef, onUserMove }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const moveCb = useRef(onUserMove)
  moveCb.current = onUserMove

  useEffect(() => {
    let map: MlMap | null = null
    let ro: ResizeObserver | null = null
    let dead = false
    import('maplibre-gl').then(({ Map, setWorkerUrl }) => {
      if (dead || !box.current) return
      setWorkerUrl(workerUrl)
      map = new Map({
        container: box.current,
        style: mapStyle({ terrain: true, buildings: false }),
        // dòng nguồn tự vẽ ở Stage (hộp mặc định quá to so với khung 9:16)
        attributionControl: false,
        maxPitch: 85,
        fadeDuration: 0,
        keyboard: false,
        doubleClickZoom: false,
      })
      mapRef.current = map
      map.on('load', () => {
        map!.addSource('ov', { type: 'geojson', data: EMPTY })
        map!.addLayer({ id: 'ov-fill', type: 'fill', source: 'ov', filter: ['==', ['get', 'kind'], 'plot'], paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.38 } })
        map!.addLayer({ id: 'ov-edge', type: 'line', source: 'ov', filter: ['==', ['get', 'kind'], 'plot'], paint: { 'line-color': '#ffffff', 'line-width': 1.5 } })
        map!.addLayer({ id: 'ov-route', type: 'line', source: 'ov', filter: ['==', ['get', 'kind'], 'route'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'] } })
        map!.addLayer({ id: 'ov-pin', type: 'circle', source: 'ov', filter: ['==', ['get', 'kind'], 'pin'], paint: { 'circle-color': ['get', 'color'], 'circle-radius': 6, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } })
        setReady(true)
      })
      map.on('move', (e) => {
        if (!e.originalEvent || !map) return
        const c = map.getCenter()
        const pitch = map.getPitch()
        moveCb.current?.({
          t: 0, center: [c.lng, c.lat], pitch, bearing: (map.getBearing() + 360) % 360,
          altitude: zoomToAltitude(map.getZoom(), c.lat, box.current?.clientHeight || 1, pitch),
        })
      })
      ro = new ResizeObserver(() => map?.resize())
      ro.observe(box.current)
    })
    return () => {
      dead = true
      ro?.disconnect()
      map?.remove()
      mapRef.current = null
    }
  }, [mapRef])

  // Camera theo thời gian: jumpTo trước khi trình duyệt vẽ để thẻ geo đặt đúng chỗ.
  useLayoutEffect(() => {
    const map = mapRef.current
    if (!map || !cam || !visible) return
    const h = box.current?.clientHeight || 1
    map.jumpTo({ center: cam.center, zoom: altitudeToZoom(cam.altitude, cam.center[1], h, cam.pitch), pitch: cam.pitch, bearing: cam.bearing })
  }, [cam, visible, ready, mapRef])

  const ovKey = overlays.map((o) => o.id + o.color + (o.width ?? '')).join('|')
  useEffect(() => {
    if (!ready) return
    ;(mapRef.current?.getSource('ov') as GeoJSONSource | undefined)?.setData(overlayData(overlays))
    // overlays được so theo ovKey để không setData mỗi khung hình
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, ovKey])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const h of [map.dragPan, map.dragRotate, map.scrollZoom, map.touchZoomRotate, map.touchPitch]) {
      if (interactive) h.enable()
      else h.disable()
    }
  }, [interactive, ready, mapRef])

  // Lớp bọc giữ vị trí: CSS maplibre đặt .maplibregl-map{position:relative} sẽ đè "absolute" nếu gắn thẳng.
  return (
    <div className="absolute inset-0" style={{ visibility: visible ? 'visible' : 'hidden' }}>
      <div ref={box} className="h-full w-full" />
    </div>
  )
}
