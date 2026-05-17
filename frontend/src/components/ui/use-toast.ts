import * as React from "react"
import { toast as sonnerToast } from "sonner"

/**
 * Backwards-compatible toast shim, backed by `sonner`.
 *
 * The previous in-house toast system was replaced by `sonner` (see
 * `./toaster.tsx`). To avoid touching ~25 pages that already call
 * `useToast()` / `toast({ title, description, variant })`, this module
 * keeps the exact same surface and forwards every call to `sonner`.
 *
 * For new code prefer importing directly from `sonner`:
 *
 *   import { toast } from "sonner"
 *   toast.success("Saved")
 *   toast.promise(api.assign(...), { loading: ..., success: ..., error: ... })
 */

export type ToastVariant = "default" | "destructive" | "success" | "warning"

export type Toast = {
  id: string | number
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

type ToastInput = {
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

function toast(props: ToastInput): string | number {
  const { title, description, variant = "default", duration } = props
  const message = title ?? description ?? ""
  const opts = {
    description: title ? description : undefined,
    duration,
  }

  switch (variant) {
    case "success":
      return sonnerToast.success(message, opts)
    case "destructive":
      return sonnerToast.error(message, opts)
    case "warning":
      return sonnerToast.warning(message, opts)
    default:
      return sonnerToast(message, opts)
  }
}

function dismiss(toastId?: string | number) {
  sonnerToast.dismiss(toastId)
}

function useToast() {
  // The old API exposed `{ toasts, toast, dismiss }`. `sonner` manages its
  // own state internally, so `toasts` is intentionally an empty array kept
  // for backwards compatibility with any consumer that still destructures it.
  return React.useMemo(
    () => ({
      toasts: [] as Toast[],
      toast,
      dismiss,
    }),
    []
  )
}

export { useToast, toast, dismiss }
