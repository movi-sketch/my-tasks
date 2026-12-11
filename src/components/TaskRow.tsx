import type { DragEvent, MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { formatDate, formatIsoDateLocal, isOverdue } from '../format'
import { PRIORITY_LABELS, type Task } from '../types'

interface TaskRowProps {
  task: Task
  isDragging: boolean
  onToggle: (id: string) => void
  onDragStart: (task: Task) => void
  onDragEnd: () => void
}

export function TaskRow({ task, isDragging, onToggle, onDragStart, onDragEnd }: TaskRowProps) {
  const navigate = useNavigate()
  const overdue = task.dueDate ? isOverdue(task.dueDate, task.done) : false
  const isExample = task.id.startsWith('demo-')
  const createdDate = formatIsoDateLocal(task.createdAt)
  const hasMeta = Boolean(task.dueDate || isExample)

  const handleOpen = (event: MouseEvent<HTMLLIElement>) => {
    const target = event.target as HTMLElement
    if (target.closest('input, button, a, [role="checkbox"]')) return
    navigate(`/task/${task.id}`)
  }

  const handleDragStart = (event: DragEvent<HTMLLIElement>) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', task.id)
    onDragStart(task)
  }

  return (
    <li
      className={`task task--clickable task--${task.priority}${task.done ? ' task--done' : ''}${
        isDragging ? ' task--dragging' : ''
      }`}
      title={`Приоритет: ${PRIORITY_LABELS[task.priority]}`}
      draggable
      onClick={handleOpen}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
    >
      <Checkbox
        className="mt-[3px] size-[18px] shrink-0 rounded-full border-[1.5px] border-checkbox-border bg-transparent data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground hover:border-checkbox-border-hover"
        checked={task.done}
        onCheckedChange={() => onToggle(task.id)}
        aria-label={`Отметить «${task.title}» выполненной`}
      />

      <div className="task__body">
        <Link className="task__title" to={`/task/${task.id}`} draggable={false}>
          {task.title}
        </Link>

        {hasMeta && (
          <div className="task__meta">
            {task.dueDate && (
              <span className={`task__due${overdue ? ' task__due--overdue' : ''}`}>
                {overdue ? 'просрочено · ' : 'до '}
                {formatDate(task.dueDate)}
              </span>
            )}
            {isExample && (
              <Badge
                variant="outline"
                className="rounded-full border-badge-border bg-badge-surface px-2 py-0.5 text-[12px] font-normal text-badge-text"
              >
                Пример
              </Badge>
            )}
          </div>
        )}

        <p className="task__created">Создано: {createdDate}</p>
      </div>
    </li>
  )
}
