import { formatNumberVi, formatTimecode, formatVnd, stripDiacritics } from './format'

describe('formatNumberVi', () => {
  it('dùng dấu chấm ngăn nghìn', () => {
    expect(formatNumberVi(1200)).toBe('1.200')
    expect(formatNumberVi(1990000)).toBe('1.990.000')
  })
  it('dùng dấu phẩy thập phân', () => {
    expect(formatNumberVi(2.8, 1)).toBe('2,8')
    expect(formatNumberVi(12.4, 1)).toBe('12,4')
  })
})

describe('formatTimecode', () => {
  it('mm:ss.d', () => {
    expect(formatTimecode(6.2)).toBe('00:06.2')
    expect(formatTimecode(65)).toBe('01:05.0')
    expect(formatTimecode(0)).toBe('00:00.0')
  })
  it('kẹp số âm về 0', () => {
    expect(formatTimecode(-3)).toBe('00:00.0')
  })
})

describe('formatVnd', () => {
  it('thêm đ', () => {
    expect(formatVnd(299000)).toBe('299.000đ')
    expect(formatVnd(0)).toBe('0đ')
  })
})

describe('stripDiacritics', () => {
  it('bỏ dấu tiếng Việt và chữ đ', () => {
    expect(stripDiacritics('Căn hộ Đồng Nai')).toBe('can ho dong nai')
  })
})
