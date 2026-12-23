import { FilmSlate, ImageSquare, Trash } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { ASSET_LABELS, deleteAsset, getAssetUrl, listAssets, storageUsedBytes, updateAssetLabel } from '../api/assets'
import { listProjects } from '../api/projects'
import type { Asset, AssetLabel, Project } from '../api/types'
import { useUser } from '../app/session'
import { formatBytes } from '../lib/format'
import { Button } from '../ui/Button'
import { Soon } from '../ui/Chip'
import { Dropdown } from '../ui/Dropdown'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'
import { useT } from '../i18n'

function AssetTile({ a, onChange }: { a: Asset; onChange: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const { t, tc } = useT()
  useEffect(() => { getAssetUrl(a.id).then(setUrl) }, [a.id])
  return (
    <div className="flex flex-col gap-2">
      <div className="aspect-square overflow-hidden rounded-card border border-line bg-surface-2">
        {url ? <img src={url} alt={a.name} className="h-full w-full object-cover" /> : <Skeleton className="h-full w-full" />}
      </div>
      <p className="truncate text-xs text-fg-2" title={a.name}>{a.name}</p>
      <div className="flex items-center gap-1">
        <Dropdown<AssetLabel> size="sm" label={t('files.labelAria')} value={a.label} options={ASSET_LABELS.map((o) => ({ ...o, label: tc(o.label) }))} onChange={async (v) => { await updateAssetLabel(a.id, v); onChange() }} className="flex-1" />
        <Button variant="subtle" size="sm" icon aria-label={t('files.removeAria', { name: a.name })} onClick={async () => { await deleteAsset(a.id); onChange() }}><Trash size={14} /></Button>
      </div>
    </div>
  )
}

export function FilesPage() {
  const { plan } = useUser()
  const { t } = useT()
  const [assets, setAssets] = useState<Asset[] | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [used, setUsed] = useState(0)
  const load = useCallback(async () => {
    const [a, p, u] = await Promise.all([listAssets(), listProjects(), storageUsedBytes()])
    setAssets(a); setProjects(p); setUsed(u)
  }, [])
  useEffect(() => { load() }, [load])

  const limitBytes = plan.storageMb * 1024 * 1024
  const pct = Math.min(100, (used / limitBytes) * 100)
  const groups = projects.map((p) => ({ p, items: (assets ?? []).filter((a) => a.projectId === p.id) })).filter((g) => g.items.length)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-end gap-6">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold tracking-tight">{t('files.title')}</h1>
          <p className="mt-1 text-sm text-fg-2">{t('files.sub')}</p>
        </div>
        <div className="w-full sm:w-72">
          <div className="flex justify-between text-xs text-fg-2"><span>{t('files.storage')}</span><span className="num">{formatBytes(used)} / {formatBytes(limitBytes)}</span></div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={t('files.storageAria')}>
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-base font-semibold">{t('files.photos')}</h2>
        {!assets ? (
          <div className="mt-4 grid grid-cols-3 gap-4 md:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
        ) : groups.length === 0 ? (
          <EmptyState className="mt-4" icon={<ImageSquare size={22} />} title={t('files.noPhotos')} hint={t('files.noPhotosHint')} />
        ) : (
          groups.map(({ p, items }) => (
            <div key={p.id} className="mt-6">
              <p className="text-sm font-medium text-fg-2">{p.name} <span className="num text-fg-3">({items.length})</span></p>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {items.map((a) => <AssetTile key={a.id} a={a} onChange={load} />)}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-base font-semibold">{t('files.exported')} <Soon /></h2>
        <EmptyState className="mt-4" icon={<FilmSlate size={22} />} title={t('files.noExport')} hint={t('files.noExportHint')} />
      </section>
    </div>
  )
}
