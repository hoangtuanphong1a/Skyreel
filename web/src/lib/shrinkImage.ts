/** Giới hạn cho bản lưu vào Tệp: Tệp chặn file trên 25 MB, server tạo video nhận mỗi ảnh tối đa 10 MB. */
export const LIBRARY_MAX_SIDE = 3840
export const LIBRARY_MAX_BYTES = 10 * 1024 * 1024

/** Kích thước mới để cạnh dài không vượt maxSide, giữ tỉ lệ; ảnh nhỏ hơn thì giữ nguyên. */
export function fitSize(w: number, h: number, maxSide: number): { w: number; h: number } {
  const k = Math.min(1, maxSide / Math.max(w, h))
  return { w: Math.round(w * k), h: Math.round(h * k) }
}

/** Nén ảnh làm nét thành JPEG vừa thư viện Tệp: cạnh dài ≤ 3840 px, ≤ 10 MB (hạ chất lượng dần từ 0,9 tới 0,5). */
export async function shrinkForLibrary(blob: Blob, name: string): Promise<File> {
  const bmp = await createImageBitmap(blob)
  const { w, h } = fitSize(bmp.width, bmp.height, LIBRARY_MAX_SIDE)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  let out: Blob | null = null
  for (let q = 0.9; q >= 0.5 - 1e-9; q -= 0.1) {
    out = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', q))
    if (out && out.size <= LIBRARY_MAX_BYTES) break
  }
  if (!out) throw new Error('Không nén được ảnh')
  return new File([out], name.replace(/\.[^.]+$/, '') + '-net.jpg', { type: 'image/jpeg' })
}

/** Ảnh tải trên mạng thường đã bị phóng to và nén nhiều lần, ít chi tiết thật hơn kích thước khung.
 *  Thu cạnh dài về 1/4 (không dưới 256 px) rồi phóng x4: ảnh ra bằng cỡ gốc nhưng sạch hơn hẳn và nhanh hơn nhiều. */
export const WEB_MIN_SIDE = 256
export function webInputSize(w: number, h: number): { w: number; h: number } {
  const long = Math.max(w, h)
  return fitSize(w, h, Math.max(Math.min(long, WEB_MIN_SIDE), Math.round(long / 4)))
}

/** Thu nhỏ ảnh theo webInputSize (lọc chất lượng cao của trình duyệt), trả PNG để không nén thêm lần nữa. */
export async function shrinkForWeb(file: File): Promise<File> {
  const src = await createImageBitmap(file)
  const { w, h } = webInputSize(src.width, src.height)
  src.close()
  const bmp = await createImageBitmap(file, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' })
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bmp, 0, 0)
  bmp.close()
  const out = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
  if (!out) throw new Error('Không thu nhỏ được ảnh')
  return new File([out], file.name.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' })
}
