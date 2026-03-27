import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import { Shield, Eye, EyeOff, Loader2 } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"

export default function LoginPage() {
  const [badgeNumber, setBadgeNumber] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { t } = useTranslation()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!badgeNumber || !password) return

    setIsLoading(true)
    try {
      await login(badgeNumber, password)
      toast({ title: "Welcome back!", description: "Login successful.", variant: "success" })
      navigate("/dashboard", { replace: true })
    } catch (err: any) {
      const msg = err.response?.data?.message || "Login failed. Please try again."
      toast({ title: "Authentication Failed", description: msg, variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel - decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-sidebar-background">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-primary/5" />
        <div className="absolute inset-0">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-primary/10 blur-3xl"
              style={{
                width: `${200 + i * 100}px`,
                height: `${200 + i * 100}px`,
                left: `${10 + i * 15}%`,
                top: `${10 + i * 12}%`,
              }}
              animate={{
                x: [0, 30, -20, 0],
                y: [0, -20, 30, 0],
                scale: [1, 1.1, 0.95, 1],
              }}
              transition={{
                duration: 10 + i * 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
        <div className="relative z-10 flex flex-col justify-end p-12 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="flex items-center gap-3 mb-8">
              <img src="/logo.png" alt="SafeNet" className="w-12 h-12 rounded-xl object-cover" />
              <span className="text-2xl font-bold text-sidebar-foreground tracking-tight">
                {t("common.appName")}
              </span>
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold text-sidebar-foreground leading-tight mb-4">
              Urban Police
              <br />
              Integrated Information
              <br />
              System
            </h1>
            <p className="text-sidebar-muted text-lg max-w-md">
              Empowering Adama City Police with intelligent crime management,
              real-time coordination, and data-driven decision making.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-background">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img src="/logo.png" alt="SafeNet" className="w-10 h-10 rounded-xl object-cover" />
            <span className="text-xl font-bold tracking-tight">{t("common.appFull")}</span>
          </div>

          <div className="flex justify-end mb-4">
            <LanguageSwitcher variant="outline" showLabel />
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">{t("auth.loginTitle")}</h2>
            <p className="text-muted-foreground mt-2">{t("auth.loginSubtitle")}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="badge">{t("auth.badgeNumber")}</Label>
              <Input
                id="badge"
                placeholder="e.g. POL-001"
                value={badgeNumber}
                onChange={(e) => setBadgeNumber(e.target.value.toUpperCase())}
                disabled={isLoading}
                className="h-11"
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("auth.password")}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="h-11 pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full h-11 font-semibold" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("auth.signingIn")}
                </>
              ) : (
                t("auth.signIn")
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t("auth.forgotPassword")}{" "}
            <a href="/forgot-password" className="text-primary hover:underline font-medium">
              Reset it here
            </a>
          </p>

          {/* Dev/Test Quick Login */}
          <div className="mt-8 pt-5 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground mb-3 text-center uppercase tracking-wider">
              {t("auth.testAccounts")}
            </p>
            <div className="grid grid-cols-1 gap-1.5 max-h-[220px] overflow-y-auto pr-1">
              {[
                { badge: "POL-001", pass: "Admin@2026", role: "Admin", name: "Dawit Mengistu" },
                { badge: "POL-002", pass: "Commander@2026", role: "Commander", name: "Ibrahim Hassan" },
                { badge: "POL-010", pass: "CsoUser@2026", role: "CSO", name: "Meron Tadesse" },
                { badge: "POL-042", pass: "Investigator@2026", role: "Investigator", name: "Sara Bekele" },
                { badge: "POL-067", pass: "Officer@2026", role: "Officer", name: "Alemu Worku" },
              ].map((cred) => (
                <button
                  key={cred.badge}
                  type="button"
                  onClick={() => { setBadgeNumber(cred.badge); setPassword(cred.pass) }}
                  className="flex items-center justify-between w-full px-3 py-2 rounded-lg text-left text-sm bg-muted/50 hover:bg-muted border border-transparent hover:border-border transition-all group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[10px] font-bold uppercase text-primary shrink-0">{cred.role}</span>
                    <span className="text-muted-foreground truncate text-xs">{cred.name}</span>
                  </div>
                  <code className="text-[11px] font-mono text-muted-foreground group-hover:text-foreground shrink-0 ml-2">
                    {cred.badge}
                  </code>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground/60 text-center mt-2">
              Click any account to fill credentials, then press Sign In
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
