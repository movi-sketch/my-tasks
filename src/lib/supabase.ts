import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
const legacyAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const clientKey = publishableKey || legacyAnonKey

// '/' локально и '/my-tasks/' на GitHub Pages (PRD §24).
const BASE_URL = import.meta.env.BASE_URL

/**
 * Ссылка восстановления может прийти на корень сайта, если в Supabase не настроен
 * Redirect URL: тогда GoTrue подставляет Site URL. Токены лежат в hash, и auth-js
 * погасил бы их на текущей странице, показав приложение вместо формы. Перенаправляем
 * до создания клиента и сохраняем query/hash, чтобы страница сброса (с учётом base
 * GitHub Pages) их обработала.
 */
function recoveryRedirectTarget(): string | null {
  if (typeof window === 'undefined') return null

  const resetPath = `${BASE_URL}reset-password`
  if (window.location.pathname === resetPath) return null
  if (window.location.pathname === `${BASE_URL}auth/confirm`) return null

  const current = new URL(window.location.href)
  const hash = new URLSearchParams(current.hash.replace(/^#/, ''))
  const type = current.searchParams.get('type') || hash.get('type')
  const hasCode = current.searchParams.has('code')
  const hasTokenHash = Boolean(current.searchParams.get('token_hash')) && type === 'recovery'
  const hasError =
    hash.has('error_description') || current.searchParams.has('error_description')

  if (type !== 'recovery' && !hasCode && !hasTokenHash && !hasError) return null

  return `${resetPath}${current.search}${current.hash}`
}

const recoveryRedirect = recoveryRedirectTarget()
if (recoveryRedirect) window.location.replace(recoveryRedirect)

/**
 * Клиент создаётся только при заполненных переменных окружения.
 * Приоритет — Publishable key; старый anon JWT поддерживается для совместимости.
 */
export const isSupabaseConfigured = Boolean(url && clientKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, clientKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Если ссылку восстановления надо увести на страницу сброса, не даём
        // клиенту погасить hash на текущей странице: токены обработает она.
        detectSessionInUrl: !recoveryRedirect,
      },
    })
  : null

/** Клиент для мест, где без Supabase приложение работать не может. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Supabase не настроен: заполните .env.local')
  return supabase
}
