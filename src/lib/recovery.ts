export interface RecoveryLocation {
  pathname: string
  search: string
  hash: string
}

/**
 * Куда увести ссылку восстановления, если Supabase вернул её не на страницу сброса
 * (например, на Site URL). Возвращает путь с BASE_URL и сохранёнными query/hash,
 * чтобы токены обработала именно страница сброса. null — редирект не нужен.
 */
export function recoveryRedirectTarget(
  location: RecoveryLocation,
  baseUrl: string,
): string | null {
  const resetPath = `${baseUrl}reset-password`
  if (location.pathname === resetPath) return null
  if (location.pathname === `${baseUrl}auth/confirm`) return null

  const params = new URLSearchParams(location.search)
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''))
  const type = params.get('type') || hash.get('type')
  const hasCode = params.has('code')
  const hasTokenHash = Boolean(params.get('token_hash')) && type === 'recovery'
  const hasError = hash.has('error_description') || params.has('error_description')

  if (type !== 'recovery' && !hasCode && !hasTokenHash && !hasError) return null

  return `${resetPath}${location.search}${location.hash}`
}
