import * as React from "react"

const TOAST_LIMIT = 5
const TOAST_REMOVE_DELAY = 5000

export type ToastVariant = "default" | "destructive" | "success" | "warning"

export type Toast = {
  id: string
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

type ToastAction =
  | { type: "ADD_TOAST"; toast: Toast }
  | { type: "DISMISS_TOAST"; toastId: string }
  | { type: "REMOVE_TOAST"; toastId: string }

let count = 0

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER
  return count.toString()
}

const listeners: Array<(toasts: Toast[]) => void> = []
let memoryState: Toast[] = []

function dispatch(action: ToastAction) {
  switch (action.type) {
    case "ADD_TOAST":
      memoryState = [action.toast, ...memoryState].slice(0, TOAST_LIMIT)
      break
    case "DISMISS_TOAST":
      memoryState = memoryState.filter((t) => t.id !== action.toastId)
      break
    case "REMOVE_TOAST":
      memoryState = memoryState.filter((t) => t.id !== action.toastId)
      break
  }
  listeners.forEach((listener) => listener([...memoryState]))
}

type ToastInput = {
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

function toast(props: ToastInput) {
  const id = genId()
  const duration = props.duration ?? TOAST_REMOVE_DELAY

  dispatch({
    type: "ADD_TOAST",
    toast: { ...props, id, duration },
  })

  setTimeout(() => {
    dispatch({ type: "REMOVE_TOAST", toastId: id })
  }, duration)

  return id
}

function dismiss(toastId: string) {
  dispatch({ type: "DISMISS_TOAST", toastId })
}

function useToast() {
  const [toasts, setToasts] = React.useState<Toast[]>(memoryState)

  React.useEffect(() => {
    listeners.push(setToasts)
    return () => {
      const index = listeners.indexOf(setToasts)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }, [])

  return {
    toasts,
    toast,
    dismiss,
  }
}

export { useToast, toast, dismiss }
