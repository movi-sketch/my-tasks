import { createContext, useCallback, useContext, type ReactNode } from 'react'
import { ToastAction } from '@/components/ui/toast'
import { useToast as useToastQueue } from '@/hooks/use-toast'

export interface ToastActionButton {
  label: string
  onClick: () => void
}

interface ToastContextValue {
  showToast: (text: string, action?: ToastActionButton) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const DURATION_WITH_ACTION = 7000
const DURATION_PLAIN = 2600

/**
 * Сохраняет прежний API showToast(text, action), внутри использует Toast из shadcn.
 * Сам рендер очереди — <Toaster /> в App.tsx.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { toast } = useToastQueue()

  const showToast = useCallback(
    (text: string, action?: ToastActionButton) => {
      toast({
        title: text,
        duration: action ? DURATION_WITH_ACTION : DURATION_PLAIN,
        action: action ? (
          <ToastAction
            altText={action.label}
            onClick={action.onClick}
            className="border-0 bg-transparent px-2 text-[14px] font-medium text-primary-soft hover:bg-primary-soft/10"
          >
            {action.label}
          </ToastAction>
        ) : undefined,
      })
    },
    [toast],
  )

  return <ToastContext.Provider value={{ showToast }}>{children}</ToastContext.Provider>
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast должен использоваться внутри ToastProvider')
  return context
}
