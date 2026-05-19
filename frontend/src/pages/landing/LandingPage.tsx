import { useState, useEffect, useRef, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { motion, useInView, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  ArrowRight, FileText, Search, Bell, MapPin,
  BarChart3, Fingerprint, Phone, Mail, MapPinned,
  ChevronRight, CheckCircle2, Clock, Users, Lock,
  Radio, Flame, Eye, Zap, Globe,
  AlertTriangle,
  AlertCircle,
  Activity,
  ShieldCheck, Brain,
  Heart,
  Rocket,
  Building2,
  ShieldAlert,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { publicAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { useTheme } from "@/contexts/ThemeContext"
import Navbar from "@/components/layout/Navbar"
/* ── Animated counter ── */
function Counter({
  value,
  suffix = "",
  duration = 900,
}: {
  value: number
  suffix?: string
  duration?: number
}) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })

  useEffect(() => {
    if (!isInView) return
    let start = 0
    const step = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      setCount(Math.floor(progress * value))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [duration, isInView, value])

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>
}

/* ── Lightweight section reveal — fade + translate only (GPU friendly) ── */
function CircularSection({
  children,
  className,
  id,
  direction = "left",
}: {
  children: React.ReactNode
  className?: string
  id?: string
  direction?: "left" | "right"
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-80px" })
  const prefersReducedMotion = useReducedMotion()

  if (prefersReducedMotion) {
    return (
      <section ref={ref} id={id} className={className}>
        {children}
      </section>
    )
  }

  return (
    <motion.section
      ref={ref}
      id={id}
      initial={{ opacity: 0, x: direction === "left" ? -40 : 40 }}
      animate={isInView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ willChange: "transform, opacity" }}
      className={className}
    >
      {children}
    </motion.section>
  )
}

/* ── Scroll progress dots — IntersectionObserver based (no scroll listener) ── */
function CircularProgressIndicator() {
  const [activeSection, setActiveSection] = useState(0)
  const sections = useMemo(() => ["hero", "features", "services", "about", "contact"], [])

  useEffect(() => {
    const elements = sections
      .map((s) => document.getElementById(s))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) {
          const idx = sections.indexOf(visible.target.id)
          if (idx !== -1) setActiveSection(idx)
        }
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sections])

  return (
    <div className="fixed right-8 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-4">
      {sections.map((section, index) => (
        <button
          key={section}
          onClick={() => {
            document.getElementById(section)?.scrollIntoView({ behavior: "smooth" })
          }}
          className="relative group"
          aria-label={`Scroll to ${section}`}
        >
          <span
            className={cn(
              "block w-3 h-3 rounded-full border-2 transition-all duration-300",
              activeSection === index
                ? "bg-primary border-primary shadow-lg shadow-primary/40 scale-125"
                : "bg-transparent border-muted-foreground/30 hover:border-primary/60"
            )}
          />
          <span className="absolute right-6 top-1/2 -translate-y-1/2 bg-card border border-border px-3 py-1 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap capitalize shadow-lg pointer-events-none">
            {section}
          </span>
        </button>
      ))}
    </div>
  )
}

/* ── Glowing orb component (static, GPU-friendly) ── */
function GlowingOrb({ className, color = "primary", size = "lg" }: { className?: string; color?: string; size?: string }) {
  const sizeClasses = {
    sm: "w-32 h-32",
    md: "w-64 h-64",
    lg: "w-96 h-96",
    xl: "w-[32rem] h-[32rem]",
  }
  const colorClasses = {
    primary: "bg-primary/20",
    blue: "bg-blue-500/20",
    purple: "bg-purple-500/20",
    cyan: "bg-cyan-500/20",
  }
  return (
    <div
      className={cn(
        "absolute rounded-full blur-3xl pointer-events-none",
        sizeClasses[size as keyof typeof sizeClasses],
        colorClasses[color as keyof typeof colorClasses],
        className
      )}
    />
  )
}

