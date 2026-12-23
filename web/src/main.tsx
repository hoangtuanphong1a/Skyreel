import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import './styles/global.css'
import { routes } from './app/router'
import { Toaster } from './ui/Toast'
import { useLang } from './i18n'

document.documentElement.dataset.theme = 'dark'
document.documentElement.lang = useLang.getState().lang
const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster />
  </StrictMode>,
)
