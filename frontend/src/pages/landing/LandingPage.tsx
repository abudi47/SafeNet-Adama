import { useState, useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "framer-motion"
import {
  Shield, ArrowRight, FileText, Search, Bell, MapPin,
  BarChart3, Fingerprint, Phone, Mail, MapPinned,
  ChevronRight, CheckCircle2, Clock, Users, Lock,
  Radio, Flame, Eye, Zap, Globe, ChevronDown,
  Menu, X, AlertTriangle, Sun, Moon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { publicAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { useTheme } from "@/contexts/ThemeContext"
import LanguageSwitcher from "@/components/LanguageSwitcher"

/* ── Animated counter ── */
function Counter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })

  useEffect(() => {
    if (!isInView) return
    let start = 0
    const duration = 2000
    const step = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      setCount(Math.floor(progress * value))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [isInView, value])

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>
}

/* ── Section wrapper with reveal animation ── */
function Section({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })
  return (
    <motion.section
      ref={ref}
      id={id}
      initial={{ opacity: 0, y: 60 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.section>
  )
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [trackNumber, setTrackNumber] = useState("")
  const [trackResult, setTrackResult] = useState<any>(null)
  const [trackLoading, setTrackLoading] = useState(false)
  const { toast } = useToast()
  const navigate = useNavigate()
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()

  const features = [
    { icon: FileText, title: t("features.caseManagement"), desc: t("features.caseManagementDesc") },
    { icon: Search, title: t("features.evidenceTracking"), desc: t("features.evidenceTrackingDesc") },
    { icon: Bell, title: t("features.realTimeAlerts"), desc: t("features.realTimeAlertsDesc") },
    { icon: MapPin, title: t("features.patrolTracking"), desc: t("features.patrolTrackingDesc") },
    { icon: Flame, title: t("features.crimeHotspotAI"), desc: t("features.crimeHotspotAIDesc") },
    { icon: Fingerprint, title: t("features.identityVerification"), desc: t("features.identityVerificationDesc") },
    { icon: BarChart3, title: t("features.analytics"), desc: t("features.analyticsDesc") },
    { icon: Lock, title: t("features.roleBasedAccess"), desc: t("features.roleBasedAccessDesc") },
  ]

  const stats = [
    { value: 4, suffix: "+", label: t("landing.stationsConnected") },
    { value: 100, suffix: "+", label: t("landing.officersConnected") },
    { value: 24, suffix: "/7", label: t("landing.monitoring") },
    { value: 99, suffix: "%", label: t("landing.uptime") },
  ]

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark")

  const { scrollYProgress } = useScroll()
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0])
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.95])

  const handleTrackCase = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trackNumber.trim()) return
    setTrackLoading(true)
    setTrackResult(null)
    try {
      const { data } = await publicAPI.trackCase(trackNumber.trim())
      setTrackResult(data.data)
    } catch {
      toast({ title: "Not Found", description: "No case found with that number.", variant: "destructive" })
    } finally {
      setTrackLoading(false)
    }
  }

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* ══════════ NAVBAR ══════════ */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5">
              <img src="/logo.png" alt="SafeNet" className="w-9 h-9 rounded-lg object-cover" />
              <span className="text-lg font-bold tracking-tight">SafeNet</span>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              <button onClick={() => scrollTo("features")} className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50">{t("landing.features")}</button>
              <button onClick={() => scrollTo("services")} className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50">{t("landing.services")}</button>
              <Link to="/wanted" className="px-3 py-2 text-sm font-medium text-destructive hover:text-destructive/80 transition-colors rounded-lg hover:bg-destructive/5">{t("landing.wanted")}</Link>
              <Link to="/missing" className="px-3 py-2 text-sm font-medium text-warning hover:text-warning/80 transition-colors rounded-lg hover:bg-warning/5">{t("landing.missing")}</Link>
              <Link to="/safety" className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50">{t("landing.safety")}</Link>
              <button onClick={() => scrollTo("contact")} className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50">{t("landing.contact")}</button>
            </div>

            {/* CTA buttons */}
            <div className="hidden md:flex items-center gap-3">
              <LanguageSwitcher />
              <Button variant="ghost" size="icon" className="h-9 w-9 relative" onClick={toggleTheme}>
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
                <span className="sr-only">{t("common.toggleTheme")}</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => scrollTo("track")}>
                {t("landing.trackCase")}
              </Button>
              <Button size="sm" onClick={() => navigate("/login")}>
                {t("auth.officerLogin")} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-muted"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-xl"
            >
              <div className="px-4 py-4 space-y-1">
                <button onClick={() => scrollTo("features")} className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors">{t("landing.features")}</button>
                <button onClick={() => scrollTo("services")} className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors">{t("landing.services")}</button>
                <Link to="/wanted" onClick={() => setMobileMenuOpen(false)} className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/5 transition-colors">{t("landing.wantedPersons")}</Link>
                <Link to="/missing" onClick={() => setMobileMenuOpen(false)} className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-warning hover:bg-warning/5 transition-colors">{t("landing.missingPersons")}</Link>
                <Link to="/safety" onClick={() => setMobileMenuOpen(false)} className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors">{t("landing.safetyInfo")}</Link>
                <button onClick={() => scrollTo("contact")} className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors">{t("landing.contact")}</button>
                <div className="pt-3 flex gap-2">
                  <LanguageSwitcher />
                  <Button variant="outline" size="icon" className="h-9 w-9 shrink-0 relative" onClick={toggleTheme}>
                    <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
                    <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => { setMobileMenuOpen(false); scrollTo("track") }}>
                    {t("landing.trackCase")}
                  </Button>
                  <Button size="sm" className="flex-1" onClick={() => navigate("/login")}>
                    {t("auth.officerLogin")}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ══════════ HERO ══════════ */}
      <motion.section style={{ opacity: heroOpacity, scale: heroScale }} className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-background" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <Badge variant="secondary" className="mb-6 px-4 py-1.5 text-sm font-medium">
              <Zap className="w-3.5 h-3.5 mr-1.5 text-primary" />
              {t("landing.badge")}
            </Badge>
          </motion.div>

          <motion.h1
            className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-extrabold tracking-tight leading-[1.05] mb-6"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <span className="bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text">
              {t("landing.heroTitle1")}
            </span>
            <br />
            <span className="bg-gradient-to-r from-primary via-chart-5 to-info bg-clip-text text-transparent">
              {t("landing.heroTitle2")}
            </span>
          </motion.h1>

          <motion.p
            className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            {t("landing.heroSubtitle")}
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
          >
            <Button size="lg" className="h-13 px-8 text-base font-semibold rounded-xl" onClick={() => scrollTo("services")}>
              {t("landing.publicServices")} <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
            <Button size="lg" variant="outline" className="h-13 px-8 text-base font-semibold rounded-xl" onClick={() => navigate("/login")}>
              {t("landing.officerPortal")} <Lock className="w-4 h-4 ml-1.5" />
            </Button>
          </motion.div>

          {/* Scroll hint */}
          <motion.div
            className="mt-20"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ChevronDown className="w-6 h-6 text-muted-foreground/50 mx-auto" />
          </motion.div>
        </div>
      </motion.section>

      {/* ══════════ STATS BAR ══════════ */}
      <Section className="py-16 border-y border-border/50 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                className="text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="text-3xl sm:text-4xl font-extrabold text-foreground">
                  <Counter value={stat.value} suffix={stat.suffix} />
                </div>
                <p className="text-sm text-muted-foreground mt-1 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ══════════ FEATURES ══════════ */}
      <Section id="features" className="py-24 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4">
              <Globe className="w-3.5 h-3.5 mr-1.5" /> {t("landing.platformFeatures")}
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {t("landing.everythingNeeds")}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t("landing.everythingDesc")}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feat, i) => {
              const Icon = feat.icon
              return (
                <motion.div
                  key={feat.title}
                  className="rounded-2xl border border-border bg-card p-6 hover:border-primary/30 transition-colors"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  <div className="w-11 h-11 rounded-xl bg-primary/10 border border-border/50 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold mb-2">{feat.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feat.desc}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </Section>

      {/* ══════════ PUBLIC SERVICES ══════════ */}
      <Section id="services" className="py-24 lg:py-32 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4">
              <Users className="w-3.5 h-3.5 mr-1.5" /> {t("landing.forCitizens")}
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {t("landing.publicServicesTitle")}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t("landing.publicServicesDesc")}
            </p>
          </div>

          {/* Quick access cards */}
          <div className="grid sm:grid-cols-3 gap-5 max-w-5xl mx-auto mb-12">
            {[
              { to: "/wanted", icon: AlertTriangle, title: t("landing.wantedPersons"), desc: t("landing.wantedDesc"), color: "bg-destructive/10 text-destructive", border: "hover:border-destructive/40" },
              { to: "/missing", icon: Search, title: t("landing.missingPersons"), desc: t("landing.missingDesc"), color: "bg-warning/10 text-warning", border: "hover:border-warning/40" },
              { to: "/safety", icon: Flame, title: t("landing.safetyInfo"), desc: t("landing.safetyDesc"), color: "bg-primary/10 text-primary", border: "hover:border-primary/40" },
            ].map((card, i) => (
              <motion.div key={card.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <Link to={card.to} className={cn("block rounded-xl border border-border bg-card p-6 transition-colors hover:shadow-sm", card.border)}>
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4", card.color)}>
                    <card.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-lg mb-1">{card.title}</h3>
                  <p className="text-sm text-muted-foreground">{card.desc}</p>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary mt-3">
                    View <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Report a Crime */}
            <motion.div
              className="rounded-2xl border border-border bg-card p-8 hover:shadow-sm transition-colors"
            >
              <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mb-6">
                <Phone className="w-7 h-7 text-destructive" />
              </div>
              <h3 className="text-2xl font-bold mb-3">{t("landing.reportCrime")}</h3>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                {t("landing.reportCrimeDesc")}
              </p>
              <ul className="space-y-2.5 mb-8">
                {[t("landing.noAccountNeeded"), t("landing.anonymousOption"), t("landing.getTrackingNumber"), t("landing.directToStation")].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button className="w-full h-12 text-base font-semibold rounded-xl" variant="destructive" onClick={() => navigate("/report")}>
                {t("landing.reportNow")} <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>

            {/* Track a Case */}
            <motion.div
              id="track"
              className="rounded-2xl border border-border bg-card p-8 hover:shadow-sm transition-colors"
            >
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                <Eye className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-3">{t("landing.trackYourCase")}</h3>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                {t("landing.trackCaseDesc")}
              </p>
              <form onSubmit={handleTrackCase} className="space-y-3 mb-4">
                <Input
                  placeholder={t("landing.enterCaseNumber")}
                  value={trackNumber}
                  onChange={(e) => setTrackNumber(e.target.value.toUpperCase())}
                  className="h-12 text-base rounded-xl"
                />
                <Button type="submit" className="w-full h-12 text-base font-semibold rounded-xl" disabled={trackLoading}>
                  {trackLoading ? t("landing.searching") : t("landing.trackCase")} <Search className="w-4 h-4 ml-2" />
                </Button>
              </form>

              {/* Track result */}
              <AnimatePresence>
                {trackResult && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-xl border border-border bg-muted/50 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{trackResult.caseNumber}</span>
                      <Badge variant={trackResult.status === "closed" ? "success" : "secondary"}>
                        {trackResult.status?.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{trackResult.crimeType?.replace(/_/g, " ")}</p>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="w-3.5 h-3.5" />
                      Filed: {new Date(trackResult.createdAt).toLocaleDateString()}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ══════════ ABOUT ══════════ */}
      <Section id="about" className="py-24 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <Badge variant="outline" className="mb-4">
                <Radio className="w-3.5 h-3.5 mr-1.5" /> About SafeNet
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-6">
                {t("landing.aboutTitle")}
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                {t("landing.aboutDesc1")}
              </p>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {t("landing.aboutDesc2")}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Shield, label: "Secure & Audited", desc: "Full audit trail on every action" },
                  { icon: Zap, label: "Real-Time", desc: "WebSocket-powered live updates" },
                  { icon: Flame, label: "AI-Powered", desc: "ML crime prediction engine" },
                  { icon: Globe, label: "Accessible", desc: "Public portal for citizens" },
                ].map((item) => (
                  <div key={item.label} className="flex gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Visual card stack */}
            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-chart-5/10 rounded-3xl blur-3xl" />
              <div className="relative space-y-4">
                {[
                  { icon: FileText, title: "Case FIR-2026-0042", sub: "Burglary — Investigating", accent: "border-l-primary" },
                  { icon: Bell, title: "Alert: Missing Person", sub: "High priority — Broadcast to all units", accent: "border-l-primary" },
                  { icon: MapPin, title: "Patrol Unit P-07", sub: "Active — Adama Central District", accent: "border-l-primary" },
                  { icon: Flame, title: "Hotspot Detected", sub: "High risk zone — Market area, confidence 87%", accent: "border-l-primary" },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    className={cn(
                      "rounded-xl border border-border bg-card/80 backdrop-blur-sm p-5 border-l-4",
                      card.accent
                    )}
                    initial={{ opacity: 0, x: 40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.15 }}
                  >
                    <div className="flex items-center gap-3">
                      <card.icon className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="font-semibold text-sm">{card.title}</p>
                        <p className="text-xs text-muted-foreground">{card.sub}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ══════════ CONTACT / EMERGENCY ══════════ */}
      <Section id="contact" className="py-24 lg:py-32 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="destructive" className="mb-4">
              <Phone className="w-3.5 h-3.5 mr-1.5" /> Emergency
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {t("landing.needHelp")}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t("landing.emergencyDesc")}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {[
              { icon: Phone, title: t("landing.emergency"), value: "911", desc: "24/7 Emergency Line", color: "bg-primary/10 text-primary" },
              { icon: Phone, title: t("landing.nonEmergency"), value: "+251 221 100 100", desc: "Adama Central Station", color: "bg-primary/10 text-primary" },
              { icon: Mail, title: "Email", value: "info@safenet.gov.et", desc: t("landing.generalInquiries"), color: "bg-primary/10 text-primary" },
              { icon: MapPinned, title: t("landing.visitUs"), value: "Adama City", desc: "Central Police HQ", color: "bg-primary/10 text-primary" },
            ].map((contact, i) => (
              <motion.div
                key={contact.title}
                className="rounded-2xl border border-border bg-card p-6 text-center hover:shadow-lg transition-shadow"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4", contact.color)}>
                  <contact.icon className="w-7 h-7" />
                </div>
                <h3 className="font-semibold mb-1">{contact.title}</h3>
                <p className="font-bold text-lg mb-1">{contact.value}</p>
                <p className="text-sm text-muted-foreground">{contact.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ══════════ FOOTER ══════════ */}
      <footer className="border-t border-border bg-sidebar-background text-sidebar-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <img src="/logo.png" alt="SafeNet" className="w-9 h-9 rounded-lg object-cover" />
                <span className="text-lg font-bold tracking-tight">SafeNet UPIIS</span>
              </div>
              <p className="text-sidebar-muted text-sm max-w-md leading-relaxed">
                {t("landing.footerDesc")}
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">{t("landing.quickLinks")}</h4>
              <div className="space-y-2">
                {[
                  { key: "features", label: t("landing.features") },
                  { key: "services", label: t("landing.services") },
                  { key: "about", label: "About" },
                  { key: "contact", label: t("landing.contact") },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => scrollTo(item.key)}
                    className="block text-sm text-sidebar-muted hover:text-sidebar-foreground transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">{t("landing.publicServicesTitle")}</h4>
              <div className="space-y-2">
                <Link to="/wanted" className="block text-sm text-sidebar-muted hover:text-sidebar-foreground transition-colors">
                  {t("landing.wantedPersons")}
                </Link>
                <Link to="/missing" className="block text-sm text-sidebar-muted hover:text-sidebar-foreground transition-colors">
                  {t("landing.missingPersons")}
                </Link>
                <Link to="/safety" className="block text-sm text-sidebar-muted hover:text-sidebar-foreground transition-colors">
                  {t("landing.safetyInfo")}
                </Link>
                <Link to="/report" className="block text-sm text-sidebar-muted hover:text-sidebar-foreground transition-colors">
                  {t("landing.reportCrime")}
                </Link>
                <Link to="/login" className="block text-sm text-sidebar-muted hover:text-sidebar-foreground transition-colors">
                  {t("auth.officerLogin")}
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-sidebar-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-sidebar-muted">
              &copy; {new Date().getFullYear()} SafeNet UPIIS — {t("landing.badge")}. {t("landing.allRightsReserved")}
            </p>
            <p className="text-xs text-sidebar-muted">
              {t("landing.designedForSafety")}
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
