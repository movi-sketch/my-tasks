import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  clearDemo,
  createDemoState,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  demoLogin,
  demoRegister,
  readDemoSession,
  readDemoState,
  writeDemoState,
} from '../../src/mock.ts'
import { ApiError } from '../../src/lib/errors.ts'

/** Минимальное sessionStorage-подобное хранилище для тестов демо-режима. */
class MemoryStorage {
  private data = new Map<string, string>()

  get length(): number {
    return this.data.size
  }

  clear(): void {
    this.data.clear()
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null
  }

  removeItem(key: string): void {
    this.data.delete(key)
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value)
  }

  keys(): string[] {
    return [...this.data.keys()]
  }
}

function setup(): MemoryStorage {
  const storage = new MemoryStorage()
  ;(globalThis as unknown as { window: { sessionStorage: MemoryStorage } }).window = { sessionStorage: storage }
  return storage
}

function expectApiError(fn: () => unknown, status: number, messagePart?: string): void {
  try {
    fn()
    assert.ok(false, 'ожидалась ошибка ApiError')
  } catch (error) {
    assert.ok(error instanceof ApiError, 'ожидался ApiError')
    assert.equal((error as ApiError).status, status)
    if (messagePart) assert.ok((error as Error).message.includes(messagePart))
  }
}

describe('демо-вход', () => {
  it('demo@example.com / paper1234 входит и сохраняет сессию вкладки', () => {
    setup()
    const user = demoLogin(DEMO_EMAIL, DEMO_PASSWORD)

    assert.deepEqual(user, { id: 'mock-demo', email: DEMO_EMAIL })
    assert.deepEqual(readDemoSession(), user)
  })

  it('неверный пароль — 401', () => {
    setup()
    expectApiError(() => demoLogin(DEMO_EMAIL, 'wrong-pass'), 401, 'Неверный email или пароль')
  })

  it('невалидный email и короткий пароль — 400', () => {
    setup()
    expectApiError(() => demoLogin('not-an-email', DEMO_PASSWORD), 400, 'корректный email')
    expectApiError(() => demoLogin(DEMO_EMAIL, 'short'), 400, '8 до 128')
  })
})

describe('демо-регистрация', () => {
  it('создаёт аккаунт и сразу входит', () => {
    setup()
    const user = demoRegister(' New.User@Example.com ', 'password123')

    assert.equal(user.email, 'new.user@example.com')
    assert.ok(user.id.startsWith('mock-'))
    assert.deepEqual(readDemoSession(), user)
    assert.equal(demoLogin('new.user@example.com', 'password123').id, user.id)
  })

  it('занятый email — 409', () => {
    setup()
    demoRegister('taken@example.com', 'password123')
    expectApiError(
      () => demoRegister('taken@example.com', 'password123'),
      409,
      'уже зарегистрирован',
    )
  })
})

describe('демо-состояние', () => {
  it('createDemoState даёт 6 задач и валидную геймификацию', () => {
    setup()
    const state = createDemoState()

    assert.equal(state.tasks.length, 6)
    assert.ok(state.gamification.xp >= 0)
  })

  it('writeDemoState / readDemoState сохраняют задачи и геймификацию', () => {
    setup()
    const state = createDemoState()

    writeDemoState(state.tasks, state.gamification)

    assert.deepEqual(readDemoState(), state)
  })

  it('повреждённое состояние читается как null', () => {
    const storage = setup()
    storage.setItem('todo.mock.tasks', '{не json')
    storage.setItem('todo.mock.gamification', '{}')

    assert.equal(readDemoState(), null)
  })

  it('демо-ключи не пересекаются с реальными todo.v1.*', () => {
    const storage = setup()
    demoLogin(DEMO_EMAIL, DEMO_PASSWORD)
    const state = createDemoState()
    writeDemoState(state.tasks, state.gamification)

    assert.ok(storage.keys().length > 0)
    assert.ok(storage.keys().every((key) => key.startsWith('todo.mock.')))
  })

  it('clearDemo удаляет сессию и все демо-ключи', () => {
    const storage = setup()
    demoLogin(DEMO_EMAIL, DEMO_PASSWORD)
    writeDemoState(createDemoState().tasks, createDemoState().gamification)

    clearDemo()

    assert.equal(readDemoSession(), null)
    assert.equal(readDemoState(), null)
    assert.deepEqual(storage.keys(), [])
  })
})
