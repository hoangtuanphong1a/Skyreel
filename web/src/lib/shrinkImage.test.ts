import { fitSize } from './shrinkImage'

it('thu cạnh dài về giới hạn, giữ tỉ lệ', () => {
  expect(fitSize(8000, 4000, 3840)).toEqual({ w: 3840, h: 1920 })
  expect(fitSize(3000, 9000, 3840)).toEqual({ w: 1280, h: 3840 })
})

it('ảnh đã nhỏ hơn giới hạn thì giữ nguyên', () => {
  expect(fitSize(1000, 500, 3840)).toEqual({ w: 1000, h: 500 })
})
