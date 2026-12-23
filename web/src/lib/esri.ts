import type { LngLat } from '../api/types'

export const ESRI_ATTRIBUTION = 'Esri, Maxar, Earthstar Geographics'
export const ESRI_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'

/** Ảnh tĩnh vệ tinh quanh một điểm (Esri export, EPSG:4326). spanLng = bề rộng theo độ kinh. */
export function esriSnapshot(center: LngLat, spanLng: number, w = 480, h = 640): string {
  const spanLat = (spanLng * h) / w
  const bbox = [center[0] - spanLng / 2, center[1] - spanLat / 2, center[0] + spanLng / 2, center[1] + spanLat / 2].map((n) => n.toFixed(5)).join(',')
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${bbox}&bboxSR=4326&imageSR=3857&size=${w},${h}&format=jpg&f=image`
}
