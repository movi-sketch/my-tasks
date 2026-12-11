import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AuthDialog } from '../../src/components/AuthDialog'

const auth = vi.hoisted(() => ({
  register: vi.fn(),
  login: vi.fn(),
  resetPassword: vi.fn(),
  demoLogin: vi.fn(),
  demoRegister: vi.fn(),
}))

vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({
    register: auth.register,
    login: auth.login,
    resetPassword: auth.resetPassword,
    demoLogin: auth.demoLogin,
    demoRegister: auth.demoRegister,
    lastEmail: '',
    error: null,
  }),
}))

function fillCredentials(email: string, password: string, confirm?: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: password } })
  if (confirm !== undefined) {
    fireEvent.change(screen.getByLabelText('Повторите пароль'), { target: { value: confirm } })
  }
}

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockReset()
})

describe('AuthDialog', () => {
  it('не отправляет регистрацию с пустым email', () => {
    render(<AuthDialog />)

    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))

    expect(screen.getByText('Введите корректный email')).toBeTruthy()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('проверяет длину пароля и совпадение', () => {
    render(<AuthDialog />)

    fillCredentials('user@example.com', 'short', 'short')
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
    expect(screen.getByText('Пароль должен быть от 8 до 128 символов')).toBeTruthy()

    fillCredentials('user@example.com', 'password123', 'password124')
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
    expect(screen.getByText('Пароли не совпадают')).toBeTruthy()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('показывает ошибку входа под формой', async () => {
    auth.login.mockRejectedValue(new Error('Неверный email или пароль'))
    render(<AuthDialog />)

    fireEvent.click(screen.getByText('Уже есть аккаунт? Войти'))
    fillCredentials('user@example.com', 'password123')
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }))

    await waitFor(() => expect(screen.getByText('Неверный email или пароль')).toBeTruthy())
    expect(auth.login).toHaveBeenCalledWith('user@example.com', 'password123')
  })

  it('после запроса сброса показывает подтверждение', async () => {
    auth.resetPassword.mockResolvedValue(undefined)
    render(<AuthDialog />)

    fireEvent.click(screen.getByText('Уже есть аккаунт? Войти'))
    fireEvent.click(screen.getByText('Забыли пароль?'))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Отправить ссылку' }))

    await waitFor(() =>
      expect(screen.getByText(/Если такой email зарегистрирован/)).toBeTruthy(),
    )
    expect(auth.resetPassword).toHaveBeenCalledWith('user@example.com')
  })

  it('в демо-режиме подставляет фиктивные данные и вызывает demoLogin', async () => {
    auth.demoLogin.mockResolvedValue(undefined)
    render(<AuthDialog />)

    fireEvent.click(screen.getByRole('button', { name: 'Войти в демо-режиме' }))
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('demo@example.com')

    fireEvent.click(screen.getByRole('button', { name: 'Войти' }))

    await waitFor(() =>
      expect(auth.demoLogin).toHaveBeenCalledWith('demo@example.com', 'paper1234'),
    )
  })
})
