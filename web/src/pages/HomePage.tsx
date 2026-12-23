import { ArrowRight, Buildings, CaretRight, Check, ImageSquare, Package, Paperclip, Sparkle, Storefront, X } from '@phosphor-icons/react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addAsset } from '../api/assets'
import { ApiError } from '../api/http'
import { createJob, PROMPT_CAN_HO } from '../api/videoJobs'
import type { PlaceResult } from '../api/geo'
import { createProject, fillPhotoSlots, listProjects, saveProject } from '../api/projects'
import { purgeDemo } from '../api/seed'
import { getTemplate, listTemplates } from '../api/templates'
import { LimitError, UploadError, type Aspect, type Project, type VideoCategory } from '../api/types'
import { useUser } from '../app/session'
import { AddressSearch, DEMO_PLACE } from '../components/AddressSearch'
import { LimitNotice } from '../components/CreateProjectDialog'
import { ProjectCard } from '../components/ProjectCard'
import { StoryStrip } from '../components/StoryStrip'
import { validateFile, ACCEPTED_TYPES } from '../api/assets'
import { applyBrief, parseBrief } from '../lib/brief'
import { ASPECTS, fitAspect } from '../lib/aspects'
import { esriSnapshot } from '../lib/esri'
import { cx } from '../lib/format'
import { useTypewriter } from '../lib/useTypewriter'
import { useT, type Key } from '../i18n'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Skeleton } from '../ui/Skeleton'

type Lang = 'vi' | 'en'
const CATEGORIES: { id: VideoCategory; icon: ReactNode; examples: Record<Lang, string[]> }[] = [
  {
    id: 'bds', icon: <Buildings size={15} />,
    examples: {
      vi: [
        'Căn hộ ở Long Thành, Đồng Nai: 5 phút ra cao tốc, 12 phút tới sân bay, 1.200 căn, từ 2,8 tỷ',
        'Đất nền tại Nhơn Trạch: 120 m2 mỗi nền, 3 km tới cầu Cát Lái, từ 1,6 tỷ',
        'Tiến độ tháng 12: block A cất nóc 25 tầng, block B lên tầng 18',
      ],
      en: [
        'Apartments in Long Thanh, Dong Nai: 5 min to the highway, 12 min to the airport, 1,200 units, from 2.8 billion',
        'Land plots in Nhon Trach: 120 m2 each, 3 km to Cat Lai bridge, from 1.6 billion',
        'December progress: block A topped out, 25 floors, block B now 18 floors',
      ],
    },
  },
  {
    id: 'review', icon: <Package size={15} />,
    examples: {
      vi: [
        'Tai nghe Sora X2: pin 30 giờ, chống ồn 40%, sạc nhanh 10 phút, giá 1,9 triệu',
        'Nồi chiên không dầu Kova: dung tích 6 lít, 8 chế độ nấu, giá 2,4 triệu',
        'Điện thoại Nova 12: pin 5.000 mAh, màn 6,7 inch, bộ nhớ 256 GB, giá 7,9 triệu',
      ],
      en: [
        'Sora X2 earbuds: 30 hours battery, 40% noise cancelling, 10 min fast charge, price 1.9 million',
        'Kova air fryer: 6 litre basket, 8 cooking modes, price 2.4 million',
        'Nova 12 phone: 5,000 mAh battery, 6.7 inch screen, 256 GB storage, price 7.9 million',
      ],
    },
  },
  {
    id: 'place', icon: <Storefront size={15} />,
    examples: {
      vi: [
        'Quán cà phê Mây ở Đà Lạt: mở cửa 7 giờ, view đồi thông, từ 45k mỗi người',
        'Homestay Gió ở Vũng Tàu: 6 phòng, 2 phút ra biển, từ 650k mỗi đêm',
        'Quán bún bò tại Quận 3: hơn 20 món, mở đến 22 giờ, từ 40k',
      ],
      en: [
        'May Cafe in Da Lat: pine hill view, 2 km from the market, from 45k per person',
        'Gio Homestay in Vung Tau: 6 rooms, 2 min to the beach, from 650k a night',
        'Beef noodle spot in District 3: over 20 dishes, from 40k a bowl',
      ],
    },
  },
]

