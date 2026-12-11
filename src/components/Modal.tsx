import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/**
 * Обёртка над shadcn Dialog: сохраняет прежний API (title / onClose / children),
 * чтобы сценарии приложения не менялись.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        showCloseButton
        className="gap-4 rounded-[14px] border-border bg-surface p-6 text-foreground shadow-[0_24px_48px_rgba(20,18,16,0.18)] sm:max-w-[520px]"
      >
        <DialogHeader>
          <DialogTitle className="font-serif text-[26px] leading-[30px] font-medium tracking-[-0.01em]">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}