/* ── Floating particles — small count, GPU transforms, skipped under reduced motion ── */
function FloatingParticles() {
  const prefersReducedMotion = useReducedMotion()

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        duration: 6 + Math.random() * 6,
        delay: Math.random() * 4,
        size: 2 + Math.random() * 3,
      })),
    []
  )

  if (prefersReducedMotion) return null

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full bg-primary/30"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
            willChange: "transform, opacity",
          }}
          animate={{
            y: [0, -24, 0],
            opacity: [0, 0.8, 0],
          }}
          transition={{
            duration: particle.duration,
            repeat: Infinity,
            delay: particle.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  )
}

export default function LandingPage() {
  const PUBLIC_STATS_CACHE_KEY = "landing-public-stats-v1"
  const [trackNumber, setTrackNumber] = useState("")
  const [trackResult, setTrackResult] = useState<any>(null)
  const [trackLoading, setTrackLoading] = useState(false)
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null)
  const [publicStats, setPublicStats] = useState<{
    stations?: number
    officers?: number
    cases?: number
    closedCases?: number
  } | null>(null)
  const { toast } = useToast()
  const navigate = useNavigate()
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    let cancelled = false
    try {
      const cached = localStorage.getItem(PUBLIC_STATS_CACHE_KEY)
      if (cached) {
        const parsed = JSON.parse(cached) as {
          stations?: number
          officers?: number
          cases?: number
          closedCases?: number
        }
        setPublicStats(parsed)
      }
    } catch {
      // Ignore cache parsing/storage errors and continue gracefully.
    }
    publicAPI
      .getStats()
      .then((res) => {
        if (cancelled) return
        const data = res.data?.data ?? res.data ?? {}
        const nextStats = {
          stations: data.stations ?? data.totalStations,
          officers: data.officers ?? data.totalOfficers,
          cases: data.cases ?? data.totalCases,
          closedCases: data.closedCases ?? data.casesClosed,
        }
        setPublicStats(nextStats)
        try {
          localStorage.setItem(PUBLIC_STATS_CACHE_KEY, JSON.stringify(nextStats))
        } catch {
          // Ignore storage errors and continue.
        }
      })
      .catch(() => { /* graceful degrade — fall back to defaults */ })
    return () => { cancelled = true }
  }, [PUBLIC_STATS_CACHE_KEY])

  const features = [
    { icon: FileText, title: t("features.caseManagement"), desc: t("features.caseManagementDesc"), color: "from-blue-500 to-cyan-500" },
    { icon: Search, title: t("features.evidenceTracking"), desc: t("features.evidenceTrackingDesc"), color: "from-emerald-500 to-teal-500" },
    { icon: Bell, title: t("features.realTimeAlerts"), desc: t("features.realTimeAlertsDesc"), color: "from-red-500 to-orange-500" },
    { icon: MapPin, title: t("features.patrolTracking"), desc: t("features.patrolTrackingDesc"), color: "from-green-500 to-lime-500" },
    { icon: Flame, title: t("features.crimeHotspotAI"), desc: t("features.crimeHotspotAIDesc"), color: "from-orange-500 to-red-500" },
    { icon: Fingerprint, title: t("features.identityVerification"), desc: t("features.identityVerificationDesc"), color: "from-purple-500 to-pink-500" },
    { icon: BarChart3, title: t("features.analytics"), desc: t("features.analyticsDesc"), color: "from-indigo-500 to-purple-500" },
    { icon: Lock, title: t("features.roleBasedAccess"), desc: t("features.roleBasedAccessDesc"), color: "from-rose-500 to-pink-500" },
  ]

  const stats = [
    {
      value: publicStats?.stations ?? 4,
      suffix: "+",
      label: t("landing.stationsConnected"),
      icon: Building2,
      duration: 700,
    },
    {
      value: publicStats?.officers ?? 100,
      suffix: "+",
      label: t("landing.officersConnected"),
      icon: Users,
      duration: 700,
    },
    {
      value: 24,
      suffix: "/7",
      label: t("landing.monitoring"),
      icon: Clock,
      duration: 900,
    },
    {
      value: 99,
      suffix: "%",
      label: t("landing.uptime"),
      icon: Activity,
      duration: 900,
    },
  ]

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark")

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
    const el = document.getElementById(id)
    if (!el) return
    // Prefer measured offset: `scrollIntoView` + smooth scroll is flaky on mobile when layout
    // just changed (e.g. drawer closing). `window.scrollTo` is more reliable with a fixed nav.
    const nav = document.querySelector("nav.fixed")
    const offset = nav instanceof HTMLElement ? nav.offsetHeight + 12 : 80
    const top = el.getBoundingClientRect().top + window.scrollY - offset
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" })
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Custom cursor */}

      {/* Circular Progress Indicator */}
      <CircularProgressIndicator />

      <Navbar scrollTo={scrollTo} toggleTheme={toggleTheme} t={t} />

      {/* ══════════ HERO SECTION ══════════ */}
      <motion.section
        id="hero"
        className="relative bg-gradient-to-br from-background via-background to-primary/5 dark:from-slate-900 dark:via-slate-900 dark:to-blue-900/50 min-h-screen flex items-center overflow-hidden"
      >
        {/* Diagonal Split Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/10 dark:from-slate-900 dark:via-slate-900 dark:to-blue-900/50"></div>
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-bl from-primary/10 dark:from-blue-600/20 to-transparent clip-diagonal"></div>
        </div>

        {/* Top Left Glowing Light Background */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/20 dark:bg-blue-500/30 rounded-full filter blur-[120px] -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

        {/* Animated background elements (preserved from original) */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background opacity-50" />
          <GlowingOrb color="primary" size="xl" className="top-1/4 -left-48 opacity-30" />
          <GlowingOrb color="purple" size="lg" className="bottom-1/4 -right-48 opacity-30" />
          <GlowingOrb color="cyan" size="md" className="top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20" />
          <FloatingParticles />

          {/* Animated grid pattern */}
          <svg className="absolute inset-0 w-full h-full opacity-5" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12 sm:py-20">
          <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left Column - Main Content */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="lg:col-span-6 text-center lg:text-left"
            >


              {/* Title with gradient */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mb-6"
              >
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl pt-2 sm:pt-6 lg:pt-20 font-extrabold tracking-tight leading-[1.15] text-foreground">
                  UPIIS - Urban Police
                  Integrated Information
                  System

                </h1>
              </motion.div>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-8 max-w-2xl mx-auto lg:mx-0"
              >
                {t("landing.heroSubtitle")}
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 justify-center lg:justify-start mb-8 sm:mb-12"
              >
                <Button
                  size="lg"
                  className="rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-lg shadow-primary/20 text-primary-foreground px-6 sm:px-8 py-3 font-bold text-base sm:text-lg transition-transform duration-200 hover:scale-[1.03] inline-flex items-center gap-3 group"
                  onClick={() => navigate("/report")}
                >
                  <ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground transition-transform duration-300 group-hover:rotate-6" aria-hidden />
                  {t("landing.reportCrime")}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-border hover:border-primary text-foreground hover:text-primary px-6 sm:px-8 py-3 rounded-lg font-bold text-base sm:text-lg transition-transform duration-200 hover:scale-[1.03] inline-flex items-center gap-3 bg-background/50 backdrop-blur-sm group"
                  onClick={() => scrollTo("track")}
                >
                  {t("landing.trackYourCase")}
                  <Search className="h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-300 group-hover:translate-x-1" />
                </Button>
              </motion.div>
            </motion.div>

            {/* Right Column - Intelligence Dashboard Visual */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="lg:col-span-6 flex justify-center items-center"
            >
              <div className="relative w-full max-w-[300px] sm:max-w-[440px] lg:max-w-[560px] aspect-square mx-auto mt-6 lg:mt-0">
                {/* Radial radar rings */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden>
                  <div className="absolute w-[88%] h-[88%] rounded-full border border-primary/15" />
                  <div className="absolute w-[68%] h-[68%] rounded-full border border-primary/20" />
                  <div className="absolute w-[48%] h-[48%] rounded-full border border-primary/25" />
                  {!prefersReducedMotion && (
                    <motion.div
                      className="absolute w-[88%] h-[88%] rounded-full"
                      style={{
                        background:
                          "conic-gradient(from 0deg, transparent 0deg, hsl(var(--primary)/0.18) 60deg, transparent 90deg)",
                        willChange: "transform",
                      }}
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                    />
                  )}
                </div>

                {/* Center "Intelligence Dashboard" label */}
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="absolute left-1/2 -translate-x-1/2 top-[6%] z-20 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-foreground">Intelligence Dashboard</span>
                </motion.div>

                {/* Center logo */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.img
                    src="/logo.png"
                    alt="SafeNet"
                    loading="eager"
                    decoding="async"
                    className="relative z-10 block w-[46%] sm:w-[44%] rounded-lg object-contain drop-shadow-2xl"
                    style={{ willChange: prefersReducedMotion ? "auto" : "transform" }}
                    animate={prefersReducedMotion ? undefined : { y: [0, -10, 0] }}
                    transition={prefersReducedMotion ? undefined : {
                      repeat: Infinity,
                      duration: 5,
                      ease: "easeInOut",
                    }}
                  />
                </div>

                {/* Top-right badge: Connecting Officers Globally */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 }}
                  className="absolute -top-2 right-0 sm:-right-2 z-20 hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full"
                >
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">Connecting Officers Globally</span>
                </motion.div>

                {/* Predictive Analytics chart card (top-right) */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.75 }}
                  className="absolute top-[14%] right-[-4%] sm:right-[2%] z-20 hidden lg:block w-[180px] sm:w-[200px] p-3"
                >
                  <p className="text-[11px] font-semibold leading-tight mb-2">
                    Predictive Analytics<br />Effectiveness
                  </p>
                  <svg viewBox="0 0 160 70" className="w-full h-[60px]" aria-hidden>
                    {/* y-axis grid */}
                    {[0, 1, 2, 3].map((i) => (
                      <line key={i} x1="18" y1={10 + i * 15} x2="158" y2={10 + i * 15} stroke="currentColor" strokeOpacity="0.08" />
                    ))}
                    {/* bars */}
                    {[
                      { x: 22, h: 18, c: "hsl(217 91% 60%)" },
                      { x: 44, h: 26, c: "hsl(217 91% 60%)" },
                      { x: 66, h: 34, c: "hsl(199 89% 48%)" },
                      { x: 88, h: 42, c: "hsl(199 89% 48%)" },
                      { x: 110, h: 50, c: "hsl(160 84% 39%)" },
                      { x: 132, h: 58, c: "hsl(160 84% 39%)" },
                    ].map((b, i) => (
                      <rect key={i} x={b.x} y={70 - b.h} width="14" height={b.h} rx="2" fill={b.c} />
                    ))}
                    {/* trend line */}
                    <polyline
                      points="29,52 51,44 73,36 95,28 117,20 139,12"
                      fill="none"
                      stroke="hsl(160 84% 39%)"
                      strokeWidth="1.5"
                    />
                    {/* arrow */}
                    <polygon points="139,12 134,14 138,18" fill="hsl(160 84% 39%)" />
                    {/* x-axis labels */}
                    <g fontSize="6" fill="currentColor" opacity="0.5">
                      {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((m, i) => (
                        <text key={m} x={29 + i * 22} y="68" textAnchor="middle">{m}</text>
                      ))}
                    </g>
                  </svg>
                </motion.div>

                {/* Live System Status card (mid-right) */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.9 }}
                  className="absolute bottom-[12%] right-[-2%] sm:right-[-4%] z-20 hidden lg:block w-[200px] sm:w-[220px] p-3"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-semibold">Live System Status</p>
                    <span className="flex items-center gap-1 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Online
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {[
                      { icon: Building2, label: "Stations online", value: `${publicStats?.stations ?? 4}` },
                      { icon: Users, label: "Officers connected", value: `${publicStats?.officers ?? 100}+` },
                      { icon: FileText, label: "Cases tracked", value: `${publicStats?.cases ?? 0}` },
                      { icon: Activity, label: "Uptime", value: "99%" },
                    ].map((row, i) => {
                      const Icon = row.icon
                      return (
                        <li key={i} className="flex items-center justify-between gap-2 text-[10px] leading-tight">
                          <span className="flex items-center gap-1.5 text-foreground/70 min-w-0">
                            <Icon className="w-3 h-3 text-primary shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          <span className="font-semibold text-foreground tabular-nums shrink-0">{row.value}</span>
                        </li>
                      )
                    })}
                  </ul>
                </motion.div>

                {/* Bottom-left badge: Data-Driven Decisions */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.85 }}
                  className="absolute bottom-[6%] left-[-2%] sm:left-[2%] z-20 hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full"
                >
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">Data-Driven Decisions</span>
                </motion.div>

                {/* Soft glow behind the logo */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-0">
                  <div className="w-[55%] h-[55%] rounded-full bg-primary/20 blur-3xl" />
                </div>
              </div>

              {/* Mobile-only compact status row — replaces hidden floating panels */}
              <div className="flex lg:hidden items-center justify-center gap-3 mt-4 flex-wrap">
                <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  System Online
                </span>
                <span className="text-muted-foreground text-xs">·</span>
                <span className="text-xs text-muted-foreground">{publicStats?.stations ?? 4} Stations</span>
                <span className="text-muted-foreground text-xs">·</span>
                <span className="text-xs text-muted-foreground">{publicStats?.officers ?? 100}+ Officers</span>
                <span className="text-muted-foreground text-xs">·</span>
                <span className="text-xs text-muted-foreground">99% Uptime</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Animated scroll indicator - preserved */}

      </motion.section>

      {/* ══════════ STATS BAR ══════════ */}
      <CircularSection direction="left" className="cv-auto py-16 border-y border-border/50 bg-muted/30 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => {
              const Icon = stat.icon
              return (
                <motion.div
                  key={stat.label}
                  className="text-center group transition-transform duration-300 hover:-translate-y-1"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ delay: i * 0.08, duration: 0.45, ease: "easeOut" }}
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-foreground">
                    <Counter
                      value={stat.value}
                      suffix={stat.suffix}
                      duration={stat.duration}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 font-medium">{stat.label}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </CircularSection>

      {/* ══════════ FEATURES ══════════ */}
      <CircularSection direction="right" id="features" className="cv-auto py-24 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4 rounded-full">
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
                  className="relative rounded-2xl border border-border bg-card p-6 overflow-hidden group cursor-pointer transition-transform duration-300 hover:-translate-y-2"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ delay: i * 0.05, duration: 0.4, ease: "easeOut" }}
                  onMouseEnter={() => setHoveredFeature(i)}
                  onMouseLeave={() => setHoveredFeature(null)}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  <div
                    className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${feat.color} rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity duration-500 pointer-events-none`}
                  />

                  <div className="relative z-10">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 border border-border/50 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-base font-semibold mb-2">{feat.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feat.desc}</p>

                    <div
                      className={cn(
                        "absolute bottom-6 right-6 opacity-0 transition-all duration-300",
                        hoveredFeature === i ? "opacity-100 translate-x-0" : "-translate-x-2"
                      )}
                    >
                      <ChevronRight className="w-4 h-4 text-primary" />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </CircularSection>

      {/* ══════════ PUBLIC SERVICES ══════════ */}
      <CircularSection direction="left" id="services" className="cv-auto py-24 lg:py-32 bg-gradient-to-b from-muted/20 to-background">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4 rounded-full">
              <Users className="w-3.5 h-3.5 mr-1.5" /> {t("landing.forCitizens")}
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {t("landing.publicServicesTitle")}
            </h2>
            <p className="text-lg text-muted-foreground">
              {t("landing.publicServicesDesc")}
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-5 max-w-7xl mx-auto mb-12">
            {[
              { to: "/wanted", icon: AlertTriangle, title: t("landing.wantedPersons"), desc: t("landing.wantedDesc"), color: "from-red-500 to-orange-500", gradient: "bg-gradient-to-br from-red-500/20 to-orange-500/20" },
              { to: "/missing", icon: Search, title: t("landing.missingPersons"), desc: t("landing.missingDesc"), color: "from-yellow-500 to-amber-500", gradient: "bg-gradient-to-br from-yellow-500/20 to-amber-500/20" },
              { to: "/safety", icon: Flame, title: t("landing.safetyInfo"), desc: t("landing.safetyDesc"), color: "from-primary to-cyan-500", gradient: "bg-gradient-to-br from-primary/20 to-cyan-500/20" },
            ].map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.08, duration: 0.4, ease: "easeOut" }}
              >
                <Link
                  to={card.to}
                  className="block rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group overflow-hidden relative"
                >
                  <div
                    className={`absolute inset-0 ${card.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`}
                  />
                  <div className="relative z-10">
                    <div
                      className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-r transition-transform duration-300 group-hover:scale-110",
                        card.color
                      )}
                    >
                      <card.icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-bold text-xl mb-1">{card.title}</h3>
                    <p className="text-lg text-muted-foreground">{card.desc}</p>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-primary mt-3 transition-all duration-300 group-hover:gap-2">
                      View <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-7xl mx-auto">
            <div className="rounded-2xl border border-border bg-card p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-destructive/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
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
                <Button className="w-full h-12 text-base font-semibold rounded-xl group-hover:scale-[1.02] transition-transform duration-300 gap-2" variant="destructive" onClick={() => navigate("/report")}>
                  <span className="inline-flex rounded-full bg-white p-1 shadow-sm shrink-0" aria-hidden>
                    <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                  </span>
                  {t("landing.reportNow")} <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                </Button>
              </div>
            </div>

            <div
              id="track"
              className="rounded-2xl border border-border bg-card p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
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
                  <Button type="submit" className="w-full h-12 text-base font-semibold rounded-xl group-hover:scale-[1.02] transition-transform duration-300" disabled={trackLoading}>
                    {trackLoading ? t("landing.searching") : t("landing.trackCase")} <Search className="w-4 h-4 ml-2 group-hover:rotate-12 transition-transform duration-300" />
                  </Button>
                </form>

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
                        <Badge variant={trackResult.status === "closed" ? "success" : "secondary"} className="rounded-full">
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
              </div>
            </div>
          </div>
        </div>
      </CircularSection>

      {/* ══════════ ABOUT SECTION ══════════ */}
      <CircularSection direction="right" id="about" className="cv-auto py-24 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <Badge variant="outline" className="mb-4 rounded-full">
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
                  { icon: ShieldCheck, label: "Secure & Audited", desc: "Full audit trail on every action", color: "bg-primary/10" },
                  { icon: Zap, label: "Real-Time", desc: "WebSocket-powered live updates", color: "bg-primary/10" },
                  { icon: Brain, label: "AI-Powered", desc: "ML crime prediction engine", color: "bg-primary/10" },
                  { icon: Globe, label: "Accessible", desc: "Public portal for citizens", color: "bg-primary/10" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex gap-3 group transition-transform duration-300 hover:translate-x-1"
                  >
                    <div className={`w-10 h-10 rounded-lg ${item.color} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300`}>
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

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-chart-5/10 rounded-3xl blur-3xl" />
              <div className="relative space-y-4">
                {[
                  { icon: FileText, title: "Case FIR-2026-0042", sub: "Burglary — Investigating", accent: "border-l-primary", color: "bg-primary/10" },
                  { icon: Bell, title: "Alert: Missing Person", sub: "High priority — Broadcast to all units", accent: "border-l-primary", color: "bg-primary/10" },
                  { icon: MapPin, title: "Patrol Unit P-07", sub: "Active — Adama Central District", accent: "border-l-primary", color: "bg-primary/10" },
                  { icon: Flame, title: "Hotspot Detected", sub: "High risk zone — Market area, confidence 87%", accent: "border-l-primary", color: "bg-primary/10" },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    className={cn(
                      "rounded-xl border border-border bg-card/80 backdrop-blur-sm p-5 border-l-4 hover:shadow-xl hover:translate-x-2 transition-all duration-300 cursor-pointer group",
                      card.accent
                    )}
                    initial={{ opacity: 0, x: 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ delay: i * 0.1, duration: 0.4, ease: "easeOut" }}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg  ${card.color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                        <card.icon className="w-5 h-5 text-primary" />
                      </div>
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
      </CircularSection>

      {/* ══════════ CONTACT / EMERGENCY ══════════ */}
      <CircularSection direction="left" id="contact" className="cv-auto py-24 lg:py-32 bg-gradient-to-b from-background to-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="destructive" className="mb-4 rounded-full">
              <AlertCircle className="w-3.5 h-3.5 mr-1.5" /> Emergency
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
              { icon: Phone, title: t("landing.emergency"), value: "911", desc: "24/7 Emergency Line", color: "bg-primary/10" },
              { icon: Phone, title: t("landing.nonEmergency"), value: "+251 221 100 100", desc: "Adama Central Station", color: "bg-primary/10" },
              { icon: Mail, title: "Email", value: "info@safenet.gov.et", desc: t("landing.generalInquiries"), color: "bg-primary/10" },
              { icon: MapPinned, title: t("landing.visitUs"), value: "Adama City", desc: "Central Police HQ", color: "bg-primary/10" },
            ].map((contact, i) => (
              <motion.div
                key={contact.title}
                className="rounded-2xl border border-border bg-card p-6 text-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.08, duration: 0.4, ease: "easeOut" }}
              >
                <div className={`w-14 h-14 rounded-2xl  ${contact.color} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <contact.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-semibold mb-1">{contact.title}</h3>
                <p className="font-bold text-lg mb-1 bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">{contact.value}</p>
                <p className="text-sm text-muted-foreground">{contact.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </CircularSection>

      {/* ══════════ FOOTER ══════════ */}
      <motion.footer
        className="border-t border-border bg-gradient-to-b from-background to-muted/30"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4 group">
                <div className="relative isolate shrink-0 rounded-lg bg-muted/40 ring-1 ring-border/60 shadow-sm transition-colors group-hover:bg-muted/60">
                  <img
                    src="/logo.png"
                    alt="SafeNet"
                    width={36}
                    height={38}
                    decoding="async"
                    className="relative z-10 block h-9 w-9 rounded-lg object-contain"
                  />
                </div>
                <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">SafeNet UPIIS</span>
              </div>
              <p className="text-muted-foreground text-sm max-w-md leading-relaxed">
                {t("landing.footerDesc")}
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">{t("landing.quickLinks")}</h4>
              <div className="space-y-2">
                {[
                  { key: "features", label: t("landing.features") },
                  { key: "services", label: t("landing.services") },
                  { key: "about", label: t("landing.about") },
                  { key: "contact", label: t("landing.contact") },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => scrollTo(item.key)}
                    className="block text-sm text-muted-foreground hover:text-foreground transition-all duration-300 hover:translate-x-1"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">{t("landing.publicServicesTitle")}</h4>
              <div className="space-y-2">
                <Link to="/wanted" className="block text-sm text-muted-foreground hover:text-foreground transition-all duration-300 hover:translate-x-1">
                  {t("landing.wantedPersons")}
                </Link>
                <Link to="/missing" className="block text-sm text-muted-foreground hover:text-foreground transition-all duration-300 hover:translate-x-1">
                  {t("landing.missingPersons")}
                </Link>
                <Link to="/safety" className="block text-sm text-muted-foreground hover:text-foreground transition-all duration-300 hover:translate-x-1">
                  {t("landing.safetyInfo")}
                </Link>
                <Link to="/report" className="block text-sm text-muted-foreground hover:text-foreground transition-all duration-300 hover:translate-x-1">
                  {t("landing.reportCrime")}
                </Link>
                <Link to="/login" className="block text-sm text-muted-foreground hover:text-foreground transition-all duration-300 hover:translate-x-1">
                  {t("auth.officerLogin")}
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} SafeNet UPIIS — {t("landing.badge")}. {t("landing.allRightsReserved")}
            </p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Heart className="w-3 h-3 text-destructive animate-pulse" />
              {t("landing.designedForSafety")}
            </p>
          </div>
        </div>
      </motion.footer>
    </div>
  )
}