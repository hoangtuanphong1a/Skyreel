import { resetAll, set, stores } from './db'
import { createProject, deleteProject, duplicateProject, getProject, listProjects, renameProject, saveProject } from './projects'
import { addAsset, listAssets } from './assets'
import { setPlan, signIn } from './user'
import { DataError, LimitError } from './types'

const input = { name: 'A', address: 'x', center: [107, 10.8] as [number, number], templateId: 've-tinh-can-ho' }

beforeEach(async () => {
  await resetAll()
  await signIn('test@skyreel.local')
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

it('gói Miễn phí tối đa 3 dự án', async () => {
  await createProject(input); await createProject(input); await createProject(input)
  await expect(createProject(input)).rejects.toBeInstanceOf(LimitError)
  await setPlan('basic')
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
