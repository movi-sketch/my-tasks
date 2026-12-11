import type { DragEvent } from 'react'

interface TrashZoneProps {
  isDragging: boolean
  isOver: boolean
  onOverChange: (isOver: boolean) => void
  onDrop: (event: DragEvent<HTMLDivElement>) => void
}

export function TrashZone({ isDragging, isOver, onOverChange, onDrop }: TrashZoneProps) {
  const className = [
    'trash',
    isDragging ? 'trash--visible' : '',
    isOver ? 'trash--over' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={className}
      title="Перетащите задачу сюда, чтобы удалить"
      aria-hidden="true"
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        onOverChange(true)
      }}
      onDragLeave={() => onOverChange(false)}
      onDrop={(event) => {
        event.preventDefault()
        onOverChange(false)
        onDrop(event)
      }}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M6 6l1 14h10l1-14" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
      </svg>
    </div>
  )
}
