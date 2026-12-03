import { HashRouter, Route, Routes } from 'react-router'
import { useRole } from './auth/RoleContext'
import { HOME } from './auth/roles'
import { NotFoundPage } from './pages/system/SystemPages'
import { Guard, HomeRedirect, LayoutRoute } from './routes/Layout'
import {
  AttendanceRoute, CashboxRoute, CertificatePrintRoute, CertificatesRoute, DashboardRoute, GradeSheetRoute, GradesRoute,
  LoginRoute, PaymentsRoute, PortalRoute, ReceiptRoute, ReceivePaymentRoute, RegisterRoute, ScheduleRoute, SettingsRoute,
  StudentProfileRoute, StudentsRoute, VerifyRoute,
} from './routes/pages'

/** HashRouter: GitHub Pages serves only index.html, so deep links live after «#» and never 404 on refresh. */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/verify/:serial?" element={<VerifyRoute />} />
        <Route element={<LayoutRoute />}>
          <Route index element={<HomeRedirect />} />
          <Route path="dashboard" element={<Guard permission="dashboard.view"><DashboardRoute /></Guard>} />
          <Route path="students" element={<Guard permission="students.view"><StudentsRoute /></Guard>} />
          <Route path="students/new" element={<Guard permission="students.create"><RegisterRoute /></Guard>} />
          <Route path="students/:id" element={<Guard permission="students.view"><StudentProfileRoute /></Guard>} />
          <Route path="payments" element={<Guard permission="payments.view"><PaymentsRoute /></Guard>} />
          <Route path="payments/:enrollmentId" element={<Guard permission="payments.view"><ReceivePaymentRoute /></Guard>} />
          <Route path="receipts/:no" element={<Guard permission="receipts.view"><ReceiptRoute /></Guard>} />
          <Route path="cashbox" element={<Guard permission="cashbox.view"><CashboxRoute /></Guard>} />
          <Route path="schedule" element={<Guard permission="schedule.view"><ScheduleRoute /></Guard>} />
          <Route path="attendance" element={<Guard permission="attendance.record"><AttendanceRoute /></Guard>} />
          <Route path="grades" element={<Guard permission="grades.enter"><GradesRoute /></Guard>} />
          <Route path="grades/:id" element={<Guard permission="grades.enter"><GradeSheetRoute /></Guard>} />
          <Route path="certificates" element={<Guard permission="certificates.print"><CertificatesRoute /></Guard>} />
          <Route path="certificates/:serial" element={<Guard permission="certificates.print"><CertificatePrintRoute /></Guard>} />
          <Route path="settings" element={<Guard permission="settings.manage"><SettingsRoute /></Guard>} />
          <Route path="me" element={<Guard permission="portal.view"><PortalRoute /></Guard>} />
          <Route path="*" element={<CatchAll />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

function CatchAll() {
  const { role } = useRole()
  return <NotFoundPage homePath={HOME[role]} />
}
