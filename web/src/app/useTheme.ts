import { useEffect } from 'react'

/** Đặt theme cho cả trang (editor tối, còn lại sáng). */
export function useTheme(theme: 'light' | 'dark' | 'editor') {
  useEffect(() => {
    const prev = document.documentElement.dataset.theme
    document.documentElement.dataset.theme = theme
    return () => { document.documentElement.dataset.theme = prev ?? 'light' }
  }, [theme])
}
