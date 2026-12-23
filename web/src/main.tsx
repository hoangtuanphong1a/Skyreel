import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import { Logo } from './ui/Logo'
import { Toaster } from './ui/Toast'

document.documentElement.dataset.theme = 'light'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="p-8"><Logo /></div>
    <Toaster />
  </StrictMode>,
)
