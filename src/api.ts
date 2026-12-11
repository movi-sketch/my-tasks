import type { Gamification } from './gamification'
import type { Task } from './types'

export interface AuthUser {
  id: string
  email: string
}

export interface RemoteState {
  tasks: Task[]
  gamification: Gamification | null
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  })

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : `Ошибка сервера (${response.status})`
    throw new ApiError(message, response.status)
  }

  return payload as T
}

export const api = {
  me: () => request<{ user: AuthUser | null }>('/auth/me'),
  register: (email: string, password: string) =>
    request<{ user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),
  getState: () => request<RemoteState>('/state'),
  saveState: (tasks: Task[], gamification: Gamification) =>
    request<{ ok: true }>('/state', {
      method: 'PUT',
      body: JSON.stringify({ tasks, gamification }),
    }),
}
