import { useEffect } from 'react'
import type { RefObject } from 'react'

export function useModalDialog(
  open: boolean,
  dialogRef: RefObject<HTMLDialogElement | null>,
) {
  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return

    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')

    return () => {
      if (!dialog.open) return
      if (typeof dialog.close === 'function') dialog.close()
      else dialog.removeAttribute('open')
    }
  }, [open, dialogRef])
}
