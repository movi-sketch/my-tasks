import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
const legacyAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const clientKey = publishableKey || legacyAnonKey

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
        detectSessionInUrl: false,
      },
    })
  : null

/** Клиент для мест, где без Supabase приложение работать не может. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Supabase не настроен: заполните .env.local')
  return supabase
}
