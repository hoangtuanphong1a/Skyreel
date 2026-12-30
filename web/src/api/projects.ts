import { del, get, set, stores, uid, values } from './db'
import { deleteAssetsOf } from './assets'
import { deleteMediaOf } from './media'
import { currentPlan } from './user'
import { getTemplate, listTemplates } from './templates'
import { DataError, LimitError, type Aspect, type LngLat, type Project } from './types'

export function validateProject(raw: unknown): Project {
  const p = raw as Partial<Project> | undefined
  if (
    !p || typeof p !== 'object' || p.schemaVersion !== 1 || typeof p.id !== 'string' || typeof p.name !== 'string' ||
    !Array.isArray(p.center) || !Array.isArray(p.scenes) || !Array.isArray(p.overlays) || !Array.isArray(p.texts) || !Array.isArray(p.audio)
  ) {
    throw new DataError('Không mở được dự án: dữ liệu hỏng hoặc thuộc phiên bản cũ')
  }
  return p as Project
}

export async function listProjects(): Promise<Project[]> {
  const all = await values(stores.projects)
  const ok: Project[] = []
  for (const r of all) {
    try { ok.push(validateProject(r)) } catch { /* bỏ qua bản ghi hỏng */ }
  }
  return ok.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getProject(id: string): Promise<Project> {
  const raw = await get(id, stores.projects)
  if (raw === undefined) throw new DataError('Không mở được dự án: không tìm thấy')
  return validateProject(raw)
}

export async function saveProject(p: Project): Promise<Project> {
  const next = { ...p, updatedAt: Math.max(Date.now(), p.updatedAt + 1) }
  await set(p.id, next, stores.projects)
  return next
}

async function assertCanCreate() {
  const plan = await currentPlan()
  if (plan.maxProjects !== null && (await listProjects()).length >= plan.maxProjects) {
    throw new LimitError(`Gói ${plan.name} tạo tối đa ${plan.maxProjects} dự án`)
  }
}

export interface CreateInput { name: string; address: string; center: LngLat; templateId: string; aspect?: Aspect }

export async function createProject(input: CreateInput): Promise<Project> {
  await assertCanCreate()
  const tpl = getTemplate(input.templateId) ?? listTemplates()[0]
  const now = Date.now()
  const p: Project = { ...tpl.build(input.center), ...(input.aspect ? { aspect: input.aspect } : {}), id: uid('p_'), name: input.name.trim() || 'Dự án chưa đặt tên', address: input.address, createdAt: now, updatedAt: now }
  await set(p.id, p, stores.projects)
  return p
}

/** Dự án trống để cắt ghép video có sẵn: không cần địa chỉ hay mẫu. */
export async function createVideoProject(name: string): Promise<Project> {
  await assertCanCreate()
  const now = Date.now()
  const p: Project = {
    id: uid('p_'), schemaVersion: 1, name, address: '', center: [106.7, 10.776], aspect: '9:16', scenes: [], overlays: [], texts: [], audio: [],
    landing: null, status: 'draft', createdAt: now, updatedAt: now,
  }
  await set(p.id, p, stores.projects)
  return p
}

export async function duplicateProject(id: string): Promise<Project> {
  await assertCanCreate()
  const src = await getProject(id)
  const now = Date.now()
  const copy: Project = { ...structuredClone(src), id: uid('p_'), name: `${src.name} (bản sao)`, status: 'draft', createdAt: now, updatedAt: now }
  await set(copy.id, copy, stores.projects)
  return copy
}

export async function renameProject(id: string, name: string) {
  const p = await getProject(id)
  return saveProject({ ...p, name: name.trim() || p.name })
}

export async function deleteProject(id: string) {
  await deleteAssetsOf(id)
  await deleteMediaOf(id, await listProjects())
  await del(id, stores.projects)
}

/** Gán ảnh vào các cảnh ảnh còn trống theo thứ tự. Ảnh thừa thì thêm cảnh mới ở cuối. */
export function fillPhotoSlots(p: Project, assetIds: string[]): Project {
  const queue = [...assetIds]
  const scenes = p.scenes.map((s) => (s.kind === 'photo' && !s.assetId && queue.length ? { ...s, assetId: queue.shift()! } : s))
  let t = scenes.reduce((m, s) => Math.max(m, s.start + s.duration), 0)
  for (const id of queue) {
    scenes.push({ id: 'sc_' + id, kind: 'photo', start: t, duration: 2.5, assetId: id, motion: 'pushIn', speed: 1, label: 'Ảnh dự án' })
    t += 2.5
  }
  return { ...p, scenes, coverAssetId: p.coverAssetId ?? assetIds[0] }
}
