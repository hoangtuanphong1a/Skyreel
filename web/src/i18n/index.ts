import { useMemo } from 'react'
import { create } from 'zustand'
import { CONTENT_EN, CONTENT_EN_PATTERNS, en, vi, type Key } from './dict'

/** Chỉ hỗ trợ tiếng Việt và tiếng Anh. Lựa chọn lưu ở localStorage 'skyreel.lang', mặc định tiếng Việt. */
export type Lang = 'vi' | 'en'
export const LANGS: { value: Lang; short: string; name: string }[] = [
  { value: 'vi', short: 'VI', name: 'Tiếng Việt' },
  { value: 'en', short: 'EN', name: 'English' },
]

const STORAGE_KEY = 'skyreel.lang'

function readLang(): Lang {
  try { return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'vi' } catch { return 'vi' }
}

export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>((set) => ({
  lang: readLang(),
  setLang: (lang) => {
    try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* trình duyệt chặn lưu: vẫn đổi trong phiên */ }
    document.documentElement.lang = lang
    set({ lang })
  },
}))

export type Vars = Record<string, string | number>

export function translate(lang: Lang, key: Key, vars?: Vars): string {
  const raw: string = (lang === 'en' ? en : vi)[key]
  return vars ? raw.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : raw
}

/** Dịch chuỗi nội dung tiếng Việt đến từ dữ liệu (tên mẫu, gói, lỗi...). Không có trong bảng thì giữ nguyên. */
export function translateContent(lang: Lang, text: string): string {
  if (lang === 'vi' || !text) return text
  if (CONTENT_EN[text]) return CONTENT_EN[text]
  for (const [re, fn] of CONTENT_EN_PATTERNS) { const m = text.match(re); if (m) return fn(m) }
  return text
}

/** Số theo ngôn ngữ: vi 1.200 / 2,8 ; en 1,200 / 2.8 */
export function formatNum(lang: Lang, n: number, decimals = 0): string {
  return n.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export function useT() {
  const lang = useLang((s) => s.lang)
  return useMemo(() => ({
    lang,
    t: (key: Key, vars?: Vars) => translate(lang, key, vars),
    tc: (text: string) => translateContent(lang, text),
    num: (n: number, decimals = 0) => formatNum(lang, n, decimals),
    vnd: (n: number) => (lang === 'en' ? `${formatNum(lang, n)} ₫` : `${formatNum(lang, n)}đ`),
    date: (v: string | number) => new Date(v).toLocaleDateString(lang === 'en' ? 'en-GB' : 'vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    secs: (s: number) => (s < 60 ? translate(lang, 'common.seconds', { n: s }) : s % 60 === 0 ? translate(lang, 'common.minutes', { n: s / 60 }) : translate(lang, 'common.minSec', { m: Math.floor(s / 60), s: s % 60 })),
  }), [lang])
}

export type { Key }
