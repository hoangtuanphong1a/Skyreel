import { ArrowRight, CaretRight, Check, ImageSquare, Paperclip, Sparkle, X } from '@phosphor-icons/react'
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
import { StoryStrip } from '../components/StoryStrip'
import { validateFile, ACCEPTED_TYPES } from '../api/assets'
import { applyBrief, parseBrief } from '../lib/brief'
import { ASPECTS, fitAspect } from '../lib/aspects'
import { esriSnapshot } from '../lib/esri'
import { cx } from '../lib/format'
import { useTypewriter } from '../lib/useTypewriter'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Skeleton } from '../ui/Skeleton'
import { TemplateCard } from './TemplatesPage'

const EXAMPLES = [
  'Căn hộ ở Long Thành, Đồng Nai: 5 phút ra cao tốc, 12 phút tới sân bay, 1.200 căn, từ 2,8 tỷ',
  'Đất nền tại Nhơn Trạch: 120 m2 mỗi nền, 3 km tới cầu Cát Lái, từ 1,6 tỷ',
  'Tiến độ tháng 12: block A cất nóc 25 tầng, block B lên tầng 18',
  'Mặt bằng tầng điển hình ở Thủ Đức: 18 căn mỗi tầng, 2 thang máy, 8 phút tới metro',
]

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
  const typed = useTypewriter(EXAMPLES, { paused: !!text })
  const [dragging, setDragging] = useState(false)
  const body = useMemo(() => getTemplate(chosenTpl)?.build((place ?? DEMO_PLACE).center) ?? null, [chosenTpl, place])
  const heroBg = useMemo(() => esriSnapshot((place ?? DEMO_PLACE).center, 0.05, 1600, 600), [place])

  const fillExample = () => {
    setText(typed.full)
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
      <section className="relative isolate -mx-4 px-4 pt-14 md:-mx-6 md:px-6 md:pt-20">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[460px] overflow-hidden">
          <img src={heroBg} alt="" className="hero-drift h-full w-full object-cover opacity-[0.2] saturate-150" />
          <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/70 to-bg" />
        </div>

        <h1 className="text-center text-3xl font-bold tracking-tight md:text-[44px] md:leading-tight">Dự án của bạn, nhìn từ trên cao</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-fg-2">Kể vài dòng về dự án. SkyReel dựng cảnh bay, khoanh khu đất, gắn thẻ số liệu rồi mở editor cho bạn chỉnh.</p>

        <div
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
          className={cx('relative mx-auto mt-9 max-w-[820px] rounded-xl border bg-surface shadow-[0_1px_2px_rgb(3_4_94/0.06),0_28px_70px_-30px_rgb(0_119_182/0.4)] transition-colors', dragging ? 'border-accent ring-4 ring-accent/15' : 'border-line-strong')}
        >
          {dragging && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-accent-soft/90 text-sm font-semibold text-fg">Thả ảnh phối cảnh, mặt bằng, căn mẫu vào đây</div>}
          <div className="relative px-5 pt-4">
            <label htmlFor="brief" className="sr-only">Mô tả dự án</label>
            {!text && (
              <p aria-hidden className="pointer-events-none absolute inset-x-5 top-6 text-[17px] leading-relaxed text-fg-3">
                {typed.text}<span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-accent" />
              </p>
            )}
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
              aria-describedby="brief-hint"
              className="relative w-full resize-none bg-transparent py-2 text-[17px] leading-relaxed text-fg focus:outline-none"
            />
            <p id="brief-hint" className="sr-only">Ví dụ: {EXAMPLES[0]}. Nhấn Tab để dùng ví dụ đang hiện.</p>
            {!text && (
              <span className="pointer-events-none absolute bottom-2 right-5 hidden items-center gap-1.5 text-xs text-fg-3 sm:flex">
                <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px]">Tab</kbd> dùng câu này
              </span>
            )}
          </div>

          {(brief.stats.length > 0 || files.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 px-5 pb-1">
              {brief.stats.map((s) => (
                <span key={s.value + s.label} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs text-fg">
                  <Check size={12} weight="bold" className="text-accent" /><b className="font-semibold">{s.value}</b> {s.label}
                </span>
              ))}
              {files.map((f, i) => (
                <span key={f.name + i} className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-fg-2">
                  <ImageSquare size={12} />{f.name.length > 18 ? f.name.slice(0, 16) + '…' : f.name}
                  <button type="button" aria-label={`Bỏ ${f.name}`} onClick={() => setFiles((c) => c.filter((_, j) => j !== i))} className="text-fg-3 hover:text-fg"><X size={11} weight="bold" /></button>
                </span>
              ))}
            </div>
          )}

          {body && <StoryStrip body={body} files={files} maxSeconds={plan.maxSeconds} />}

          <div className="px-3">
            <AddressSearch key={placeKey} bare value={place} initialQuery={place ? undefined : brief.place ?? undefined} onPick={setPlace} label="Vị trí dự án" placeholder="Vị trí dự án, ví dụ: Long Thành, Đồng Nai" />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-line px-3 py-3">
            <div role="radiogroup" aria-label="Định dạng video" className="flex rounded-ctl bg-surface-2 p-0.5">
              {ASPECTS.map((a) => {
                const on = a.value === aspect
                const sz = fitAspect(a.value, 14, 14)
                return (
                  <button key={a.value} type="button" role="radio" aria-checked={on} aria-label={`${a.name} ${a.value}, ${a.where}`} title={`${a.name}: ${a.where}`} onClick={() => setAspect(a.value)}
                    className={cx('flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-[13px] font-medium transition-colors', on ? 'bg-surface text-fg shadow-sm' : 'text-fg-3 hover:text-fg')}>
                    <span className="flex h-4 w-4 items-center justify-center"><span className={cx('rounded-[2px] border-[1.5px]', on ? 'border-accent' : 'border-current')} style={{ width: sz.width, height: sz.height }} /></span>
                    <span className="num">{a.value}</span>
                  </button>
                )
              })}
            </div>
            <Dropdown<string>
              label="Kiểu video"
              value={tpl}
              onChange={setTpl}
              size="sm"
              className="max-w-[230px]"
              options={[{ value: 'auto', label: tpl === 'auto' && text ? `Tự chọn: ${chosenName}` : 'Kiểu: tự chọn', icon: <Sparkle size={14} className="text-accent" /> }, ...templates.map((t) => ({ value: t.id, label: t.name }))]}
            />
            <Button variant="subtle" size="sm" onClick={() => fileInput.current?.click()}><Paperclip size={15} /> Ảnh{files.length ? ` (${files.length})` : ''}</Button>
            <input ref={fileInput} type="file" multiple accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <Button className="ml-auto" disabled={!place || busy} onClick={start} title={place ? 'Ctrl + Enter' : 'Chọn vị trí dự án trước'}>Bắt đầu <ArrowRight size={16} weight="bold" /></Button>
          </div>
        </div>

        <div className="mx-auto mt-3 max-w-[820px] space-y-2">
          {fileErr && <p className="text-xs text-danger">{fileErr}</p>}
          {limit && <LimitNotice message={limit} />}
          <p className="text-center text-xs text-fg-3">
            Gói {plan.name}: video {plan.maxSeconds} giây, xuất {plan.exportLabel}. <Link to="/bang-gia" className="font-medium text-accent hover:underline">Xem gói</Link>
          </p>
        </div>
      </section>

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
