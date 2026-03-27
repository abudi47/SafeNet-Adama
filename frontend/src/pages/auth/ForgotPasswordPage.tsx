import { useState } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { Shield, ArrowLeft, Loader2, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { authAPI } from "@/lib/api"
import { useTranslation } from "react-i18next"
import LanguageSwitcher from "@/components/LanguageSwitcher"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { toast } = useToast()
  const { t } = useTranslation()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setIsLoading(true)
    try {
      await authAPI.forgotPassword(email)
      setSent(true)
      toast({ title: "Email sent", description: "Check your inbox for the reset link.", variant: "success" })
    } catch {
      toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <motion.div
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="SafeNet" className="w-10 h-10 rounded-xl object-cover" />
            <span className="text-xl font-bold tracking-tight">{t("common.appFull")}</span>
          </div>
          <LanguageSwitcher variant="outline" />
        </div>

        {!sent ? (
          <>
            <h2 className="text-2xl font-bold tracking-tight mb-2">{t("auth.forgotTitle")}</h2>
            <p className="text-muted-foreground mb-8">
              {t("auth.forgotSubtitle")}
            </p>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">{t("auth.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="officer@police.gov.et"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="h-11"
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full h-11" disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}
                {t("auth.sendResetLink")}
              </Button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-success" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-2">Check your email</h2>
            <p className="text-muted-foreground">
              If an account exists with that email, you'll receive a password reset link shortly.
            </p>
          </div>
        )}

        <Link
          to="/login"
          className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("auth.backToLogin")}
        </Link>
      </motion.div>
    </div>
  )
}
