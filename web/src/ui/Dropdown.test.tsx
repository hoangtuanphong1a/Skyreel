import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dropdown } from './Dropdown'

const opts = [
  { value: 'a', label: 'Tất cả' },
  { value: 'b', label: 'Nháp' },
  { value: 'c', label: 'Đã xuất' },
]

it('chọn bằng bàn phím và không dùng <select>', async () => {
  const onChange = vi.fn()
  const { container } = render(<Dropdown label="Trạng thái" value="a" options={opts} onChange={onChange} />)
  expect(container.querySelector('select')).toBeNull()
  const btn = screen.getByRole('button', { name: /Trạng thái/ })
  await userEvent.click(btn)
  expect(screen.getByRole('listbox')).toBeInTheDocument()
  await userEvent.keyboard('{ArrowDown}{Enter}')
  expect(onChange).toHaveBeenCalledWith('b')
  expect(screen.queryByRole('listbox')).toBeNull()
})

it('Escape đóng menu không đổi giá trị', async () => {
  const onChange = vi.fn()
  render(<Dropdown label="Trạng thái" value="a" options={opts} onChange={onChange} />)
  await userEvent.click(screen.getByRole('button', { name: /Trạng thái/ }))
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(onChange).not.toHaveBeenCalled()
})

it('click vào option', async () => {
  const onChange = vi.fn()
  render(<Dropdown label="Trạng thái" value="a" options={opts} onChange={onChange} />)
  await userEvent.click(screen.getByRole('button', { name: /Trạng thái/ }))
  await userEvent.click(screen.getByRole('option', { name: 'Đã xuất' }))
  expect(onChange).toHaveBeenCalledWith('c')
})
