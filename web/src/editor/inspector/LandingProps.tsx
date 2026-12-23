import { AirplaneLanding } from '@phosphor-icons/react'
import type { LandingStyle } from '../../api/types'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { Head, NumField, Section, Segmented } from './fields'

const STYLES: LandingStyle[] = ['clouds', 'zoomPhoto', 'cut', 'flip']

export function LandingProps() {
  const { t, num } = useT()
  const landing = useEditor((s) => s.project?.landing)
  if (!landing) return null
  const apply = useEditor.getState().apply
  const set = (patch: Partial<typeof landing>, label: string) => apply((p) => (p.landing ? { ...p, landing: { ...p.landing, ...patch } } : p), label)
  return (
    <>
      <Head icon={<AirplaneLanding size={15} />} title={t('insp.landing.title')} sub={t('insp.landing.at', { t: `${num(landing.t, 1)}s` })} />
      <Section>
        <Segmented label={t('insp.landing.style')} cols={2} value={landing.style} onChange={(v) => set({ style: v }, 'Đổi kiểu hạ cánh')}
          options={STYLES.map((s) => ({ value: s, label: t(`insp.landing.${s}`) }))} />
        {landing.style !== 'cut' && (
          <NumField label={t('insp.duration')} value={landing.duration} min={0.3} max={2} step={0.1} unit="s" onCommit={(v) => set({ duration: v }, 'Đổi thời lượng hạ cánh')} />
        )}
      </Section>
    </>
  )
}
