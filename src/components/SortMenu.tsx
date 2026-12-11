import { ChevronDown, Menu } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { SortMode } from '../types'

interface SortMenuProps {
  value: SortMode
  onChange: (mode: SortMode) => void
}

const OPTIONS: { id: SortMode; label: string }[] = [
  { id: 'urgent', label: 'Сначала срочные' },
  { id: 'newest', label: 'Сначала новые' },
]

export function SortMenu({ value, onChange }: SortMenuProps) {
  const current = OPTIONS.find((option) => option.id === value) ?? OPTIONS[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-surface px-3 text-[13px] font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={`Сортировка: ${current.label}`}
      >
        <span className="inline-flex items-center gap-2">
          <Menu className="size-4 text-text-secondary" aria-hidden="true" />
          {current.label}
        </span>
        <ChevronDown className="size-4 text-text-secondary" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[240px] rounded-[10px] border-border bg-surface p-1.5 shadow-none">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as SortMode)}>
          {OPTIONS.map((option) => (
            <DropdownMenuRadioItem
              key={option.id}
              value={option.id}
              className="rounded-[6px] py-2 text-[15px] data-[state=checked]:font-medium data-[state=checked]:text-primary-text focus:bg-surface-muted focus:text-foreground"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
