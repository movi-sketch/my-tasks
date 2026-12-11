import { useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '../components/EmptyState'
import { GamificationStrip } from '../components/GamificationStrip'
import { Modal } from '../components/Modal'
import { SortMenu } from '../components/SortMenu'
import { StatusTabs } from '../components/StatusTabs'
import { TaskRow } from '../components/TaskRow'
import { TrashZone } from '../components/TrashZone'
import { EMPTY_FORM, TaskForm, type TaskFormValues } from '../components/TaskForm'
import { useTasks, type RemovedTask } from '../context/TasksContext'
import { useToast } from '../context/ToastContext'
import type { Filter, SortMode, Task } from '../types'

/** Срочные — по возрастанию срока; задачи без срока в конце, выполненные — после активных. */
function byUrgency(a: Task, b: Task): number {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.dueDate && b.dueDate) {
    const byDate = a.dueDate.localeCompare(b.dueDate)
    if (byDate !== 0) return byDate
  } else if (a.dueDate) {
    return -1
  } else if (b.dueDate) {
    return 1
  }
  return b.createdAt.localeCompare(a.createdAt)
}

const EMPTY_TEXT: Record<Filter, { title: string; hint: string }> = {
  all: { title: 'Задач пока нет', hint: 'Добавьте первую задачу — она появится в этом списке.' },
  active: { title: 'Активных задач нет', hint: 'Добавьте новую задачу.' },
  done: { title: 'В этом фильтре задач нет', hint: 'Выберите другой фильтр или добавьте новую задачу.' },
}

