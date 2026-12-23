import { ASPECTS, aspectInfo, fitAspect } from './aspects'

it('có đủ 4 định dạng', () => {
  expect(ASPECTS.map((a) => a.value)).toEqual(['9:16', '4:5', '1:1', '16:9'])
})

it('fitAspect giữ tỉ lệ trong hộp', () => {
  expect(fitAspect('9:16', 400, 480)).toEqual({ width: 270, height: 480 })
  expect(fitAspect('16:9', 400, 480)).toEqual({ width: 400, height: 225 })
  expect(fitAspect('1:1', 400, 480)).toEqual({ width: 400, height: 400 })
  expect(aspectInfo('4:5').where).toContain('Facebook')
})
