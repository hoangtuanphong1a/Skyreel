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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  useTheme('light')
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) { setError('Email chưa đúng định dạng'); return }
    setBusy(true)
    try {
      await signIn(email.trim(), name)
      await seedIfEmpty()
      const next = params.get('next')
      nav(next && next.startsWith('/') ? next : '/', { replace: true })
    } catch {
      setError('Không đăng nhập được, thử lại')
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-[100dvh] bg-surface lg:grid-cols-[minmax(420px,1fr)_1.15fr]">
      <div className="flex flex-col px-6 py-8 md:px-14">
        <Logo />
        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="text-3xl font-bold tracking-tight">Đăng nhập</h1>
          <p className="mt-2 text-sm text-fg-2">Biến bản đồ và ảnh dự án thành video dọc cho TikTok, Reels, Shorts.</p>
          <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
            <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} error={error} placeholder="ban@congty.vn" />
            <Field label="Tên hiển thị" hint="Không bắt buộc" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">
              Đăng nhập <ArrowRight size={16} weight="bold" />
            </Button>
          </form>
          <p className="mt-6 text-xs text-fg-3">Bản chạy thử trên máy: chưa cần mật khẩu, dữ liệu lưu trong trình duyệt này.</p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <img src={esriSnapshot([107.02, 10.785], 0.06, 960, 1080)} alt="Ảnh vệ tinh khu vực Long Thành, Đồng Nai" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_4_94/0.05),rgb(3_4_94/0.55))]" />
        <p className="absolute bottom-10 left-10 max-w-md text-2xl font-semibold leading-snug text-mist">
          Từ trên cao hạ cánh xuống dự án, rồi đi thẳng vào căn hộ.
        </p>
        <span className="absolute bottom-3 right-3 text-[10px] text-mist/80">{ESRI_ATTRIBUTION}</span>
      </div>
    </div>
  )
}
