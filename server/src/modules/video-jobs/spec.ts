/**
 * Spec của kiểu video "can-ho": dữ liệu engine/styles/can-ho/compose.html đọc để dựng video.
 * Đường dẫn ảnh tính tương đối theo thư mục chứa spec.json (engine/render.mjs tự đổi ra file://).
 * Giữ đồng bộ với docs/superpowers/plans/2026-12-23-video-agent.md.
 */
export interface VideoSpec {
  style: 'can-ho';
  fps?: number;
  place?: {
    label?: string;
    /** [kinh độ, vĩ độ] */
    center?: [number, number];
    note?: string;
    credit?: string;
    /** Ảnh vệ tinh tĩnh theo mức zoom (engine/satellite.mjs chụp), compose ghép thành cảnh bay xuống. */
    stills?: SatStills;
    /** Cách cũ: chuỗi khung vệ tinh đã quay sẵn. Có stills thì bỏ qua. */
    frames?: { pattern: string; count: number; fps: number; landAt?: number };
  };
  title?: [string, string?];
  hero?: { img: string; chip?: string; lines?: [string, string?] };
  plan?: { img?: string; floor?: string; chip?: string; caption?: string; floorCaption?: string; headline?: [string, string?] };
  /** box: [x, y, rộng, cao] theo tỉ lệ 0..1 của ảnh layout; thiếu thì chỉ chiếu ảnh phòng. */
  rooms?: { name: string; img?: string; box?: [number, number, number, number] }[];
  roomsNote?: string;
  price?: { code?: string; label?: string; value: string; unit?: string };
  specs?: [string, string][];
}

export interface SatStills {
  levels: { z: number; img: string }[];
  zStart: number;
  zEnd: number;
  dur?: number;
  landAt?: number;
}

/** Vai trò một ảnh khách gửi, theo thứ tự upload. */
export type ImageRole =
  | { kind: 'hero' }
  | { kind: 'floor' }
  | { kind: 'layout' }
  | { kind: 'room'; name: string }
  | { kind: 'unknown' };
