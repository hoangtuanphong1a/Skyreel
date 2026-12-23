import { Check, ImageSquare } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { addAsset, getAssetUrl, storageUsedBytes } from '../api/assets'
import { PLAN_ORDER, PLANS } from '../api/plans'
import { listProjects } from '../api/projects'
import { setPlan, updateUser } from '../api/user'
import { UploadError, type PlanId } from '../api/types'
import { useUser } from '../app/session'
import { cx, formatBytes, formatVnd } from '../lib/format'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Chip'
import { Dropdown } from '../ui/Dropdown'
import { Field } from '../ui/Field'
import { toast } from '../ui/Toast'

const BRAND_COLORS = [
  { hex: '#03045e', name: 'Xanh navy' },
  { hex: '#0077b6', name: 'Xanh biển' },
  { hex: '#00b4d8', name: 'Xanh lam' },
  { hex: '#90e0ef', name: 'Xanh trời' },
  { hex: '#caf0f8', name: 'Xanh sương' },
]

function Section({ title, children, desc }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line py-8 md:grid-cols-[240px_1fr]">
      <div><h2 className="font-semibold">{title}</h2>{desc && <p className="mt-1 text-sm text-fg-3">{desc}</p>}</div>
      <div>{children}</div>
    </section>
  )
}

export function AccountPage() {
  const { user, plan } = useUser()
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoErr, setLogoErr] = useState('')
  const [usage, setUsage] = useState<{ projects: number; bytes: number } | null>(null)

  useEffect(() => {
    if (!user) return
    setName(user.name); setCompany(user.brand.company)
    if (user.brand.logoAssetId) getAssetUrl(user.brand.logoAssetId).then(setLogoUrl)
  }, [user])
  useEffect(() => { Promise.all([listProjects(), storageUsedBytes()]).then(([p, b]) => setUsage({ projects: p.length, bytes: b })) }, [user?.plan])

  if (!user) return null

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-bold tracking-tight">Tài khoản</h1>

      <div className="mt-6">
        <Section title="Thông tin">
          <div className="grid max-w-lg gap-4">
            <Field label="Tên hiển thị" value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Email" value={user.email} readOnly hint="Đăng nhập bằng email này" />
            <Button className="self-start" disabled={!name.trim() || name === user.name} onClick={async () => { await updateUser({ name: name.trim() }); toast('Đã lưu', 'success') }}>Lưu thông tin</Button>
          </div>
        </Section>

        <Section title="Thương hiệu" desc={plan.brand ? 'Logo và màu dùng cho thẻ số liệu, màn kết video.' : 'Từ gói Cơ bản trở lên.'}>
          <div className={cx('grid max-w-lg gap-5', !plan.brand && 'pointer-events-none opacity-50')} aria-disabled={!plan.brand}>
            <Field label="Tên công ty hoặc sàn" value={company} onChange={(e) => setCompany(e.target.value)} onBlur={() => company !== user.brand.company && updateUser({ brand: { ...user.brand, company } })} />
            <div>
              <p className="text-sm font-medium">Màu thương hiệu</p>
              <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Màu thương hiệu">
                {BRAND_COLORS.map((c) => (
                  <button key={c.hex} type="button" role="radio" aria-checked={user.brand.color === c.hex} aria-label={c.name} onClick={() => updateUser({ brand: { ...user.brand, color: c.hex } })}
                    className={cx('flex h-9 w-9 items-center justify-center rounded-full border-2', user.brand.color === c.hex ? 'border-fg' : 'border-transparent')} style={{ background: c.hex }}>
                    {user.brand.color === c.hex && <Check size={14} weight="bold" className={c.hex === '#03045e' || c.hex === '#0077b6' ? 'text-mist' : 'text-navy'} />}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium">Logo</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-card border border-line bg-surface-2">
                  {logoUrl ? <img src={logoUrl} alt="Logo thương hiệu" className="h-full w-full object-contain" /> : <ImageSquare size={20} className="text-fg-3" />}
                </div>
                <label className="inline-flex h-9 cursor-pointer items-center rounded-ctl border border-line px-3.5 text-sm font-medium hover:bg-surface-2">
                  Tải logo lên
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (!f) return
                    try { const a = await addAsset('brand', f, 'khac'); await updateUser({ brand: { ...user.brand, logoAssetId: a.id } }); setLogoErr('') } catch (err) { setLogoErr(err instanceof UploadError ? err.message : 'Không tải được logo') }
                  }} />
                </label>
              </div>
              {logoErr && <p className="mt-1.5 text-xs text-danger">{logoErr}</p>}
            </div>
          </div>
        </Section>

        <Section title="Gói và hạn mức">
          <div className="max-w-lg">
            <div className="flex items-center gap-3">
              <Badge tone="accent">Gói {plan.name}</Badge>
              <span className="num text-sm text-fg-2">{formatVnd(plan.priceVnd)} / tháng</span>
              <Link to="/bang-gia" className="ml-auto text-sm font-medium text-accent hover:underline">Xem bảng giá</Link>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4">
              <div className="rounded-card border border-line p-4"><dt className="text-xs text-fg-3">Dự án</dt><dd className="num mt-1 text-xl font-semibold">{usage?.projects ?? '-'} <span className="text-sm font-normal text-fg-3">/ {plan.maxProjects ?? 'không giới hạn'}</span></dd></div>
              <div className="rounded-card border border-line p-4"><dt className="text-xs text-fg-3">Dung lượng ảnh</dt><dd className="num mt-1 text-xl font-semibold">{usage ? formatBytes(usage.bytes) : '-'} <span className="text-sm font-normal text-fg-3">/ {formatBytes(plan.storageMb * 1024 * 1024)}</span></dd></div>
            </dl>
          </div>
        </Section>

        <Section title="Chế độ demo" desc="Đổi gói ngay để thử giới hạn, không qua thanh toán.">
          <Dropdown<PlanId> label="Đổi gói (chế độ demo)" showLabel value={user.plan} onChange={async (v) => { await setPlan(v); toast(`Đã chuyển sang gói ${PLANS[v].name}`, 'success') }} options={PLAN_ORDER.map((id) => ({ value: id, label: PLANS[id].name, hint: formatVnd(PLANS[id].priceVnd) + ' / tháng' }))} />
        </Section>
      </div>
    </div>
  )
}
