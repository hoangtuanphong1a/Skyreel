import { CheckCircle, Info, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { cx } from '../lib/format'

type Kind = 'info' | 'success' | 'error'
interface Item { id: number; msg: string; kind: Kind }

let items: Item[] = []
let seq = 0
const subs = new Set<(i: Item[]) => void>()
const emit = () => subs.forEach((f) => f(items))

export function toast(msg: string, kind: Kind = 'info') {
  const id = ++seq
  items = [...items, { id, msg, kind }]
  emit()
  setTimeout(() => { items = items.filter((i) => i.id !== id); emit() }, 3200)
}

export function Toaster() {
  const [list, setList] = useState<Item[]>(items)
  useEffect(() => { subs.add(setList); return () => { subs.delete(setList) } }, [])
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={cx('pointer-events-auto flex items-center gap-2 rounded-card border border-line bg-surface px-4 py-2.5 text-sm text-fg shadow-pop')}>
          {t.kind === 'success' && <CheckCircle size={18} className="text-success" weight="fill" />}
          {t.kind === 'error' && <WarningCircle size={18} className="text-danger" weight="fill" />}
          {t.kind === 'info' && <Info size={18} className="text-accent" weight="fill" />}
          {t.msg}
        </div>
      ))}
    </div>
  )
}
