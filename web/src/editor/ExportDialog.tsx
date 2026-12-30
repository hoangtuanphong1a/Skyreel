import { CircleNotch, Export, Info, LockSimple, WarningCircle } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { mediaIdsOf, useMediaFiles } from '../api/media'
import { checkDuration } from '../api/plans'
import { saveProject } from '../api/projects'
import type { Plan } from '../api/types'
import { currentPlan } from '../api/user'
import { useT } from '../i18n'
import { aspectInfo } from '../lib/aspects'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { buildEdit, exportIssues, topRes, type Res } from './export/build'
import { exportProject } from './export/exportProject'
import { useEditor } from './store'
import { projectDuration } from './timeline'
import { useUi } from './uiStore'

const ALL_RES: Plan['resolutions'] = ['720p', '1080p', '4K']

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
  const nav = useNavigate()
  const open = useUi((s) => s.exportOpen)
  const setUi = useUi((s) => s.set)
  const lanes = useUi((s) => s.lanes)
  const project = useEditor((s) => s.project)
  const live = useMediaFiles()
  const plan = usePlan()
  const [res, setRes] = useState<Res | null>(null)
  const [sending, setSending] = useState(false)
  const [fail, setFail] = useState('')
  const close = useCallback(() => { if (!sending) { setUi({ exportOpen: false }); setFail('') } }, [sending, setUi])
  if (!project) return null

  const chosen: Res = res && plan?.resolutions.includes(res) ? res : topRes(plan?.resolutions ?? [])
  const dur = projectDuration(project)
  const tooLong = plan ? !checkDuration(plan, dur) : false
  const a = aspectInfo(project.aspect)
  const ids = mediaIdsOf(project)
  const jobs = Object.fromEntries(ids.map((id) => [id, { job: live[id]?.file?.job }]))
  const issues = exportIssues(project, new Set(ids.filter((id) => live[id]?.state === 'error')), jobs)
  const loading = ids.some((id) => live[id]?.state !== 'ready' && live[id]?.state !== 'error')
  const { samples } = buildEdit(project, jobs, lanes, chosen)

  const go = async () => {
    setSending(true); setFail('')
    useEditor.getState().setPlaying(false)
    try {
      const job = await exportProject(project, { res: chosen, lanes, watermark: !!plan?.watermark, tc })
      await saveProject({ ...project, status: 'exported', exports: [...(project.exports ?? []), job.id].slice(-20) }).catch(() => {})
      useEditor.setState({ saveState: 'saved' })
      setUi({ exportOpen: false })
      nav(`/video/${job.id}`)
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      setFail(m === 'font' ? t('editor.exportDlg.font') : m === 'photo' ? t('editor.exportDlg.photo') : tc(m))
    } finally { setSending(false) }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t('editor.exportDlg.title')}
      footer={<>
        <Button variant="ghost" disabled={sending} onClick={close}>{t('common.cancel')}</Button>
        <Button disabled={!plan || tooLong || !!issues.length || loading || sending} onClick={() => void go()}>
          {sending ? <CircleNotch size={16} className="motion-safe:animate-spin" /> : <Export size={16} weight="bold" />}
          {t(sending ? 'editor.exportDlg.sending' : 'editor.exportDlg.go')}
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

        <fieldset disabled={sending}>
          <legend className="mb-2 text-xs text-fg-2">{t('editor.resolution')}</legend>
          <div role="radiogroup" aria-label={t('editor.resolution')} className="grid grid-cols-3 gap-2">
            {ALL_RES.map((r) => {
              const owned = !!plan?.resolutions.includes(r), allowed = owned && r !== '4K'
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={chosen === r}
                  disabled={!allowed}
                  title={allowed ? undefined : t(owned ? 'editor.exportDlg.no4k' : 'editor.exportDlg.locked')}
                  onClick={() => setRes(r as Res)}
                  className={cx(
                    'flex h-10 items-center justify-center gap-1.5 rounded-ctl border font-medium transition-colors',
                    chosen === r ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:bg-surface-2',
                    !allowed && 'cursor-not-allowed opacity-45 hover:bg-transparent',
                  )}
                >
                  {!owned && <LockSimple size={13} />}{r}
                </button>
              )
            })}
          </div>
          {plan?.resolutions.includes('4K') && <p className="mt-1.5 text-xs text-fg-3">{t('editor.exportDlg.no4k')}</p>}
        </fieldset>

        {(!!issues.length || fail) && (
          <ul role="alert" className="flex flex-col gap-1.5 rounded-ctl border border-danger/50 px-3 py-2.5 text-[13px] leading-snug">
            {[...issues.map((i) => t(`editor.issue.${i.key}`, { n: i.n })), ...(fail ? [fail] : [])].map((m) => (
              <li key={m} className="flex items-start gap-1.5"><WarningCircle size={15} className="mt-0.5 shrink-0 text-danger" />{m}</li>
            ))}
          </ul>
        )}
        {samples > 0 && !issues.length && <p className="flex items-start gap-1.5 text-[13px] leading-snug text-fg-2"><Info size={15} className="mt-0.5 shrink-0 text-accent" />{t('editor.exportDlg.samples', { n: samples })}</p>}
        {loading && !issues.length && <p role="status" className="text-xs text-fg-2">{t('vid.opening')}</p>}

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
