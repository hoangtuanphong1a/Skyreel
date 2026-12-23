import { FolderSimpleDashed, MagnifyingGlass, Plus, WarningCircle } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { deleteProject, duplicateProject, listProjects, renameProject } from '../api/projects'
import { LimitError, type Project } from '../api/types'
import { useUser } from '../app/session'
import { LimitNotice } from '../components/CreateProjectDialog'
import { ProjectCard } from '../components/ProjectCard'
import { stripDiacritics } from '../lib/format'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Dropdown } from '../ui/Dropdown'
import { EmptyState } from '../ui/EmptyState'
import { Field } from '../ui/Field'
import { Skeleton } from '../ui/Skeleton'
import { toast } from '../ui/Toast'

type Filter = 'all' | 'draft' | 'exported'

export function ProjectsPage() {
  const nav = useNavigate()
  const { plan } = useUser()
  const [list, setList] = useState<Project[] | null>(null)
  const [error, setError] = useState(false)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [renaming, setRenaming] = useState<Project | null>(null)
  const [newName, setNewName] = useState('')
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [limit, setLimit] = useState('')

  const load = useCallback(() => {
    setError(false)
    setList(null)
    listProjects().then(setList).catch(() => setError(true))
  }, [])
  useEffect(load, [load])

  const shown = useMemo(() => {
    const needle = stripDiacritics(q.trim())
    return (list ?? []).filter((p) => (filter === 'all' || p.status === filter) && (!needle || stripDiacritics(p.name + ' ' + p.address).includes(needle)))
  }, [list, q, filter])

  const duplicate = async (p: Project) => {
    try { await duplicateProject(p.id); toast('Đã nhân bản dự án', 'success'); load() } catch (e) {
      if (e instanceof LimitError) setLimit(e.message)
      else toast('Không nhân bản được', 'error')
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold tracking-tight">Dự án</h1>
          {list && <p className="mt-1 text-sm text-fg-2"><span className="num">{list.length}</span>{plan.maxProjects !== null && <> / <span className="num">{plan.maxProjects}</span></>} dự án trong gói {plan.name}</p>}
        </div>
        <div className="relative w-full sm:w-72">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
          <input aria-label="Tìm dự án" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên hoặc địa chỉ" className="h-9 w-full rounded-ctl border border-line bg-surface pl-9 pr-3 text-sm placeholder:text-fg-3 focus:border-accent focus:outline-none" />
        </div>
        <Dropdown<Filter> label="Trạng thái" value={filter} onChange={setFilter} align="right" className="w-36" options={[{ value: 'all', label: 'Tất cả' }, { value: 'draft', label: 'Nháp' }, { value: 'exported', label: 'Đã xuất' }]} />
        <Button onClick={() => nav('/?moi=1')}><Plus size={16} weight="bold" /> Dự án mới</Button>
      </div>

      {limit && <div className="mt-6"><LimitNotice message={limit} /></div>}

      <div className="mt-8">
        {error ? (
          <EmptyState icon={<WarningCircle size={22} />} title="Không tải được danh sách" hint="Dữ liệu trong trình duyệt đang lỗi hoặc bị chặn." action={<Button variant="ghost" onClick={load}>Thử lại</Button>} />
        ) : !list ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-3 h-4 w-3/4" /></div>)}
          </div>
        ) : list.length === 0 ? (
          <EmptyState icon={<FolderSimpleDashed size={22} />} title="Chưa có dự án nào" hint="Nhập địa chỉ dự án và vài tấm ảnh, SkyReel dựng sẵn bản nháp video." action={<Button onClick={() => nav('/?moi=1')}>Tạo dự án đầu tiên</Button>} />
        ) : shown.length === 0 ? (
          <EmptyState icon={<MagnifyingGlass size={22} />} title="Không có dự án khớp" hint="Thử từ khoá khác hoặc bỏ bộ lọc." action={<Button variant="ghost" onClick={() => { setQ(''); setFilter('all') }}>Xoá bộ lọc</Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {shown.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onRename={() => { setRenaming(p); setNewName(p.name) }}
                onDuplicate={() => duplicate(p)}
                onDelete={() => setDeleting(p)}
              />
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!renaming} onClose={() => setRenaming(null)} title="Đổi tên dự án" width="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setRenaming(null)}>Huỷ</Button>
          <Button disabled={!newName.trim()} onClick={async () => { await renameProject(renaming!.id, newName); setRenaming(null); load() }}>Lưu</Button>
        </>}>
        <Field label="Tên mới" value={newName} onChange={(e) => setNewName(e.target.value)} />
      </Dialog>

      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Xoá dự án?" width="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setDeleting(null)}>Huỷ</Button>
          <Button variant="danger" onClick={async () => { await deleteProject(deleting!.id); setDeleting(null); toast('Đã xoá dự án', 'success'); load() }}>Xoá</Button>
        </>}>
        Dự án <strong className="text-fg">{deleting?.name}</strong> và ảnh đã tải lên của nó sẽ bị xoá khỏi trình duyệt này. Không hoàn tác được.
      </Dialog>
    </div>
  )
}
