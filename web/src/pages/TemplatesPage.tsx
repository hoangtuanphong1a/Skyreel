import { ArrowRight, Package } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { listTemplates } from '../api/templates'
import type { Template } from '../api/types'
import { CreateProjectDialog } from '../components/CreateProjectDialog'
import { PREVIEW_CENTER } from '../api/templates'
import { projectDuration } from '../editor/timeline'
import { formatTimecode } from '../lib/format'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Chip'
import { useT } from '../i18n'

export function TemplateCard({ t, onUse, compact, featured }: { t: Template; onUse: () => void; compact?: boolean; featured?: boolean }) {
  const { t: tr, tc } = useT()
  const info = useMemo(() => {
    const b = t.build(PREVIEW_CENTER)
    return { dur: projectDuration({ ...b, id: '', name: '', address: '', createdAt: 0, updatedAt: 0 }), maps: b.scenes.filter((s) => s.kind === 'map').length, photos: b.scenes.filter((s) => s.kind === 'photo').length }
  }, [t])
  return (
    <article className="raised group flex h-full flex-col overflow-hidden rounded-card">
      <div className={featured ? 'relative min-h-[220px] flex-1 overflow-hidden' : compact ? 'relative aspect-[16/7] overflow-hidden' : 'relative aspect-[4/3] overflow-hidden'}>
        {t.previewImage
          ? <img src={t.previewImage} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          : <div className="contour-bg absolute inset-0 flex items-center justify-center bg-accent-soft text-accent"><Package size={40} weight="duotone" /></div>}
      </div>
      <div className={featured ? 'flex flex-col p-5' : 'flex flex-1 flex-col p-4'}>
        <div className="flex flex-wrap gap-1.5">{t.tags.map((g) => <Badge key={g}>{tc(g)}</Badge>)}</div>
        <h3 className="mt-2.5 font-semibold leading-snug">{tc(t.name)}</h3>
        {!compact && <p className="mt-1 text-sm text-fg-2">{tc(t.description)}</p>}
        <p className="mt-2 text-xs text-fg-3 num">{tr('templates.meta', { dur: formatTimecode(info.dur), maps: info.maps, photos: info.photos })}</p>
        <Button variant={compact ? 'ghost' : 'primary'} size="sm" className="mt-4 self-start" onClick={onUse}>{tr('templates.use')} <ArrowRight size={14} /></Button>
      </div>
    </article>
  )
}

export function TemplatesPage() {
  const [using, setUsing] = useState<Template | null>(null)
  const list = listTemplates()
  const { t } = useT()
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('templates.title')}</h1>
      <p className="mt-1 max-w-2xl text-sm text-fg-2">{t('templates.sub')}</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => <TemplateCard key={t.id} t={t} onUse={() => setUsing(t)} />)}
      </div>
      <CreateProjectDialog template={using} onClose={() => setUsing(null)} />
    </div>
  )
}
