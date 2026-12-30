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
import { UpscalePage } from '../pages/UpscalePage'
import { PricingPage } from '../pages/PricingPage'
import { CheckoutPage } from '../pages/CheckoutPage'
import { AccountPage } from '../pages/AccountPage'
import { OpenEditorPage } from '../pages/OpenEditorPage'
import { VideoJobPage } from '../pages/VideoJobPage'

const EditorPage = lazy(() => import('../editor/EditorPage'))
const VideoEditorPage = lazy(() => import('../pages/VideoEditorPage'))
const AdminRoutes = lazy(() => import('../admin/routes'))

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
    path: '/video/:id/sua',
    element: guard(
      <Suspense fallback={<div className="h-[100dvh] bg-bg" />}>
        <VideoEditorPage />
      </Suspense>,
    ),
  },
  {
    path: '/quan-tri/*',
    element: (
      <Suspense fallback={<div className="h-[100dvh] bg-bg" />}>
        <AdminRoutes />
      </Suspense>
    ),
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: guard(<HomePage />) },
      { path: '/du-an', element: guard(<ProjectsPage />) },
      { path: '/chinh-sua', element: guard(<OpenEditorPage />) },
      { path: '/mau', element: guard(<TemplatesPage />) },
      { path: '/video/:id', element: guard(<VideoJobPage />) },
      { path: '/tep', element: guard(<FilesPage />) },
      { path: '/cong-cu/lam-net', element: guard(<UpscalePage />) },
      { path: '/tai-khoan', element: guard(<AccountPage />) },
      { path: '/bang-gia', element: <PricingPage /> },
      { path: '/thanh-toan/:plan', element: guard(<CheckoutPage />) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
