import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSupabaseUrl } from '../../src/lib/supabaseUrl.ts'

describe('normalizeSupabaseUrl', () => {
  it('оставляет только origin', () => {
    assert.equal(
      normalizeSupabaseUrl('https://vsqhhsmsvqzofykznkwo.supabase.co/rest/v1/'),
      'https://vsqhhsmsvqzofykznkwo.supabase.co',
    )
  })

  it('убирает /auth/v1 и лишний слэш', () => {
    assert.equal(
      normalizeSupabaseUrl('https://example.supabase.co/auth/v1/'),
      'https://example.supabase.co',
    )
  })

  it('добавляет https, если схема не указана', () => {
    assert.equal(normalizeSupabaseUrl('example.supabase.co'), 'https://example.supabase.co')
  })

  it('поддерживает локальный Supabase', () => {
    assert.equal(normalizeSupabaseUrl('http://127.0.0.1:54321/'), 'http://127.0.0.1:54321')
  })

  it('возвращает undefined для пустого значения', () => {
    assert.equal(normalizeSupabaseUrl('   '), undefined)
    assert.equal(normalizeSupabaseUrl(undefined), undefined)
  })
})
