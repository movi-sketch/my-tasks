/** Нейтральный ответ, чтобы не раскрывать существование аккаунта. */
export const SIGNUP_GENERIC_ERROR =
  'Не удалось зарегистрироваться. Если email уже используется, войдите или восстановите пароль.'

/** Переводит типовые ошибки Supabase Auth в тексты PRD §18.8. */
export function mapAuthError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '')

  if (/invalid login credentials|invalid email or password/i.test(message)) {
    return 'Неверный email или пароль'
  }
  if (/user already registered/i.test(message)) {
    return SIGNUP_GENERIC_ERROR
  }
  if (/password should be at least/i.test(message)) {
    return 'Пароль должен быть не короче 8 символов'
  }
  if (/should be different from the old password/i.test(message)) {
    return 'Новый пароль должен отличаться от старого'
  }
  if (/auth session missing|session_not_found|invalid or has expired/i.test(message)) {
    return 'Ссылка недействительна или истекла. Запросите новую.'
  }
  if (/for security purposes.*(seconds|minute)/i.test(message)) {
    return 'Слишком часто. Подождите минуту и повторите'
  }
  if (/email not confirmed/i.test(message)) {
    return 'Подтвердите email: в Supabase включено подтверждение адреса'
  }
  if (/unable to validate email|invalid email|email address .* is invalid/i.test(message)) {
    return 'Введите корректный email'
  }
  if (/rate limit|too many/i.test(message)) {
    return 'Слишком много попыток. Попробуйте позже'
  }
  if (/failed to fetch|network|load failed|fetch/i.test(message)) {
    return 'Не удалось связаться с сервером'
  }

  return message || 'Не удалось выполнить запрос'
}