export default function TaskListPage() {
  const { tasks, addTask, toggleTask, removeTask, restoreTask } = useTasks()
  const { showToast } = useToast()

  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<SortMode>('urgent')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState<TaskFormValues>(EMPTY_FORM)
  const [error, setError] = useState('')
  const [draggedTask, setDraggedTask] = useState<Task | null>(null)
  const [isOverTrash, setIsOverTrash] = useState(false)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [taskToComplete, setTaskToComplete] = useState<Task | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [completing, setCompleting] = useState(false)
  const [completeError, setCompleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const submittingRef = useRef(false)

  const counts = useMemo<Record<Filter, number>>(
    () => ({
      all: tasks.length,
      active: tasks.filter((task) => !task.done).length,
      done: tasks.filter((task) => task.done).length,
    }),
    [tasks],
  )

  const visibleTasks = useMemo(() => {
    const byStatus =
      filter === 'active'
        ? tasks.filter((task) => !task.done)
        : filter === 'done'
          ? tasks.filter((task) => task.done)
          : tasks
    const sorted = [...byStatus]
    sorted.sort(sort === 'urgent' ? byUrgency : (a, b) => b.createdAt.localeCompare(a.createdAt))
    return sorted
  }, [tasks, filter, sort])

  const openModal = () => {
    submittingRef.current = false
    setForm(EMPTY_FORM)
    setError('')
    setSaveError('')
    setSaving(false)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setError('')
    setSaveError('')
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Защита от двойного клика/двойного Enter: ref срабатывает синхронно.
    if (submittingRef.current) return

    if (!form.title.trim()) {
      setError('Введите название задачи')
      return
    }

    submittingRef.current = true
    setSaving(true)
    setSaveError('')
    try {
      await addTask({
        title: form.title,
        description: form.description,
        priority: form.priority,
        dueDate: form.dueDate || null,
      })
      showToast('Задача сохранена')
      closeModal()
    } catch (cause) {
      // Форма остаётся открытой с введёнными значениями — можно повторить.
      setSaveError(
        cause instanceof Error && cause.message
          ? cause.message
          : 'Не удалось сохранить задачу',
      )
    } finally {
      setSaving(false)
      submittingRef.current = false
    }
  }

  /** Снятие отметки — сразу; постановка «выполнено» — через подтверждение. */
  const handleToggle = (id: string) => {
    const task = tasks.find((item) => item.id === id)
    if (!task) return
    if (task.done) {
      void uncompleteTask(id)
      return
    }
    setTaskToComplete(task)
    setCompleteError('')
  }

  const uncompleteTask = async (id: string) => {
    try {
      await toggleTask(id)
      showToast('Отметка снята')
    } catch (cause) {
      showToast(
        cause instanceof Error ? cause.message : 'Не удалось сохранить отметку',
        { label: 'Повторить', onClick: () => void uncompleteTask(id) },
      )
    }
  }

  const cancelComplete = () => {
    if (completing) return
    setTaskToComplete(null)
    setCompleteError('')
  }

  const confirmComplete = async () => {
    if (!taskToComplete || completing) return
    setCompleting(true)
    setCompleteError('')
    try {
      const outcome = await toggleTask(taskToComplete.id)
      setTaskToComplete(null)
      if (outcome.levelUp) showToast(`Новый уровень: ${outcome.levelUp}`)
      else showToast('Задача выполнена')
    } catch (cause) {
      setCompleteError(
        cause instanceof Error && cause.message
          ? cause.message
          : 'Не удалось сохранить задачу',
      )
    } finally {
      setCompleting(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    const id = event.dataTransfer.getData('text/plain') || draggedTask?.id
    setDraggedTask(null)
    if (!id) return
    const task = tasks.find((item) => item.id === id)
    if (task) {
      setTaskToDelete(task)
      setDeleteError('')
    }
  }

  const cancelDelete = () => {
    if (deleting) return
    setTaskToDelete(null)
    setDeleteError('')
  }

  const undoRemove = async (removed: RemovedTask) => {
    try {
      await restoreTask(removed)
    } catch (cause) {
      showToast(
        cause instanceof Error ? cause.message : 'Не удалось восстановить задачу',
        { label: 'Повторить', onClick: () => void undoRemove(removed) },
      )
    }
  }

  const confirmDelete = async () => {
    if (!taskToDelete || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      const removed = await removeTask(taskToDelete.id)
      setTaskToDelete(null)
      if (removed) {
        showToast('Задача удалена', { label: 'Отменить', onClick: () => void undoRemove(removed) })
      }
    } catch (cause) {
      setDeleteError(
        cause instanceof Error && cause.message
          ? cause.message
          : 'Не удалось удалить задачу',
      )
    } finally {
      setDeleting(false)
    }
  }

  const emptyText = EMPTY_TEXT[filter]

  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">Мои задачи</h1>
          <p className="page__subtitle">
            Активных: {counts.active} из {counts.all}
          </p>
        </div>
      </header>

      <GamificationStrip />

      <Button
        size="lg"
        className="page__cta h-11 w-full rounded-full bg-ink px-4 text-[14px] font-medium text-surface hover:bg-ink-hover"
        onClick={openModal}
      >
        + Добавить задачу
      </Button>

      <div className="list-controls">
        <StatusTabs value={filter} counts={counts} onChange={setFilter} />
      </div>

      <div className="list-filter">
        <SortMenu value={sort} onChange={setSort} />
      </div>

      {visibleTasks.length > 0 ? (
        <ul className="task-list">
          {visibleTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              isDragging={draggedTask?.id === task.id}
              onToggle={handleToggle}
              onDragStart={setDraggedTask}
              onDragEnd={() => setDraggedTask(null)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          title={emptyText.title}
          hint={emptyText.hint}
          action={
            <Button
              size="lg"
              className="h-10 rounded-full bg-ink px-4 text-[14px] font-medium text-surface hover:bg-ink-hover"
              onClick={openModal}
            >
              + Добавить задачу
            </Button>
          }
        />
      )}

      <TrashZone
        isDragging={draggedTask !== null}
        isOver={isOverTrash}
        onOverChange={setIsOverTrash}
        onDrop={handleDrop}
      />

      {isModalOpen && (
        <Modal title="Новая задача" onClose={closeModal}>
          <form onSubmit={handleCreate} noValidate>
            <TaskForm idPrefix="create" values={form} error={error} onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))} />
            {saveError && (
              <p className="field__error" role="alert">
                {saveError}
              </p>
            )}
            <div className="modal__actions">
              <Button type="button" variant="outline" className="h-10 rounded-[6px] px-3.5" onClick={closeModal} disabled={saving}>
                Отмена
              </Button>
              <Button type="submit" className="h-10 rounded-[6px] px-3.5" disabled={saving}>
                {saving ? 'Сохранение…' : 'Добавить'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {taskToComplete && (
        <Modal title="Пометить задачу как выполненную?" onClose={cancelComplete}>
          <p className="confirm__text">«{taskToComplete.title}» переместится во вкладку «Выполненные».</p>
          {completeError && (
            <p className="field__error" role="alert">
              {completeError}
            </p>
          )}
          <div className="modal__actions">
            <Button type="button" variant="outline" className="h-10 rounded-[6px] px-3.5" onClick={cancelComplete} disabled={completing}>
              Отмена
            </Button>
            <Button type="button" className="h-10 rounded-[6px] px-3.5" onClick={confirmComplete} disabled={completing}>
              {completing ? 'Сохранение…' : 'Пометить выполненной'}
            </Button>
          </div>
        </Modal>
      )}

      {taskToDelete && (
        <Modal title="Удалить задачу?" onClose={cancelDelete}>
          <p className="confirm__text">«{taskToDelete.title}» будет удалена. Действие можно отменить сразу после удаления.</p>
          {deleteError && (
            <p className="field__error" role="alert">
              {deleteError}
            </p>
          )}
          <div className="modal__actions">
            <Button type="button" variant="outline" className="h-10 rounded-[6px] px-3.5" onClick={cancelDelete} disabled={deleting}>
              Отмена
            </Button>
            <Button
              type="button"
              className="h-10 rounded-[6px] bg-destructive px-3.5 text-[14px] text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? 'Удаление…' : 'Удалить'}
            </Button>
          </div>
        </Modal>
      )}
    </main>
  )
}
