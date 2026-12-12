import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from './BrandLogo'
import { DEMO_EMAIL, DEMO_ENABLED, DEMO_PASSWORD } from '../mock'

type Mode = 'register' | 'login' | 'reset'

const FIELD_LABEL = 'text-[11px] font-medium uppercase tracking-[0.08em] text-text-secondary'
const FIELD_INPUT = 'h-10 rounded-[6px] border border-transparent bg-surface-muted px-3 text-[15px] text-foreground'

export function AuthDialog() {
  const {
    register,
    login,
    resetPassword,
    demoLogin,
    demoRegister,
    lastEmail,
    error: authError,
  } = useAuth()
  const [mode, setMode] = useState<Mode>(lastEmail ? 'login' : 'register')
  const [demoMode, setDemoMode] = useState(false)
  const [email, setEmail] = useState(lastEmail)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const switchMode = (next: 'register' | 'login') => {
    setMode(next)
    setPassword('')
    setConfirm('')
    setError('')
    setResetSent(false)
  }

  const enterReset = () => {
    setMode('reset')
    setPassword('')
    setConfirm('')
    setError('')
    setResetSent(false)
  }

  const enterDemo = () => {
    setDemoMode(true)
    setMode('login')
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setConfirm('')
    setError('')
    setResetSent(false)
  }

  const exitDemo = () => {
    setDemoMode(false)
    setMode(lastEmail ? 'login' : 'register')
    setEmail(lastEmail)
    setPassword('')
    setConfirm('')
    setError('')
    setResetSent(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Введите корректный email')
      return
    }

    if (mode === 'reset') {
      setBusy(true)
      setError('')
      try {
        await resetPassword(normalizedEmail)
        setResetSent(true)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Не удалось отправить письмо')
      } finally {
        setBusy(false)
      }
      return
    }

    if (password.length < 8 || password.length > 128) {
      setError('Пароль должен быть от 8 до 128 символов')
      return
    }
    if (mode === 'register' && password !== confirm) {
      setError('Пароли не совпадают')
      return
    }

    setBusy(true)
    setError('')
    try {
      if (demoMode) {
        if (mode === 'register') await demoRegister(normalizedEmail, password)
        else await demoLogin(normalizedEmail, password)
      } else if (mode === 'register') {
        await register(normalizedEmail, password)
      } else {
        await login(normalizedEmail, password)
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось связаться с сервером')
    } finally {
      setBusy(false)
    }
  }

  const title =
    mode === 'reset' ? 'Восстановление пароля' : mode === 'register' ? 'Регистрация' : 'Вход'

  const description =
    mode === 'reset'
      ? 'Укажите email аккаунта — пришлём ссылку для сброса пароля.'
      : demoMode
        ? 'Имитация входа: данные вымышлены и живут только в этой вкладке.'
        : mode === 'register'
          ? 'Создайте аккаунт, чтобы задачи сохранялись на сервере.'
          : 'Войдите, чтобы вернуться к своим задачам.'

  return (
    <Dialog open onOpenChange={() => undefined}>
      <DialogContent
        showCloseButton={false}
        className="gap-4 rounded-[14px] border-border bg-surface p-6 text-foreground shadow-[0_24px_48px_rgba(20,18,16,0.18)] sm:max-w-[420px]"
      >
        <BrandLogo />

        <DialogHeader>
          <DialogTitle className="font-serif text-[30px] leading-[34px] font-medium tracking-[-0.01em]">
            {title}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[20px] text-text-secondary">
            {description}
          </DialogDescription>
        </DialogHeader>

        {demoMode && (
          <div className="rounded-[10px] border border-border bg-surface-muted px-3 py-2 text-[12px] leading-[16px] text-text-secondary">
            <p className="m-0">
              Демо-режим. Вход имитируется в браузере: данные и пароль вымышлены, хранятся только в
              этой вкладке. Это не защита данных — не вводите настоящий пароль.
            </p>
            <button
              type="button"
              className="mt-1 bg-transparent p-0 text-[13px] leading-[18px] text-primary-text hover:underline"
              onClick={exitDemo}
            >
              Обычный вход
            </button>
          </div>
        )}

        {resetSent ? (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-[13px] leading-[20px] text-text-secondary">
              Если такой email зарегистрирован, мы отправили ссылку для сброса пароля. Проверьте
              почту и папку «Спам».
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full rounded-[6px]"
              onClick={() => switchMode('login')}
            >
              Назад ко входу
            </Button>
          </div>
        ) : (
          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <Label className={FIELD_LABEL} htmlFor="auth-email">
                Email
              </Label>
              <Input
                id="auth-email"
                className={FIELD_INPUT}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(error)}
                autoFocus
              />
            </div>

            {mode !== 'reset' && (
              <div className="field">
                <Label className={FIELD_LABEL} htmlFor="auth-password">
                  Пароль
                </Label>
                <Input
                  id="auth-password"
                  className={FIELD_INPUT}
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(error)}
                />
              </div>
            )}

            {mode === 'login' && !demoMode && (
              <button
                type="button"
                className="self-end bg-transparent p-0 text-[12px] leading-[16px] text-text-secondary hover:text-foreground"
                onClick={enterReset}
              >
                Забыли пароль?
              </button>
            )}

            {mode === 'register' && (
              <div className="field">
                <Label className={FIELD_LABEL} htmlFor="auth-confirm">
                  Повторите пароль
                </Label>
                <Input
                  id="auth-confirm"
                  className={FIELD_INPUT}
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  aria-invalid={Boolean(error)}
                />
              </div>
            )}

            {(error || authError) && (
              <p className="field__error" role="alert">
                {error || authError}
              </p>
            )}

            <Button type="submit" className="h-10 w-full rounded-[6px]" disabled={busy}>
              {busy
                ? 'Подождите…'
                : mode === 'reset'
                  ? 'Отправить ссылку'
                  : mode === 'register'
                    ? 'Зарегистрироваться'
                    : 'Войти'}
            </Button>

            <button
              type="button"
              className="auth-switch"
              onClick={() =>
                mode === 'reset'
                  ? switchMode('login')
                  : switchMode(mode === 'register' ? 'login' : 'register')
              }
            >
              {mode === 'reset'
                ? 'Назад ко входу'
                : mode === 'register'
                  ? 'Уже есть аккаунт? Войти'
                  : 'Нет аккаунта? Зарегистрироваться'}
            </button>
          </form>
        )}

        {DEMO_ENABLED && !demoMode && mode !== 'reset' && (
          <div className="flex flex-col gap-2">
            <div
              className="flex items-center gap-3 text-[12px] leading-[16px] text-text-muted"
              aria-hidden="true"
            >
              <span className="h-px flex-1 bg-border" />
              <span>или</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full rounded-[6px]"
              onClick={enterDemo}
            >
              Войти в демо-режиме
            </Button>
            <p className="m-0 text-center text-[12px] leading-[16px] text-text-secondary">
              {DEMO_EMAIL} / {DEMO_PASSWORD} · вымышленные данные
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
