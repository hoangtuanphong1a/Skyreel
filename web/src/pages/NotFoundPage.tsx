import { Link } from 'react-router'
import { MapPinLine } from '@phosphor-icons/react'
import { useTheme } from '../app/useTheme'
import { EmptyState } from '../ui/EmptyState'

export function NotFoundPage() {
  useTheme('light')
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-xl items-center px-4">
      <EmptyState
        className="w-full"
        icon={<MapPinLine size={22} />}
        title="Không tìm thấy trang"
        hint="Đường dẫn có thể đã đổi hoặc bị gõ sai."
        action={<Link to="/" className="inline-flex h-9 items-center rounded-ctl bg-accent px-3.5 text-sm font-medium text-accent-fg hover:bg-accent-hover">Về trang chủ</Link>}
      />
    </div>
  )
}
