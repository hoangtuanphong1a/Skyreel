import { ImageSquare, UploadSimple } from '@phosphor-icons/react'
import { useId, useRef, useState } from 'react'
import { ACCEPTED_TYPES, validateFile } from '../api/assets'
import { UploadError } from '../api/types'
import { cx } from '../lib/format'
import { useT } from '../i18n'

interface Props {
  onFiles: (files: File[]) => void
  compact?: boolean
  className?: string
  label?: string
}

/** Vùng kéo thả ảnh; tự loại file sai loại/quá cỡ và báo lỗi tiếng Việt. */
export function ImageDrop({ onFiles, compact, className, label }: Props) {
  const { t, tc } = useT()
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const id = useId()

  const take = (list: FileList | File[]) => {
    const ok: File[] = []
    const errs: string[] = []
    for (const f of Array.from(list)) {
      try { validateFile(f); ok.push(f) } catch (e) { if (e instanceof UploadError) errs.push(tc(e.message)) }
    }
    setError(errs.length ? [...new Set(errs)].join('. ') + (errs.length > 1 ? t('drop.skipped', { n: errs.length }) : '') : '')
    if (ok.length) onFiles(ok)
  }

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        aria-describedby={error ? id : undefined}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click() } }}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
        className={cx(
          'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border border-dashed text-center transition-colors',
          compact ? 'px-3 py-4' : 'px-6 py-8',
          over ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-accent',
        )}
      >
        {compact ? <UploadSimple size={18} className="text-accent" /> : <ImageSquare size={26} className="text-accent" />}
        <span className="text-sm font-medium text-fg">{label ?? t('drop.label')}</span>
        <span className="text-xs text-fg-3">{t('drop.formats')}</span>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPTED_TYPES.join(',')}
        className="hidden"
        data-testid="image-input"
        onChange={(e) => { if (e.target.files) take(e.target.files); e.target.value = '' }}
      />
      {error && <p id={id} role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  )
}
