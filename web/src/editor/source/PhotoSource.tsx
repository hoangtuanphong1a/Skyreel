import { CheckCircle, Plus } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { addAsset, ASSET_LABELS, listAssets, updateAssetLabel } from '../../api/assets'
import type { Asset, AssetLabel } from '../../api/types'
import { ImageDrop } from '../../components/ImageDrop'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { Dropdown } from '../../ui/Dropdown'
import { toast } from '../../ui/Toast'
import { useEditor } from '../store'
import { useAssetUrl } from '../timeline/Clip'
import { dropPhoto } from './actions'

/** Kiểu dữ liệu kéo thả từ thư viện ảnh sang track V1. */
export const ASSET_DRAG_TYPE = 'application/x-skyreel-asset'

const labelOf = (v: AssetLabel) => ASSET_LABELS.find((l) => l.value === v)?.label ?? v

/** Thả một ảnh vào video tại playhead (hoặc thời điểm t). */
export function placePhoto(assetId: string, label: string, t?: number) {
  const ed = useEditor.getState()
  let id = ''
  ed.apply((p) => { const r = dropPhoto(p, assetId, label, t ?? ed.playhead); id = r.id; return r.project }, 'Thêm ảnh')
  ed.select([{ track: 'scenes', id }])
}

function Tile({ asset, used, onLabel }: { asset: Asset; used: boolean; onLabel(l: AssetLabel): void }) {
  const { t, tc } = useT()
  const url = useAssetUrl(asset.id)
  return (
    <figure data-testid="photo-tile" className={cx('group flex flex-col gap-1 rounded-ctl border p-1', used ? 'border-accent' : 'border-line')}>
      <div
        draggable
        onDragStart={(e) => { e.dataTransfer.setData(ASSET_DRAG_TYPE, JSON.stringify({ id: asset.id, label: labelOf(asset.label) })); e.dataTransfer.effectAllowed = 'copy' }}
        className="relative aspect-[4/3] cursor-grab overflow-hidden rounded-[4px] bg-surface-3 active:cursor-grabbing"
      >
        {url && <img src={url} alt={asset.name} draggable={false} className="h-full w-full object-cover" />}
        {used && <CheckCircle size={16} weight="fill" aria-label={t('src.photoUsed')} className="absolute left-1 top-1 text-accent drop-shadow" />}
        <button type="button" aria-label={t('src.photoAdd', { name: asset.name })} onClick={() => placePhoto(asset.id, labelOf(asset.label))}
          className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-accent text-accent-fg opacity-0 shadow transition-opacity group-hover:opacity-100 focus-visible:opacity-100">
          <Plus size={13} weight="bold" />
        </button>
      </div>
      <Dropdown size="sm" label={t('src.photoLabel')} value={asset.label} onChange={onLabel}
        options={ASSET_LABELS.map((l) => ({ value: l.value, label: tc(l.label) }))} />
    </figure>
  )
}

export function PhotoSource() {
  const { t } = useT()
  const project = useEditor((s) => s.project)!
  const [assets, setAssets] = useState<Asset[] | null>(null)

  const reload = useCallback(() => { listAssets(project.id).then(setAssets) }, [project.id])
  useEffect(reload, [reload])

  const used = new Set([...project.scenes.flatMap((s) => (s.kind === 'photo' && s.assetId ? [s.assetId] : [])), ...project.texts.flatMap((x) => (x.assetId ? [x.assetId] : []))])

  const upload = async (files: File[]) => {
    for (const f of files) {
      try { await addAsset(project.id, f) } catch { toast(t('src.uploadFail', { name: f.name }), 'error') }
    }
    reload()
  }

  const relabel = async (a: Asset, label: AssetLabel) => {
    await updateAssetLabel(a.id, label)
    setAssets((list) => list?.map((x) => (x.id === a.id ? { ...x, label } : x)) ?? null)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto p-2.5">
      <ImageDrop compact onFiles={upload} />
      <p className="text-[11px] leading-snug text-fg-3">{t('src.photosHint')}</p>
      {assets && !assets.length && <p className="text-xs text-fg-3">{t('src.noPhotos')}</p>}
      <div className="grid grid-cols-2 gap-1.5">
        {assets?.map((a) => <Tile key={a.id} asset={a} used={used.has(a.id)} onLabel={(l) => relabel(a, l)} />)}
      </div>
    </div>
  )
}
