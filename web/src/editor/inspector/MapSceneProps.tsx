import { Diamond, GlobeHemisphereEast, X } from '@phosphor-icons/react'
import type { CameraKey, Easing, MapScene } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { altitudeProfile, cameraAt } from '../camera'
import { cameraNow } from '../preview/playback'
import { setKeyframeHere } from '../preview/usePlayback'
import { useEditor } from '../store'
import { useUi } from '../uiStore'
import { Head, NumField, Section, Segmented, TextField } from './fields'

const EASINGS: Easing[] = ['linear', 'easeInOut', 'fast']

/** Đường độ cao cả cảnh (trục log), vạch dọc là playhead. Chỉ để xem. */
function Profile({ scene, local }: { scene: MapScene; local: number | null }) {
  const pts = altitudeProfile(scene, 48)
  const logs = pts.map((a) => Math.log10(Math.max(10, a)))
  const lo = Math.min(...logs)
  const hi = Math.max(...logs)
  const span = hi - lo || 1
  const d = logs.map((v, i) => `${(i / (logs.length - 1)) * 100},${36 - ((v - lo) / span) * 30 - 3}`).join(' ')
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-10 w-full rounded-[4px] bg-bg" aria-hidden>
      <polyline points={d} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      {scene.keys.map((k) => <circle key={k.t} cx={(k.t / scene.duration) * 100} cy={33} r={1.2} fill="#90e0ef" />)}
      {local !== null && <line x1={(local / scene.duration) * 100} x2={(local / scene.duration) * 100} y1={0} y2={36} stroke="#ffffff" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
    </svg>
  )
}

export function MapSceneProps({ scene }: { scene: MapScene }) {
  const { t, tc, num } = useT()
  const project = useEditor((s) => s.project)!
  const playhead = useEditor((s) => s.playhead)
  const liveCam = useUi((s) => s.liveCam)
  const ed = useEditor.getState()

  const inside = playhead >= scene.start - 1e-6 && playhead <= scene.start + scene.duration + 1e-6
  const local = inside ? Math.min(scene.duration, Math.max(0, playhead - scene.start)) : 0
  const now = inside ? cameraNow(project, playhead, liveCam) : null
  const cam: CameraKey = now && now.scene.id === scene.id ? now.cam : cameraAt(scene, local)
  const keyHere = inside && scene.keys.some((k) => Math.abs(k.t - local) <= 0.05)

  const setCam = (patch: Partial<CameraKey>) => {
    ed.setKey(scene.id, { ...cam, ...patch, t: local })
    useUi.getState().set({ liveCam: null })
  }
  const fmt = (s: number) => `${num(s, 1)}s`

  return (
    <>
      <Head icon={<GlobeHemisphereEast size={15} />} title={t('insp.map.title')} sub={tc(scene.label)} />
      <Section>
        <TextField label={t('insp.name')} value={tc(scene.label)} onCommit={(v) => ed.updateItem({ track: 'scenes', id: scene.id }, { label: v }, 'Đổi tên cảnh')} />
        <NumField label={t('insp.duration')} value={scene.duration} min={0.5} max={30} step={0.1} unit="s" slider={false}
          onCommit={(v) => ed.updateItem({ track: 'scenes', id: scene.id }, { duration: v }, 'Đổi thời lượng')} />
      </Section>

      <Section title={t('insp.map.camera')} aside={keyHere && <Diamond size={13} weight="fill" className="text-accent" aria-hidden />}>
        {!inside && <p className="text-[11px] leading-snug text-fg-3">{t('insp.map.cameraOut')}</p>}
        <NumField label={t('insp.map.altitude')} value={Math.round(cam.altitude)} min={50} max={20000} step={10} unit="m" onCommit={(v) => setCam({ altitude: v })} />
        <NumField label={t('insp.map.pitch')} value={Math.round(cam.pitch)} min={0} max={85} unit="°" onCommit={(v) => setCam({ pitch: v })} />
        <NumField label={t('insp.map.bearing')} value={Math.round(cam.bearing)} min={-180} max={180} unit="°" onCommit={(v) => setCam({ bearing: v })} />
        <div className="flex items-center gap-2 text-xs">
          <span className="w-[88px] shrink-0 text-fg-2">{t('insp.map.center')}</span>
          <span className="tabular-nums text-fg">{num(cam.center[1], 5)}, {num(cam.center[0], 5)}</span>
        </div>
        <button type="button" onClick={() => { if (!inside) ed.setPlayhead(scene.start); setKeyframeHere() }}
          className="flex h-7 items-center justify-center gap-1.5 rounded-ctl border border-line-strong text-xs text-fg hover:bg-surface-2">
          <Diamond size={13} className="text-accent" />{t('insp.map.keyHere')}
        </button>
      </Section>

      <Section title={t('insp.map.keys')} aside={<span className="font-normal text-fg-3">{scene.keys.length}</span>}>
        <div className="flex flex-wrap gap-1">
          {scene.keys.map((k) => {
            const on = inside && Math.abs(k.t - local) <= 0.05
            return (
              <span key={k.t} className={cx('flex h-6 items-center rounded-full border text-[11px]', on ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2')}>
                <button type="button" aria-label={t('insp.map.keyAt', { t: fmt(k.t) })} onClick={() => { ed.setPlaying(false); ed.setPlayhead(scene.start + k.t) }}
                  className="flex items-center gap-1 pl-2 pr-1 tabular-nums hover:text-fg"><Diamond size={10} weight="fill" className="text-accent" />{fmt(k.t)}</button>
                {scene.keys.length > 1 && (
                  <button type="button" aria-label={t('insp.map.keyRemove', { t: fmt(k.t) })} onClick={() => ed.removeKey(scene.id, k.t)}
                    className="grid size-5 place-items-center rounded-full pr-0.5 text-fg-3 hover:text-danger"><X size={10} /></button>
                )}
              </span>
            )
          })}
        </div>
        <span className="text-xs text-fg-2">{t('insp.map.profile')}</span>
        <Profile scene={scene} local={inside ? local : null} />
      </Section>

      <Section>
        <Segmented label={t('insp.map.easing')} value={scene.easing} onChange={(v) => ed.updateItem({ track: 'scenes', id: scene.id }, { easing: v }, 'Đổi chuyển động')}
          options={EASINGS.map((e) => ({ value: e, label: t(`insp.easing.${e}`) }))} />
      </Section>
    </>
  )
}
