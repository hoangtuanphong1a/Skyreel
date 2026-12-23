import { LANGS, useLang, useT } from '../i18n'
import { cx } from '../lib/format'

/** Công tắc VI / EN dạng hai nút radio. */
export function LangSwitch({ className }: { className?: string }) {
  const { t } = useT()
  const { lang, setLang } = useLang()
  return (
    <div role="radiogroup" aria-label={t('lang.label')} className={cx('flex rounded-full bg-surface-2/70 p-0.5 text-[11px] font-semibold', className)}>
      {LANGS.map((l) => {
        const on = l.value === lang
        return (
          <button key={l.value} type="button" role="radio" aria-checked={on} aria-label={l.name} title={l.name} onClick={() => setLang(l.value)}
            className={cx('h-7 rounded-full px-2.5 transition-colors', on ? 'bg-surface-3 text-fg shadow-[inset_0_0_0_1px_var(--border-strong)]' : 'text-fg-3 hover:text-fg')}>
            {l.short}
          </button>
        )
      })}
    </div>
  )
}
