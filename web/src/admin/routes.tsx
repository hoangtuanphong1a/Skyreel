import { Navigate, Route, Routes } from 'react-router'
import { AdminLayout } from './AdminLayout'
import { AuditPage, PlansAdminPage, RevenuePage, SettingsPage } from './ConfigPages'
import { CustomersPage } from './CustomersPage'
import { OrdersPage, TasksPage } from './OpsPages'
import { OverviewPage } from './OverviewPage'

/** Các trang /quan-tri/*, tải riêng để khách thường không phải tải mã quản trị. */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="khach-hang" element={<CustomersPage />} />
        <Route path="don-hang" element={<OrdersPage />} />
        <Route path="viec-can-lam" element={<TasksPage />} />
        <Route path="goi" element={<PlansAdminPage />} />
        <Route path="doanh-thu" element={<RevenuePage />} />
        <Route path="nhat-ky" element={<AuditPage />} />
        <Route path="cai-dat" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/quan-tri" replace />} />
      </Route>
    </Routes>
  )
}
