import { FilmSlate } from '@phosphor-icons/react'
import { useT } from '../i18n'
import { EmptyState } from '../ui/EmptyState'

/**
 * Mẫu video. Đang train ngách làm video nên chưa đưa mẫu nào lên: mẫu cũ dựng từ code là dữ liệu ảo.
 * Có mẫu thật (video làm từ ảnh khách, đã duyệt) thì liệt kê ở đây.
 */
export function TemplatesPage() {
  const { t } = useT()
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('templates.title')}</h1>
      <EmptyState className="mt-8" icon={<FilmSlate size={22} />} title={t('templates.emptyTitle')} hint={t('templates.emptyHint')} />
    </div>
  )
}
