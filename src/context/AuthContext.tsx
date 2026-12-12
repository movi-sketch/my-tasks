import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { mapAuthError, SIGNUP_GENERIC_ERROR } from '../lib/authErrors'
import { ApiError } from '../lib/errors'
import { supabase } from '../lib/supabase'
import {
  clearDemo,
  DEMO_ENABLED,
  demoLogin as mockLogin,
  demoRegister as mockRegister,
  readDemoSession,
} from '../mock'
import type { AuthUser } from '../types'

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
  resetPassword: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  demoLogin: (email: string, password: string) => Promise<void>
  demoRegister: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function client() {
  if (!supabase) throw new Error('Supabase не настроен: заполните .env.local')
  return supabase
}

function toAuthUser(user: { id: string; email?: string | null }): AuthUser {
  return { id: user.id, email: user.email ?? '' }
}

let startupRecoveryPromise: Promise<unknown | null> | null = null

/** Обрабатывает code/token_hash, если Supabase вернул не на /reset-password. */
async function handleStartupRecovery(): Promise<unknown | null> {
  if (!supabase) return null
  const base = import.meta.env.BASE_URL
  if (
    window.location.pathname === `${base}reset-password` ||
    window.location.pathname === `${base}auth/confirm`
  ) {
    return null
  }

  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type')
  if (!code && !(tokenHash && type === 'recovery')) return null

  const client = supabase
  if (!startupRecoveryPromise) {
    startupRecoveryPromise = (async () => {
      if (code) {
        const { error } = await client.auth.exchangeCodeForSession(code)
        if (error) return error
      } else if (tokenHash && type === 'recovery') {
        const { error } = await client.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash })
        if (error) return error
      }
      window.location.replace(`${import.meta.env.BASE_URL}reset-password`)
      return null
    })()
  }
  return startupRecoveryPromise
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [lastEmail, setLastEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<AuthMode>('real')

  useEffect(() => {
    // Демо-сессия этой вкладки важнее Supabase: клиент не вызывается.
    const demoUser = DEMO_ENABLED ? readDemoSession() : null
    if (demoUser) {
      setUser(demoUser)
      setMode('demo')
      setLoading(false)
      return
    }

    if (!supabase) {
      setError('Supabase не настроен: заполните VITE_SUPABASE_URL и VITE_SUPABASE_PUBLISHABLE_KEY в .env.local')
      setLoading(false)
      return
    }

    void handleStartupRecovery().then((recoveryError) => {
      if (recoveryError) setError(mapAuthError(recoveryError))
    })

    let cancelled = false

    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (cancelled) return
        if (sessionError) setError(mapAuthError(sessionError))
        const sessionUser = data.session?.user
        if (sessionUser) {
          setUser(toAuthUser(sessionUser))
          setLastEmail(sessionUser.email ?? '')
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(mapAuthError(cause))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return
      if (session?.user) {
        setUser(toAuthUser(session.user))
        setLastEmail(session.user.email ?? '')
        setMode('real')
        setError(null)
        return
      }
      if (event === 'SIGNED_OUT') setUser(null)
    })

    return () => {
      cancelled = true
      subscription.subscription.unsubscribe()
    }
  }, [])

  const register = useCallback(async (email: string, password: string) => {
    const { data, error: signUpError } = await client().auth.signUp({
      email,
      password,
      options: {
        // Если в Supabase включено подтверждение email, ссылка вернёт на приложение.
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
      },
    })
    if (signUpError) throw new Error(mapAuthError(signUpError))

    // Supabase возвращает пользователя без identities, если email уже занят.
    // Ответ нейтральный, чтобы не раскрывать существование аккаунта.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      throw new ApiError(SIGNUP_GENERIC_ERROR, 409)
    }
    if (!data.session?.user) {
      throw new Error('Подтверждение email включено: подтвердите адрес и войдите')
    }

    setUser(toAuthUser(data.session.user))
    setLastEmail(data.session.user.email ?? '')
    setMode('real')
    setError(null)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { data, error: signInError } = await client().auth.signInWithPassword({
      email,
      password,
    })
    if (signInError) throw new Error(mapAuthError(signInError))
    if (!data.session?.user) throw new Error('Не удалось войти: Supabase не вернул сессию')

    setUser(toAuthUser(data.session.user))
    setLastEmail(data.session.user.email ?? '')
    setMode('real')
    setError(null)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    const { error: resetError } = await client().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}reset-password`,
    })
    if (resetError) throw new Error(mapAuthError(resetError))
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const { error: updateError } = await client().auth.updateUser({ password })
    if (updateError) throw new Error(mapAuthError(updateError))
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
    const currentEmail = user?.email ?? lastEmail
    if (mode === 'demo') {
      clearDemo()
      setUser(null)
      setMode('real')
      setError(null)
      return
    }
    try {
      if (supabase) await supabase.auth.signOut()
    } catch {
      // Локальный выход важнее: серверная сессия истечёт сама.
    } finally {
      setUser(null)
      setLastEmail(currentEmail)
      setError(null)
    }
  }, [mode, user, lastEmail])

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
      resetPassword,
      updatePassword,
      demoLogin,
      demoRegister,
      logout,
    }),
    [
      user,
      lastEmail,
      loading,
      error,
      mode,
      register,
      login,
      resetPassword,
      updatePassword,
      demoLogin,
      demoRegister,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider')
  return context
}
