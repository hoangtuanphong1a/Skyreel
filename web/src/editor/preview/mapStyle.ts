import type { StyleSpecification } from 'maplibre-gl'
import { ESRI_ATTRIBUTION, ESRI_TILES } from '../../lib/esri'

export const DEM_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
/** OpenFreeMap (lược đồ OpenMapTiles), không cần key. */
export const BUILDINGS_TILEJSON = 'https://tiles.openfreemap.org/planet'

/** Kiểu bản đồ xem trước: ảnh vệ tinh Esri, địa hình Terrarium, nhà 3D tuỳ chọn (spec 13.5). */
export function mapStyle(opts: { terrain: boolean; buildings: boolean }): StyleSpecification {
  const style: StyleSpecification = {
    version: 8,
    sources: {
      sat: { type: 'raster', tiles: [ESRI_TILES], tileSize: 256, maxzoom: 19, attribution: ESRI_ATTRIBUTION },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#0d0f14' } },
      { id: 'sat', type: 'raster', source: 'sat' },
    ],
  }
  if (opts.terrain) {
    style.sources.dem = { type: 'raster-dem', tiles: [DEM_TILES], tileSize: 256, maxzoom: 15, encoding: 'terrarium' }
    style.terrain = { source: 'dem', exaggeration: 1 }
  }
  if (opts.buildings) {
    style.sources.ofm = { type: 'vector', url: BUILDINGS_TILEJSON, attribution: 'OpenFreeMap, OpenMapTiles, OpenStreetMap' }
    style.layers.push({
      id: 'buildings', type: 'fill-extrusion', source: 'ofm', 'source-layer': 'building', minzoom: 14,
      paint: {
        'fill-extrusion-color': '#cfd6de',
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.85,
      },
    })
  }
  return style
}
