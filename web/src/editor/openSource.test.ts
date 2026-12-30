import { openSource, useLayout } from './layout'
import { useUi } from './uiStore'

const at = (w: number) => Object.defineProperty(window, 'innerWidth', { value: w, configurable: true })

it('màn hẹp: mở tab thì ngăn kéo trái bật ra; màn rộng: hiện lại cột trái đang ẩn', () => {
  at(1100); openSource({ sourceTab: 'effects' })
  expect(useUi.getState()).toMatchObject({ sourceTab: 'effects', drawer: 'left' })
  at(1536); useLayout.setState({ leftOpen: false }); openSource({ sourceTab: 'stickers' })
  expect(useUi.getState()).toMatchObject({ sourceTab: 'stickers', drawer: null })
  expect(useLayout.getState().leftOpen).toBe(true)
})
