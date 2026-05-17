import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl"

const sizeMap: Record<SpinnerSize, string> = {
  xs: "h-3 w-3",
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
  xl: "h-12 w-12",
}

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  size?: SpinnerSize
}

/**
 * Standardized loading spinner. Built on lucide's Loader2 + Tailwind so it
 * inherits theme colors (text-primary by default) and stays consistent
 * across the app. Replace ad-hoc `<div className="animate-spin ...">`
 * placeholders with this component.
 */
export function Spinner({ size = "md", className, ...props }: SpinnerProps) {
  return (
    <Loader2
      role="status"
      aria-label="Loading"
      className={cn("animate-spin text-primary", sizeMap[size], className)}
      {...props}
    />
  )
}

/**
 * Block-level loader with optional label, intended for centered loading
 * states inside cards, suspense fallbacks, etc.
 */
export function LoaderBlock({
  label,
  size = "lg",
  className,
}: {
  label?: string
  size?: SpinnerSize
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-10", className)}>
      <Spinner size={size} />
      {label && <p className="text-xs text-muted-foreground animate-pulse">{label}</p>}
    </div>
  )
}
