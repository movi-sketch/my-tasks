import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { recoveryRedirectTarget } from '../../src/lib/recovery.ts'

function at(pathname: string, search = '', hash = ''): { pathname: string; search: string; hash: string } {
  return { pathname, search, hash }
}

describe('recoveryRedirectTarget: локальный base', () => {
  it('hash-токены recovery на главной → форма сброса с тем же hash', () => {
    const hash = '#access_token=abc&refresh_token=def&type=recovery'
    assert.equal(
      recoveryRedirectTarget(at('/', '', hash), '/'),
      `/reset-password${hash}`,
    )
  })

  it('?code на главной → форма сброса с code', () => {
    assert.equal(
      recoveryRedirectTarget(at('/', '?code=abc'), '/'),
      '/reset-password?code=abc',
    )
  })

  it('token_hash + type=recovery → форма сброса', () => {
    assert.equal(
      recoveryRedirectTarget(at('/', '?token_hash=xyz&type=recovery'), '/'),
      '/reset-password?token_hash=xyz&type=recovery',
    )
  })

  it('error_description в hash → форма сброса, чтобы показать ошибку', () => {
    assert.equal(
      recoveryRedirectTarget(at('/', '', '#error_description=Email+link+is+invalid'), '/'),
      '/reset-password#error_description=Email+link+is+invalid',
    )
  })

  it('обычная главная без параметров не редиректится', () => {
    assert.equal(recoveryRedirectTarget(at('/'), '/'), null)
  })

  it('на /reset-password и /auth/confirm редиректа нет', () => {
    assert.equal(recoveryRedirectTarget(at('/reset-password', '', '#type=recovery'), '/'), null)
    assert.equal(recoveryRedirectTarget(at('/auth/confirm', '?token_hash=x&type=recovery'), '/'), null)
  })

  it('незнакомые параметры не считаются ссылкой восстановления', () => {
    assert.equal(recoveryRedirectTarget(at('/', '?foo=bar'), '/'), null)
  })
})

describe('recoveryRedirectTarget: GitHub Pages base', () => {
  it('hash-токены на /my-tasks/ → /my-tasks/reset-password', () => {
    const hash = '#access_token=abc&type=recovery'
    assert.equal(
      recoveryRedirectTarget(at('/my-tasks/', '', hash), '/my-tasks/'),
      `/my-tasks/reset-password${hash}`,
    )
  })

  it('?code на вложенном пути → форма сброса под base', () => {
    assert.equal(
      recoveryRedirectTarget(at('/my-tasks/task/1', '?code=abc'), '/my-tasks/'),
      '/my-tasks/reset-password?code=abc',
    )
  })

  it('страница сброса под base не редиректится', () => {
    assert.equal(
      recoveryRedirectTarget(at('/my-tasks/reset-password', '', '#type=recovery'), '/my-tasks/'),
      null,
    )
  })
})
