import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as db from '../lib/db'
import { emptyData } from '../lib/seedData'
import type { AppData, StaffRole } from '../types'

type AppContextValue = {
  data: AppData
  loading: boolean
  error: string
  authed: boolean
  supabaseMode: boolean
  role: StaffRole
  isOwner: boolean
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authed, setAuthed] = useState(!db.usingSupabase())
  const [role, setRole] = useState<StaffRole>('owner')

  const refresh = async () => {
    setError('')
    try {
      if (db.usingSupabase()) {
        const session = await db.currentSession()
        setAuthed(Boolean(session))
        if (!session) {
          setData(emptyData())
          setRole('kasir')
          return
        }
        const staff = await db.currentStaff()
        setRole(staff.role)
      }
      setData(await db.loadData())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      loading,
      error,
      authed,
      supabaseMode: db.usingSupabase(),
      role,
      isOwner: role === 'owner',
      refresh,
      login: async (email, password) => {
        await db.signIn(email, password)
        await refresh()
      },
      logout: async () => {
        await db.signOut()
        setAuthed(false)
        setRole('kasir')
        setData(emptyData())
      },
    }),
    [data, loading, error, authed, role],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp harus dipakai di dalam AppProvider')
  return ctx
}
