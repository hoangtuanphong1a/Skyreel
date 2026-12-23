import { ArrowRight, Buildings, CaretRight, Check, ImageSquare, Package, Paperclip, Sparkle, Storefront, X } from '@phosphor-icons/react'
import { MotionConfig, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addAsset } from '../api/assets'
import type { PlaceResult } from '../api/geo'
import { createProject, fillPhotoSlots, listProjects, saveProject } from '../api/projects'
import { getTemplate, listTemplates } from '../api/templates'
import { LimitError, UploadError, type Aspect, type Project, type Template, type VideoCategory } from '../api/types'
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

const CATEGORIES: { id: VideoCategory; label: string; icon: ReactNode; examples: string[] }[] = [
  {
    id: 'bds', label: 'Bất động sản', icon: <Buildings size={15} />,
    examples: [
      'Căn hộ ở Long Thành, Đồng Nai: 5 phút ra cao tốc, 12 phút tới sân bay, 1.200 căn, từ 2,8 tỷ',
      'Đất nền tại Nhơn Trạch: 120 m2 mỗi nền, 3 km tới cầu Cát Lái, từ 1,6 tỷ',
      'Tiến độ tháng 12: block A cất nóc 25 tầng, block B lên tầng 18',
    ],
  },
  {
    id: 'review', label: 'Review sản phẩm', icon: <Package size={15} />,
    examples: [
      'Tai nghe Sora X2: pin 30 giờ, chống ồn 40%, sạc nhanh 10 phút, giá 1,9 triệu',
      'Nồi chiên không dầu Kova: dung tích 6 lít, 8 chế độ nấu, giá 2,4 triệu',
      'Điện thoại Nova 12: pin 5.000 mAh, màn 6,7 inch, bộ nhớ 256 GB, giá 7,9 triệu',
    ],
  },
  {
    id: 'place', label: 'Review địa điểm', icon: <Storefront size={15} />,
    examples: [
      'Quán cà phê Mây ở Đà Lạt: mở cửa 7 giờ, view đồi thông, từ 45k mỗi người',
      'Homestay Gió ở Vũng Tàu: 6 phòng, 2 phút ra biển, từ 650k mỗi đêm',
      'Quán bún bò tại Quận 3: hơn 20 món, mở đến 22 giờ, từ 40k',
    ],
  },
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

  const [category, setCategory] = useState<VideoCategory>('bds')
  const cat = CATEGORIES.find((c) => c.id === category)!
  const catTemplates = templates.filter((t) => t.category === category)
  const needsPlace = category !== 'review'
  const brief = useMemo(() => parseBrief(text, category), [text, category])
  const chosenTpl = tpl === 'auto' ? brief.templateId ?? catTemplates[0].id : tpl
  const chosenName = templates.find((t) => t.id === chosenTpl)?.name
  const typed = useTypewriter(cat.examples, { paused: !!text })
  const canStart = needsPlace ? !!place : !!(text.trim() || files.length)
  const pickCategory = (c: VideoCategory) => { setCategory(c); setTpl('auto') }
  const [dragging, setDragging] = useState(false)
  const body = useMemo(() => getTemplate(chosenTpl)?.build((place ?? DEMO_PLACE).center) ?? null, [chosenTpl, place])

  const fillExample = () => {
    setText(typed.full)
    if (needsPlace && !place) { setPlace(DEMO_PLACE); setPlaceKey((k) => k + 1) }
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
    if (!canStart) return
    setBusy(true); setLimit('')
    try {
      const at = needsPlace && place ? place : null
      const name = brief.subject ?? brief.place ?? at?.name ?? 'Video mới'
      let p = await createProject({ name, address: at?.address ?? '', center: (at ?? DEMO_PLACE).center, templateId: chosenTpl, aspect })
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

  const tryCategory = (c: VideoCategory) => {
    const ex = CATEGORIES.find((x) => x.id === c)!.examples[0]
    pickCategory(c)
    setText(ex)
    if (c !== 'review' && !place) { setPlace(DEMO_PLACE); setPlaceKey((k) => k + 1) }
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => area.current?.focus(), 350)
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="px-4 pb-24 md:px-6">
      <section className="relative isolate -mx-4 px-4 pb-6 pt-14 md:-mx-6 md:px-6 md:pt-20">
        <div aria-hidden className="absolute inset-x-0 -top-24 -z-10 h-[640px] overflow-hidden">
          <HeroVideo />
          {/* chỉ tối ở mép trên (header) và giữa sau chữ, đáy tan vào nền */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_11_20/0.7)_0%,rgb(7_11_20/0.2)_28%,rgb(7_11_20/0.15)_55%,rgb(7_11_20/0.6)_80%,var(--bg)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_30%_at_50%_42%,rgb(7_11_20/0.5),transparent_75%)]" />
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
          <h1 className="text-center text-[34px] font-bold leading-[1.1] tracking-tight [text-shadow:0_2px_24px_rgb(7_11_20/0.7)] md:text-[52px]">
            Nhìn từ trên cao, <span className="text-sky">kể đến từng chi tiết</span>
          </h1>
          <p className="mx-auto mt-4 max-w-[46ch] text-center text-[15px] leading-relaxed text-fg/90 [text-shadow:0_1px_14px_rgb(7_11_20/0.9)]">Căn hộ, món đồ hay quán quen đều thành video dọc có cảnh bay, ảnh thật và con số nổi bật, sẵn đăng TikTok, Reels.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
          className={cx('composer relative mx-auto mt-10 max-w-[840px] rounded-xl', dragging && 'is-drag')}
        >
          {dragging && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-bg/85 text-sm font-semibold text-sky">Thả ảnh vào đây</div>}

          <div className="flex items-center gap-2 px-3 pt-3">
            <div role="radiogroup" aria-label="Loại video" className="flex flex-wrap gap-0.5 rounded-full bg-surface-2 p-1">
              {CATEGORIES.map((c) => {
                const on = category === c.id
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => pickCategory(c.id)}
                    className={cx('relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors', on ? 'text-fg' : 'text-fg-3 hover:text-fg')}>
                    {on && <motion.span layoutId="cat-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} className="absolute inset-0 rounded-full bg-surface-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_0_0_1px_var(--border-strong)]" />}
                    <span className="relative flex items-center gap-1.5">{c.icon}{c.label}</span>
                  </button>
                )
              })}
            </div>
            <span className="ml-auto hidden pr-2 text-xs text-fg-3 md:inline">Thêm loại video sắp có</span>
          </div>

          <div className="relative px-5 pt-3">
            <label htmlFor="brief" className="sr-only">Mô tả video</label>
            {!text && (
              <p aria-hidden className="pointer-events-none absolute inset-x-5 top-5 text-[17px] leading-relaxed text-fg-3">
                {typed.text}<span className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[3px] animate-pulse bg-cyan" />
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
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canStart) start()
              }}
              aria-describedby="brief-hint"
              className="relative w-full resize-none bg-transparent py-2 text-[17px] leading-relaxed text-fg focus:outline-none focus-visible:outline-none"
            />
            <p id="brief-hint" className="sr-only">Ví dụ: {cat.examples[0]}. Nhấn Tab để dùng ví dụ đang hiện.</p>
            {!text && (
              <span className="pointer-events-none absolute bottom-2 right-5 hidden items-center gap-1.5 text-xs text-fg-3 sm:flex">
                <kbd className="rounded-[5px] bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg-2 shadow-[inset_0_0_0_1px_var(--border-strong)]">Tab</kbd> dùng câu này
              </span>
            )}
          </div>

          {(brief.stats.length > 0 || files.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 px-5 pb-2">
              {brief.stats.map((s) => (
                <span key={s.value + s.label} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs text-sky">
                  <Check size={12} weight="bold" /><b className="font-semibold text-fg">{s.value}</b> {s.label}
                </span>
              ))}
              {files.map((f, i) => (
                <span key={f.name + i} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-fg-2 shadow-[inset_0_0_0_1px_var(--border)]">
                  <ImageSquare size={12} />{f.name.length > 18 ? f.name.slice(0, 16) + '…' : f.name}
                  <button type="button" aria-label={`Bỏ ${f.name}`} onClick={() => setFiles((c) => c.filter((_, j) => j !== i))} className="text-fg-3 hover:text-fg"><X size={11} weight="bold" /></button>
                </span>
              ))}
            </div>
          )}

          {body && <StoryStrip body={body} files={files} maxSeconds={plan.maxSeconds} />}

          {needsPlace && (
            <div className="px-3">
              <AddressSearch key={placeKey} bare value={place} initialQuery={place ? undefined : brief.place ?? undefined} onPick={setPlace}
                label={category === 'bds' ? 'Vị trí dự án' : 'Vị trí địa điểm'}
                placeholder={category === 'bds' ? 'Vị trí dự án, ví dụ: Long Thành, Đồng Nai' : 'Địa chỉ quán, homestay, điểm đến'} />
            </div>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-line px-3 py-3">
            <div role="radiogroup" aria-label="Định dạng video" className="flex rounded-ctl bg-surface-2 p-0.5">
              {ASPECTS.map((a) => {
                const on = a.value === aspect
                const sz = fitAspect(a.value, 14, 14)
                return (
                  <button key={a.value} type="button" role="radio" aria-checked={on} aria-label={`${a.name} ${a.value}, ${a.where}`} title={`${a.name}: ${a.where}`} onClick={() => setAspect(a.value)}
                    className={cx('flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-[13px] font-medium transition-colors', on ? 'bg-surface-3 text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]' : 'text-fg-3 hover:text-fg')}>
                    <span className="flex h-4 w-4 items-center justify-center"><span className={cx('rounded-[2px] border-[1.5px]', on ? 'border-cyan' : 'border-current')} style={{ width: sz.width, height: sz.height }} /></span>
                    <span className="num">{a.value}</span>
                  </button>
                )
              })}
            </div>
            <span aria-hidden className="mx-0.5 hidden h-5 w-px bg-line sm:block" />
            <Dropdown<string>
              label="Kiểu video"
              value={tpl}
              onChange={setTpl}
              size="sm"
              className="max-w-[230px]"
              options={[{ value: 'auto', label: tpl === 'auto' && text ? `Tự chọn: ${chosenName}` : 'Kiểu: tự chọn', icon: <Sparkle size={14} className="text-cyan" /> }, ...catTemplates.map((t) => ({ value: t.id, label: t.name }))]}
            />
            <Button variant="subtle" size="sm" onClick={() => fileInput.current?.click()}><Paperclip size={15} /> Ảnh{files.length ? ` (${files.length})` : ''}</Button>
            <input ref={fileInput} type="file" multiple accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <span className="ml-auto hidden items-center gap-1 text-[11px] text-fg-3 md:flex"><kbd className="font-mono">Ctrl</kbd>+<kbd className="font-mono">Enter</kbd></span>
            <Button className="max-md:ml-auto" disabled={!canStart || busy} onClick={start} title={canStart ? 'Ctrl + Enter' : needsPlace ? 'Chọn vị trí trước' : 'Gõ mô tả hoặc thêm ảnh trước'}>Bắt đầu <ArrowRight size={16} weight="bold" /></Button>
          </div>
        </motion.div>

        <div className="mx-auto mt-3 max-w-[840px] space-y-2">
          {fileErr && <p className="text-xs text-danger">{fileErr}</p>}
          {limit && <LimitNotice message={limit} />}
          <p className="text-center text-xs text-fg-3">
            Gói {plan.name}: video {plan.maxSeconds} giây, xuất {plan.exportLabel}. <Link to="/bang-gia" className="font-medium text-sky hover:underline">Xem gói</Link>
          </p>
        </div>
      </section>

      <Reveal className="mx-auto mt-20 max-w-6xl">
        <h2 className="text-xl font-semibold tracking-tight">Một khung soạn, nhiều kiểu video</h2>
        <p className="mt-1.5 max-w-[60ch] text-sm text-fg-2">Bấm một ô để điền sẵn câu mẫu, sửa lại theo dự án của bạn.</p>
        <div className="mt-6 grid gap-3 md:h-[420px] md:grid-cols-[1.35fr_1fr] md:grid-rows-2">
          <ShowTile className="md:row-span-2" image={esriSnapshot(DEMO_PLACE.center, 0.03, 900, 900)} icon={<Buildings size={18} />} title="Bất động sản"
            text="Hạ từ trên cao xuống khu đất, khoanh ranh giới, gắn khoảng cách và giá rồi vào phối cảnh. Video mẫu dựng bằng AI." onClick={() => tryCategory('bds')}
            sample={<SampleVideo src="/media/mau-bds.mp4" poster="/media/mau-bds.jpg" label="Video mẫu bất động sản" />} />
          <ShowTile pattern icon={<Package size={18} />} title="Review sản phẩm"
            text="Mở đầu gây chú ý, cận cảnh từng điểm nổi bật, chốt bằng giá." onClick={() => tryCategory('review')} />
          <ShowTile image={esriSnapshot([106.7008, 10.7765], 0.008, 700, 400)} icon={<Storefront size={18} />} title="Review địa điểm"
            text="Bay tới quán, homestay trên bản đồ rồi hạ cánh vào ảnh thật." onClick={() => tryCategory('place')} />
        </div>
      </Reveal>

      <Reveal className="mx-auto mt-20 max-w-6xl">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Gần đây</h2>
          <Link to="/du-an" className="inline-flex items-center gap-1 text-sm text-fg-2 hover:text-fg">Tất cả dự án <CaretRight size={13} /></Link>
        </div>
        <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          {!recent ? Array.from({ length: 4 }, (_, i) => <div key={i} className="w-[200px] shrink-0"><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-3 h-4 w-2/3" /></div>)
            : recent.length === 0 ? <p className="py-6 text-sm text-fg-3">Chưa có dự án. Gõ mô tả ở trên để tạo bản nháp đầu tiên.</p>
            : recent.map((p) => <div key={p.id} className="w-[200px] shrink-0 snap-start"><ProjectCard project={p} /></div>)}
        </div>
      </Reveal>

      <Reveal className="mx-auto mt-20 max-w-6xl">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Mẫu cho {cat.label.toLowerCase()}</h2>
          <Link to="/mau" className="inline-flex items-center gap-1 text-sm text-fg-2 hover:text-fg">Tất cả mẫu <CaretRight size={13} /></Link>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          {catTemplates[0] && <TemplateCard t={catTemplates[0]} featured onUse={() => setUsing(catTemplates[0])} />}
          {catTemplates.length > 1 && (
            <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {catTemplates.slice(1, 3).map((t) => <TemplateCard key={t.id} t={t} compact onUse={() => setUsing(t)} />)}
            </div>
          )}
        </div>
      </Reveal>
      <CreateProjectDialog template={using} onClose={() => setUsing(null)} />
    </div>
    </MotionConfig>
  )
}

function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.section className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.section>
  )
}

