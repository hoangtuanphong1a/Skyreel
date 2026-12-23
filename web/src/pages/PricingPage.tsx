import { CaretDown, Check, Minus } from '@phosphor-icons/react'
import { useState } from 'react'
import { PLAN_ORDER, PLANS, formatPlanSeconds } from '../api/plans'
import type { Plan } from '../api/types'
import { useUser } from '../app/session'
import { cx, formatNumberVi, formatVnd } from '../lib/format'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Chip'
import { toast } from '../ui/Toast'

const FEATURED = 'pro'

const ROWS: { label: string; get: (p: Plan) => string | boolean }[] = [
  { label: 'Số dự án', get: (p) => (p.maxProjects === null ? 'Không giới hạn' : formatNumberVi(p.maxProjects)) },
  { label: 'Độ dài video', get: (p) => formatPlanSeconds(p.maxSeconds) },
  { label: 'Chất lượng xuất', get: (p) => p.exportLabel },
  { label: 'Clip AI từ ảnh mỗi tháng', get: (p) => (p.aiClips ? formatNumberVi(p.aiClips) : false) },
  { label: 'Thương hiệu riêng (logo, màu)', get: (p) => p.brand },
  { label: 'Làm video cho khách hàng', get: (p) => (p.clientWork === 'multi' ? 'Nhiều thương hiệu' : p.clientWork === 'yes') },
  { label: 'Dung lượng lưu ảnh', get: (p) => (p.storageMb >= 1000 ? `${formatNumberVi(p.storageMb / 1000)} GB` : `${p.storageMb} MB`) },
]

const FAQ = [
  { q: 'SkyReel có tự tạo ra hình ảnh dự án không?', a: 'Không. Đoạn bay trên cao dùng ảnh vệ tinh thật, đoạn vào nhà dùng ảnh do bạn hoặc chủ đầu tư cung cấp. Clip AI chỉ làm ảnh tĩnh chuyển động, không vẽ thêm công trình.' },
  { q: 'Giá trên đã là giá chính thức chưa?', a: 'Chưa. Đây là bảng giá dự kiến cho bản chạy thử, sẽ chốt trước khi mở thanh toán.' },
  { q: 'Đổi gói giữa chừng thì sao?', a: 'Nâng gói có hiệu lực ngay. Hạ gói áp dụng từ chu kỳ sau, dự án cũ vẫn giữ nguyên.' },
  { q: 'Video xuất ra có logo SkyReel không?', a: 'Gói Miễn phí có logo nhỏ ở góc. Từ gói Cơ bản trở lên không có logo SkyReel và gắn được logo của bạn.' },
]

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Check size={16} weight="bold" className="mx-auto text-accent" aria-label="Có" />
  if (v === false) return <Minus size={16} className="mx-auto text-fg-3" aria-label="Không" />
  return <span>{v}</span>
}

export function PricingPage() {
  const { user } = useUser()
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Bảng giá</h1>
      <p className="mt-2 max-w-xl text-fg-2">Trả theo tháng, đổi gói bất cứ lúc nào. Giá dự kiến, chưa gồm VAT.</p>

      <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id]
          const current = user?.plan === id
          const featured = id === FEATURED
          return (
            <div key={id} className={cx('flex flex-col rounded-card border p-5', featured ? 'border-navy bg-navy text-mist' : 'border-line bg-surface')}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{p.name}</h2>
                {current ? <Badge tone="accent">Gói hiện tại</Badge> : featured ? <span className="rounded-full bg-cyan px-2 py-0.5 text-[11px] font-semibold text-navy">Phổ biến</span> : null}
              </div>
              <p className="mt-4"><span className="num text-3xl font-bold tracking-tight">{formatVnd(p.priceVnd)}</span><span className={cx('text-sm', featured ? 'text-sky' : 'text-fg-3')}> / tháng</span></p>
              <ul className={cx('mt-5 flex flex-col gap-2 text-sm', featured ? 'text-mist' : 'text-fg-2')}>
                <li>{p.maxProjects === null ? 'Không giới hạn dự án' : `${p.maxProjects} dự án`}</li>
                <li>Video tối đa {formatPlanSeconds(p.maxSeconds)}</li>
                <li>Xuất {p.exportLabel}</li>
                <li>{p.aiClips ? `${p.aiClips} clip AI mỗi tháng` : 'Không có clip AI'}</li>
              </ul>
              <div className="mt-auto pt-6">
                {current ? (
                  <Button variant="ghost" disabled className="w-full">Đang dùng</Button>
                ) : (
                  <Button
                    className={cx('w-full', featured && 'bg-cyan text-navy hover:bg-sky')}
                    variant={featured ? 'primary' : 'ghost'}
                    onClick={() => toast(p.priceVnd === 0 ? 'Đổi gói ở trang Tài khoản (chế độ demo)' : 'Sắp mở thanh toán')}
                  >
                    {p.priceVnd === 0 ? 'Dùng miễn phí' : 'Nâng cấp'}
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <h2 className="mt-16 text-xl font-semibold">So sánh chi tiết</h2>
      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left">
              <th className="px-4 py-3 font-medium text-fg-3">Tính năng</th>
              {PLAN_ORDER.map((id) => <th key={id} className="px-4 py-3 text-center font-semibold">{PLANS[id].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, i) => (
              <tr key={r.label} className={i % 2 === 0 ? 'bg-surface-2/60' : ''}>
                <td className="px-4 py-3 text-fg-2">{r.label}</td>
                {PLAN_ORDER.map((id) => <td key={id} className="px-4 py-3 text-center"><Cell v={r.get(PLANS[id])} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-16 text-xl font-semibold">Câu hỏi thường gặp</h2>
      <div className="mt-4 max-w-3xl">
        {FAQ.map((f, i) => (
          <div key={f.q} className="border-b border-line">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-4 text-left font-medium">
              {f.q}
              <CaretDown size={16} className={cx('shrink-0 text-fg-3 transition-transform', open === i && 'rotate-180')} />
            </button>
            {open === i && <p className="pb-4 text-sm text-fg-2">{f.a}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
