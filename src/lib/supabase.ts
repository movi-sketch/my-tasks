import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Клиент создаётся только при заполненных переменных окружения.
 * В `main` Supabase не используется, поэтому отсутствие ключей — штатное состояние.
 */
export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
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
