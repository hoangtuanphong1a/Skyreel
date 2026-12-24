import { fitSize, webInputSize } from './shrinkImage'

it('thu cạnh dài về giới hạn, giữ tỉ lệ', () => {
  expect(fitSize(8000, 4000, 3840)).toEqual({ w: 3840, h: 1920 })
  expect(fitSize(3000, 9000, 3840)).toEqual({ w: 1280, h: 3840 })
})

it('ảnh đã nhỏ hơn giới hạn thì giữ nguyên', () => {
  expect(fitSize(1000, 500, 3840)).toEqual({ w: 1000, h: 500 })
})

describe('webInputSize', () => {
  it('thu cạnh dài về 1/4, giữ tỉ lệ', () => {
    expect(webInputSize(736, 731)).toEqual({ w: 256, h: 254 })
    expect(webInputSize(1080, 1920)).toEqual({ w: 270, h: 480 })
  })
  it('không thu dưới 256 px, ảnh nhỏ sẵn giữ nguyên', () => {
    expect(webInputSize(800, 600)).toEqual({ w: 256, h: 192 })
    expect(webInputSize(200, 150)).toEqual({ w: 200, h: 150 })
  })
})
