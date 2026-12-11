import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, type AuthUser } from '../api'
import {
  clearDemo,
  DEMO_ENABLED,
  demoLogin as mockLogin,
  demoRegister as mockRegister,
  readDemoSession,
} from '../mock'

export type AuthMode = 'real' | 'demo'

interface AuthContextValue {
  user: AuthUser | null
  lastEmail: string
  loading: boolean
  error: string | null
  mode: AuthMode
  isDemo: boolean
  register: (email: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  demoLogin: (email: string, password: string) => Promise<void>
  demoRegister: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [lastEmail, setLastEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<AuthMode>('real')

  useEffect(() => {
    // Демо-сессия этой вкладки важнее серверной проверки: реальную cookie не трогаем.
    const demoUser = DEMO_ENABLED ? readDemoSession() : null
    if (demoUser) {
      setUser(demoUser)
      setMode('demo')
      setLoading(false)
      return
    }

    let cancelled = false
    api
      .me()
      .then((result) => {
        if (cancelled) return
        setUser(result.user)
        if (result.user) setLastEmail(result.user.email)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof Error ? cause.message : 'Не удалось связаться с сервером')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const register = useCallback(async (email: string, password: string) => {
    const result = await api.register(email, password)
    setUser(result.user)
    setLastEmail(result.user.email)
    setError(null)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password)
    setUser(result.user)
    setLastEmail(result.user.email)
    setError(null)
  }, [])

  const demoLogin = useCallback(async (email: string, password: string) => {
    const demoUser = mockLogin(email, password)
    setUser(demoUser)
    setMode('demo')
    setError(null)
  }, [])

  const demoRegister = useCallback(async (email: string, password: string) => {
    const demoUser = mockRegister(email, password)
    setUser(demoUser)
    setMode('demo')
    setError(null)
  }, [])

  const logout = useCallback(async () => {
    if (mode === 'demo') {
      clearDemo()
      setUser(null)
      setMode('real')
      setError(null)
      return
    }
    try {
      await api.logout()
    } finally {
      setUser(null)
    }
  }, [mode])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      lastEmail,
      loading,
      error,
      mode,
      isDemo: mode === 'demo',
      register,
      login,
      demoLogin,
      demoRegister,
      logout,
    }),
    [user, lastEmail, loading, error, mode, register, login, demoLogin, demoRegister, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider')
  return context
}
