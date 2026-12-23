import { del, get, set, stores, uid, values } from './db'
import { currentPlan } from './user'
import { UploadError, type Asset, type AssetLabel } from './types'

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_FILE_BYTES = 25 * 1024 * 1024

export const ASSET_LABELS: { value: AssetLabel; label: string }[] = [
  { value: 'phoi-canh', label: 'Phối cảnh' },
  { value: 'mat-bang', label: 'Mặt bằng' },
  { value: 'can-mau', label: 'Căn mẫu' },
  { value: 'tien-ich', label: 'Tiện ích' },
  { value: 'khac', label: 'Khác' },
]

async function measure(file: Blob): Promise<{ width: number; height: number }> {
  try {
    const bmp = await createImageBitmap(file)
    const r = { width: bmp.width, height: bmp.height }
    bmp.close()
    return r
  } catch {
    return { width: 0, height: 0 }
  }
}

export async function storageUsedBytes(): Promise<number> {
  const all = (await values(stores.assets)) as Asset[]
  return all.reduce((s, a) => s + a.size, 0)
}

/** Kiểm tra loại và cỡ file (không cần dự án). Ném UploadError. */
export function validateFile(file: File) {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new UploadError('type', 'Chỉ nhận ảnh JPG, PNG hoặc WebP')
  if (file.size > MAX_FILE_BYTES) throw new UploadError('size', 'Ảnh lớn hơn 25 MB, hãy giảm dung lượng rồi thử lại')
}

export async function addAsset(projectId: string, file: File, label: AssetLabel = 'khac'): Promise<Asset> {
  validateFile(file)
  const plan = await currentPlan()
  if ((await storageUsedBytes()) + file.size > plan.storageMb * 1024 * 1024) {
    throw new UploadError('quota', `Đã hết dung lượng gói ${plan.name} (${plan.storageMb >= 1000 ? plan.storageMb / 1000 + ' GB' : plan.storageMb + ' MB'})`)
  }
  const { width, height } = await measure(file)
  const asset: Asset = { id: uid('a_'), projectId, name: file.name, label, blob: file, type: file.type, size: file.size, width, height, createdAt: Date.now() }
  await set(asset.id, asset, stores.assets)
  return asset
}

export async function listAssets(projectId?: string): Promise<Asset[]> {
  const all = (await values(stores.assets)) as Asset[]
  return all.filter((a) => !projectId || a.projectId === projectId).sort((a, b) => b.createdAt - a.createdAt)
}

export async function getAsset(id: string): Promise<Asset | undefined> {
  return get<Asset>(id, stores.assets)
}

export async function updateAssetLabel(id: string, label: AssetLabel) {
  const a = await getAsset(id)
  if (a) await set(id, { ...a, label }, stores.assets)
}

const urlCache = new Map<string, string>()
export async function getAssetUrl(id: string): Promise<string | null> {
  if (urlCache.has(id)) return urlCache.get(id)!
  const a = await getAsset(id)
  if (!a) return null
  const url = URL.createObjectURL(a.blob)
  urlCache.set(id, url)
  return url
}

export async function deleteAsset(id: string) {
  const url = urlCache.get(id)
  if (url) { URL.revokeObjectURL(url); urlCache.delete(id) }
  await del(id, stores.assets)
}

export async function deleteAssetsOf(projectId: string) {
  for (const a of await listAssets(projectId)) await deleteAsset(a.id)
}
