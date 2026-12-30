import { inkFor, wrap } from './card'
it('xuống dòng theo từ, từ quá dài vẫn giữ nguyên', () => {
  const w = (s: string) => s.length
  expect(wrap('Căn hộ ven sông', 8, w)).toEqual(['Căn hộ', 'ven sông'])
  expect(wrap('Nghiêngngả quá', 5, w)).toEqual(['Nghiêngngả', 'quá'])
  expect(wrap('', 5, w)).toEqual([''])
})
it('nền sáng thì chữ tối', () => { expect([inkFor('#caf0f8'), inkFor('#03045e')]).toEqual(['#03045e', '#f7fbfd']) })
