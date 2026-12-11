import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PRIORITIES, PRIORITY_LABELS, type Priority } from '../types'

export interface TaskFormValues {
  title: string
  description: string
  priority: Priority
  dueDate: string
}

export const EMPTY_FORM: TaskFormValues = {
  title: '',
  description: '',
  priority: 'normal',
  dueDate: '',
}

interface TaskFormProps {
  idPrefix: string
  values: TaskFormValues
  error: string
  onChange: (patch: Partial<TaskFormValues>) => void
}

const FIELD_LABEL = 'text-[11px] font-medium uppercase tracking-[0.08em] text-text-secondary'
const FIELD_INPUT = 'h-10 rounded-[6px] border border-transparent bg-surface-muted px-3 text-[15px] text-foreground'

export function TaskForm({ idPrefix, values, error, onChange }: TaskFormProps) {
  return (
    <div className="form">
      <div className="field">
        <Label className={FIELD_LABEL} htmlFor={`${idPrefix}-title`}>
          Название
        </Label>
        <Input
          id={`${idPrefix}-title`}
          className={`${FIELD_INPUT} aria-invalid:border-destructive`}
          type="text"
          value={values.title}
          placeholder="Например, сдать отчёт за квартал"
          aria-invalid={Boolean(error)}
          autoFocus
          onChange={(event) => onChange({ title: event.target.value })}
        />
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="field">
        <Label className={FIELD_LABEL} htmlFor={`${idPrefix}-description`}>
          Описание
        </Label>
        <Textarea
          id={`${idPrefix}-description`}
          className={`${FIELD_INPUT} min-h-[76px] resize-y py-2`}
          rows={3}
          value={values.description}
          placeholder="Детали, ссылки, заметки"
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </div>

      <div className="form__row">
        <div className="field">
          <Label className={FIELD_LABEL} htmlFor={`${idPrefix}-priority`}>
            Приоритет
          </Label>
          <Select value={values.priority} onValueChange={(next) => onChange({ priority: next as Priority })}>
            <SelectTrigger
              id={`${idPrefix}-priority`}
              className="h-10 w-full rounded-[6px] border-transparent bg-surface-muted px-3 text-[15px] text-foreground"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-[10px] border-border bg-surface">
              {PRIORITIES.map((priority) => (
                <SelectItem key={priority} value={priority} className="text-[14px] focus:bg-surface-muted">
                  {PRIORITY_LABELS[priority]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="field">
          <Label className={FIELD_LABEL} htmlFor={`${idPrefix}-due`}>
            Срок
          </Label>
          <Input
            id={`${idPrefix}-due`}
            className={`${FIELD_INPUT} [color-scheme:light]`}
            type="date"
            value={values.dueDate}
            onChange={(event) => onChange({ dueDate: event.target.value })}
          />
        </div>
      </div>
    </div>
  )
}
