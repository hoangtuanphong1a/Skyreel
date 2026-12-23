import { ArrowRight, CaretRight, ImageSquare, Sparkle, X } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addAsset } from '../api/assets'
import type { PlaceResult } from '../api/geo'
import { createProject, fillPhotoSlots, listProjects, saveProject } from '../api/projects'
import { getTemplate, listTemplates } from '../api/templates'
import { LimitError, UploadError, type Aspect, type Project, type Template } from '../api/types'
import { useUser } from '../app/session'
import { AddressSearch, DEMO_PLACE } from '../components/AddressSearch'
import { CreateProjectDialog, LimitNotice } from '../components/CreateProjectDialog'
import { ProjectCard } from '../components/ProjectCard'
import { FramePreview } from '../components/home/FramePreview'
import { validateFile, ACCEPTED_TYPES } from '../api/assets'
import { applyBrief, parseBrief } from '../lib/brief'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Skeleton } from '../ui/Skeleton'
import { TemplateCard } from './TemplatesPage'

const EXAMPLE = 'Căn hộ ở Long Thành, Đồng Nai: 5 phút ra cao tốc, 12 phút tới sân bay, 1.200 căn, từ 2,8 tỷ'

export function HomePage() {
  const nav = useNavigate()
  const { plan } = useUser()
  const [params] = useSearchParams()
  const templates = listTemplates()
  const [text, setText] = useState('')
  const [place, setPlace] = useState<PlaceResult | null>(null)
  const [placeKey, setPlaceKey] = useState(0)
  const [aspect, setAspect] = useState<Aspect>('9:16')
  const [tpl, setTpl] = useState<string>('auto')
  const [files, setFiles] = useState<File[]>([])
  const [fileErr, setFileErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [limit, setLimit] = useState('')
  const [recent, setRecent] = useState<Project[] | null>(null)
  const [using, setUsing] = useState<Template | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const brief = useMemo(() => parseBrief(text), [text])
  const chosenTpl = tpl === 'auto' ? brief.templateId ?? templates[0].id : tpl
  const chosenName = templates.find((t) => t.id === chosenTpl)?.name
  const center = place?.center ?? DEMO_PLACE.center
  const body = useMemo(() => getTemplate(chosenTpl)?.build(center) ?? null, [chosenTpl, center])

  const fillExample = () => {
    setText(EXAMPLE)
    if (!place) { setPlace(DEMO_PLACE); setPlaceKey((k) => k + 1) }
    area.current?.focus()
  }

  useEffect(() => { listProjects().then((l) => setRecent(l.slice(0, 4))).catch(() => setRecent([])) }, [])
  useEffect(() => { if (params.get('moi')) area.current?.focus() }, [params])

  const addFiles = (list: FileList | null) => {
    if (!list) return
    const ok: File[] = []
    let err = ''
    for (const f of Array.from(list)) { try { validateFile(f); ok.push(f) } catch (e) { if (e instanceof UploadError) err = e.message } }
    setFileErr(err)
    setFiles((cur) => [...cur, ...ok])
  }

  const start = async () => {
    if (!place) return
    setBusy(true); setLimit('')
    try {
      let p = await createProject({ name: brief.place ?? place.name, address: place.address, center: place.center, templateId: chosenTpl, aspect })
      p = applyBrief(p, brief)
      const ids: string[] = []
      for (const f of files) { try { ids.push((await addAsset(p.id, f, 'khac')).id) } catch { /* đã kiểm tra trước */ } }
      if (ids.length) p = fillPhotoSlots(p, ids)
      p = await saveProject(p)
      nav(`/du-an/${p.id}/sua`)
    } catch (e) {
      if (e instanceof LimitError) setLimit(e.message)
      setBusy(false)
    }
  }

  return (
    <div className="px-4 pb-20 md:px-6">
      <div className="mx-auto grid max-w-[1180px] items-start gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14 lg:pt-10">
        <section aria-label="Soạn video mới" className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight md:text-[42px] md:leading-[1.15]">Dự án của bạn, nhìn từ trên cao</h1>
          <p className="mt-3 max-w-[52ch] text-fg-2">Gõ vài dòng có con số và vị trí. Khung bên cạnh dựng thử ngay khi bạn gõ, bấm Bắt đầu để mở editor.</p>

          <div className="mt-7 space-y-4">
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="brief" className="text-sm font-medium">Mô tả dự án</label>
                {!text && <button type="button" onClick={fillExample} className="text-xs font-medium text-accent hover:underline">Dùng ví dụ (Tab)</button>}
              </div>
              <textarea
                id="brief"
                ref={area}
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Tab' && !text) { e.preventDefault(); fillExample() }
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && place) start()
                }}
                placeholder={EXAMPLE}
                className="mt-2 w-full resize-none rounded-card border border-line-strong bg-surface px-4 py-3 text-[16px] leading-relaxed text-fg shadow-[0_1px_2px_rgb(3_4_94/0.05)] placeholder:text-fg-3 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
              />
              <p className="mt-1.5 text-xs text-fg-3">
                {brief.stats.length ? `Đã đọc được ${brief.stats.length} con số, xem thẻ bên khung hình.` : 'Viết số kèm đơn vị: phút, km, ha, căn, tầng, tỷ. Đọc bằng quy tắc, chưa dùng AI.'}
              </p>
            </div>

            <AddressSearch key={placeKey} value={place} initialQuery={place ? undefined : brief.place ?? undefined} onPick={setPlace} label="Vị trí dự án" placeholder="Ví dụ: Long Thành, Đồng Nai" />

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <span className="text-sm font-medium">Kiểu video</span>
                <Dropdown<string>
                  label="Kiểu video"
                  value={tpl}
                  onChange={setTpl}
                  className="mt-2 w-full"
                  options={[{ value: 'auto', label: tpl === 'auto' && text ? `Tự chọn: ${chosenName}` : 'Tự chọn theo mô tả', icon: <Sparkle size={14} className="text-accent" /> }, ...templates.map((t) => ({ value: t.id, label: t.name }))]}
                />
              </div>
              <div>
                <span className="text-sm font-medium">Ảnh dự án</span>
                <button type="button" onClick={() => fileInput.current?.click()}
                  className="mt-2 flex h-10 w-full items-center gap-2 rounded-ctl border border-dashed border-line-strong bg-surface px-3 text-sm text-fg-2 transition-colors hover:border-accent hover:text-fg">
                  <ImageSquare size={16} />{files.length ? `${files.length} ảnh, thêm nữa` : 'Phối cảnh, mặt bằng, căn mẫu'}
                </button>
                <input ref={fileInput} type="file" multiple accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
              </div>
            </div>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {files.map((f, i) => (
                  <span key={f.name + i} className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-fg-2">
                    {f.name.length > 22 ? f.name.slice(0, 20) + '…' : f.name}
                    <button type="button" aria-label={`Bỏ ${f.name}`} onClick={() => setFiles((c) => c.filter((_, j) => j !== i))} className="text-fg-3 hover:text-fg"><X size={11} weight="bold" /></button>
                  </span>
                ))}
              </div>
            )}
            {fileErr && <p className="text-xs text-danger">{fileErr}</p>}
            {limit && <LimitNotice message={limit} />}

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Button size="lg" disabled={!place || busy} onClick={start} title={place ? 'Ctrl + Enter' : 'Chọn vị trí dự án trước'}>Bắt đầu <ArrowRight size={16} weight="bold" /></Button>
              <p className="text-xs leading-relaxed text-fg-3">
                Gói {plan.name}: video {plan.maxSeconds} giây, xuất {plan.exportLabel}. <Link to="/bang-gia" className="font-medium text-accent hover:underline">Xem gói</Link>
              </p>
            </div>
          </div>
        </section>

        <aside aria-label="Xem thử" className="lg:sticky lg:top-20">
          <FramePreview
            aspect={aspect}
            onAspect={setAspect}
            center={place?.center ?? DEMO_PLACE.center}
            hasPlace={!!place}
            title={brief.place ?? place?.name ?? ''}
            stats={brief.stats}
            body={body}
            files={files}
            maxSeconds={plan.maxSeconds}
            watermark={plan.watermark}
          />
        </aside>
      </div>

      <section className="mx-auto mt-16 max-w-6xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Gần đây</h2>
          <Link to="/du-an" className="inline-flex items-center gap-1 text-sm text-fg-2 hover:text-fg">Tất cả dự án <CaretRight size={13} /></Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          {!recent ? Array.from({ length: 4 }, (_, i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-3 h-4 w-2/3" /></div>)
            : recent.length === 0 ? <p className="col-span-full py-6 text-sm text-fg-3">Chưa có dự án. Gõ mô tả ở trên để tạo bản nháp đầu tiên.</p>
            : recent.map((p) => <ProjectCard key={p.id} project={p} />)}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-6xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Bắt đầu từ mẫu</h2>
          <Link to="/mau" className="inline-flex items-center gap-1 text-sm text-fg-2 hover:text-fg">Tất cả mẫu <CaretRight size={13} /></Link>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {templates.slice(0, 3).map((t) => <TemplateCard key={t.id} t={t} onUse={() => setUsing(t)} />)}
        </div>
      </section>
      <CreateProjectDialog template={using} onClose={() => setUsing(null)} />
    </div>
  )
}
