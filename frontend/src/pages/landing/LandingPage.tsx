import { useState, useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "framer-motion"
import {
  Shield, ArrowRight, FileText, Search, Bell, MapPin,
  BarChart3, Fingerprint, Phone, Mail, MapPinned,
  ChevronRight, CheckCircle2, Clock, Users, Lock,
  Radio, Flame, Eye, Zap, Globe, ChevronDown,
  Menu, X, AlertTriangle, Sun, Moon, Sparkles,
  Compass, Radar, Cctv, BadgeCheck, Award, Star,
  Cloud, CloudRain, CloudLightning, Activity, Binary,
  Cpu, ShieldCheck, UserCheck, Brain, Network, Satellite,
  Heart, ShieldAlert, ShieldQuestion, ShieldPlus,
  Fingerprint as FingerprintIcon, Key, ScanEye,   Rocket,
  Target, TrendingUp, Building2, Car, Ambulance,
  Megaphone, RadioTower, Siren, TriangleAlert, Weight,
  Scale, Gavel, Handshake, HeartHandshake, HelpingHand
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { publicAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { useTheme } from "@/contexts/ThemeContext"
import LanguageSwitcher from "@/components/LanguageSwitcher"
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

/* ── Circular motion section wrapper ── */
function CircularSection({ 
  children, 
  className, 
  id, 
  direction = "left" 
}: { 
  children: React.ReactNode; 
  className?: string; 
  id?: string;
  direction?: "left" | "right"
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-150px" })
  
  return (
    <motion.section
      ref={ref}
      id={id}
      initial={{ 
        opacity: 0, 
        x: direction === "left" ? -100 : 100,
        rotateY: direction === "left" ? -15 : 15,
        scale: 0.9
      }}
      animate={isInView ? { 
        opacity: 1, 
        x: 0,
        rotateY: 0,
        scale: 1
      } : {}}
      transition={{ 
        duration: 0.8, 
        ease: [0.25, 0.46, 0.45, 0.94],
        opacity: { duration: 0.6 }
      }}
      style={{ 
        transformStyle: "preserve-3d",
        perspective: 1000
      }}
      className={className}
    >
      {children}
    </motion.section>
  )
}

/* ── Circular Progress Indicator ── */
function CircularProgressIndicator() {
  const [activeSection, setActiveSection] = useState(0)
  const sections = ['hero', 'features', 'services', 'about', 'contact']
  
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + window.innerHeight / 2
      
      sections.forEach((section, index) => {
        const element = document.getElementById(section)
        if (element) {
          const { offsetTop, offsetHeight } = element
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(index)
          }
        }
      })
    }
    
    window.addEventListener('scroll', handleScroll)
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
  
  return (
    <div className="fixed right-8 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-4">
      {sections.map((section, index) => (
        <motion.button
          key={section}
          onClick={() => {
            document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' })
          }}
          className="relative group"
          whileHover={{ scale: 1.2 }}
          whileTap={{ scale: 0.9 }}
        >
          <motion.div
            className={cn(
              "w-3 h-3 rounded-full border-2 transition-colors duration-300",
              activeSection === index 
                ? "bg-primary border-primary shadow-lg shadow-primary/50" 
                : "bg-transparent border-muted-foreground/30 hover:border-primary/50"
            )}
            animate={activeSection === index ? {
              scale: [1, 1.3, 1],
              rotate: [0, 180, 360]
            } : {}}
            transition={{
              duration: 2,
              repeat: activeSection === index ? Infinity : 0,
              ease: "easeInOut"
            }}
          />
          {activeSection === index && (
            <motion.div
              className="absolute inset-0 rounded-full bg-primary/30"
              initial={{ scale: 1, opacity: 0.5 }}
              animate={{ scale: 2.5, opacity: 0 }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
          <span className="absolute right-6 top-1/2 -translate-y-1/2 bg-card border border-border px-3 py-1 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap capitalize shadow-lg">
            {section}
          </span>
        </motion.button>
      ))}
      
      {/* Connecting line */}
      <svg className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-0.5 -z-10" style={{ height: `${sections.length * 32}px` }}>
        <motion.line
          x1="1"
          y1="0"
          x2="1"
          y2={sections.length * 32}
          stroke="currentColor"
          strokeWidth="1"
          className="text-border"
          strokeDasharray="4 4"
        />
        <motion.line
          x1="1"
          y1="0"
          x2="1"
          y2={sections.length * 32}
          stroke="currentColor"
          strokeWidth="2"
          className="text-primary"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: (activeSection + 1) / sections.length }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        />
      </svg>
    </div>
  )
}

/* ── Glowing orb component ── */
function GlowingOrb({ className, color = "primary", size = "lg" }: { className?: string; color?: string; size?: string }) {
  const sizeClasses = {
    sm: "w-32 h-32",
    md: "w-64 h-64",
    lg: "w-96 h-96",
    xl: "w-[32rem] h-[32rem]"
  }
  const colorClasses = {
    primary: "bg-primary/20",
    blue: "bg-blue-500/20",
    purple: "bg-purple-500/20",
    cyan: "bg-cyan-500/20"
  }
  return (
    <div className={cn("absolute rounded-full blur-3xl animate-pulse", sizeClasses[size as keyof typeof sizeClasses], colorClasses[color as keyof typeof colorClasses], className)} />
  )
}

/* ── Floating particles ── */
function FloatingParticles() {
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    duration: 5 + Math.random() * 10,
    delay: Math.random() * 5,
    size: 2 + Math.random() * 4
  }))

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full bg-primary/30"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
          }}
          animate={{
            y: [0, -30, 0],
            opacity: [0, 1, 0],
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

/* ── Animated gradient text ── */
function AnimatedGradientText({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.span
      className={cn("bg-gradient-to-r from-primary via-purple-500 to-cyan-500 bg-clip-text text-transparent bg-300% animate-gradient", className)}
    >
      {children}
    </motion.span>
  )
}

export default function LandingPage() {
  const PUBLIC_STATS_CACHE_KEY = "landing-public-stats-v1"
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [trackNumber, setTrackNumber] = useState("")
  const [trackResult, setTrackResult] = useState<any>(null)
  const [trackLoading, setTrackLoading] = useState(false)
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [publicStats, setPublicStats] = useState<{
    stations?: number
    officers?: number
    cases?: number
    closedCases?: number
  } | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const { toast } = useToast()
  const navigate = useNavigate()
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY })
    }
    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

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
    // Always render numbers immediately (cached or fallback defaults).
    setStatsLoading(false)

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

  const { scrollYProgress } = useScroll()
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0])
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.95])
  const heroY = useTransform(scrollYProgress, [0, 0.15], [0, -50])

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
          <div className="grid lg:grid-cols-12 gap-8 sm:gap-12 items-center">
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
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl  pt-20 font-extrabold tracking-tight leading-[1.15] text-foreground">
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
                className="flex flex-wrap gap-4 justify-center lg:justify-start mb-8 sm:mb-12"
              >
                <motion.div
                  whileHover={{ 
                    scale: 1.05,
                    x: 5,
                    transition: { type: "spring", stiffness: 400, damping: 10 }
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    size="lg"
                    className="bg-primary hover:bg-primary/90 text-white px-6 sm:px-8 py-3 rounded-lg font-bold text-base sm:text-lg transition-all duration-300 inline-flex items-center gap-3 shadow-lg hover:shadow-primary/30 group"
                    onClick={() => scrollTo("services")}
                  >
                    {t("landing.publicServices")}
                    <motion.div
                      animate={{ x: [0, 5, 0] }}
                      transition={{ 
                        repeat: Infinity, 
                        duration: 1.5,
                        ease: "easeInOut"
                      }}
                    >
                      <Rocket className="h-4 w-4 sm:h-5 sm:w-5" />
                    </motion.div>
                  </Button>
                </motion.div>
                <motion.div
                  whileHover={{ 
                    scale: 1.05,
                    x: -5,
                    transition: { type: "spring", stiffness: 400, damping: 10 }
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-2 border-border hover:border-primary text-foreground hover:text-primary px-6 sm:px-8 py-3 rounded-lg font-bold text-base sm:text-lg transition-all duration-300 inline-flex items-center gap-3 bg-background/50 backdrop-blur-sm"
                    onClick={() => navigate("/login")}
                  >
                    {t("landing.officerPortal")}
                    <motion.div
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ 
                        repeat: Infinity, 
                        duration: 2,
                        ease: "easeInOut"
                      }}
                    >
                      <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
                    </motion.div>
                  </Button>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Right Column - Visual Element */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="lg:col-span-6 flex justify-center items-center"
            >
              <div className="relative w-full flex justify-center">
                <motion.div 
                  className="absolute inset-0 rounded-full filter blur-3xl"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.3, 0.5, 0.3]
                  }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: 3,
                    ease: "easeInOut"
                  }}
                />
                {/* Replace with your visual element - could be logo, illustration, or keep the orbs */}

                <motion.img 
                  src="/logo.png" 
                  alt="SafeNet" 
                  className="relative block w-[min(72%,280px)] sm:w-[56%] mx-auto mt-10 rounded-lg object-cover lg:mx-0 lg:ml-20"
                  animate={{ 
                    y: [0, -20, 0],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: 4,
                    ease: "easeInOut"
                  }}
                  whileHover={{
                    scale: 1.1,
                    rotate: 0,
                    transition: { duration: 0.3 }
                  }}
                />

              </div>
            </motion.div>
          </div>
        </div>

        {/* Animated scroll indicator - preserved */}

      </motion.section>

      {/* ══════════ STATS BAR ══════════ */}
      <CircularSection direction="left" className="py-16 border-y border-border/50 bg-muted/30 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => {
              const Icon = stat.icon
              return (
                <motion.div
                  key={stat.label}
                  className="text-center group"
                  initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ 
                    delay: i * 0.1,
                    type: "spring",
                    stiffness: 100,
                    damping: 15
                  }}
                  whileHover={{ 
                    y: -8,
                    transition: { type: "spring", stiffness: 400, damping: 10 }
                  }}
                >
                  <motion.div 
                    className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary/20 transition-colors duration-300"
                    whileHover={{ 
                      scale: 1.15,
                      rotate: 360,
                      transition: { duration: 0.6 }
                    }}
                  >
                    <Icon className="w-6 h-6 text-primary" />
                  </motion.div>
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
      <CircularSection direction="right" id="features" className="py-24 lg:py-32">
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
              const isHovered = hoveredFeature === i
              return (
                <motion.div
                  key={feat.title}
                  className="relative rounded-2xl border border-border bg-card p-6 overflow-hidden group cursor-pointer"
                  initial={{ opacity: 0, x: i % 2 === 0 ? -40 : 40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ 
                    delay: i * 0.08,
                    type: "spring",
                    stiffness: 100,
                    damping: 15
                  }}
                  onMouseEnter={() => setHoveredFeature(i)}
                  onMouseLeave={() => setHoveredFeature(null)}
                  whileHover={{ 
                    y: -8,
                    x: i % 2 === 0 ? 5 : -5,
                    transition: { type: "spring", stiffness: 400, damping: 10 }
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${feat.color} rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity duration-500`} />

                  <div className="relative z-10">
                    <motion.div 
                      className="w-11 h-11 rounded-xl bg-primary/10 border border-border/50 flex items-center justify-center mb-4"
                      whileHover={{ 
                        scale: 1.15,
                        rotate: 360,
                        transition: { duration: 0.6 }
                      }}
                    >
                      <Icon className="w-5 h-5 text-primary" />
                    </motion.div>
                    <h3 className="text-base font-semibold mb-2">{feat.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feat.desc}</p>

                    <motion.div
                      className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      initial={{ x: -10 }}
                      animate={isHovered ? { x: [0, 5, 0] } : { x: -10 }}
                      transition={isHovered ? { 
                        repeat: Infinity, 
                        duration: 1,
                        ease: "easeInOut"
                      } : {}}
                    >
                      <ChevronRight className="w-4 h-4 text-primary" />
                    </motion.div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </CircularSection>

      {/* ══════════ PUBLIC SERVICES ══════════ */}
      <CircularSection direction="left" id="services" className="py-24 lg:py-32 bg-gradient-to-b from-muted/20 to-background">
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
                initial={{ opacity: 0, x: (i - 1) * 50 }} 
                whileInView={{ opacity: 1, x: 0 }} 
                viewport={{ once: true }} 
                transition={{ 
                  delay: i * 0.1,
                  type: "spring",
                  stiffness: 100,
                  damping: 15
                }}
              >
                <Link to={card.to} className="block rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:shadow-xl group overflow-hidden relative">
                  <motion.div 
                    className={`absolute inset-0 ${card.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
                    whileHover={{ scale: 1.05 }}
                  />
                  <div className="relative z-10">
                    <motion.div 
                      className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-r", card.color)}
                      whileHover={{ 
                        scale: 1.2,
                        rotate: [0, -10, 10, 0],
                        transition: { duration: 0.5 }
                      }}
                    >
                      <card.icon className="w-6 h-6 text-white" />
                    </motion.div>
                    <h3 className="font-bold text-xl mb-1">{card.title}</h3>
                    <p className="text-lg text-muted-foreground">{card.desc}</p>
                    <motion.span 
                      className="inline-flex items-center gap-1 text-sm font-medium text-primary mt-3"
                      animate={{ gap: ["0.25rem", "0.5rem", "0.25rem"] }}
                      transition={{ 
                        repeat: Infinity, 
                        duration: 1.5,
                        ease: "easeInOut"
                      }}
                    >
                      View <ChevronRight className="w-3.5 h-3.5" />
                    </motion.span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-7xl mx-auto">
            <motion.div
              className="rounded-2xl border border-border bg-card p-8 hover:shadow-xl transition-all duration-300 group relative overflow-hidden"
              whileHover={{ y: -5 }}
            >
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
                <Button className="w-full h-12 text-base font-semibold rounded-xl group-hover:scale-105 transition-transform duration-300" variant="destructive" onClick={() => navigate("/report")}>
                  {t("landing.reportNow")} <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                </Button>
              </div>
            </motion.div>

            <motion.div
              id="track"
              className="rounded-2xl border border-border bg-card p-8 hover:shadow-xl transition-all duration-300 group relative overflow-hidden"
              whileHover={{ y: -5 }}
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
                  <Button type="submit" className="w-full h-12 text-base font-semibold rounded-xl group-hover:scale-105 transition-transform duration-300" disabled={trackLoading}>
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
            </motion.div>
          </div>
        </div>
      </CircularSection>

      {/* ══════════ ABOUT SECTION ══════════ */}
      <CircularSection direction="right" id="about" className="py-24 lg:py-32">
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
                  <motion.div key={item.label} className="flex gap-3 group" whileHover={{ x: 5 }}>
                    <div className={`w-10 h-10 rounded-lg ${item.color} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </motion.div>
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
                      "rounded-xl border border-border bg-card/80 backdrop-blur-sm p-5 border-l-4 hover:shadow-xl transition-all duration-300 cursor-pointer group",
                      card.accent
                    )}
                    initial={{ opacity: 0, x: 40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.15 }}
                    whileHover={{ x: 10 }}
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
      <CircularSection direction="left" id="contact" className="py-24 lg:py-32 bg-gradient-to-b from-background to-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="destructive" className="mb-4 rounded-full">
              <Siren className="w-3.5 h-3.5 mr-1.5" /> Emergency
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
                className="rounded-2xl border border-border bg-card p-6 text-center hover:shadow-xl transition-all duration-300 group cursor-pointer"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -5 }}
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
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4 group">
                <div className="relative isolate">
                  <div className="absolute inset-0 rounded-lg bg-primary/20 blur-md group-hover:bg-primary/30 transition-all duration-300" />
                  <img
                    src="/logo.png"
                    alt="SafeNet"
                    width={488}
                    height={511}
                    decoding="async"
                    className="relative h-9 w-9 shrink-0 rounded-lg object-contain [transform:translateZ(0)] [backface-visibility:hidden]"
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