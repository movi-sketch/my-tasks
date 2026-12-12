import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mapAuthError, SIGNUP_GENERIC_ERROR } from '../../src/lib/authErrors.ts'

function error(message: string): Error {
  return new Error(message)
}

describe('mapAuthError', () => {
  it('неверная пара email/пароль', () => {
    assert.equal(mapAuthError(error('Invalid login credentials')), 'Неверный email или пароль')
  })

  it('неверная пара с формулировкой «invalid email or password»', () => {
    assert.equal(mapAuthError(error('Invalid email or password')), 'Неверный email или пароль')
  })

  it('email уже зарегистрирован — нейтральный ответ', () => {
    assert.equal(mapAuthError(error('User already registered')), SIGNUP_GENERIC_ERROR)
  })

  it('слишком короткий пароль', () => {
    assert.equal(
      mapAuthError(error('Password should be at least 6 characters')),
      'Пароль должен быть не короче 8 символов',
    )
  })

  it('новый пароль совпадает со старым', () => {
    assert.equal(
      mapAuthError(error('New password should be different from the old password.')),
      'Новый пароль должен отличаться от старого',
    )
  })

  it('сессия восстановления отсутствует', () => {
    assert.equal(
      mapAuthError(error('Auth session missing!')),
      'Ссылка недействительна или истекла. Запросите новую.',
    )
  })

  it('ссылка истекла', () => {
    assert.equal(
      mapAuthError(error('Email link is invalid or has expired')),
      'Ссылка недействительна или истекла. Запросите новую.',
    )
  })

  it('слишком частые запросы', () => {
    assert.equal(
      mapAuthError(error('For security purposes, you can only request this after 60 seconds.')),
      'Слишком часто. Подождите минуту и повторите',
    )
  })

  it('email не подтверждён', () => {
    assert.equal(
      mapAuthError(error('Email not confirmed')),
      'Подтвердите email: в Supabase включено подтверждение адреса',
    )
  })

  it('Supabase отверг адрес как невалидный', () => {
    assert.equal(
      mapAuthError(error('Email address "qa@example.com" is invalid')),
      'Введите корректный email',
    )
  })

  it('превышен лимит писем', () => {
    assert.equal(
      mapAuthError(error('email rate limit exceeded')),
      'Слишком много попыток. Попробуйте позже',
    )
  })

  it('сеть недоступна', () => {
    assert.equal(mapAuthError(error('Failed to fetch')), 'Не удалось связаться с сервером')
  })

  it('неизвестная ошибка не теряется', () => {
    assert.equal(mapAuthError(error('Some new error')), 'Some new error')
  })

  it('пустое значение даёт общий текст', () => {
    assert.equal(mapAuthError(''), 'Не удалось выполнить запрос')
    assert.equal(mapAuthError(null), 'Не удалось выполнить запрос')
  })
})
