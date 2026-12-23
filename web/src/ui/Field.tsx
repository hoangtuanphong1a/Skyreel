import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../lib/format'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  suffix?: ReactNode
  /** Lớp thêm cho chính ô input (vd trang đăng nhập cần ô cao, sáng hơn). */
  inputClassName?: string
}

/** Ô nhập có nhãn ở trên, lỗi ở dưới. */
export const Field = forwardRef<HTMLInputElement, Props>(function Field({ label, hint, error, suffix, className, inputClassName, id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={fid} className="text-sm font-medium text-fg">{label}</label>
      <div className="relative">
        <input
          ref={ref}
          id={fid}
          aria-invalid={!!error}
          aria-describedby={error ? fid + '-err' : hint ? fid + '-hint' : undefined}
          className={cx(
            'h-10 w-full rounded-ctl border bg-surface px-3 text-sm text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none',
            error ? 'border-danger' : 'border-line',
            suffix ? 'pr-10' : '',
            inputClassName,
          )}
          {...rest}
        />
        {suffix && <span className="absolute inset-y-0 right-2 flex items-center">{suffix}</span>}
      </div>
      {error ? <p id={fid + '-err'} className="text-xs text-danger">{error}</p> : hint ? <p id={fid + '-hint'} className="text-xs text-fg-3">{hint}</p> : null}
    </div>
  )
})
