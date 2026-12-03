import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { can, HOME, PATH_PERMISSION, roleLabel, type Permission } from '../auth/roles'
import { useRole } from '../auth/RoleContext'
import { useData } from '../data/DataProvider'
import { formatDayMonth } from '../data/logic/dates'
import type { Role } from '../data/types'
import { AppShell } from '../components/layout/AppShell'
import { NotAllowedPage } from '../pages/system/SystemPages'

export function LayoutRoute() {
  const { role, setRole } = useRole()
  const data = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const user = data.userFor(role)

  const onRoleChange = (r: Role) => {
    setRole(r)
    const perm = PATH_PERMISSION[location.pathname.split('/')[1] ?? '']
    if (!perm || !can(r, perm)) navigate(HOME[r])
  }

  return (
    <AppShell
      role={role}
      onRoleChange={onRoleChange}
      userName={user.name}
      userTitle={user.title}
      dateText={`${formatDayMonth(data.today())} 2026، الساعة 5:10 م`}
    >
      <Outlet />
    </AppShell>
  )
}

export function HomeRedirect() {
  const { role } = useRole()
  return <Navigate to={HOME[role]} replace />
}

export function Guard({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { role } = useRole()
  if (!can(role, permission)) return <NotAllowedPage roleName={roleLabel(role)} homePath={HOME[role]} />
  return <>{children}</>
}
