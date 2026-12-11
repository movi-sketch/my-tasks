import { TriangleAlert, X } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useTasks } from '../context/TasksContext'
import type { StorageIssue } from '../storage'

const MESSAGES: Record<StorageIssue, string> = {
  unavailable:
    'Не удалось загрузить данные из Supabase. Проверьте интернет и повторите попытку.',
  corrupted:
    'Локальные задачи не удалось прочитать. Повреждённая копия сохранена в браузере (todo.v1.tasks.broken).',
  partial: 'Часть локальных задач не удалось прочитать — они пропущены, остальные загружены.',
  'write-failed': 'Не удалось сохранить изменения в Supabase. Проверьте соединение.',
  'not-configured':
    'Supabase не настроен: заполните VITE_SUPABASE_URL и VITE_SUPABASE_PUBLISHABLE_KEY в .env.local.',
}

export function StorageNotice() {
  const { storageIssue, dismissStorageIssue } = useTasks()
  if (!storageIssue) return null

  return (
    <Alert
      className="relative mx-auto mt-5 grid w-[calc(100%_-_40px)] max-w-[720px] grid-cols-[auto_1fr] items-start gap-3 rounded-[10px] border-badge-border bg-badge-surface px-3.5 py-3 text-badge-text"
      role="alert"
    >
      <TriangleAlert className="mt-0.5 size-4" aria-hidden="true" />
      <AlertDescription className="pr-8 text-[13.5px] leading-[1.45] text-badge-text">
        {MESSAGES[storageIssue]}
      </AlertDescription>
      <button
        type="button"
        onClick={dismissStorageIssue}
        aria-label="Скрыть предупреждение"
        className="absolute top-3 right-3 rounded-[6px] p-0.5 text-badge-text/70 transition-colors hover:text-badge-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </Alert>
  )
}