export function HomePage() {
  const nav = useNavigate()
  const { plan } = useUser()
  const { t, tc, lang } = useT()
  const [params] = useSearchParams()
  const templates = listTemplates()
  const [text, setText] = useState('')
  const [place, setPlace] = useState<PlaceResult | null>(null)
  const [aspect, setAspect] = useState<Aspect>('9:16')
  const [tpl, setTpl] = useState<string>('auto')
  const [files, setFiles] = useState<File[]>([])
  const [fileErr, setFileErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [limit, setLimit] = useState('')
  const [recent, setRecent] = useState<Project[] | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const [category, setCategory] = useState<VideoCategory>('bds')
  const cat = CATEGORIES.find((c) => c.id === category)!
  const catTemplates = templates.filter((t) => t.category === category)
  // BĐS: làm video thật trên server từ prompt mẫu + ảnh; các loại khác vẫn mở editor như cũ
  const serverJob = category === 'bds'
  const needsPlace = category !== 'review' && !serverJob
  const brief = useMemo(() => parseBrief(text, category, lang), [text, category, lang])
  const chosenTpl = tpl === 'auto' ? brief.templateId ?? catTemplates[0].id : tpl
  const chosenName = tc(templates.find((x) => x.id === chosenTpl)?.name ?? '')
  const examples = cat.examples[lang]
  const typed = useTypewriter(examples, { paused: !!text })
  const canStart = serverJob ? !!(text.trim() && files.length) : needsPlace ? !!place : !!(text.trim() || files.length)
  const pickCategory = (c: VideoCategory) => { setCategory(c); setTpl('auto') }
  const [dragging, setDragging] = useState(false)
  const body = useMemo(() => getTemplate(chosenTpl)?.build((place ?? DEMO_PLACE).center) ?? null, [chosenTpl, place])

  const fillExample = () => {
    setText(typed.full)
    area.current?.focus()
  }

  useEffect(() => { purgeDemo().catch(() => {}).then(() => listProjects()).then((l) => setRecent(l.slice(0, 4))).catch(() => setRecent([])) }, [])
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
    setBusy(true); setLimit(''); setFileErr('')
    if (serverJob) {
      try {
        // vị trí chọn trên bản đồ thành dòng "Toạ độ" nếu prompt chưa có (cảnh vệ tinh cần toạ độ)
        const coord = place && !/to[aạ]\s*đ[oộ]\s*:/i.test(text) ? `\nToạ độ: ${place.center[1]}, ${place.center[0]}` : ''
        const job = await createJob(text.trim() + coord, files)
        nav(`/video/${job.id}`)
      } catch (e) {
        setFileErr(e instanceof ApiError ? e.message : String(e))
        setBusy(false)
      }
      return
    }
    try {
      const at = needsPlace && place ? place : null
      const name = brief.subject ?? brief.place ?? at?.name ?? t('home.defaultName')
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
    const ex = CATEGORIES.find((x) => x.id === c)!.examples[lang][0]
    pickCategory(c)
    setText(ex)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => area.current?.focus(), 350)
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="px-4 pb-24 md:px-6">
      <section className="relative isolate -mx-4 px-4 pb-6 pt-14 md:-mx-6 md:px-6 md:pt-20">

        <div className="relative min-h-[150px] md:min-h-[170px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={category} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
              <h1 className="text-center text-[34px] font-bold leading-[1.1] tracking-tight [text-shadow:0_2px_24px_rgb(7_11_20/0.7)] md:text-[52px]">
                {t(`hero.${category}.t1` as Key)} <span className="text-sky">{t(`hero.${category}.t2` as Key)}</span>
              </h1>
              <p className="mx-auto mt-4 max-w-[46ch] text-center text-[15px] leading-relaxed text-fg/90 [text-shadow:0_1px_14px_rgb(7_11_20/0.9)]">{t(`hero.${category}.sub` as Key)}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
          className={cx('composer relative mx-auto mt-10 max-w-[840px] rounded-xl', dragging && 'is-drag')}
        >
          {dragging && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-bg/85 text-sm font-semibold text-sky">{t('home.drop')}</div>}

          <div className="flex items-center gap-2 px-3 pt-3">
            <div role="radiogroup" aria-label={t('home.catGroup')} className="flex flex-wrap gap-0.5 rounded-full bg-surface-2 p-1">
              {CATEGORIES.map((c) => {
                const on = category === c.id
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => pickCategory(c.id)}
                    className={cx('relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors', on ? 'text-fg' : 'text-fg-3 hover:text-fg')}>
                    {on && <motion.span layoutId="cat-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} className="absolute inset-0 rounded-full bg-surface-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_0_0_1px_var(--border-strong)]" />}
                    <span className="relative flex items-center gap-1.5">{c.icon}{t(`cat.${c.id}` as Key)}</span>
                  </button>
                )
              })}
            </div>
            <span className="ml-auto hidden pr-2 text-xs text-fg-3 md:inline">{t('home.moreSoon')}</span>
          </div>

          <div className="relative px-5 pt-3">
            <label htmlFor="brief" className="sr-only">{t('home.briefLabel')}</label>
            {!text && (
              <p aria-hidden className="pointer-events-none absolute inset-x-5 top-5 text-[17px] leading-relaxed text-fg-3">
                {typed.text}<span className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[3px] animate-pulse bg-cyan" />
              </p>
            )}
            <textarea
              id="brief"
              ref={area}
              rows={serverJob && text.includes('\n') ? 9 : 3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab' && !text) { e.preventDefault(); fillExample() }
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canStart) start()
              }}
              aria-describedby="brief-hint"
              className="relative w-full resize-none bg-transparent py-2 text-[17px] leading-relaxed text-fg focus:outline-none focus-visible:outline-none"
            />
            <p id="brief-hint" className="sr-only">{t('home.briefHint', { ex: examples[0] })}</p>
            {!text && (
              <span className="pointer-events-none absolute bottom-2 right-5 hidden items-center gap-1.5 text-xs text-fg-3 sm:flex">
                <kbd className="rounded-[5px] bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg-2 shadow-[inset_0_0_0_1px_var(--border-strong)]">Tab</kbd> {t('home.useThis')}
              </span>
            )}
          </div>

          {((!serverJob && brief.stats.length > 0) || files.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 px-5 pb-2">
              {!serverJob && brief.stats.map((s) => (
                <span key={s.value + s.label} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs text-sky">
                  <Check size={12} weight="bold" /><b className="font-semibold text-fg">{s.value}</b> {s.label}
                </span>
              ))}
              {files.map((f, i) => (
                <span key={f.name + i} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-fg-2 shadow-[inset_0_0_0_1px_var(--border)]">
                  <ImageSquare size={12} />{f.name.length > 18 ? f.name.slice(0, 16) + '…' : f.name}
                  <button type="button" aria-label={t('home.removeFile', { name: f.name })} onClick={() => setFiles((c) => c.filter((_, j) => j !== i))} className="text-fg-3 hover:text-fg"><X size={11} weight="bold" /></button>
                </span>
              ))}
            </div>
          )}

          {serverJob ? <p className="px-5 pb-2 text-xs text-fg-3">{t('home.promptHint')}</p> : body && <StoryStrip body={body} files={files} maxSeconds={plan.maxSeconds} />}

          {needsPlace && (
            <div className="px-3">
              <AddressSearch bare value={place} initialQuery={place ? undefined : brief.place ?? undefined} onPick={setPlace}
                label={t('home.placeLabelPlace')}
                placeholder={t('home.placePhPlace')} />
            </div>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-line px-3 py-3">
            {serverJob ? <Button variant="subtle" size="sm" onClick={() => { setText(PROMPT_CAN_HO); area.current?.focus() }}><Sparkle size={15} className="text-cyan" /> {t('home.usePrompt')}</Button> : <>
            <div role="radiogroup" aria-label={t('home.aspectGroup')} className="flex rounded-ctl bg-surface-2 p-0.5">
              {ASPECTS.map((a) => {
                const on = a.value === aspect
                const sz = fitAspect(a.value, 14, 14)
                return (
                  <button key={a.value} type="button" role="radio" aria-checked={on} aria-label={`${tc(a.name)} ${a.value}, ${tc(a.where)}`} title={`${tc(a.name)}: ${tc(a.where)}`} onClick={() => setAspect(a.value)}
                    className={cx('flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-[13px] font-medium transition-colors', on ? 'bg-surface-3 text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]' : 'text-fg-3 hover:text-fg')}>
                    <span className="flex h-4 w-4 items-center justify-center"><span className={cx('rounded-[2px] border-[1.5px]', on ? 'border-cyan' : 'border-current')} style={{ width: sz.width, height: sz.height }} /></span>
                    <span className="num">{a.value}</span>
                  </button>
                )
              })}
            </div>
            <span aria-hidden className="mx-0.5 hidden h-5 w-px bg-line sm:block" />
            <Dropdown<string>
              label={t('home.tplLabel')}
              value={tpl}
              onChange={setTpl}
              size="sm"
              className="max-w-[230px]"
              options={[{ value: 'auto', label: tpl === 'auto' && text ? t('home.tplAutoPicked', { name: chosenName }) : t('home.tplAuto'), icon: <Sparkle size={14} className="text-cyan" /> }, ...catTemplates.map((x) => ({ value: x.id, label: tc(x.name) }))]}
            /></>}
            <Button variant="subtle" size="sm" onClick={() => fileInput.current?.click()}><Paperclip size={15} /> {t('home.photos')}{files.length ? ` (${files.length})` : ''}</Button>
            <input ref={fileInput} type="file" multiple accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <span className="ml-auto hidden items-center gap-1 text-[11px] text-fg-3 md:flex"><kbd className="font-mono">Ctrl</kbd>+<kbd className="font-mono">Enter</kbd></span>
            <Button className="max-md:ml-auto" disabled={!canStart || busy} onClick={start} title={canStart ? 'Ctrl + Enter' : serverJob ? t('home.needPromptPhotos') : needsPlace ? t('home.needPlace') : t('home.needText')}>{t('home.start')} <ArrowRight size={16} weight="bold" /></Button>
          </div>
        </motion.div>

        <div className="mx-auto mt-3 max-w-[840px] space-y-2">
          {fileErr && <p className="text-xs text-danger">{fileErr}</p>}
          {limit && <LimitNotice message={limit} />}
          <p className="text-center text-xs text-fg-3">
            {t('home.planNote', { name: tc(plan.name), sec: plan.maxSeconds, exp: plan.exportLabel })} <Link to="/bang-gia" className="font-medium text-sky hover:underline">{t('home.seePlans')}</Link>
          </p>
        </div>
      </section>

      <Reveal className="mx-auto mt-20 max-w-6xl">
        <h2 className="text-xl font-semibold tracking-tight">{t('home.showTitle')}</h2>
        <p className="mt-1.5 max-w-[60ch] text-sm text-fg-2">{t('home.showSub')}</p>
        <div className="mt-6 grid gap-3 md:h-[420px] md:grid-cols-[1.35fr_1fr] md:grid-rows-2">
          <ShowTile className="md:row-span-2" image={esriSnapshot(DEMO_PLACE.center, 0.03, 900, 900)} icon={<Buildings size={18} />} title={t('cat.bds')}
            text={t('home.tileBds')} cta={t('home.tryExample')} onClick={() => tryCategory('bds')} />
          <ShowTile pattern icon={<Package size={18} />} title={t('cat.review')}
            text={t('home.tileReview')} cta={t('home.tryExample')} onClick={() => tryCategory('review')} />
          <ShowTile image={esriSnapshot([106.7008, 10.7765], 0.008, 700, 400)} icon={<Storefront size={18} />} title={t('cat.place')}
            text={t('home.tilePlace')} cta={t('home.tryExample')} onClick={() => tryCategory('place')} />
        </div>
      </Reveal>

      <Reveal className="mx-auto mt-20 max-w-6xl">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-semibold tracking-tight">{t('home.recent')}</h2>
          <Link to="/du-an" className="inline-flex items-center gap-1 text-sm text-fg-2 hover:text-fg">{t('home.allProjects')} <CaretRight size={13} /></Link>
        </div>
        <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          {!recent ? Array.from({ length: 4 }, (_, i) => <div key={i} className="w-[200px] shrink-0"><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-3 h-4 w-2/3" /></div>)
            : recent.length === 0 ? <p className="py-6 text-sm text-fg-3">{t('home.noRecent')}</p>
            : recent.map((p) => <div key={p.id} className="w-[200px] shrink-0 snap-start"><ProjectCard project={p} /></div>)}
        </div>
      </Reveal>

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

function ShowTile({ image, pattern, icon, title, text, cta, onClick, className }: { image?: string; pattern?: boolean; icon: ReactNode; title: string; text: string; cta: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick}
      className={cx('raised group relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-xl p-5 text-left transition-transform active:scale-[0.99]', className)}>
      {image && <img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-[transform,opacity] duration-700 group-hover:scale-[1.04] group-hover:opacity-90" />}
      {pattern && <><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgb(0_180_216/0.25),transparent_55%)]" /><div className="contour-bg absolute inset-0" /></>}
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent" />
      <div className="relative">
        <span className="flex h-8 w-8 items-center justify-center rounded-ctl bg-surface-3/80 text-sky shadow-[inset_0_0_0_1px_var(--border-strong)] backdrop-blur">{icon}</span>
        <h3 className="mt-3 text-lg font-semibold">{title}</h3>
        <p className="mt-1 max-w-[42ch] text-sm leading-relaxed text-fg-2">{text}</p>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-sky">{cta} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" /></span>
      </div>
    </button>
  )
}

