import { lazy, Suspense } from 'react'
import type { RouteObject } from 'react-router'
import { AppLayout } from './AppLayout'
import { RequireAuth } from './RequireAuth'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { HomePage } from '../pages/HomePage'
import { ProjectsPage } from '../pages/ProjectsPage'
import { TemplatesPage } from '../pages/TemplatesPage'
import { FilesPage } from '../pages/FilesPage'
import { PricingPage } from '../pages/PricingPage'
import { AccountPage } from '../pages/AccountPage'

const EditorPage = lazy(() => import('../editor/EditorPage'))

const guard = (el: React.ReactNode) => <RequireAuth>{el}</RequireAuth>

export const routes: RouteObject[] = [
  { path: '/dang-nhap', element: <LoginPage /> },
  {
    path: '/du-an/:id/sua',
    element: guard(
      <Suspense fallback={<div data-theme="editor" className="h-[100dvh] bg-bg" />}>
        <EditorPage />
      </Suspense>,
    ),
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: guard(<HomePage />) },
      { path: '/du-an', element: guard(<ProjectsPage />) },
      { path: '/mau', element: guard(<TemplatesPage />) },
      { path: '/tep', element: guard(<FilesPage />) },
      { path: '/tai-khoan', element: guard(<AccountPage />) },
      { path: '/bang-gia', element: <PricingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