function ShowTile({ image, pattern, icon, title, text, onClick, className, sample }: { image?: string; pattern?: boolean; icon: ReactNode; title: string; text: string; onClick: () => void; className?: string; sample?: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={cx('raised group relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-xl p-5 text-left transition-transform active:scale-[0.99]', className)}>
      {image && <img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-[transform,opacity] duration-700 group-hover:scale-[1.04] group-hover:opacity-90" />}
      {pattern && <div className="contour-bg absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgb(0_180_216/0.25),transparent_55%)]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent" />
      {sample && <div className="absolute right-5 top-5 hidden h-[calc(100%-40px)] sm:block">{sample}</div>}
      <div className={cx('relative', !!sample && 'sm:max-w-[55%]')}>
        <span className="flex h-8 w-8 items-center justify-center rounded-ctl bg-surface-3/80 text-sky shadow-[inset_0_0_0_1px_var(--border-strong)] backdrop-blur">{icon}</span>
        <h3 className="mt-3 text-lg font-semibold">{title}</h3>
        <p className="mt-1 max-w-[42ch] text-sm leading-relaxed text-fg-2">{text}</p>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-sky">Thử câu mẫu <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" /></span>
      </div>
    </button>
  )
}

/** Video mẫu dọc 9:16 trong khung điện thoại (video Kling của SkyReel, đã cắt bỏ logo; mô tả ô ghi rõ dựng bằng AI). */
function SampleVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const reduce = useReducedMotion()
  return (
    <div className="relative aspect-[9/16] h-full overflow-hidden rounded-[18px] bg-bg shadow-[inset_0_0_0_1px_var(--border-strong),0_24px_60px_-20px_rgb(0_0_0/0.8)] ring-4 ring-surface-2">
      {reduce
        ? <img src={poster} alt={label} className="h-full w-full object-cover" />
        : <video src={src} poster={poster} aria-label={label} className="h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" />}
    </div>
  )
}

/** Nền video đầu trang (video Kling của SkyReel, cắt 16:9 bỏ logo, nén). Giảm chuyển động: ảnh tĩnh. */
function HeroVideo() {
  const reduce = useReducedMotion()
  const cls = 'h-full w-full object-cover'
  if (reduce) return <img src="/media/hero-bg.jpg" alt="" className={cls} />
  return <video className={cls} src="/media/hero-bg.mp4" poster="/media/hero-bg.jpg" autoPlay muted loop playsInline preload="auto" />
}
