import { Copy, Trash } from '@phosphor-icons/react'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { findItem } from '../timeline'
import type { AudioItem, Overlay, Scene, TextItem } from '../../api/types'
import { AudioProps } from './AudioProps'
import { LandingProps } from './LandingProps'
import { MapSceneProps } from './MapSceneProps'
import { OverlayProps } from './OverlayProps'
import { PhotoSceneProps } from './PhotoSceneProps'
import { ProjectProps } from './ProjectProps'
import { TextProps } from './TextProps'
import { VideoSceneProps } from './VideoSceneProps'

function Multi({ n }: { n: number }) {
  const { t } = useT()
  const ed = useEditor.getState()
  return (
    <div className="flex flex-col gap-3 p-3">
      <p className="text-[13px] font-semibold text-fg">{t('insp.multi', { n })}</p>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => ed.duplicateSelected()} className="flex h-8 items-center justify-center gap-1.5 rounded-ctl border border-line-strong text-xs text-fg hover:bg-surface-2">
          <Copy size={14} />{t('insp.duplicate')}
        </button>
        <button type="button" onClick={() => ed.removeSelected()} className="flex h-8 items-center justify-center gap-1.5 rounded-ctl border border-line-strong text-xs text-fg hover:border-danger hover:text-danger">
          <Trash size={14} />{t('insp.delete')}
        </button>
      </div>
    </div>
  )
}

/** Nội dung panel Thuộc tính, đổi theo thứ đang chọn. */
export function Inspector() {
  const project = useEditor((s) => s.project)
  const selection = useEditor((s) => s.selection)
  const landing = useEditor((s) => s.landingSelected)
  if (!project) return null

  let body
  if (landing && project.landing) body = <LandingProps />
  else if (selection.length > 1) body = <Multi n={selection.length} />
  else if (selection.length === 1) {
    const ref = selection[0]
    const item = findItem(project, ref)
    if (!item) body = <ProjectProps />
    else if (ref.track === 'scenes') {
      const s = item as Scene
      body = s.kind === 'map' ? <MapSceneProps key={s.id} scene={s} /> : s.kind === 'video' ? <VideoSceneProps key={s.id} scene={s} /> : <PhotoSceneProps key={s.id} scene={s} />
    } else if (ref.track === 'texts') body = <TextProps key={item.id} item={item as TextItem} />
    else if (ref.track === 'overlays') body = <OverlayProps key={item.id} item={item as Overlay} />
    else body = <AudioProps key={item.id} item={item as AudioItem} />
  } else body = <ProjectProps />

  return <div className="flex min-h-0 flex-1 flex-col overflow-auto">{body}</div>
}
