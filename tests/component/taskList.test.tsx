import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TaskListPage from '../../src/pages/TaskListPage'
import type { Task } from '../../src/types'

const mocks = vi.hoisted(() => ({
  addTask: vi.fn(),
  toggleTask: vi.fn(),
  removeTask: vi.fn(),
  restoreTask: vi.fn(),
  showToast: vi.fn(),
}))

const state = vi.hoisted(() => ({ tasks: [] as Task[] }))

const game = vi.hoisted(() => ({
  xp: 0,
  level: 1,
  xpIntoLevel: 0,
  xpForNext: 100,
  streak: 0,
  streakActive: false,
  percent: 0,
  doneToday: 0,
  active: 0,
  totalToday: 0,
  caption: 'Сегодня · 0 из 1',
}))

vi.mock('../../src/context/TasksContext', () => ({
  useTasks: () => ({
    tasks: state.tasks,
    gamification: game,
    storageIssue: null,
    dismissStorageIssue: vi.fn(),
    addTask: mocks.addTask,
    updateTask: vi.fn(),
    toggleTask: mocks.toggleTask,
    removeTask: mocks.removeTask,
    restoreTask: mocks.restoreTask,
  }),
}))

vi.mock('../../src/context/ToastContext', () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}))

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 'id',
    title: 'Задача',
    description: '',
    priority: 'normal',
    dueDate: null,
    done: false,
    createdAt: '2026-12-11T10:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}

const active = makeTask({ id: 'active', title: 'Активная задача', dueDate: '2026-12-20' })
const done = makeTask({
  id: 'done',
  title: 'Выполненная задача',
  done: true,
  completedAt: '2026-12-10T10:00:00.000Z',
})

function renderPage() {
  return render(
    <MemoryRouter>
      <TaskListPage />
    </MemoryRouter>,
  )
}

function openCreateDialog() {
  fireEvent.click(screen.getAllByRole('button', { name: '+ Добавить задачу' })[0])
}

beforeEach(() => {
  mocks.addTask.mockReset()
  mocks.toggleTask.mockReset()
  mocks.removeTask.mockReset()
  mocks.restoreTask.mockReset()
  mocks.showToast.mockReset()
  state.tasks = [active, done]
})

describe('TaskListPage', () => {
  it('показывает счётчики и фильтрует по вкладкам', async () => {
    renderPage()

    expect(screen.getByText('Активных: 1 из 2')).toBeTruthy()
    expect(screen.getByText('Активная задача')).toBeTruthy()
    expect(screen.getByText('Выполненная задача')).toBeTruthy()

    const doneTab = screen.getByRole('tab', { name: /Выполненные/ })
    fireEvent.mouseDown(doneTab, { button: 0 })

    await waitFor(() => expect(screen.queryByText('Активная задача')).toBeNull())
    expect(screen.getByText('Выполненная задача')).toBeTruthy()
  })

  it('показывает пустое состояние, когда задач нет', () => {
    state.tasks = []
    renderPage()

    expect(screen.getByText('Задач пока нет')).toBeTruthy()
  })

  it('не отправляет задачу без названия', () => {
    renderPage()
    openCreateDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Добавить' }))

    expect(screen.getByText('Введите название задачи')).toBeTruthy()
    expect(mocks.addTask).not.toHaveBeenCalled()
  })

  it('защищает от двойной отправки формы', async () => {
    mocks.addTask.mockReturnValue(new Promise(() => undefined))
    renderPage()
    openCreateDialog()

    const titleInput = screen.getByPlaceholderText('Например, сдать отчёт за квартал')
    fireEvent.change(titleInput, { target: { value: 'Новая задача' } })

    const form = document.querySelector('form') as HTMLFormElement
    fireEvent.submit(form)
    fireEvent.submit(form)

    await waitFor(() => expect(mocks.addTask).toHaveBeenCalledTimes(1))
  })

  it('добавляет задачу и показывает тост', async () => {
    mocks.addTask.mockResolvedValue(undefined)
    renderPage()
    openCreateDialog()

    fireEvent.change(screen.getByPlaceholderText('Например, сдать отчёт за квартал'), {
      target: { value: 'Новая задача' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Добавить' }))

    await waitFor(() => expect(mocks.addTask).toHaveBeenCalledTimes(1))
    expect(mocks.addTask.mock.calls[0][0]).toMatchObject({ title: 'Новая задача' })
    expect(mocks.showToast).toHaveBeenCalledWith('Задача сохранена')
  })
})
