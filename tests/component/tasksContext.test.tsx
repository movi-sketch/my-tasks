import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { TasksProvider, useTasks } from '../../src/context/TasksContext'
import type { Task } from '../../src/types'

const data = vi.hoisted(() => ({
  fetchState: vi.fn(),
  insertTask: vi.fn(),
  insertTasks: vi.fn(),
  updateTaskRow: vi.fn(),
  deleteTaskRow: vi.fn(),
  upsertGamification: vi.fn(),
  setOnboarded: vi.fn(),
}))

vi.mock('../../src/lib/supabaseData', () => data)
vi.mock('../../src/lib/supabase', () => ({ requireSupabase: () => ({}) }))
vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'user-1', email: 'a@example.com' },
    isDemo: false,
  }),
}))

const task: Task = {
  id: 'task-1',
  title: 'Задача',
  description: '',
  priority: 'normal',
  dueDate: null,
  done: false,
  createdAt: '2026-12-11T10:00:00.000Z',
  completedAt: null,
}

const game = { xp: 0, awarded: {}, streak: 0, lastActiveDate: null }

function Probe() {
  const { tasks, addTask, toggleTask, storageIssue } = useTasks()
  const [error, setError] = useState('')

  return (
    <div>
      <span data-testid="count">{tasks.length}</span>
      <span data-testid="done">{String(tasks[0]?.done ?? '')}</span>
      <span data-testid="issue">{storageIssue ?? ''}</span>
      <span data-testid="error">{error}</span>
      <button
        type="button"
        onClick={() =>
          void toggleTask('task-1').catch((cause: unknown) => setError(String(cause)))
        }
      >
        toggle
      </button>
      <button
        type="button"
        onClick={() =>
          void addTask({ title: 'Новая', description: '', priority: 'normal', dueDate: null }).catch(
            (cause: unknown) => setError(String(cause)),
          )
        }
      >
        add
      </button>
    </div>
  )
}

function renderProvider() {
  return render(
    <TasksProvider>
      <Probe />
    </TasksProvider>,
  )
}

beforeEach(() => {
  for (const fn of Object.values(data)) fn.mockReset()
  data.fetchState.mockResolvedValue({ tasks: [task], gamification: game, onboarded: true })
  data.updateTaskRow.mockResolvedValue(undefined)
  data.upsertGamification.mockResolvedValue(undefined)
  data.insertTask.mockResolvedValue(undefined)
  data.deleteTaskRow.mockResolvedValue(undefined)
})

describe('TasksContext', () => {
  it('загружает задачи и снимает состояние загрузки', async () => {
    renderProvider()

    await waitFor(() => expect(screen.getByTestId('count').textContent).toBe('1'))
    expect(data.fetchState).toHaveBeenCalledWith(expect.anything(), 'user-1')
  })

  it('добавляет задачу только после успешной записи', async () => {
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('count').textContent).toBe('1'))

    fireEvent.click(screen.getByText('add'))

    await waitFor(() => expect(screen.getByTestId('count').textContent).toBe('2'))
    expect(data.insertTask).toHaveBeenCalledTimes(1)
  })

  it('при ошибке записи не добавляет задачу и показывает баннер', async () => {
    data.insertTask.mockRejectedValue(new Error('boom'))
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('count').textContent).toBe('1'))

    fireEvent.click(screen.getByText('add'))

    await waitFor(() => expect(screen.getByTestId('issue').textContent).toBe('write-failed'))
    expect(screen.getByTestId('count').textContent).toBe('1')
  })

  it('откатывает задачу, если XP не сохранился', async () => {
    data.upsertGamification.mockRejectedValue(new Error('xp failed'))
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('count').textContent).toBe('1'))

    fireEvent.click(screen.getByText('toggle'))

    await waitFor(() => expect(data.updateTaskRow).toHaveBeenCalledTimes(2))
    expect(data.updateTaskRow).toHaveBeenLastCalledWith(
      expect.anything(),
      'user-1',
      'task-1',
      { done: false, completedAt: null },
    )
    expect(screen.getByTestId('done').textContent).toBe('false')
    await waitFor(() => expect(screen.getByTestId('issue').textContent).toBe('write-failed'))
  })

  it('сеет демо-задачи один раз для нового аккаунта', async () => {
    data.fetchState.mockResolvedValue({ tasks: [], gamification: null, onboarded: false })
    renderProvider()

    await waitFor(() => expect(screen.getByTestId('count').textContent).toBe('6'))
    expect(data.insertTasks).toHaveBeenCalledTimes(1)
    const seeded = data.insertTasks.mock.calls[0][2] as Task[]
    expect(seeded).toHaveLength(6)
    expect(data.setOnboarded).toHaveBeenCalledWith(expect.anything(), 'user-1')
  })
})
