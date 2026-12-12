import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createSingleFlight } from '../lib/singleFlight'
import { supabase } from '../lib/supabase'

const FIELD_LABEL = 'text-[11px] font-medium uppercase tracking-[0.08em] text-text-secondary'
const FIELD_INPUT = 'h-10 rounded-[6px] border border-transparent bg-surface-muted px-3 text-[15px] text-foreground'
const ACTION = 'h-10 rounded-[6px] px-3.5 text-[14px]'

function clearResetUrl(): void {
  window.history.replaceState({}, '', `${import.meta.env.BASE_URL}reset-password`)
}

async function processResetLink(): Promise<void> {
  try {
    if (!supabase) throw new Error('Supabase не настроен: заполните .env.local')

    const url = new URL(window.location.href)
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
    const errorDescription =
      url.searchParams.get('error_description') || hash.get('error_description')
    if (errorDescription) {
      throw new Error(decodeURIComponent(errorDescription.replace(/\+/g, ' ')))
    }

    const tokenHash = url.searchParams.get('token_hash')
    const type = url.searchParams.get('type') || hash.get('type')
    const code = url.searchParams.get('code')
    const accessToken = hash.get('access_token')
    const refreshToken = hash.get('refresh_token')

    // Supabase может вернуть recovery-токены в hash (#access_token=…). auth-js
    // обычно разбирает их сам, но при отключённом detectSessionInUrl (например,
    // после редиректа с корня) делаем это явно, чтобы страница не оставалась пустой.
    if (accessToken && refreshToken && (type === 'recovery' || !type)) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      })
      if (error) throw error
      clearResetUrl()
      return
    }

    if (tokenHash && type === 'recovery') {
      const { error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash })
      if (error) throw error
      clearResetUrl()
      return
    }

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) throw error
      clearResetUrl()
    }
  } catch (cause) {
    // Не оставляем токен/код в истории браузера даже при ошибке.
    clearResetUrl()
    throw cause
  }
}

/**
 * Обрабатывает ссылку один раз. Если ссылка недействительна, single-flight
 * сбрасывает кэш, и повторный заход проверит уже новую ссылку.
 */
const getResetLinkPromise = createSingleFlight(processResetLink)

export default function ResetPasswordPage() {
  const { user, loading, updatePassword } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [checking, setChecking] = useState(true)
  const [linkError, setLinkError] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getResetLinkPromise()
      .then(() => {
        if (!cancelled) setChecking(false)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setLinkError(cause instanceof Error ? cause.message : 'Ссылка недействительна')
        setChecking(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    if (password.length < 8 || password.length > 128) {
      setError('Пароль должен быть от 8 до 128 символов')
      return
    }
    if (password !== confirm) {
      setError('Пароли не совпадают')
      return
    }

    setSaving(true)
    setError('')
    try {
      await updatePassword(password)
      showToast('Пароль изменён')
      navigate('/')
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message ? cause.message : 'Не удалось изменить пароль',
      )
    } finally {
      setSaving(false)
    }
  }

  if (checking || loading) {
    return (
      <main className="page">
        <p className="page__subtitle">Проверяем ссылку…</p>
      </main>
    )
  }

  if (linkError || !user) {
    return (
      <main className="page">
        <header className="page__header">
          <div>
            <h1 className="page__title">Новый пароль</h1>
            <p className="page__subtitle">Ссылка недействительна или истекла.</p>
          </div>
        </header>
        <div className="card">
          <p className="confirm__text">
            {linkError || 'Запросите новую ссылку для сброса пароля и откройте её в этом браузере.'}
          </p>
          <div className="card__actions">
            <Link className={buttonVariants({ variant: 'outline', className: ACTION })} to="/">
              К входу
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">Новый пароль</h1>
          <p className="page__subtitle">Придумайте пароль не короче 8 символов.</p>
        </div>
      </header>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <div className="form">
          <div className="field">
            <Label className={FIELD_LABEL} htmlFor="reset-password">
              Новый пароль
            </Label>
            <Input
              id="reset-password"
              className={FIELD_INPUT}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(error)}
              autoFocus
            />
          </div>

          <div className="field">
            <Label className={FIELD_LABEL} htmlFor="reset-confirm">
              Повторите пароль
            </Label>
            <Input
              id="reset-confirm"
              className={FIELD_INPUT}
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              aria-invalid={Boolean(error)}
            />
          </div>

          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="card__actions">
          <Link className={buttonVariants({ variant: 'outline', className: ACTION })} to="/">
            Отмена
          </Link>
          <Button type="submit" className={ACTION} disabled={saving}>
            {saving ? 'Сохранение…' : 'Сохранить пароль'}
          </Button>
        </div>
      </form>
    </main>
  )
}
