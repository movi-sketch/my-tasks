import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Filter } from '../types'

interface StatusTabsProps {
  value: Filter
  counts: Record<Filter, number>
  onChange: (filter: Filter) => void
}

const TABS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'active', label: 'Активные' },
  { id: 'done', label: 'Выполненные' },
]

export function StatusTabs({ value, counts, onChange }: StatusTabsProps) {
  return (
    <Tabs className="w-full" value={value} onValueChange={(next) => onChange(next as Filter)}>
      <TabsList className="h-10 w-full gap-0 rounded-[10px] border border-border bg-transparent p-[3px]" aria-label="Фильтр по статусу">
        {TABS.map((tab) => (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            className="h-[34px] flex-1 justify-center gap-1.5 rounded-[6px] px-2 text-[13px] font-medium text-text-secondary data-[state=active]:border-border data-[state=active]:bg-surface data-[state=active]:text-foreground"
          >
            {tab.label}
            <span className="text-[12px] text-text-muted">{counts[tab.id]}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
