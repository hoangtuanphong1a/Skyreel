/** Số kiểu Việt: 1.200 ; 2,8 */
export function formatNumberVi(n: number, decimals = 0): string {
  const fixed = Math.abs(n).toFixed(decimals)
  const [int, frac] = fixed.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return (n < 0 ? '-' : '') + grouped + (frac ? ',' + frac : '')
}

/** 6.2 -> "00:06.2" */
export function formatTimecode(sec: number): string {
  const s = Math.max(0, sec)
  const tenths = Math.round(s * 10)
  const m = Math.floor(tenths / 600)
  const rest = (tenths % 600) / 10
  return `${String(m).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`
}

export function formatVnd(n: number): string {
  return formatNumberVi(n) + 'đ'
}

/** Dùng cho tìm kiếm không phân biệt dấu */
export function stripDiacritics(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

export function formatDateVi(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

export function formatBytes(b: number): string {
  if (b < 1024 * 1024) return formatNumberVi(b / 1024, 0) + ' KB'
  if (b < 1024 * 1024 * 1024) return formatNumberVi(b / 1024 / 1024, 1) + ' MB'
  return formatNumberVi(b / 1024 / 1024 / 1024, 1) + ' GB'
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}
