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
import { useTasks } from '../context/TasksContext'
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
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setError('')
  }

  const handleCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Защита от двойного клика/двойного Enter: ref срабатывает синхронно.
    if (submittingRef.current) return

    if (!form.title.trim()) {
      setError('Введите название задачи')
      return
    }

    submittingRef.current = true
    addTask({
      title: form.title,
      description: form.description,
      priority: form.priority,
      dueDate: form.dueDate || null,
    })
    closeModal()
  }

  /** Снятие отметки — сразу; постановка «выполнено» — через подтверждение. */
  const handleToggle = (id: string) => {
    const task = tasks.find((item) => item.id === id)
    if (!task) return
    if (task.done) {
      toggleTask(id)
      return
    }
    setTaskToComplete(task)
  }

  const cancelComplete = () => setTaskToComplete(null)

  const confirmComplete = () => {
    if (!taskToComplete) return
    const outcome = toggleTask(taskToComplete.id)
    setTaskToComplete(null)
    if (outcome.levelUp) showToast(`Новый уровень: ${outcome.levelUp}`)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    const id = event.dataTransfer.getData('text/plain') || draggedTask?.id
    setDraggedTask(null)
    if (!id) return
    const task = tasks.find((item) => item.id === id)
    if (task) setTaskToDelete(task)
  }

  const cancelDelete = () => setTaskToDelete(null)

  const confirmDelete = () => {
    if (!taskToDelete) return
    const removed = removeTask(taskToDelete.id)
    setTaskToDelete(null)
    if (removed) showToast('Задача удалена', { label: 'Отменить', onClick: () => restoreTask(removed) })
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
            <div className="modal__actions">
              <Button type="button" variant="outline" className="h-10 rounded-[6px] px-3.5" onClick={closeModal}>
                Отмена
              </Button>
              <Button type="submit" className="h-10 rounded-[6px] px-3.5">
                Добавить
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {taskToComplete && (
        <Modal title="Пометить задачу как выполненную?" onClose={cancelComplete}>
          <p className="confirm__text">«{taskToComplete.title}» переместится во вкладку «Выполненные».</p>
          <div className="modal__actions">
            <Button type="button" variant="outline" className="h-10 rounded-[6px] px-3.5" onClick={cancelComplete}>
              Отмена
            </Button>
            <Button type="button" className="h-10 rounded-[6px] px-3.5" onClick={confirmComplete}>
              Пометить выполненной
            </Button>
          </div>
        </Modal>
      )}

      {taskToDelete && (
        <Modal title="Удалить задачу?" onClose={cancelDelete}>
          <p className="confirm__text">«{taskToDelete.title}» будет удалена. Действие можно отменить сразу после удаления.</p>
          <div className="modal__actions">
            <Button type="button" variant="outline" className="h-10 rounded-[6px] px-3.5" onClick={cancelDelete}>
              Отмена
            </Button>
            <Button
              type="button"
              className="h-10 rounded-[6px] bg-destructive px-3.5 text-[14px] text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Удалить
            </Button>
          </div>
        </Modal>
      )}
    </main>
  )
}
