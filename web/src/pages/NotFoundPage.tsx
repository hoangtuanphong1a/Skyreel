import { Link } from 'react-router'
import { MapPinLine } from '@phosphor-icons/react'
import { useTheme } from '../app/useTheme'
import { EmptyState } from '../ui/EmptyState'
import { useT } from '../i18n'

export function NotFoundPage() {
  useTheme('dark')
  const { t } = useT()
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-xl items-center px-4">
      <EmptyState
        className="w-full"
        icon={<MapPinLine size={22} />}
        title={t('notFound.title')}
        hint={t('notFound.hint')}
        action={<Link to="/" className="inline-flex h-9 items-center rounded-ctl bg-accent px-3.5 text-sm font-medium text-accent-fg hover:bg-accent-hover">{t('notFound.home')}</Link>}
      />
    </div>
  )
}
