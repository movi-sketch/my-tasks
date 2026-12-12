/**
 * Supabase в браузере ожидает только origin проекта.
 * Если в переменную случайно попал путь (`/rest/v1/`, `/auth/v1/`),
 * клиент добавит свой путь ещё раз и получит PGRST125.
 */
export function normalizeSupabaseUrl(value: string | null | undefined): string | undefined {
  const raw = value?.trim()
  if (!raw) return undefined

  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`
    return new URL(withScheme).origin
  } catch {
    return raw
  }
}
