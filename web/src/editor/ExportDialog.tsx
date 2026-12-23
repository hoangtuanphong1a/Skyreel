import { Export, LockSimple, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { checkDuration } from '../api/plans'
import type { Plan } from '../api/types'
import { currentPlan } from '../api/user'
import { useT } from '../i18n'
import { aspectInfo } from '../lib/aspects'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { toast } from '../ui/Toast'
import { useEditor } from './store'
import { projectDuration } from './timeline'
import { useUi } from './uiStore'

type Res = Plan['resolutions'][number]
const ALL_RES: Res[] = ['720p', '1080p', '4K']

/** Gói hiện tại của người dùng (null khi đang đọc). */
export function usePlan(): Plan | null {
  const [plan, setPlan] = useState<Plan | null>(null)
  useEffect(() => {
    let alive = true
    currentPlan().then((p) => { if (alive) setPlan(p) })
    return () => { alive = false }
  }, [])
  return plan
}

export function ExportDialog() {
  const { t, tc, num, secs } = useT()
  const open = useUi((s) => s.exportOpen)
  const setUi = useUi((s) => s.set)
  const project = useEditor((s) => s.project)
  const plan = usePlan()
  const [res, setRes] = useState<Res | null>(null)
  if (!project) return null
  const close = () => setUi({ exportOpen: false })
  const best = plan ? plan.resolutions[plan.resolutions.length - 1] : null
  const chosen = res && plan?.resolutions.includes(res) ? res : best
  const dur = projectDuration(project)
  const tooLong = plan ? !checkDuration(plan, dur) : false
  const a = aspectInfo(project.aspect)

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t('editor.exportDlg.title')}
      footer={<>
        <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
        <Button
          disabled={!plan || tooLong}
          onClick={() => { close(); toast(t('editor.exportDlg.wip')) }}
        >
          <Export size={16} weight="bold" />{t('editor.exportDlg.go')}
        </Button>
      </>}
    >
      <div className="flex flex-col gap-5 text-sm">
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-ctl border border-line bg-surface-2 px-3 py-2">
            <dt className="text-xs text-fg-2">{t('editor.frame')}</dt>
            <dd className="mt-0.5 font-medium">{tc(a.name)} {a.value}</dd>
          </div>
          <div className="rounded-ctl border border-line bg-surface-2 px-3 py-2">
            <dt className="text-xs text-fg-2">{t('editor.length')}</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{num(dur, 1)} s</dd>
          </div>
        </dl>

        <fieldset>
          <legend className="mb-2 text-xs text-fg-2">{t('editor.resolution')}</legend>
          <div role="radiogroup" aria-label={t('editor.resolution')} className="grid grid-cols-3 gap-2">
            {ALL_RES.map((r) => {
              const allowed = !!plan?.resolutions.includes(r)
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={chosen === r}
                  disabled={!allowed}
                  title={allowed ? undefined : t('editor.exportDlg.locked')}
                  onClick={() => setRes(r)}
                  className={cx(
                    'flex h-10 items-center justify-center gap-1.5 rounded-ctl border font-medium transition-colors',
                    chosen === r ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:bg-surface-2',
                    !allowed && 'cursor-not-allowed opacity-45 hover:bg-transparent',
                  )}
                >
                  {!allowed && <LockSimple size={13} />}{r}
                </button>
              )
            })}
          </div>
        </fieldset>

        {plan && (
          <div className="flex flex-col gap-1.5 text-xs text-fg-2">
            <p>{t('editor.exportDlg.plan', { plan: tc(plan.name), label: plan.exportLabel })}{plan.watermark && ` ${t('plan.watermarkNote')}`}</p>
            {tooLong && (
              <p role="alert" className="flex items-start gap-1.5 text-danger">
                <WarningCircle size={15} className="mt-px shrink-0" />
                {t('editor.exportDlg.over', { len: secs(Math.round(dur)), plan: tc(plan.name), max: secs(plan.maxSeconds) })}
              </p>
            )}
            {(tooLong || plan.id !== 'year') && (
              <Link to="/bang-gia" className="w-fit text-accent hover:underline">{t('editor.exportDlg.upgrade')}</Link>
            )}
          </div>
        )}
      </div>
    </Dialog>
  )
}
