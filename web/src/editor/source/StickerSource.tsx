import { UploadSimple } from '@phosphor-icons/react'
import { useRef } from 'react'
import { addAsset } from '../../api/assets'
import { useT } from '../../i18n'
import { toast } from '../../ui/Toast'
import { useEditor } from '../store'
import { addSticker } from './actions'

const STICKERS = ['📍', '🏠', '🏢', '🏖️', '🌊', '🌳', '🔑', '💰', '📞', '🎁', '🔥', '⭐', '✨', '❤️', '👍', '👉', '👇', '✅', '❌', '⚡', '🎉', '😍', '😮', '🤔', '🛒', '📦', '⏰', '💯']

const place = (sticker: { text: string } | { assetId: string }) => {
  const ed = useEditor.getState()
  let id = ''
  ed.apply((p) => { const r = addSticker(p, sticker, ed.playhead); id = r.id; return r.project }, 'Thêm nhãn dán')
  ed.select([{ track: 'texts', id }])
}

export function StickerSource() {
  const { t } = useT()
  const input = useRef<HTMLInputElement>(null)
  const upload = async (f: File) => {
    const id = useEditor.getState().project!.id
    try { const a = await addAsset(id, f); if (useEditor.getState().project?.id === id) place({ assetId: a.id }) } catch (e) { toast(e instanceof Error ? e.message : t('src.uploadFail', { name: f.name }), 'error') }
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-2.5">
      <button type="button" onClick={() => input.current?.click()} className="flex flex-col items-center gap-1 rounded-card border border-dashed border-line-strong px-3 py-3 text-center text-xs font-semibold text-fg hover:border-accent">
        <UploadSimple size={16} className="text-accent" />{t('sticker.upload')}
        <small className="text-[11px] font-normal leading-snug text-fg-3">{t('sticker.uploadHint')}</small>
      </button>
      <input ref={input} type="file" accept="image/png,image/webp,image/jpeg" hidden aria-label={t('sticker.upload')} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f) }} />
      <div className="grid grid-cols-5 gap-1.5">
        {STICKERS.map((s) => (
          <button key={s} type="button" aria-label={t('sticker.add', { s })} onClick={() => place({ text: s })} className="grid aspect-square place-items-center rounded-ctl border border-line text-[22px] leading-none hover:border-line-strong hover:bg-surface-2">{s}</button>
        ))}
      </div>
      <p className="text-[11px] leading-snug text-fg-3">{t('sticker.hint')}</p>
    </div>
  )
}
