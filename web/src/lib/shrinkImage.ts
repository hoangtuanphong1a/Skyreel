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
