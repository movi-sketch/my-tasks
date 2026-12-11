import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { EMPTY_FORM, TaskForm, type TaskFormValues } from '../components/TaskForm'
import { useTasks, type RemovedTask } from '../context/TasksContext'
import { useToast } from '../context/ToastContext'
import { formatDate, formatIsoDateLocal } from '../format'

const ACTION = 'h-10 rounded-[6px] px-3.5 text-[14px]'

export default function TaskDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { getTask, updateTask, toggleTask, removeTask, restoreTask } = useTasks()
  const { showToast } = useToast()

  const task = getTask(id)

  const [form, setForm] = useState<TaskFormValues>(() =>
    task
      ? {
          title: task.title,
          description: task.description,
          priority: task.priority,
          dueDate: task.dueDate ?? '',
        }
      : EMPTY_FORM,
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [confirmComplete, setConfirmComplete] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [completeError, setCompleteError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Переход /task/a → /task/b не перемонтирует компонент: сбрасываем форму,
  // иначе под заголовком B останутся поля задачи A.
  const taskId = task?.id
  useEffect(() => {
    if (!task) return
    setForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate ?? '',
    })
    setError('')
    setSaveError('')
    setConfirmComplete(false)
    setCompleteError('')
    setConfirmDelete(false)
    setDeleteError('')
  }, [taskId])

  if (!task) {
    return (
      <main className="page">
        <EmptyState
          title="Задача не найдена"
          hint="Возможно, её удалили. Вернитесь к списку задач."
          action={
            <Link className={buttonVariants({ size: 'lg', className: ACTION })} to="/">
              К списку задач
            </Link>
          }
        />
      </main>
    )
  }

  const isDirty =
    form.title !== task.title ||
    form.description !== task.description ||
    form.priority !== task.priority ||
    form.dueDate !== (task.dueDate ?? '')

  const confirmDiscard = () =>
    !isDirty || window.confirm('Есть несохранённые изменения. Выйти без сохранения?')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    if (!form.title.trim()) {
      setError('Введите название задачи')
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      await updateTask(task.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        dueDate: form.dueDate || null,
      })
      showToast('Изменения сохранены')
      navigate('/')
    } catch (cause) {
      // Форма остаётся заполненной — можно нажать «Сохранить» ещё раз.
      setSaveError(
        cause instanceof Error && cause.message
          ? cause.message
          : 'Не удалось сохранить изменения',
      )
    } finally {
      setSaving(false)
    }
  }

  const uncompleteTask = async () => {
    try {
      await toggleTask(task.id)
      showToast('Отметка снята')
    } catch (cause) {
      showToast(
        cause instanceof Error ? cause.message : 'Не удалось сохранить отметку',
        { label: 'Повторить', onClick: () => void uncompleteTask() },
      )
    }
  }

  const cancelComplete = () => {
    if (completing) return
    setConfirmComplete(false)
    setCompleteError('')
  }

  const confirmTaskComplete = async () => {
    if (completing) return
    setCompleting(true)
    setCompleteError('')
    try {
      const outcome = await toggleTask(task.id)
      setConfirmComplete(false)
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

  const handleDelete = () => {
    setConfirmDelete(true)
    setDeleteError('')
  }

  const cancelDelete = () => {
    if (deleting) return
    setConfirmDelete(false)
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

  const handleConfirmDelete = async () => {
    if (deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      const removed = await removeTask(task.id)
      setConfirmDelete(false)
      if (removed) {
        showToast('Задача удалена', { label: 'Отменить', onClick: () => void undoRemove(removed) })
      }
      navigate('/')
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

  const handleCancel = () => {
    if (confirmDiscard()) navigate('/')
  }

  return (
    <main className="page">
      <nav className="breadcrumbs">
        <Link
          className="link"
          to="/"
          onClick={(event) => {
            if (!confirmDiscard()) event.preventDefault()
          }}
        >
          ← К списку задач
        </Link>
      </nav>

      <header className="page__header page__header--detail">
        <div>
          <h1 className="page__title">{task.title}</h1>
          <p className="page__subtitle">
            Создана: {formatIsoDateLocal(task.createdAt)}
            {task.dueDate ? ` · Срок: ${formatDate(task.dueDate)}` : ' · Срок не задан'}
          </p>
        </div>
        <Label className="toggle" htmlFor="task-done">
          <Checkbox
            id="task-done"
            className="size-[18px] rounded-full border-[1.5px] border-checkbox-border bg-transparent data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground hover:border-checkbox-border-hover"
            checked={task.done}
            onCheckedChange={() => {
              if (task.done) void uncompleteTask()
              else {
                setConfirmComplete(true)
                setCompleteError('')
              }
            }}
          />
          <span>Выполнено</span>
        </Label>
      </header>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <TaskForm idPrefix="edit" values={form} error={error} onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))} />

        {saveError && (
          <p className="field__error" role="alert">
            {saveError}
          </p>
        )}

        <div className="card__actions">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-[6px] border-destructive/40 px-3.5 text-[14px] text-destructive hover:bg-priority-high-surface hover:text-destructive"
            onClick={handleDelete}
            disabled={saving || deleting}
          >
            Удалить
          </Button>
          <div className="card__actions-right">
            <Button type="button" variant="outline" className={ACTION} onClick={handleCancel} disabled={saving}>
              Отмена
            </Button>
            <Button type="submit" className={ACTION} disabled={saving}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </Button>
          </div>
        </div>
      </form>

      {confirmComplete && (
        <Modal title="Пометить задачу как выполненную?" onClose={cancelComplete}>
          <p className="confirm__text">«{task.title}» переместится во вкладку «Выполненные».</p>
          {completeError && (
            <p className="field__error" role="alert">
              {completeError}
            </p>
          )}
          <div className="modal__actions">
            <Button type="button" variant="outline" className={ACTION} onClick={cancelComplete} disabled={completing}>
              Отмена
            </Button>
            <Button type="button" className={ACTION} onClick={confirmTaskComplete} disabled={completing}>
              {completing ? 'Сохранение…' : 'Пометить выполненной'}
            </Button>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Удалить задачу?" onClose={cancelDelete}>
          <p className="confirm__text">
            «{task.title}» будет удалена. Действие можно отменить сразу после удаления.
          </p>
          {deleteError && (
            <p className="field__error" role="alert">
              {deleteError}
            </p>
          )}
          <div className="modal__actions">
            <Button type="button" variant="outline" className={ACTION} onClick={cancelDelete} disabled={deleting}>
              Отмена
            </Button>
            <Button
              type="button"
              className={`${ACTION} bg-destructive text-destructive-foreground hover:bg-destructive/90`}
              onClick={handleConfirmDelete}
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
