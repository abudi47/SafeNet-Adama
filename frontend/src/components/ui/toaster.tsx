import { Toaster as SonnerToaster } from "sonner"
import { useTheme } from "@/contexts/ThemeContext"

/**
 * App-wide toast renderer, backed by `sonner`.
 *
 * Themed via Tailwind tokens (--card, --border, --foreground, ...)
 * so it blends with the rest of the SafeNet UI in both light and
 * dark modes. The legacy `useToast({ title, description, variant })`
 * API in `./use-toast.ts` is preserved as a thin shim that forwards
 * to `sonner`, so existing pages keep working unchanged.
 */
export function Toaster() {
  const { resolvedTheme } = useTheme()

  return (
    <SonnerToaster
      position="top-right"
      richColors
      closeButton
      expand
      theme={resolvedTheme}
      duration={5000}
      visibleToasts={5}
      offset={16}
      gap={10}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card group-[.toaster]:text-foreground " +
            "group-[.toaster]:border-border group-[.toaster]:shadow-xl " +
            "group-[.toaster]:rounded-xl group-[.toaster]:backdrop-blur-sm",
          title: "text-sm font-semibold",
          description: "group-[.toast]:text-muted-foreground text-xs leading-relaxed",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground rounded-md",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground rounded-md",
          closeButton:
            "group-[.toast]:bg-card group-[.toast]:border-border group-[.toast]:text-muted-foreground hover:group-[.toast]:text-foreground",
        },
      }}
    />
  )
}
