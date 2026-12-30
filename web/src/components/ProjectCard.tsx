import { Copy, DotsThree, PencilSimple, Play, Trash } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getAssetUrl } from '../api/assets'
import type { Project } from '../api/types'
import { projectDuration } from '../editor/timeline'
import { esriSnapshot } from '../lib/esri'
import { formatDateVi, formatTimecode } from '../lib/format'
import { Badge } from '../ui/Chip'
import { Menu } from '../ui/Menu'
import { useT } from '../i18n'

interface Props {
  project: Project
  onRename?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
}

export function useCover(p: Project) {
  const [url, setUrl] = useState(() => p.cover ?? esriSnapshot(p.center, 0.025, 360, 450))
  useEffect(() => {
    setUrl(p.cover ?? esriSnapshot(p.center, 0.025, 360, 450))
    if (!p.coverAssetId) return
    let alive = true
    getAssetUrl(p.coverAssetId).then((u) => { if (alive && u) setUrl(u) })
    return () => { alive = false }
  }, [p])
  return url
}

export function ProjectCard({ project, onRename, onDuplicate, onDelete }: Props) {
  const cover = useCover(project)
  const { t } = useT()
  const to = `/du-an/${project.id}/sua`
  return (
    <article className="group relative flex flex-col">
      <Link to={to} className="relative block aspect-[4/5] overflow-hidden rounded-card border border-line bg-surface-2">
        <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute inset-0 flex items-center justify-center bg-[rgb(3_4_94/0.35)] opacity-0 transition-opacity group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mist text-navy"><Play size={18} weight="fill" /></span>
        </span>
      </Link>
      <div className="mt-2.5 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link to={to} className="block truncate text-sm font-semibold text-fg hover:text-accent">{project.name}</Link>
          <p className="mt-0.5 flex items-center gap-2 text-xs text-fg-3">
            <span className="num">{formatTimecode(projectDuration(project))}</span>
            <span>{t('card.edited', { date: formatDateVi(project.updatedAt) })}</span>
          </p>
        </div>
        <Badge tone={project.status === 'exported' ? 'accent' : 'neutral'}>{project.status === 'exported' ? t('common.exported') : t('common.draft')}</Badge>
        {(onRename || onDuplicate || onDelete) && (
          <Menu
            label={t('card.actions', { name: project.name })}
            trigger={({ toggle, open }) => (
              <button type="button" aria-label={t('card.actions', { name: project.name })} aria-expanded={open} onClick={toggle} className="-mr-1 flex h-6 w-6 items-center justify-center rounded-ctl text-fg-3 hover:bg-surface-2 hover:text-fg">
                <DotsThree size={18} weight="bold" />
              </button>
            )}
            items={[
              ...(onRename ? [{ label: t('card.rename'), icon: <PencilSimple size={15} />, onSelect: onRename }] : []),
              ...(onDuplicate ? [{ label: t('card.duplicate'), icon: <Copy size={15} />, onSelect: onDuplicate }] : []),
              ...(onDelete ? [{ label: t('common.delete'), icon: <Trash size={15} />, onSelect: onDelete, danger: true }] : []),
            ]}
          />
        )}
      </div>
    </article>
  )
}
