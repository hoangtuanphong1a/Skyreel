import { topRes } from '../export/build'
import { WarningCircle } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { useUser } from '../../app/session'
import { useT } from '../../i18n'
import type { Aspect } from '../../api/types'
import { ASPECTS } from '../../lib/aspects'
import { useEditor } from '../store'
import { projectDuration } from '../timeline'
import { Segmented } from './fields'

export function ProjectProps() {
  const { t, tc, num, secs } = useT()
  const project = useEditor((s) => s.project)!
  const { plan } = useUser()
  const dur = projectDuration(project)
  const rows: [string, string][] = [
    [t('editor.resolution'), topRes(plan.resolutions)],
    [t('editor.length'), `${num(dur, 1)} s`],
    [t('editor.scenes'), num(project.scenes.length)],
  ]
  const over = dur > plan.maxSeconds + 1e-6
  return (
    <div className="flex flex-col gap-3 p-3 text-xs">
      <p className="text-fg-3">{t('editor.nothingSelected')}</p>
      <Segmented<Aspect> label={t('editor.frame')} value={project.aspect} options={ASPECTS.map((x) => ({ value: x.value, label: x.value }))}
        onChange={(aspect) => useEditor.getState().apply((p) => ({ ...p, aspect }), 'Đổi khung hình')} />
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-fg-2">{k}</dt>
            <dd className="text-right font-medium text-fg tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {over && (
        <div role="status" className="flex gap-2 rounded-ctl border border-accent bg-accent-soft p-2 leading-snug text-fg">
          <WarningCircle size={16} className="mt-px shrink-0 text-accent" />
          <div className="flex flex-col gap-1">
            <span>{t('insp.over', { plan: tc(plan.name), max: secs(plan.maxSeconds), len: secs(Math.round(dur)) })}</span>
            <Link to="/bang-gia" className="w-fit font-semibold text-accent hover:underline">{t('common.seePricing')}</Link>
          </div>
        </div>
      )}
    </div>
  )
}
