import { ArrowClockwise, ClipboardText, Copy, CopySimple, FlipHorizontal, Pause, Rewind, SpeakerSimpleSlash } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { addAsset } from '../api/assets'
import { uid } from '../api/db'
import type { AudioItem, PhotoScene, Placement, Project, Scene, VideoScene } from '../api/types'
import { translate, useLang, useT } from '../i18n'
import { toast } from '../ui/Toast'
import { activePlayer } from './preview/videoPlayer'
import { canJoin, isVisual, STILL, type Visual } from './preview/visual'
import { useEditor } from './store'
import { findItem, normalize, sceneAt, splitAt } from './timeline'

/** Cảnh video hoặc ảnh mà công cụ sẽ tác động: cảnh đang chọn, không thì cảnh ở playhead. */
export function targetOf(p: Project | null, selection: { track: string; id: string }[], playhead: number): Visual | null {
  if (!p) return null
  const picked = selection.find((r) => r.track === 'scenes'), s = picked ? findItem(p, { track: 'scenes', id: picked.id }) as Scene | undefined : sceneAt(p, playhead)
  return isVisual(s) ? s : null
}
export const useTarget = () => {
  const project = useEditor((s) => s.project), selection = useEditor((s) => s.selection), playhead = useEditor((s) => s.playhead)
  return targetOf(project, selection, playhead)
}

export const styleScene = (id: string, patch: Partial<VideoScene> | Partial<PhotoScene>, label: string) => useEditor.getState().updateItem({ track: 'scenes', id }, patch, label)
/** Áp cùng một chỉnh sửa cho mọi cảnh video và ảnh. */
export const styleAll = (patch: Pick<Visual, 'look'>, label: string) =>
  useEditor.getState().apply((p) => ({ ...p, scenes: p.scenes.map((s) => (isVisual(s) ? { ...s, ...patch } : s)) }), label)

/** Chỗ nối mà bảng hiệu ứng đang chỉnh: trước cảnh đang chọn; chọn cảnh đầu thì lấy chỗ nối ngay sau nó. */
export function joinOf(p: Project, s: Visual | null): number | null {
  const i = s ? p.scenes.findIndex((x) => x.id === s.id) : -1
  return i >= 0 ? (canJoin(p, i) ? i : canJoin(p, i + 1) ? i + 1 : null) : null
}
export const setTrans = (p: Project, at: number | 'all', trans: Visual['trans']): Project => ({
  ...p, scenes: p.scenes.map((s, i) => (isVisual(s) && (at === 'all' ? canJoin(p, i) : i === at) ? { ...s, trans } : s)),
})

const FREEZE = 2
/** Chèn ảnh đứng yên vào giữa cảnh video tại giây t. */
export function insertFreeze(p: Project, sceneId: string, assetId: string, label: string, t: number): { project: Project; id: string } {
  const src = p.scenes.find((s) => s.id === sceneId) as VideoScene, id = uid('sc_')
  const still: PhotoScene = { id, kind: 'photo', assetId, motion: 'still', speed: 1, label, start: 0, duration: FREEZE, fit: src.fit, look: src.look, place: src.place, backdrop: src.backdrop }
  const cut = splitAt(p, { track: 'scenes', id: sceneId }, t), at = cut.scenes.findIndex((s) => s.id === sceneId)
  // quá sát đầu cảnh thì không cắt được: đặt trước cảnh; sát cuối thì đặt sau
  const before = cut === p && t - src.start < src.duration / 2
  return { project: normalize(cut, [...cut.scenes.slice(0, at + (before ? 0 : 1)), still, ...cut.scenes.slice(at + (before ? 0 : 1))]), id }
}

/** Tách tiếng của cảnh video ra track giọng đọc, cảnh gốc im. */
export function detachAudio(p: Project, s: VideoScene): { project: Project; id: string } {
  const id = uid('it_')
  const item: AudioItem = { id, track: 'voice', source: s.mediaId, mediaId: s.mediaId, in: s.in, srcDur: s.srcDur, label: s.label, start: s.start, duration: s.duration, volume: s.volume || 1, fadeIn: 0, fadeOut: 0 }
  return { project: { ...p, scenes: p.scenes.map((x) => (x.id === s.id ? { ...s, volume: 0 } : x)), audio: [...p.audio.filter((a) => a.track !== 'voice' || a.mediaId), item] }, id }
}

