import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Role } from '../data/types'
import { ROLES } from './roles'

const KEY = 'alam-ibtikar.role'

function readStoredRole(): Role {
  try {
    const v = sessionStorage.getItem(KEY)
    if (v && ROLES.some((r) => r.id === v)) return v as Role
  } catch {
    // storage may be blocked (private mode): fall back to the director
  }
  return 'director'
}

interface RoleState {
  role: Role
  setRole: (r: Role) => void
}

const RoleContext = createContext<RoleState | null>(null)

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>(readStoredRole)
  const setRole = useCallback((r: Role) => {
    setRoleState(r)
    try {
      sessionStorage.setItem(KEY, r)
    } catch {
      // ignore: the role then lasts until the page is reloaded
    }
  }, [])
  const value = useMemo(() => ({ role, setRole }), [role, setRole])
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>
}

export function useRole(): RoleState {
  const ctx = useContext(RoleContext)
  if (!ctx) throw new Error('useRole outside RoleProvider')
  return ctx
}
