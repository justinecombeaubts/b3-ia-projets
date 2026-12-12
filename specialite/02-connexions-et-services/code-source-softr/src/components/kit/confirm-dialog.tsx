import type { RefObject } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog.tsx'

/**
 * A question before something that cannot be undone: a delete, discarding a form. The destructive
 * choice is the action; while it runs, neither button works and the dialog stays open.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Supprimer',
  cancelLabel = 'Annuler',
  pending = false,
  finalFocus,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  /** True while the action runs, which holds the dialog open and the buttons still. */
  pending?: boolean
  /** Where focus goes once the dialog closes. Left out, it returns to where it was. */
  finalFocus?: RefObject<HTMLElement | null>
  onConfirm: () => void
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <AlertDialogContent
        data-kit="confirm-dialog"
        finalFocus={finalFocus}
        className="w-[calc(100vw-2rem)] max-w-[32rem] min-w-0 overflow-hidden p-5 sm:p-6"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description === undefined ? null : (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="flex w-full min-w-0 flex-col-reverse items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <AlertDialogCancel
            disabled={pending}
            className="h-auto min-h-9 w-full min-w-0 whitespace-normal break-words px-3 py-2 sm:w-auto"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-auto min-h-9 w-full min-w-0 whitespace-normal break-words px-3 py-2 sm:w-auto"
            disabled={pending}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
