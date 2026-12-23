import type { Feature } from 'geojson'
import { esriSnapshot } from '../lib/esri'
import { instantiate, type RelKey, type RelText, type TemplateDef } from './templateBuild'
import type { LngLat, Template } from './types'

/** Tâm mẫu dùng cho ảnh xem trước (Long Thành, Đồng Nai). */
export const PREVIEW_CENTER: LngLat = [107.02, 10.785]

const k = (t: number, offset: [number, number], altitude: number, pitch = 0, bearing = 0): RelKey => ({ t, offset, altitude, pitch, bearing })

const square = (d: number, skew = 0.0004): Feature => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates: [[[-d, -d * 0.8], [d + skew, -d * 0.7], [d, d * 0.85], [-d - skew, d * 0.75], [-d, -d * 0.8]]] },
})
const line = (pts: [number, number][]): Feature => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } })
const point = (o: [number, number]): Feature => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: o } })

const SKY = '#00b4d8'
const MIST = '#caf0f8'
const title = (text: string, start: number, duration: number, sub?: string): RelText => ({
  kind: 'title', text, sub, start, duration, anchor: { type: 'screen', x: 0.5, y: 0.16 }, color: MIST, style: 'bare', enter: 'fade',
})
const music = (duration: number) => ({ track: 'music' as const, source: 'nhac-nhe-1', label: 'Nhạc nền nhẹ', volume: 0.6, start: 0, duration, fadeIn: 0.5, fadeOut: 1 })

