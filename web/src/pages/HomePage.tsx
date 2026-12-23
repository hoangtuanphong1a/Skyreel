import { ArrowRight, Check, X } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addAsset } from '../api/assets'
import type { PlaceResult } from '../api/geo'
import { createProject, fillPhotoSlots, listProjects, saveProject } from '../api/projects'
import { listTemplates } from '../api/templates'
import { LimitError, UploadError, type Project, type Template } from '../api/types'
import { useUser } from '../app/session'
import { AddressSearch } from '../components/AddressSearch'
import { LimitNotice } from '../components/CreateProjectDialog'
import { ImageDrop } from '../components/ImageDrop'
import { useCover } from '../components/ProjectCard'
import { CreateProjectDialog } from '../components/CreateProjectDialog'
import { TemplateCard } from './TemplatesPage'
import { projectDuration } from '../editor/timeline'
import { cx, formatDateVi, formatTimecode } from '../lib/format'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Skeleton } from '../ui/Skeleton'

function Thumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const url = useMemo(() => URL.createObjectURL(file), [file])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return (
    <div className="group relative aspect-square overflow-hidden rounded-ctl border border-line">
      <img src={url} alt={file.name} className="h-full w-full object-cover" />
      <button type="button" aria-label={`Bỏ ${file.name}`} onClick={onRemove} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-surface/90 text-fg opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100">
        <X size={12} weight="bold" />
      </button>
    </div>
  )
}

function RecentRow({ p }: { p: Project }) {
  const cover = useCover(p)
  return (
    <Link to={`/du-an/${p.id}/sua`} className="flex items-center gap-3 rounded-card p-2 hover:bg-surface-2">
      <img src={cover} alt="" className="h-14 w-11 shrink-0 rounded-ctl object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{p.name}</span>
        <span className="block text-xs text-fg-3"><span className="num">{formatTimecode(projectDuration(p))}</span>, sửa {formatDateVi(p.updatedAt)}</span>
      </span>
      <ArrowRight size={14} className="text-fg-3" />
    </Link>
  )
}

export function HomePage() {
  const nav = useNavigate()
  const { user } = useUser()
  const [params] = useSearchParams()
  const templates = listTemplates()
  const [place, setPlace] = useState<PlaceResult | null>(null)
  const [name, setName] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [tplId, setTplId] = useState(templates[0].id)
  const [busy, setBusy] = useState(false)
  const [limit, setLimit] = useState('')
  const [warn, setWarn] = useState('')
  const [recent, setRecent] = useState<Project[] | null>(null)
  const [using, setUsing] = useState<Template | null>(null)
  const addressRef = useRef<HTMLInputElement>(null)

  useEffect(() => { listProjects().then((l) => setRecent(l.slice(0, 4))).catch(() => setRecent([])) }, [])
  useEffect(() => { if (params.get('moi')) addressRef.current?.focus() }, [params])

  const create = async () => {
    if (!place) return
    setBusy(true); setLimit(''); setWarn('')
    try {
      let p = await createProject({ name: name || place.name, address: place.address, center: place.center, templateId: tplId })
      const ids: string[] = []
      for (const f of files) {
        try { ids.push((await addAsset(p.id, f, 'khac')).id) } catch (e) { if (e instanceof UploadError) setWarn(e.message) }
      }
      if (ids.length) p = await saveProject(fillPhotoSlots(p, ids))
      nav(`/du-an/${p.id}/sua`)
    } catch (e) {
      if (e instanceof LimitError) setLimit(e.message)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <p className="text-sm text-fg-2">Chào {user?.name ?? 'bạn'}</p>
      <div className="mt-2 grid gap-8 lg:grid-cols-[1.45fr_1fr]">
        <section className="rounded-card border border-line bg-surface p-5 shadow-pop md:p-7">
          <h1 className="text-2xl font-bold tracking-tight">Tạo video mới</h1>
          <p className="mt-1 text-sm text-fg-2">Nhập vị trí dự án, thêm ảnh, chọn kiểu video. SkyReel dựng bản nháp để bạn chỉnh trong editor.</p>

          {limit && <div className="mt-5"><LimitNotice message={limit} /></div>}

          <div className="mt-6 grid gap-4 md:grid-cols-[1.4fr_1fr]">
            <AddressSearch ref={addressRef} onPick={(r) => { setPlace(r); if (!name) setName('') }} />
            <Field label="Tên dự án" hint="Bỏ trống thì lấy theo địa chỉ" value={name} onChange={(e) => setName(e.target.value)} placeholder={place?.name} />
          </div>

          <h2 className="mt-7 text-sm font-semibold">Thêm ảnh dự án <span className="font-normal text-fg-3">(không bắt buộc)</span></h2>
          <ImageDrop className="mt-2" compact={files.length > 0} onFiles={(f) => setFiles((cur) => [...cur, ...f])} />
          {files.length > 0 && (
            <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-8">
              {files.map((f, i) => <Thumb key={f.name + i} file={f} onRemove={() => setFiles((cur) => cur.filter((_, j) => j !== i))} />)}
            </div>
          )}
          {warn && <p className="mt-2 text-xs text-danger">{warn}</p>}

          <h2 className="mt-7 text-sm font-semibold">Chọn kiểu video</h2>
          <div role="radiogroup" aria-label="Kiểu video" className="mt-2 grid gap-2 sm:grid-cols-2">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={tplId === t.id}
                onClick={() => setTplId(t.id)}
                className={cx('flex items-center gap-3 rounded-card border p-2 text-left transition-colors', tplId === t.id ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong')}
              >
                <img src={t.previewImage} alt="" className="h-11 w-11 shrink-0 rounded-ctl object-cover" />
                <span className="min-w-0 flex-1 text-sm font-medium leading-snug">{t.name}</span>
                {tplId === t.id && <Check size={16} weight="bold" className="mr-1 shrink-0 text-accent" />}
              </button>
            ))}
          </div>

          <div className="mt-7 flex items-center gap-3">
            <Button size="lg" disabled={!place || busy} onClick={create}>Tạo bản nháp <ArrowRight size={16} weight="bold" /></Button>
            {!place && <span className="text-xs text-fg-3">Chọn địa chỉ để tiếp tục</span>}
          </div>
        </section>

        <aside className="flex flex-col gap-8">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Dự án gần đây</h2>
              <Link to="/du-an" className="text-sm font-medium text-accent hover:underline">Xem tất cả</Link>
            </div>
            <div className="mt-2 flex flex-col">
              {!recent ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="my-1 h-16" />)
                : recent.length === 0 ? <p className="py-4 text-sm text-fg-3">Chưa có dự án. Bản nháp đầu tiên sẽ hiện ở đây.</p>
                : recent.map((p) => <RecentRow key={p.id} p={p} />)}
            </div>
          </section>
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Mẫu gợi ý</h2>
              <Link to="/mau" className="text-sm font-medium text-accent hover:underline">Tất cả mẫu</Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {templates.slice(1, 3).map((t) => <TemplateCard key={t.id} t={t} compact onUse={() => setUsing(t)} />)}
            </div>
          </section>
        </aside>
      </div>
      <CreateProjectDialog template={using} onClose={() => setUsing(null)} />
    </div>
  )
}
