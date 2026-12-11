import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import TaskDetailPage from '../../src/pages/TaskDetailPage'
import type { Task } from '../../src/types'

const mocks = vi.hoisted(() => ({
  getTask: vi.fn(),
  updateTask: vi.fn(),
  toggleTask: vi.fn(),
  removeTask: vi.fn(),
  restoreTask: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('../../src/context/TasksContext', () => ({
  useTasks: () => ({
    getTask: mocks.getTask,
    updateTask: mocks.updateTask,
    toggleTask: mocks.toggleTask,
    removeTask: mocks.removeTask,
    restoreTask: mocks.restoreTask,
  }),
}))

vi.mock('../../src/context/ToastContext', () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}))

const task: Task = {
  id: 'task-1',
  title: 'Задача',
  description: 'Описание',
  priority: 'normal',
  dueDate: null,
  done: false,
  createdAt: '2026-12-11T10:00:00.000Z',
  completedAt: null,
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/task/task-1']}>
      <Routes>
        <Route path="/task/:id" element={<TaskDetailPage />} />
        <Route path="/" element={<div>Список</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mocks.getTask.mockReset()
  mocks.updateTask.mockReset()
  mocks.toggleTask.mockReset()
  mocks.removeTask.mockReset()
  mocks.restoreTask.mockReset()
  mocks.showToast.mockReset()
  mocks.getTask.mockReturnValue(task)
  mocks.updateTask.mockResolvedValue(undefined)
})

describe('TaskDetailPage', () => {
  it('показывает «Задача не найдена» для неизвестного id', () => {
    mocks.getTask.mockReturnValue(undefined)
    renderPage()

    expect(screen.getByText('Задача не найдена')).toBeTruthy()
  })

  it('сохраняет изменения и возвращает к списку', async () => {
    renderPage()

    fireEvent.change(screen.getByLabelText('Название'), { target: { value: 'Новое название' } })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

    await waitFor(() =>
      expect(mocks.updateTask).toHaveBeenCalledWith(
        'task-1',
        expect.objectContaining({ title: 'Новое название' }),
      ),
    )
    expect(mocks.showToast).toHaveBeenCalledWith('Изменения сохранены')
    await waitFor(() => expect(screen.getByText('Список')).toBeTruthy())
  })

  it('спрашивает подтверждение при уходе с несохранёнными изменениями', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderPage()

    fireEvent.change(screen.getByLabelText('Название'), { target: { value: 'Черновик' } })
    fireEvent.click(screen.getByText('← К списку задач'))

    expect(confirm).toHaveBeenCalledWith('Есть несохранённые изменения. Выйти без сохранения?')
    expect(screen.getByRole('heading', { name: 'Задача' })).toBeTruthy()
  })
})
