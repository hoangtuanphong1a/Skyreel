import { useEffect, useState } from 'react'

/** Gõ lần lượt từng câu rồi xoá, lặp lại. paused hoặc reduced motion: trả câu đầu đầy đủ. */
export function useTypewriter(lines: string[], { paused = false, typeMs = 38, deleteMs = 16, holdMs = 1800 } = {}) {
  const [i, setI] = useState(0)
  const [n, setN] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // đổi bộ câu (đổi loại video, đổi ngôn ngữ): gõ lại từ đầu
  useEffect(() => { setI(0); setN(0); setDeleting(false) }, [lines])

  useEffect(() => {
    if (paused || reduce) return
    const line = lines[i] ?? ''
    if (n > line.length) { setN(0); setDeleting(false); return }
    let ms = deleting ? deleteMs : typeMs
    if (!deleting && n === line.length) ms = holdMs
    const t = setTimeout(() => {
      if (!deleting && n === line.length) setDeleting(true)
      else if (deleting && n === 0) { setDeleting(false); setI((x) => (x + 1) % lines.length) }
      else setN((x) => x + (deleting ? -1 : 1))
    }, ms)
    return () => clearTimeout(t)
  }, [i, n, deleting, paused, reduce, lines, typeMs, deleteMs, holdMs])

  if (paused || reduce) return { text: lines[0], full: lines[0] }
  const line = lines[i] ?? lines[0]
  return { text: line.slice(0, n), full: line }
}
