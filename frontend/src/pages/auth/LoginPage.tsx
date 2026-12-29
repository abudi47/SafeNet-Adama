import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import { ChevronDown, Eye, EyeOff, Loader2, MapPin } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"

/**
 * Demo logins are for local development and review only. They are left out of
 * production builds unless VITE_SHOW_DEMO_LOGINS=true is set at build time.
 */
const SHOW_DEMO_LOGINS =
  import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_LOGINS === "true"

type DemoCredential = { station: string; badge: string; pass: string; role: string }

/** Test credentials — 3 stations: ADM-01 Central, ADM-02 East, ADM-03 West */
const STATION_TEST_CREDENTIALS: readonly DemoCredential[] = SHOW_DEMO_LOGINS ? [
  // Station 01 - Central
  { station: "Central", badge: "CMD-01", pass: "Commander@2026", role: "Commander" },
  { station: "Central", badge: "CSO-01-01", pass: "CSO@2026", role: "CSO" },
  { station: "Central", badge: "INV-01-01", pass: "Investigator@2026", role: "Investigator" },
  { station: "Central", badge: "OFF-01-01", pass: "Officer@2026", role: "Officer" },
  
  // Station 02 - East
  { station: "East", badge: "CMD-02", pass: "Commander@2026", role: "Commander" },
  { station: "East", badge: "CSO-02-01", pass: "CSO@2026", role: "CSO" },
  { station: "East", badge: "INV-02-01", pass: "Investigator@2026", role: "Investigator" },
  { station: "East", badge: "OFF-02-01", pass: "Officer@2026", role: "Officer" },
  
  // Station 03 - West
  { station: "West", badge: "CMD-03", pass: "Commander@2026", role: "Commander" },
  { station: "West", badge: "CSO-03-01", pass: "CSO@2026", role: "CSO" },
  { station: "West", badge: "INV-03-01", pass: "Investigator@2026", role: "Investigator" },
  { station: "West", badge: "OFF-03-01", pass: "Officer@2026", role: "Officer" },
  
  // City-wide Admin
  { station: "City-wide", badge: "ADM-001", pass: "Admin@2026", role: "Admin" },
] : []

