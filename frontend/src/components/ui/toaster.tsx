import { AnimatePresence, motion } from "framer-motion"

import { useToast } from "./use-toast"
import { Toast } from "./toast"

export function Toaster() {
  const { toasts, dismiss } = useToast()

  return (
    <div className="fixed top-0 right-0 z-[100] flex max-h-screen w-full flex-col gap-2 p-4 sm:max-w-[400px] pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 100, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95, transition: { duration: 0.15 } }}
            transition={{ type: "spring" as const, stiffness: 400, damping: 30 }}
          >
            <Toast toast={t} onDismiss={dismiss} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
