import { ArrowRight, Buildings, CaretRight, Check, ClockCounterClockwise, Folder, ImageSquare, MagicWand, MapTrifold, Package, Paperclip, Sparkle, SquaresFour, Storefront, Waveform, Wrench, X } from '@phosphor-icons/react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addAsset } from '../api/assets'
import { ApiError } from '../api/http'
import { createJob, getJob, inputFile } from '../api/videoJobs'
import { BDS_SKILLS, isTemplate, skillById, skillOf, withPlace, type BdsSkillId } from '../data/skills'
import type { PlaceResult } from '../api/geo'
import { createProject, fillPhotoSlots, listProjects, saveProject } from '../api/projects'
import { purgeDemo } from '../api/seed'
import { getTemplate, listTemplates } from '../api/templates'
import { LimitError, UploadError, type Aspect, type Project, type VideoCategory } from '../api/types'
import { useUser } from '../app/session'
import { AddressSearch, DEMO_PLACE } from '../components/AddressSearch'
import { LimitNotice } from '../components/CreateProjectDialog'
import { useCover } from '../components/ProjectCard'
import { SampleOrbit } from '../components/SampleOrbit'
import { StoryStrip } from '../components/StoryStrip'
import { validateFile, ACCEPTED_TYPES } from '../api/assets'
import { applyBrief, parseBrief } from '../lib/brief'
import { ASPECTS, fitAspect } from '../lib/aspects'
import { cx, formatDateVi } from '../lib/format'
import { useTypewriter } from '../lib/useTypewriter'
import { useT, type Key } from '../i18n'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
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
  // skill BĐS: chip đang chọn; dòng "Kiểu video" trong ô soạn được ưu tiên khi khách tự dán prompt
  const [skill, setSkill] = useState<BdsSkillId>('can-ho')
  const [swap, setSwap] = useState<BdsSkillId | null>(null)
  const [loadingOld, setLoadingOld] = useState(() => !!params.get('tu'))
  const cat = CATEGORIES.find((c) => c.id === category)!
  const catTemplates = templates.filter((t) => t.category === category)
  // BĐS: làm video thật trên server từ prompt mẫu + ảnh; các loại khác vẫn mở editor như cũ
  const serverJob = category === 'bds'
  const needsPlace = category !== 'review' && !serverJob
  const textSkill = skillOf(text) ?? skill
  const curSkill = skillById(textSkill)
  const pickPlace = serverJob && textSkill === 'ban-do-3d'
  const brief = useMemo(() => parseBrief(text, category, lang), [text, category, lang])
  const chosenTpl = tpl === 'auto' ? brief.templateId ?? catTemplates[0].id : tpl
  const chosenName = tc(templates.find((x) => x.id === chosenTpl)?.name ?? '')
  const examples = cat.examples[lang]
  const typed = useTypewriter(examples, { paused: !!text })
  const canStart = serverJob ? !!(text.trim() && (files.length || !curSkill.needsImage)) : needsPlace ? !!place : !!(text.trim() || files.length)
  const pickCategory = (c: VideoCategory) => { setCategory(c); setTpl('auto') }
  const [dragging, setDragging] = useState(false)
  const body = useMemo(() => getTemplate(chosenTpl)?.build((place ?? DEMO_PLACE).center) ?? null, [chosenTpl, place])

  const applySkill = (id: BdsSkillId) => {
    setSkill(id); setSwap(null)
    setText(skillById(id).prompt[lang])
    area.current?.focus()
  }
  // ô trống hoặc còn nguyên prompt mẫu thì thay luôn; có chữ riêng của khách thì hỏi trước
  const chooseSkill = (id: BdsSkillId) => { if (!text.trim() || isTemplate(text)) applySkill(id); else setSwap(id) }

  const fillExample = () => {
    setText(typed.full)
    area.current?.focus()
  }

  useEffect(() => { purgeDemo().catch(() => {}).then(() => listProjects()).then((l) => setRecent(l.slice(0, 3))).catch(() => setRecent([])) }, [])
  useEffect(() => { if (params.get('moi')) area.current?.focus() }, [params])
  // "Sửa prompt" từ trang duyệt: nạp lại prompt và ảnh của job cũ để soạn job mới
  const from = params.get('tu')
  useEffect(() => {
    if (!from) return
    let stop = false
    getJob(from).then(async (j) => {
      if (stop) return
      setCategory('bds'); setSkill(j.style === 'ban-do-3d' ? 'ban-do-3d' : 'can-ho'); setText(j.prompt)
      const got = await Promise.all(j.images.map((im) => inputFile(from, im.name).catch(() => null)))
      if (!stop) setFiles(got.filter((f): f is File => f !== null))
    }).catch((e) => { if (!stop) setFileErr(e instanceof ApiError ? e.message : String(e)) })
      .finally(() => { if (!stop) setLoadingOld(false) })
    return () => { stop = true }
  }, [from])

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
        // vị trí chọn trên bản đồ thành dòng "Toạ độ" (cảnh vệ tinh cần toạ độ). Bản đồ 3D: thay luôn giá trị mẫu của dòng đó
        const coord = place && !/to[aạ]\s*đ[oộ]\s*:/i.test(text) ? `\nToạ độ: ${place.center[1]}, ${place.center[0]}` : ''
        const sent = pickPlace && place ? withPlace(text.trim(), place.center) : text.trim() + coord
        const job = await createJob(sent, files)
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

  // từ màn xem mẫu: về khung soạn để làm video theo kiểu đó
  const backToComposer = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => area.current?.focus({ preventScroll: true }), 350)
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative isolate overflow-x-clip px-4 pb-24 md:px-6">
      <div aria-hidden className="home-wash pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[1400px]" />
      <section className="relative mx-auto max-w-[1132px] pb-6 pt-10 md:pt-16">
        <Seal text={t('home.seal')} />
        <FloatCard side="l" icon={<Waveform size={18} />} title={t('home.float1.t')} text={t('home.float1.p')} />
        <FloatCard side="r" thumbs title={t('home.float2.t')} text={t('home.float2.p')} />

        <div className="relative min-h-[190px] md:min-h-[250px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={category} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
              <h1 className="text-center font-display text-[42px] font-medium leading-[1.08] tracking-[-0.02em] text-fg md:text-[84px]">
                <span className="block">{t(`hero.${category}.t1` as Key)}</span>{' '}
                <span className="block pb-2 italic text-sky">{t(`hero.${category}.t2` as Key)}.</span>
              </h1>
              <p className="mx-auto mt-3 max-w-[52ch] text-center text-[15px] leading-relaxed text-fg-2 md:text-base">{t(`hero.${category}.sub` as Key)}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
          className={cx('composer relative z-[3] mx-auto mt-8 max-w-[820px] rounded-xl', dragging && 'is-drag')}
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

          {serverJob && (
            <div role="radiogroup" aria-label={t('home.skillGroup')} className="flex flex-wrap gap-1.5 px-5 pt-3">
              {BDS_SKILLS.map((s) => {
                const on = textSkill === s.id
                return (
                  <button key={s.id} type="button" role="radio" aria-checked={on} title={s.desc[lang]} onClick={() => chooseSkill(s.id)}
                    className={cx('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-[color,background-color,transform] duration-200 active:scale-[0.98]',
                      on ? 'bg-accent-soft text-sky shadow-[inset_0_0_0_1px_var(--border-strong)]' : 'bg-surface-2 text-fg-2 shadow-[inset_0_0_0_1px_var(--border)] hover:text-fg')}>
                    {s.id === 'ban-do-3d' ? <MapTrifold size={14} /> : <SquaresFour size={14} />}{s.name[lang]}
                  </button>
                )
              })}
            </div>
          )}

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
              rows={serverJob && text.includes('\n') ? Math.min(13, Math.max(9, text.split('\n').length)) : 3}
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

          {serverJob ? <p className="px-5 pb-2 text-xs text-fg-3">{loadingOld ? t('home.oldLoading') : t(pickPlace ? 'home.promptHint3d' : 'home.promptHint')}</p> : body && <StoryStrip body={body} files={files} maxSeconds={plan.maxSeconds} />}

          {(needsPlace || pickPlace) && (
            <div className="px-3">
              <AddressSearch bare value={place} initialQuery={place || pickPlace ? undefined : brief.place ?? undefined} onPick={setPlace}
                label={pickPlace ? t('home.placeLabelBds') : t('home.placeLabelPlace')}
                placeholder={pickPlace ? t('home.placePhBds') : t('home.placePhPlace')} />
            </div>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-line px-3 py-3">
            {serverJob ? <Button variant="subtle" size="sm" onClick={() => chooseSkill(skill)}><Sparkle size={15} className="text-cyan" /> {t('home.usePrompt')}</Button> : <>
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
            <Button className="max-md:ml-auto" disabled={!canStart || busy} onClick={start} title={canStart ? 'Ctrl + Enter' : serverJob ? t(curSkill.needsImage ? 'home.needPromptPhotos' : 'home.needPrompt') : needsPlace ? t('home.needPlace') : t('home.needText')}>{t('home.start')} <ArrowRight size={16} weight="bold" /></Button>
          </div>
        </motion.div>

        <div className="mx-auto mt-3 max-w-[820px] space-y-2">
          {fileErr && <p className="text-xs text-danger">{fileErr}</p>}
          {limit && <LimitNotice message={limit} />}
          <p className="text-center text-xs text-fg-3">
            {t('home.planNote', { name: tc(plan.name), sec: plan.maxSeconds, exp: plan.exportLabel })} <Link to="/bang-gia" className="font-medium text-sky hover:underline">{t('home.seePlans')}</Link>
          </p>
        </div>
      </section>

      <section aria-label={t('nav.templates')} className="mx-auto mt-6 max-w-[1132px]">
        <SampleOrbit onMake={backToComposer} />
      </section>

      <Reveal className="mx-auto mt-12 grid max-w-[1132px] gap-4 md:grid-cols-[1.5fr_1fr]">
        <div className="raised rounded-xl p-5">
          <div className="flex items-center gap-2">
            <ClockCounterClockwise size={17} className="text-fg-3" />
            <h2 className="text-[15px] font-semibold">{t('home.recent')}</h2>
            <Link to="/du-an" className="ml-auto inline-flex items-center gap-1 text-[13px] text-fg-3 hover:text-fg">{t('home.allProjects')} <CaretRight size={12} /></Link>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {!recent ? Array.from({ length: 3 }, (_, i) => <div key={i} className="flex items-center gap-3 p-1.5"><Skeleton className="h-[52px] w-10 shrink-0" /><Skeleton className="h-4 w-24" /></div>)
              : recent.length === 0 ? <p className="py-3 text-sm text-fg-3 sm:col-span-3">{t('home.noRecent')}</p>
              : recent.map((p) => <RecentRow key={p.id} project={p} />)}
          </div>
        </div>
        <div className="raised rounded-xl p-5">
          <div className="flex items-center gap-2">
            <Wrench size={17} className="text-fg-3" />
            <h2 className="text-[15px] font-semibold">{t('home.tools')}</h2>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <ToolLink to="/cong-cu/lam-net" icon={<MagicWand size={18} />} title={t('home.tool.upscale')} text={t('home.tool.upscaleSub')} />
            <ToolLink to="/tep" icon={<Folder size={18} />} title={t('home.tool.files')} text={t('home.tool.filesSub')} />
          </div>
        </div>
      </Reveal>

      <Dialog open={swap !== null} onClose={() => setSwap(null)} title={t('home.swapTitle')} width="sm"
        footer={<><Button variant="subtle" onClick={() => setSwap(null)}>{t('home.swapKeep')}</Button><Button onClick={() => { if (swap) applySkill(swap) }}>{t('home.swapYes')}</Button></>}>
        {swap && t('home.swapBody', { name: skillById(swap).name[lang] })}
      </Dialog>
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

function RecentRow({ project }: { project: Project }) {
  const cover = useCover(project)
  const { t } = useT()
  return (
    <Link to={`/du-an/${project.id}/sua`} className="group flex items-center gap-3 rounded-card p-1.5 transition-colors hover:bg-surface-2">
      <img src={cover} alt="" loading="lazy" className="h-[52px] w-10 shrink-0 rounded-[8px] object-cover shadow-[inset_0_0_0_1px_var(--border)]" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-fg">{project.name}</span>
        <span className="block truncate text-xs text-fg-3">{project.status === 'exported' ? t('common.exported') : t('common.draft')}, {formatDateVi(project.updatedAt)}</span>
      </span>
    </Link>
  )
}

function ToolLink({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-card bg-surface-2/60 p-3 shadow-[inset_0_0_0_1px_var(--border)] transition-colors hover:bg-surface-2">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ctl bg-accent-soft text-sky">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-fg">{title}</span>
        <span className="block truncate text-xs text-fg-3">{text}</span>
      </span>
    </Link>
  )
}

/** Thẻ kính nghiêng hai bên tiêu đề, chỉ hiện khi màn đủ rộng để không đè khung soạn. */
function FloatCard({ side, icon, thumbs, title, text }: { side: 'l' | 'r'; icon?: ReactNode; thumbs?: boolean; title: string; text: string }) {
  const tilt = side === 'l' ? -4 : 4
  return (
    <motion.div aria-hidden
      initial={{ opacity: 0, y: 18, rotate: tilt }} animate={{ opacity: 1, y: 0, rotate: tilt }} transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={cx('glass absolute z-[2] hidden w-[190px] rounded-card p-[18px] text-left min-[1360px]:block', side === 'l' ? '-left-[108px] top-[236px]' : '-right-[108px] top-[392px]')}>
      {icon && <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-accent-soft text-cyan">{icon}</span>}
      {thumbs && (
        <span className="flex">
          {['savila', '2-tung-nam', 'ban-chai'].map((id) => <img key={id} src={`/mau/${id}.jpg`} alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} className="-mr-2 h-[30px] w-[30px] rounded-full bg-surface-2 object-cover ring-2 ring-surface" />)}
        </span>
      )}
      <p className="mt-3.5 text-base font-semibold leading-snug tracking-tight text-fg">{title}</p>
      <p className="mt-1.5 text-[12.5px] leading-normal text-fg-3">{text}</p>
    </motion.div>
  )
}

/** Con dấu chữ chạy vòng ở góc phải tiêu đề. */
function Seal({ text }: { text: string }) {
  return (
    <div aria-hidden className="absolute right-0 top-2 hidden h-[104px] w-[104px] lg:block">
      <svg viewBox="0 0 100 100" className="seal-spin h-full w-full">
        <defs><path id="seal-path" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
        <text className="fill-fg-2 text-[9.2px] font-medium tracking-[0.18em]"><textPath href="#seal-path">{text}</textPath></text>
      </svg>
      <Sparkle size={24} weight="fill" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sky" />
    </div>
  )
}
