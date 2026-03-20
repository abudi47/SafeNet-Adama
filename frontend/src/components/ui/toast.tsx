import * as React from "react"
import { motion } from "framer-motion"
import { X, CheckCircle2, AlertTriangle, Info } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Toast as ToastType } from "./use-toast"

const DEFAULT_DURATION = 5000

const variantStyles: Record<string, { bg: string; border: string; icon: typeof Info; iconColor: string; progress: string }> = {
  default: {
    bg: "bg-card",
    border: "border-border",
    icon: Info,
    iconColor: "text-primary",
    progress: "bg-primary",
  },
  success: {
    bg: "bg-emerald-500/10 dark:bg-emerald-950/60",
    border: "border-emerald-500/30",
    icon: CheckCircle2,
    iconColor: "text-emerald-500",
    progress: "bg-emerald-500",
  },
  destructive: {
    bg: "bg-red-500/10 dark:bg-red-950/60",
    border: "border-red-500/30",
    icon: AlertTriangle,
    iconColor: "text-red-500",
    progress: "bg-red-500",
  },
  warning: {
    bg: "bg-amber-500/10 dark:bg-amber-950/60",
    border: "border-amber-500/30",
    icon: AlertTriangle,
    iconColor: "text-amber-500",
    progress: "bg-amber-500",
  },
}

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  toast: ToastType
  onDismiss: (id: string) => void
}

const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ className, toast: toastData, onDismiss, ...props }, ref) => {
    const variant = toastData.variant || "default"
    const styles = variantStyles[variant] || variantStyles.default
    const Icon = styles.icon
    const duration = toastData.duration || DEFAULT_DURATION

    return (
      <div
        ref={ref}
        className={cn(
          "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border p-4 pr-10 shadow-xl backdrop-blur-sm",
          styles.bg,
          styles.border,
          className
        )}
        {...props}
      >
        {/* Icon */}
        <div className={cn("mt-0.5 shrink-0", styles.iconColor)}>
          <Icon className="h-5 w-5" />
        </div>

        {/* Content */}
        <div className="grid gap-0.5 flex-1 min-w-0">
          {toastData.title && (
            <div className="text-sm font-semibold text-foreground">{toastData.title}</div>
          )}
          {toastData.description && (
            <div className="text-xs text-muted-foreground leading-relaxed">{toastData.description}</div>
          )}
        </div>

        {/* Close button */}
        <button
          onClick={() => onDismiss(toastData.id)}
          className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground/50 opacity-0 transition-opacity hover:text-foreground focus:opacity-100 group-hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        {/* Progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-muted/30 overflow-hidden">
          <motion.div
            className={cn("h-full origin-left", styles.progress)}
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: duration / 1000, ease: "linear" }}
            style={{ transformOrigin: "left" }}
          />
        </div>
      </div>
    )
  }
)
Toast.displayName = "Toast"

export { Toast }
