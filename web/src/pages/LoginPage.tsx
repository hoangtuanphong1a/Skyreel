import { ArrowRight } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { seedIfEmpty } from '../api/seed'
import { signIn } from '../api/user'
import { useTheme } from '../app/useTheme'
import { ESRI_ATTRIBUTION, esriSnapshot } from '../lib/esri'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Logo } from '../ui/Logo'
import { LangSwitch } from '../ui/LangSwitch'
import { useT } from '../i18n'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  useTheme('dark')
  const nav = useNavigate()
  const { t } = useT()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) { setError(t('login.emailInvalid')); return }
    setBusy(true)
    try {
      await signIn(email.trim(), name)
      await seedIfEmpty()
      const next = params.get('next')
      nav(next && next.startsWith('/') ? next : '/', { replace: true })
    } catch {
      setError(t('login.failed'))
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-[100dvh] bg-surface lg:grid-cols-[minmax(420px,1fr)_1.15fr]">
      <div className="flex flex-col px-6 py-8 md:px-14">
        <div className="flex items-center justify-between"><Logo /><LangSwitch /></div>
        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="text-3xl font-bold tracking-tight">{t('login.title')}</h1>
          <p className="mt-2 text-sm text-fg-2">{t('login.sub')}</p>
          <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
            <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} error={error} placeholder={t('login.emailPh')} />
            <Field label={t('login.name')} hint={t('login.optional')} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">
              {t('login.title')} <ArrowRight size={16} weight="bold" />
            </Button>
          </form>
          <p className="mt-6 text-xs text-fg-3">{t('login.note')}</p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <img src={esriSnapshot([107.02, 10.785], 0.06, 960, 1080)} alt={t('login.imgAlt')} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_4_94/0.05),rgb(3_4_94/0.55))]" />
        <p className="absolute bottom-10 left-10 max-w-md text-2xl font-semibold leading-snug text-mist">
          {t('login.quote')}
        </p>
        <span className="absolute bottom-3 right-3 text-[10px] text-mist/80">{ESRI_ATTRIBUTION}</span>
      </div>
    </div>
  )
}