const DEFS: TemplateDef[] = [
  {
    id: 've-tinh-can-ho',
    name: 'Vệ tinh, khu đất, căn hộ',
    description: 'Hạ từ trên cao xuống khu đất dự án rồi vào phối cảnh và căn hộ mẫu.',
    previewImage: esriSnapshot(PREVIEW_CENTER, 0.03),
    tags: ['Mặc định', 'Căn hộ'],
    scenes: [
      { kind: 'map', label: 'Toàn cảnh vùng', duration: 3, easing: 'easeInOut', keys: [k(0, [0, 0], 14000), k(3, [0, 0], 3200, 20)] },
      { kind: 'map', label: 'Hạ xuống khu đất', duration: 3, easing: 'easeInOut', keys: [k(0, [0, 0], 3200, 20), k(3, [0, 0], 900, 48, 25)] },
      { kind: 'map', label: 'Bay vòng dự án', duration: 2, easing: 'linear', keys: [k(0, [0, 0], 900, 48, 25), k(2, [0, 0], 600, 55, 70)] },
      { kind: 'photo', label: 'Phối cảnh', duration: 2.5, assetId: '', motion: 'pushIn', speed: 1 },
      { kind: 'photo', label: 'Phòng khách', duration: 2.5, assetId: '', motion: 'flyThrough', speed: 1 },
      { kind: 'photo', label: 'Phòng ngủ', duration: 2, assetId: '', motion: 'pan', speed: 1 },
    ],
    overlays: [{ kind: 'plot', name: 'Khu đất dự án', geojson: square(0.0022), color: SKY, width: 3, start: 3.5, duration: 4.5 }],
    texts: [
      title('Tên dự án', 0.3, 2.5, 'Địa chỉ dự án'),
      { kind: 'stat', text: '1.200 CĂN', sub: 'quy mô dự án', start: 4, duration: 3.5, anchor: { type: 'geo', offset: [0.0005, 0.0018] }, color: SKY, style: 'pin', enter: 'pop' },
      { kind: 'price', text: 'Từ 2,8 tỷ', sub: 'giá tham khảo', start: 10.5, duration: 4, anchor: { type: 'screen', x: 0.5, y: 0.78 }, color: MIST, style: 'tilt', enter: 'slide' },
    ],
    audio: [music(15)],
  },
  {
    id: 'tien-ich',
    name: 'Vị trí và tiện ích quanh dự án',
    description: 'Đánh dấu trường học, chợ, bệnh viện, công viên trong bán kính quanh dự án.',
    previewImage: esriSnapshot([PREVIEW_CENTER[0] + 0.01, PREVIEW_CENTER[1] - 0.006], 0.05),
    tags: ['Tiện ích'],
    scenes: [
      { kind: 'map', label: 'Toàn cảnh khu vực', duration: 3, easing: 'easeInOut', keys: [k(0, [0, 0], 9000), k(3, [0, 0], 4200, 25)] },
      { kind: 'map', label: 'Quét tiện ích', duration: 6, easing: 'linear', keys: [k(0, [0, 0], 4200, 35, 0), k(6, [0, 0], 3600, 40, 120)] },
      { kind: 'map', label: 'Về dự án', duration: 2.5, easing: 'easeInOut', keys: [k(0, [0, 0], 3600, 40, 120), k(2.5, [0, 0], 800, 50, 150)] },
      { kind: 'photo', label: 'Phối cảnh', duration: 3, assetId: '', motion: 'pullOut', speed: 1 },
    ],
    overlays: [
      { kind: 'plot', name: 'Khu đất dự án', geojson: square(0.002), color: SKY, width: 3, start: 0.5, duration: 11 },
      { kind: 'pin', name: 'Trường học', geojson: point([0.012, 0.006]), color: MIST, start: 3.5, duration: 6 },
      { kind: 'pin', name: 'Chợ', geojson: point([-0.009, 0.01]), color: MIST, start: 4.5, duration: 5 },
      { kind: 'pin', name: 'Bệnh viện', geojson: point([0.006, -0.012]), color: MIST, start: 5.5, duration: 4 },
    ],
    texts: [
      title('Sống giữa tiện ích', 0.3, 2.6),
      { kind: 'stat', text: '3 PHÚT', sub: 'tới trường học', start: 4, duration: 2.5, anchor: { type: 'geo', offset: [0.012, 0.006] }, color: SKY, style: 'pin', enter: 'pop' },
      { kind: 'stat', text: '5 PHÚT', sub: 'tới bệnh viện', start: 6.5, duration: 2.5, anchor: { type: 'geo', offset: [0.006, -0.012] }, color: SKY, style: 'pin', enter: 'pop' },
    ],
    audio: [music(14.5)],
  },
  {
    id: 'duong-toi',
    name: 'Đường tới sân bay, cao tốc, trung tâm',
    description: 'Vẽ tuyến đường từ dự án tới một điểm quan trọng kèm thời gian di chuyển.',
    previewImage: esriSnapshot([PREVIEW_CENTER[0] + 0.03, PREVIEW_CENTER[1] + 0.01], 0.12),
    tags: ['Kết nối'],
    scenes: [
      { kind: 'map', label: 'Từ dự án', duration: 2.5, easing: 'easeInOut', keys: [k(0, [0, 0], 1200, 45), k(2.5, [0, 0], 6000, 30)] },
      { kind: 'map', label: 'Theo tuyến đường', duration: 5, easing: 'linear', keys: [k(0, [0, 0], 6000, 30, 20), k(5, [0.05, 0.025], 6500, 35, 40)] },
      { kind: 'map', label: 'Điểm đến', duration: 2.5, easing: 'easeInOut', keys: [k(0, [0.05, 0.025], 6500, 35, 40), k(2.5, [0.05, 0.025], 2000, 45, 60)] },
      { kind: 'photo', label: 'Phối cảnh', duration: 3, assetId: '', motion: 'pushIn', speed: 1 },
    ],
    overlays: [
      { kind: 'plot', name: 'Khu đất dự án', geojson: square(0.002), color: SKY, width: 3, start: 0, duration: 3 },
      { kind: 'route', name: 'Tuyến tới điểm đến', geojson: line([[0, 0], [0.012, 0.004], [0.025, 0.012], [0.04, 0.018], [0.05, 0.025]]), color: SKY, width: 5, start: 2.5, duration: 7.5, estimated: true, minutes: 15 },
    ],
    texts: [
      { kind: 'stat', text: '15 PHÚT', sub: 'tới điểm đến (ước tính)', start: 4, duration: 5, anchor: { type: 'screen', x: 0.5, y: 0.2 }, color: SKY, style: 'tilt', enter: 'pop' },
    ],
    audio: [music(13)],
  },
  {
    id: 'dat-nen',
    name: 'Lô đất nền',
    description: 'Viền lô đất, đường vào và diện tích, hợp với tin đăng đất nền.',
    previewImage: esriSnapshot([PREVIEW_CENTER[0] - 0.02, PREVIEW_CENTER[1] + 0.015], 0.012),
    tags: ['Đất nền'],
    scenes: [
      { kind: 'map', label: 'Toàn cảnh', duration: 3, easing: 'easeInOut', keys: [k(0, [0, 0], 6000), k(3, [0, 0], 1200, 30)] },
      { kind: 'map', label: 'Cận lô đất', duration: 5, easing: 'linear', keys: [k(0, [0, 0], 1200, 30, 0), k(5, [0, 0], 380, 55, 90)] },
      { kind: 'photo', label: 'Ảnh thực tế', duration: 3, assetId: '', motion: 'pan', speed: 1 },
    ],
    overlays: [
      { kind: 'plot', name: 'Lô đất', geojson: square(0.0006, 0.0001), color: SKY, width: 3, start: 2.5, duration: 5.5 },
      { kind: 'route', name: 'Đường vào', geojson: line([[-0.004, -0.002], [-0.0015, -0.0008], [-0.0006, -0.0005]]), color: MIST, width: 4, start: 4, duration: 4 },
    ],
    texts: [
      { kind: 'stat', text: '120 m²', sub: 'ngang 6 m', start: 4, duration: 4, anchor: { type: 'geo', offset: [0, 0.0009] }, color: SKY, style: 'pin', enter: 'pop' },
      { kind: 'price', text: '1,6 tỷ', sub: 'giá tham khảo', start: 8.2, duration: 2.8, anchor: { type: 'screen', x: 0.5, y: 0.8 }, color: MIST, style: 'tilt', enter: 'slide' },
    ],
    audio: [music(11)],
  },
  {
    id: 'mat-bang',
    name: 'Tour mặt bằng và các phòng',
    description: 'Đi từ mặt bằng tổng thể vào từng phòng bằng ảnh căn hộ mẫu.',
    previewImage: esriSnapshot([PREVIEW_CENTER[0] + 0.004, PREVIEW_CENTER[1] + 0.002], 0.006),
    tags: ['Căn hộ', 'Nội thất'],
    scenes: [
      { kind: 'map', label: 'Vị trí toà nhà', duration: 2.5, easing: 'easeInOut', keys: [k(0, [0, 0], 2500, 20), k(2.5, [0, 0], 500, 50, 30)] },
      { kind: 'photo', label: 'Mặt bằng', duration: 3, assetId: '', motion: 'pullOut', speed: 0.8 },
      { kind: 'photo', label: 'Phòng khách', duration: 2.5, assetId: '', motion: 'flyThrough', speed: 1 },
      { kind: 'photo', label: 'Bếp', duration: 2, assetId: '', motion: 'pan', speed: 1 },
      { kind: 'photo', label: 'Phòng ngủ', duration: 2.5, assetId: '', motion: 'pushIn', speed: 1 },
    ],
    overlays: [],
    texts: [
      title('Căn 2 phòng ngủ', 2.8, 2.5, '68 m²'),
      { kind: 'cta', text: 'Nhắn để nhận bảng giá', start: 10.5, duration: 2, anchor: { type: 'screen', x: 0.5, y: 0.82 }, color: MIST, style: 'tilt', enter: 'slide' },
    ],
    audio: [music(12.5)],
    landingStyle: 'zoomPhoto',
  },
  {
    id: 'tien-do',
    name: 'Tiến độ xây dựng',
    description: 'Cập nhật tiến độ công trình bằng ảnh chụp từng giai đoạn.',
    previewImage: esriSnapshot([PREVIEW_CENTER[0] - 0.006, PREVIEW_CENTER[1] - 0.004], 0.008),
    tags: ['Tiến độ'],
    scenes: [
      { kind: 'map', label: 'Vị trí công trường', duration: 3, easing: 'easeInOut', keys: [k(0, [0, 0], 4000, 10), k(3, [0, 0], 700, 50, 40)] },
      { kind: 'photo', label: 'Tháng trước', duration: 3, assetId: '', motion: 'pan', speed: 1 },
      { kind: 'photo', label: 'Hiện tại', duration: 3, assetId: '', motion: 'pushIn', speed: 1 },
    ],
    overlays: [{ kind: 'plot', name: 'Công trường', geojson: square(0.0015), color: SKY, width: 3, start: 1, duration: 2 }],
    texts: [
      title('Cập nhật tiến độ', 0.3, 2.5, 'Tháng này'),
      { kind: 'stat', text: 'Lên tầng 12', sub: 'đúng tiến độ', start: 6.3, duration: 2.5, anchor: { type: 'screen', x: 0.5, y: 0.78 }, color: SKY, style: 'tilt', enter: 'pop' },
    ],
    audio: [music(9)],
    landingStyle: 'cut',
  },
  {
    id: 'review-san-pham',
    category: 'review',
    name: 'Review sản phẩm',
    description: 'Mở đầu gây chú ý, cận cảnh từng điểm nổi bật, chốt bằng giá và lời khuyên.',
    previewImage: '',
    tags: ['Review', 'Sản phẩm'],
    scenes: [
      { kind: 'photo', label: 'Mở đầu', duration: 2, assetId: '', motion: 'pushIn', speed: 1.2 },
      { kind: 'photo', label: 'Toàn thân sản phẩm', duration: 2.5, assetId: '', motion: 'pan', speed: 1 },
      { kind: 'photo', label: 'Điểm nổi bật 1', duration: 2.5, assetId: '', motion: 'pushIn', speed: 1 },
      { kind: 'photo', label: 'Điểm nổi bật 2', duration: 2.5, assetId: '', motion: 'pullOut', speed: 1 },
      { kind: 'photo', label: 'Dùng thực tế', duration: 3, assetId: '', motion: 'flyThrough', speed: 1 },
      { kind: 'photo', label: 'Chốt giá', duration: 2.5, assetId: '', motion: 'pushIn', speed: 0.8 },
    ],
    overlays: [],
    texts: [
      title('Tên sản phẩm', 0.2, 2, 'Có đáng mua không?'),
      { kind: 'stat', text: '5.000 MAH', sub: 'pin dùng cả ngày', start: 4.8, duration: 2.4, anchor: { type: 'screen', x: 0.5, y: 0.74 }, color: SKY, style: 'tilt', enter: 'slide' },
      { kind: 'price', text: '7,9 triệu', sub: 'giá tham khảo', start: 12.8, duration: 2.2, anchor: { type: 'screen', x: 0.5, y: 0.8 }, color: MIST, style: 'tilt', enter: 'slide' },
    ],
    audio: [music(15)],
  },
  {
    id: 'review-dia-diem',
    category: 'place',
    name: 'Review quán, homestay, điểm đến',
    description: 'Bay tới vị trí trên bản đồ, hạ cánh vào không gian thật, gắn giá và giờ mở cửa.',
    previewImage: esriSnapshot([106.7, 10.776], 0.012),
    tags: ['Review', 'Địa điểm'],
    scenes: [
      { kind: 'map', label: 'Bay tới khu vực', duration: 3, easing: 'easeInOut', keys: [k(0, [0, 0], 9000), k(3, [0, 0], 1400, 35, 20)] },
      { kind: 'map', label: 'Ghim địa điểm', duration: 2, easing: 'easeInOut', keys: [k(0, [0, 0], 1400, 35, 20), k(2, [0, 0], 500, 55, 45)] },
      { kind: 'photo', label: 'Mặt tiền', duration: 2.5, assetId: '', motion: 'pushIn', speed: 1 },
      { kind: 'photo', label: 'Không gian', duration: 2.5, assetId: '', motion: 'flyThrough', speed: 1 },
      { kind: 'photo', label: 'Món hoặc phòng nổi bật', duration: 2.5, assetId: '', motion: 'pan', speed: 1 },
      { kind: 'photo', label: 'Chốt lại', duration: 2.5, assetId: '', motion: 'pullOut', speed: 1 },
    ],
    overlays: [{ kind: 'pin', name: 'Địa điểm', geojson: point([0, 0]), color: SKY, start: 3, duration: 2 }],
    texts: [
      title('Tên địa điểm', 0.3, 2.5, 'Địa chỉ'),
      { kind: 'stat', text: '7 GIỜ', sub: 'mở cửa mỗi sáng', start: 3.2, duration: 1.8, anchor: { type: 'geo', offset: [0.0004, 0.0006] }, color: SKY, style: 'pin', enter: 'pop' },
      { kind: 'price', text: 'Từ 45k', sub: 'mỗi người', start: 10.5, duration: 4, anchor: { type: 'screen', x: 0.5, y: 0.8 }, color: MIST, style: 'tilt', enter: 'slide' },
    ],
    audio: [music(15)],
  },
]

export const TEMPLATE_DEFS = DEFS

export function listTemplates(): Template[] {
  return DEFS.map((d) => ({
    id: d.id,
    category: d.category ?? 'bds',
    name: d.name,
    description: d.description,
    previewImage: d.previewImage,
    tags: d.tags,
    build: (center: LngLat) => instantiate(d, center),
  }))
}

export function getTemplate(id: string): Template | undefined {
  return listTemplates().find((t) => t.id === id)
}