async function freezeHere(s: VideoScene) {
  const ed = useEditor.getState(), t = (k: Parameters<typeof translate>[1]) => translate(useLang.getState().lang, k)
  ed.setPlaying(false)
  let at = ed.playhead
  if (at < s.start || at >= s.start + s.duration) { at = s.start; ed.setPlayhead(at) }
  // chờ khung xem vẽ xong đúng khung hình này rồi mới chụp
  await new Promise((ok) => setTimeout(ok, 60))
  try {
    const cv = await activePlayer()?.still(s.id), blob = cv && await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/jpeg', 0.94))
    const p = useEditor.getState().project
    if (!blob || !p?.scenes.some((x) => x.id === s.id)) { toast(t('tool.freezeFail'), 'error'); return }
    const a = await addAsset(p.id, new File([blob], `${t('tool.freezeName')}.jpg`, { type: 'image/jpeg' }))
    let id = ''
    useEditor.getState().apply((q) => { const r = insertFreeze(q, s.id, a.id, t('tool.freezeName'), at); id = r.id; return r.project }, 'Dừng hình')
    useEditor.getState().select([{ track: 'scenes', id }])
  } catch (e) { toast(e instanceof Error ? e.message : t('tool.freezeFail'), 'error') }
}

export const turned = (p: Placement | undefined): Placement => { const c = p ?? STILL, r = ((c.rotate + 90 + 180) % 360) - 180; return { ...c, rotate: r === -180 ? 180 : r } }
export const flipped = (p: Placement | undefined, axis: 'flipH' | 'flipV'): Placement => ({ ...(p ?? STILL), [axis]: !p?.[axis] })

export interface SceneTool { id: string; label: string; icon: ReactNode; disabled: boolean; pressed?: boolean; run(): void }
/** Các nút thao tác nhanh, dùng chung cho thanh công cụ và menu Cảnh. */
export function useSceneTools(): SceneTool[] {
  const { t } = useT()
  const s = useTarget(), v = s?.kind === 'video' ? s : null
  const some = useEditor((e) => e.selection.length > 0), clip = useEditor((e) => e.clipboard.length > 0), ed = useEditor.getState
  return [
    { id: 'dup', label: t('editor.m.duplicate'), icon: <CopySimple size={15} />, disabled: !some, run: () => ed().duplicateSelected() },
    { id: 'copy', label: t('tool.copy'), icon: <Copy size={15} />, disabled: !some, run: () => ed().copySelected() },
    { id: 'paste', label: t('tool.paste'), icon: <ClipboardText size={15} />, disabled: !clip, run: () => ed().paste() },
    { id: 'freeze', label: t('tool.freeze'), icon: <Pause size={15} />, disabled: !v, run: () => { if (v) void freezeHere(v) } },
    { id: 'reverse', label: t('tool.reverse'), icon: <Rewind size={15} />, disabled: !v, pressed: !!v?.reverse, run: () => { if (v) styleScene(v.id, { reverse: !v.reverse }, 'Phát ngược') } },
    { id: 'detach', label: t('tool.detach'), icon: <SpeakerSimpleSlash size={15} />, disabled: !v || v.speed !== 1 || !!v.reverse || !v.volume,
      run: () => { if (!v) return; let id = ''; ed().apply((p) => { const r = detachAudio(p, v); id = r.id; return r.project }, 'Tách tiếng'); ed().select([{ track: 'audio', id }]) } },
    { id: 'flip', label: t('tool.flipH'), icon: <FlipHorizontal size={15} />, disabled: !s, pressed: !!s?.place?.flipH, run: () => { if (s) styleScene(s.id, { place: flipped(s.place, 'flipH') }, 'Lật hình') } },
    { id: 'turn', label: t('tool.turn'), icon: <ArrowClockwise size={15} />, disabled: !s, run: () => { if (s) styleScene(s.id, { place: turned(s.place) }, 'Xoay hình') } },
  ]
}
