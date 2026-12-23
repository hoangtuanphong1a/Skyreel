import { resetAll, set, stores } from './db'
import { createProject, deleteProject, duplicateProject, getProject, listProjects, renameProject, saveProject } from './projects'
import { addAsset, listAssets } from './assets'
import { signInAs } from '../test/fakeUser'
import { DataError, LimitError } from './types'

const input = { name: 'A', address: 'x', center: [107, 10.8] as [number, number], templateId: 've-tinh-can-ho' }

beforeEach(async () => {
  await resetAll()
  signInAs('day')
})

it('tạo, đọc, đổi tên giữ dấu', async () => {
  const p = await createProject(input)
  expect((await getProject(p.id)).name).toBe('A')
  await renameProject(p.id, 'Căn hộ Đồng Nai')
  expect((await getProject(p.id)).name).toBe('Căn hộ Đồng Nai')
})

it('dựng cảnh từ mẫu quanh tâm dự án', async () => {
  const p = await createProject(input)
  expect(p.scenes.length).toBeGreaterThan(0)
  const first = p.scenes[0]
  expect(first.kind).toBe('map')
  if (first.kind === 'map') expect(first.keys[0].center).toEqual([107, 10.8])
  expect(p.landing).not.toBeNull()
})

it('gói Ngày tối đa 2 dự án, lên gói Tuần thì tạo tiếp được', async () => {
  await createProject(input); await createProject(input)
  await expect(createProject(input)).rejects.toBeInstanceOf(LimitError)
  signInAs('week')
  await expect(createProject(input)).resolves.toBeTruthy()
})

it('chưa có gói hoặc gói hết hạn thì về Free: tối đa 1 dự án', async () => {
  signInAs(null)
  await expect(createProject(input)).resolves.toBeTruthy()
  await expect(createProject(input)).rejects.toThrow('Gói Free tạo tối đa 1 dự án')
  signInAs('year', { planExpiresAt: new Date(Date.now() - 1000).toISOString() })
  await expect(createProject(input)).rejects.toBeInstanceOf(LimitError)
})

it('admin không cần gói', async () => {
  signInAs(null, { role: 'ADMIN' })
  await expect(createProject(input)).resolves.toBeTruthy()
})

it('danh sách xếp mới sửa trước', async () => {
  const a = await createProject({ ...input, name: 'Cũ' })
  await new Promise((r) => setTimeout(r, 5))
  await createProject({ ...input, name: 'Mới' })
  await new Promise((r) => setTimeout(r, 5))
  await saveProject({ ...(await getProject(a.id)) })
  expect((await listProjects()).map((p) => p.name)).toEqual(['Cũ', 'Mới'])
})

it('bản ghi hỏng hoặc sai phiên bản → DataError', async () => {
  await set('bad', { id: 'bad', schemaVersion: 0, name: 'x' }, stores.projects)
  await expect(getProject('bad')).rejects.toBeInstanceOf(DataError)
  await expect(getProject('khong-co')).rejects.toBeInstanceOf(DataError)
  // listProjects bỏ qua bản ghi hỏng thay vì ném lỗi
  expect(await listProjects()).toEqual([])
})

it('nhân bản và xoá kèm asset', async () => {
  const p = await createProject(input)
  const copy = await duplicateProject(p.id)
  expect(copy.name).toBe('A (bản sao)')
  expect(copy.id).not.toBe(p.id)
  await addAsset(p.id, new File([new Uint8Array(10)], 'a.jpg', { type: 'image/jpeg' }), 'khac')
  expect(await listAssets(p.id)).toHaveLength(1)
  await deleteProject(p.id)
  expect(await listAssets(p.id)).toHaveLength(0)
  await expect(getProject(p.id)).rejects.toBeInstanceOf(DataError)
})