export default function LoginPage() {
  /** `undefined` = no selection (Radix Select must not use "" ↔ controlled flip) */
  const [selectedStation, setSelectedStation] = useState<string | undefined>(undefined)
  const [badgeNumber, setBadgeNumber] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { t } = useTranslation()

  const applyTestCredential = (badge: string, pass: string) => {
    setBadgeNumber(badge)
    setPassword(pass)
  }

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
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.12] via-transparent to-primary/[0.08]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_100%_65%_at_18%_38%,color-mix(in_oklch,var(--primary)_16%,transparent),transparent_58%)]" />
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

        <div className="relative z-10 flex flex-1 flex-col justify-center px-10 xl:px-14 2xl:pl-16 2xl:pr-12 py-14">
          <motion.div
            className="max-w-xl w-full"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12 }}
          >
            <div className="mb-10 flex items-center gap-3.5">
              <img
                src="/logo.png"
                alt=""
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <span className="text-xl font-bold tracking-tight text-sidebar-foreground">
                {t("common.appName")}
              </span>
            </div>

            <div className="border-l-[3px] border-primary/55 pl-7 xl:pl-8">
              <h1 className="text-balance text-4xl font-bold tracking-tight text-sidebar-foreground xl:text-[2.65rem] xl:leading-[1.12]">
                <span className="block">{t("auth.loginHero.title1")}</span>
                <span className="mt-1 block">{t("auth.loginHero.title2")}</span>
                <span className="mt-1 block bg-gradient-to-r from-primary via-primary to-primary/75 bg-clip-text text-transparent">
                  {t("auth.loginHero.title3")}
                </span>
              </h1>
              <p className="mt-6 max-w-[26rem] text-base leading-relaxed text-sidebar-muted xl:text-[17px]">
                {t("auth.loginHero.subtitle")}
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-background">
        <motion.div
          className="w-full max-w-[380px] shrink-0"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-4 lg:hidden">
            <img src="/logo.png" alt="SafeNet" className="w-9 h-9 rounded-lg object-cover" />
            <span className="text-lg font-bold tracking-tight">{t("common.appFull")}</span>
          </div>

          <div className="flex justify-end mb-2">
            <LanguageSwitcher variant="outline" showLabel />
          </div>

          <div className="mb-4">
            <h2 className="text-xl font-bold tracking-tight">{t("auth.loginTitle")}</h2>
            <p className="text-muted-foreground text-sm mt-1 leading-snug">{t("auth.loginSubtitle")}</p>
          </div>

          {/* Quick Test Credentials */}
          {SHOW_DEMO_LOGINS && (
          <div className="mb-3 rounded-lg border border-primary/15 bg-primary/[0.04] p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
              Quick Test Login
            </div>
            <Select
              value={selectedStation}
              onValueChange={setSelectedStation}
              disabled={isLoading}
            >
              <SelectTrigger id="station-select" className="h-9 w-full bg-background text-sm">
                <SelectValue placeholder="Select Station & Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="central" className="text-sm font-semibold">Central Station</SelectItem>
                {STATION_TEST_CREDENTIALS.filter(c => c.station === "Central").map((cred) => (
                  <SelectItem key={cred.badge} value={cred.badge} className="text-sm pl-6">
                    {cred.role} - {cred.badge}
                  </SelectItem>
                ))}
                
                <SelectItem value="east" className="text-sm font-semibold mt-2">East Station</SelectItem>
                {STATION_TEST_CREDENTIALS.filter(c => c.station === "East").map((cred) => (
                  <SelectItem key={cred.badge} value={cred.badge} className="text-sm pl-6">
                    {cred.role} - {cred.badge}
                  </SelectItem>
                ))}
                
                <SelectItem value="west" className="text-sm font-semibold mt-2">West Station</SelectItem>
                {STATION_TEST_CREDENTIALS.filter(c => c.station === "West").map((cred) => (
                  <SelectItem key={cred.badge} value={cred.badge} className="text-sm pl-6">
                    {cred.role} - {cred.badge}
                  </SelectItem>
                ))}
                
                <SelectItem value="admin" className="text-sm font-semibold mt-2">City-wide</SelectItem>
                {STATION_TEST_CREDENTIALS.filter(c => c.station === "City-wide").map((cred) => (
                  <SelectItem key={cred.badge} value={cred.badge} className="text-sm pl-6">
                    {cred.role} - {cred.badge}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedStation && selectedStation !== "central" && selectedStation !== "east" && selectedStation !== "west" && selectedStation !== "admin" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full h-8 text-xs"
                onClick={() => {
                  const cred = STATION_TEST_CREDENTIALS.find(c => c.badge === selectedStation);
                  if (cred) applyTestCredential(cred.badge, cred.pass);
                }}
              >
                Fill Credentials
              </Button>
            )}
            
            <Collapsible>
              <CollapsibleTrigger className="flex w-full items-center gap-1 text-left text-[10px] text-muted-foreground hover:text-foreground [&[data-state=open]>svg]:rotate-180">
                <span className="underline-offset-2 hover:underline">Test Credentials Info</span>
                <ChevronDown className="w-3 h-3 shrink-0 transition-transform duration-200" />
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-1 pt-1.5">
                <p className="text-[10px] text-muted-foreground leading-snug">
                  Each station has Commander, CSO, Investigator, and Officer accounts.
                </p>
                <p className="text-[10px] text-muted-foreground/90 font-mono leading-snug">
                  All passwords follow the pattern: Role@2026
                </p>
              </CollapsibleContent>
            </Collapsible>
          </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="badge" className="text-xs">{t("auth.badgeNumber")}</Label>
              <Input
                id="badge"
                placeholder="e.g. CMD-01, CSO-01-01, INV-02-01"
                value={badgeNumber}
                onChange={(e) => {
                  setSelectedStation(undefined)
                  setBadgeNumber(e.target.value.toUpperCase())
                }}
                disabled={isLoading}
                className="h-9 text-sm"
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs">{t("auth.password")}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="h-9 pr-9 text-sm"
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

            <Button type="submit" className="w-full h-9 font-semibold text-sm" disabled={isLoading}>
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

          <p className="mt-3 text-center text-xs text-muted-foreground">
            {t("auth.forgotPassword")}{" "}
            <a href="/forgot-password" className="text-primary hover:underline font-medium">
              Reset it here
            </a>
          </p>

          {SHOW_DEMO_LOGINS && (
          <Collapsible defaultOpen={false} className="mt-4 border-t border-border pt-3">
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground [&[data-state=open]>svg]:rotate-180">
              <span>Quick Fill Buttons</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 transition-transform duration-200" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-2 pt-2">
                {/* Admin */}
                <div>
                  <p className="text-[9px] font-semibold text-muted-foreground mb-1">City-wide Admin</p>
                  <div className="grid grid-cols-1 gap-1">
                    {STATION_TEST_CREDENTIALS.filter(c => c.station === "City-wide").map((cred) => (
                      <button
                        key={cred.badge}
                        type="button"
                        onClick={() => applyTestCredential(cred.badge, cred.pass)}
                        className="flex items-center justify-between px-2 py-1.5 rounded-md text-left bg-muted/50 hover:bg-muted border border-transparent hover:border-border transition-all"
                      >
                        <span className="text-[10px] font-semibold text-primary">{cred.role}</span>
                        <span className="font-mono text-[9px] text-foreground">{cred.badge}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Central Station */}
                <div>
                  <p className="text-[9px] font-semibold text-muted-foreground mb-1">Central Station</p>
                  <div className="grid grid-cols-2 gap-1">
                    {STATION_TEST_CREDENTIALS.filter(c => c.station === "Central").map((cred) => (
                      <button
                        key={cred.badge}
                        type="button"
                        onClick={() => applyTestCredential(cred.badge, cred.pass)}
                        className="flex flex-col items-start px-2 py-1.5 rounded-md text-left bg-muted/50 hover:bg-muted border border-transparent hover:border-border transition-all"
                      >
                        <span className="text-[9px] font-semibold text-primary">{cred.role}</span>
                        <span className="font-mono text-[8px] text-foreground">{cred.badge}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* East Station */}
                <div>
                  <p className="text-[9px] font-semibold text-muted-foreground mb-1">East Station</p>
                  <div className="grid grid-cols-2 gap-1">
                    {STATION_TEST_CREDENTIALS.filter(c => c.station === "East").map((cred) => (
                      <button
                        key={cred.badge}
                        type="button"
                        onClick={() => applyTestCredential(cred.badge, cred.pass)}
                        className="flex flex-col items-start px-2 py-1.5 rounded-md text-left bg-muted/50 hover:bg-muted border border-transparent hover:border-border transition-all"
                      >
                        <span className="text-[9px] font-semibold text-primary">{cred.role}</span>
                        <span className="font-mono text-[8px] text-foreground">{cred.badge}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* West Station */}
                <div>
                  <p className="text-[9px] font-semibold text-muted-foreground mb-1">West Station</p>
                  <div className="grid grid-cols-2 gap-1">
                    {STATION_TEST_CREDENTIALS.filter(c => c.station === "West").map((cred) => (
                      <button
                        key={cred.badge}
                        type="button"
                        onClick={() => applyTestCredential(cred.badge, cred.pass)}
                        className="flex flex-col items-start px-2 py-1.5 rounded-md text-left bg-muted/50 hover:bg-muted border border-transparent hover:border-border transition-all"
                      >
                        <span className="text-[9px] font-semibold text-primary">{cred.role}</span>
                        <span className="font-mono text-[8px] text-foreground">{cred.badge}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-[9px] text-muted-foreground/70 text-center mt-2 leading-tight">
                Click any button to fill credentials, then click Sign In
              </p>
            </CollapsibleContent>
          </Collapsible>
          )}
        </motion.div>
      </div>
    </div>
  )
}
