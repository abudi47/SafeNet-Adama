import { useState, useEffect, useMemo, useRef, useLayoutEffect } from "react"
import {
  motion,
  useSpring,
  useTransform,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from "framer-motion"
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import {
  Briefcase,
  FolderOpen,
  CheckCircle2,
  Users,
  ShieldAlert,
  Radio,
  Calendar,
  ArrowUpRight,
  Building2,
  Globe2,
} from "lucide-react"
import { format } from "date-fns"
import { useTranslation } from "react-i18next"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { reportsAPI, casesAPI } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn, formatRelativeTime } from "@/lib/utils"
import type { DashboardStats, Case } from "@/types"

const DONUT_COLORS = [
  "var(--chart-1)",
  "var(--chart-4)",
  "var(--chart-3)",
  "var(--chart-2)",
  "var(--chart-5)",
  "var(--info)",
  "var(--primary)",
  "var(--warning)",
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const cardItem = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 300, damping: 24 },
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
}

function AnimatedCounter({ value }: { value: number }) {
  const spring = useSpring(0, { stiffness: 80, damping: 20 })
  const display = useTransform(spring, (v) => Math.round(v).toLocaleString())

  useEffect(() => {
    spring.set(value)
  }, [spring, value])

  return <motion.span>{display}</motion.span>
}

function ProgressRing({
  value,
  max,
  size = 52,
  strokeWidth = 5,
  gradientId,
  fromColor,
  toColor,
}: {
  value: number
  max: number
  size?: number
  strokeWidth?: number
  gradientId: string
  fromColor: string
  toColor: string
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const pct = max > 0 ? Math.min(value / max, 1) : 0

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-muted-foreground/10"
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: circumference * (1 - pct) }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={fromColor} />
          <stop offset="100%" stopColor={toColor} />
        </linearGradient>
      </defs>
    </svg>
  )
}

interface ChartTooltipProps {
  active?: boolean
  payload?: Array<{
    value: number
    color?: string
    name?: string
    payload?: Record<string, unknown>
  }>
  label?: string
}

function GlassTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  const displayLabel =
    label || payload[0]?.name || (payload[0]?.payload?.name as string)

  return (
    <div className="rounded-xl border border-border/50 bg-popover/80 px-4 py-3 shadow-2xl backdrop-blur-xl">
      {displayLabel && (
        <p className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground">
          {displayLabel}
        </p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-sm font-semibold text-foreground">
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  )
}

const statusVariant = (status: string) => {
  const map: Record<
    string,
    "default" | "secondary" | "destructive" | "success" | "warning" | "outline"
  > = {
    pending: "warning",
    registered: "secondary",
    assigned: "default",
    investigating: "default",
    under_review: "warning",
    pending_closure: "outline",
    closed: "success",
    rejected: "destructive",
  }
  return map[status] ?? "secondary"
}

const priorityVariant = (priority: string) => {
  const map: Record<
    string,
    "default" | "secondary" | "destructive" | "success" | "warning" | "outline"
  > = {
    low: "secondary",
    medium: "warning",
    high: "destructive",
    critical: "destructive",
  }
  return map[priority] ?? "secondary"
}

const statusDot = (status: string) => {
  const map: Record<string, string> = {
    pending: "bg-warning",
    registered: "bg-primary",
    assigned: "bg-primary",
    investigating: "bg-primary",
    under_review: "bg-primary",
    pending_closure: "bg-primary",
    closed: "bg-success",
    rejected: "bg-destructive",
  }
  return map[status] ?? "bg-primary"
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [chartData, setChartData] = useState<{
    byStatus: { name: string; value: number }[]
    byType: { name: string; value: number }[]
  } | null>(null)
  const [recentCases, setRecentCases] = useState<Case[]>([])
  const [loading, setLoading] = useState(true)
  const [recentCasesLoading, setRecentCasesLoading] = useState(true)
  const [kpiPaused, setKpiPaused] = useState(false)
  const carouselTrackRef = useRef<HTMLDivElement | null>(null)
  const [singleTrackWidth, setSingleTrackWidth] = useState(0)
  const carouselX = useMotionValue(0)
  const reduceMotion = useReducedMotion()

  const isCommander = user?.role === "commander"
  const [scope, setScope] = useState<"own" | "all">("own")
  const scopeParams =
    isCommander && scope === "all" ? { stationId: "all" } : undefined

  useEffect(() => {
    async function load() {
      setLoading(true)
      setRecentCasesLoading(true)
      const listParams: Record<string, any> = { limit: 5, sort: "-createdAt" }
      if (isCommander && scope === "all") {
        // Commanders cannot list cases cross-station for actions; the toggle only
        // affects read-only stats. Keep `recentCases` scoped to their own station.
      }
      const results = await Promise.allSettled([
        reportsAPI.getDashboard(scopeParams),
        casesAPI.getStats(scopeParams),
      ])

      if (results[0].status === "fulfilled") {
        setStats(results[0].value.data.data)
      }

      if (results[1].status === "fulfilled") {
        const raw = results[1].value.data.data
        const statusData = raw.byStatus ?? {}
        const typeData = raw.byCrimeType ?? {}
        const byStatus = (
          Array.isArray(statusData)
            ? statusData
            : Object.entries(statusData).map(([k, v]) => ({
                _id: k,
                count: v as number,
              }))
        ).map((s: { _id: string; count: number }) => ({
          name: s._id
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c: string) => c.toUpperCase()),
          value: s.count,
        }))
        const byType = (
          Array.isArray(typeData)
            ? typeData
            : Object.entries(typeData).map(([k, v]) => ({
                _id: k,
                count: v as number,
              }))
        ).map((row: { _id: string; count: number }) => ({
          name: row._id
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c: string) => c.toUpperCase()),
          value: row.count,
        }))
        setChartData({ byStatus, byType })
      }

      const anyFailed = results.some((r) => r.status === "rejected")
      if (anyFailed) {
        toast({
          variant: "warning",
          title: t("dashboard.partialLoad"),
          description: t("dashboard.partialLoadDesc"),
        })
      }

      setLoading(false)

      // Load timeline separately so top KPI/charts render faster.
      const recentResult = await Promise.allSettled([casesAPI.list(listParams)])
      if (recentResult[0].status === "fulfilled") {
        setRecentCases(recentResult[0].value.data.data ?? [])
      } else {
        toast({
          variant: "warning",
          title: t("dashboard.partialLoad"),
          description: t("dashboard.partialLoadDesc"),
        })
      }
      setRecentCasesLoading(false)
    }
    load()
  }, [t, toast, isCommander, scope])

  const donutTotal =
    chartData?.byType?.reduce((sum, d) => sum + d.value, 0) ?? 0

  const hour = new Date().getHours()
  const greeting =
    hour < 12
      ? t("dashboard.greeting.morning")
      : hour < 17
        ? t("dashboard.greeting.afternoon")
        : t("dashboard.greeting.evening")

  useLayoutEffect(() => {
    const measure = () => {
      if (!carouselTrackRef.current) return
      setSingleTrackWidth(carouselTrackRef.current.scrollWidth / 2)
    }

    measure()
    const observer = new ResizeObserver(measure)
    if (carouselTrackRef.current) observer.observe(carouselTrackRef.current)

    return () => observer.disconnect()
  }, [stats])

  useAnimationFrame((_, delta) => {
    if (reduceMotion || kpiPaused || !singleTrackWidth) return

    const pxPerSecond = 24
    const next = carouselX.get() - (pxPerSecond * delta) / 1000
    carouselX.set(next <= -singleTrackWidth ? next + singleTrackWidth : next)
  })

  const kpiCards = useMemo(() => {
    if (!stats) return []

    return [
      {
        key: "open-cases",
        content: (
          <Card className="h-full overflow-hidden">
            <CardContent className="flex h-full items-center gap-4 p-5">
              <ProgressRing
                value={stats.openCases}
                max={stats.totalCases}
                gradientId="open-ring"
                fromColor="#f59e0b"
                toColor="#ef4444"
              />
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {t("dashboard.openCases")}
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight">
                  <AnimatedCounter value={stats.openCases} />
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {stats.totalCases > 0
                    ? Math.round((stats.openCases / stats.totalCases) * 100)
                    : 0}
                  % {t("dashboard.ofTotal")}
                </p>
              </div>
            </CardContent>
          </Card>
        ),
      },
      {
        key: "closed-this-month",
        content: (
          <Card className="h-full overflow-hidden">
            <CardContent className="flex h-full flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("dashboard.closedThisMonth")}
                  </p>
                  <div className="rounded-lg bg-muted p-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  </div>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight">
                  <AnimatedCounter value={stats.closedThisMonth} />
                </p>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full rounded-full bg-success"
                  initial={{ width: 0 }}
                  animate={{
                    width: `${Math.min(
                      (stats.closedThisMonth / Math.max(stats.totalCases, 1)) *
                        100,
                      100
                    )}%`,
                  }}
                  transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                />
              </div>
            </CardContent>
          </Card>
        ),
      },
      {
        key: "active-officers",
        content: (
          <Card className="h-full overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("dashboard.activeOfficers")}
                </p>
                <div className="rounded-lg bg-muted p-1.5">
                  <Users className="h-3.5 w-3.5 text-primary" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <p className="text-2xl font-bold tracking-tight">
                  <AnimatedCounter value={stats.activeOfficers} />
                </p>
                {stats.activeOfficers > 0 && (
                  <span className="flex items-center gap-0.5 text-[11px] font-medium text-success">
                    <ArrowUpRight className="h-3 w-3" />
                    {t("dashboard.onDuty")}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ),
      },
      {
        key: "active-patrols",
        content: (
          <Card className="h-full overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("dashboard.activePatrols")}
                </p>
                <div className="relative">
                  <div className="rounded-lg bg-muted p-1.5">
                    <Radio className="h-3.5 w-3.5 text-primary" />
                  </div>
                  {stats.activePatrols > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-primary" />
                  )}
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight">
                <AnimatedCounter value={stats.activePatrols} />
              </p>
            </CardContent>
          </Card>
        ),
      },
      {
        key: "active-alerts",
        content: (
          <Card
            className={cn(
              "h-full overflow-hidden",
              stats.activeAlerts > 0 ? "ring-1 ring-destructive/20" : ""
            )}
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  {t("dashboard.activeAlerts")}
                </p>
                <div className="rounded-lg bg-muted p-1.5">
                  <ShieldAlert
                    className={cn(
                      "h-3.5 w-3.5",
                      stats.activeAlerts > 0
                        ? "text-destructive"
                        : "text-destructive/70"
                    )}
                  />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight">
                <AnimatedCounter value={stats.activeAlerts} />
              </p>
              {stats.activeAlerts > 0 && (
                <p className="mt-1 text-[11px] font-medium text-destructive/80">
                  {t("dashboard.requiresAttention")}
                </p>
              )}
            </CardContent>
          </Card>
        ),
      },
    ]
  }, [stats, t])

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {greeting},{" "}
            {user?.fullName?.split(" ")[0] ?? "Officer"}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>

        {isCommander && (
          <div className="space-y-1">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Stats scope
            </p>
            <Tabs value={scope} onValueChange={(v) => setScope(v as "own" | "all")}>
              <TabsList>
                <TabsTrigger value="own" className="gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  My station
                </TabsTrigger>
                <TabsTrigger value="all" className="gap-1.5">
                  <Globe2 className="h-3.5 w-3.5" />
                  All stations
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {scope === "all" && (
              <p className="text-[11px] text-muted-foreground">
                Cross-station view is read-only. Case actions still require your station.
              </p>
            )}
          </div>
        )}
      </motion.div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        </div>
      ) : (
        stats && (
          <motion.div
            className="space-y-4"
            variants={container}
            initial="hidden"
            animate="show"
          >
            <motion.div variants={cardItem}>
              <Card className="relative overflow-hidden border-0 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
                <CardContent className="relative flex items-center justify-between p-6 md:p-8">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      {t("dashboard.totalCases")}
                    </p>
                    <p className="mt-3 text-5xl font-extrabold tracking-tight md:text-6xl">
                      <AnimatedCounter value={stats.totalCases} />
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="flex items-center gap-1.5 text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span className="font-medium">
                          {stats.closedThisMonth}
                        </span>
                        <span className="text-slate-500">closed this month</span>
                      </span>
                      <span className="hidden h-3 w-px bg-slate-700 sm:block" />
                      <span className="flex items-center gap-1.5 text-warning">
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span className="font-medium">{stats.openCases}</span>
                        <span className="text-slate-500">open</span>
                      </span>
                    </div>
                  </div>
                  <div className="hidden md:block">
                    <div className="rounded-2xl bg-white/[0.05] p-5 ring-1 ring-white/[0.08]">
                      <Briefcase className="h-10 w-10 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={cardItem}>
              <div
                className="relative overflow-hidden rounded-2xl"
                onMouseEnter={() => setKpiPaused(true)}
                onMouseLeave={() => setKpiPaused(false)}
                onFocusCapture={() => setKpiPaused(true)}
                onBlurCapture={() => setKpiPaused(false)}
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-background to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-background to-transparent" />
                <div className="pointer-events-none absolute inset-y-2 left-1/2 z-10 w-[22rem] -translate-x-1/2 rounded-2xl bg-primary/[0.06] blur-xl md:w-[28rem]" />

                <motion.div
                  ref={carouselTrackRef}
                  className="flex w-max gap-4 py-1"
                  style={reduceMotion ? undefined : { x: carouselX }}
                >
                  {[...kpiCards, ...kpiCards].map((card, idx) => (
                    <motion.div
                      key={`${card.key}-${idx}`}
                      className="w-[250px] shrink-0 sm:w-[260px] md:w-[280px]"
                      whileHover={{ scale: 1.02 }}
                      transition={{ type: "spring", stiffness: 280, damping: 24 }}
                    >
                      <div className="rounded-xl shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-primary/10">
                        {card.content}
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-[400px] rounded-xl" />
          ))}
        </div>
      ) : (
        <motion.div
          className="grid gap-6 lg:grid-cols-2"
          variants={fadeUp}
          initial="hidden"
          animate="show"
        >
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {t("dashboard.casesByStatus")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={chartData?.byStatus ?? []}
                  barCategoryGap="20%"
                >
                  <defs>
                    <linearGradient
                      id="barGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#6366f1"
                        stopOpacity={0.85}
                      />
                      <stop
                        offset="100%"
                        stopColor="#6366f1"
                        stopOpacity={0.15}
                      />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                    width={32}
                  />
                  <Tooltip
                    content={<GlassTooltip />}
                    cursor={{ fill: "rgba(128,128,128,0.06)" }}
                  />
                  <Bar
                    dataKey="value"
                    fill="url(#barGrad)"
                    radius={[8, 8, 0, 0]}
                    animationDuration={1200}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {t("dashboard.casesByCrimeType")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <ResponsiveContainer width="100%" height={320}>
                  <PieChart>
                    <Pie
                      data={chartData?.byType ?? []}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={4}
                      dataKey="value"
                      nameKey="name"
                      strokeWidth={0}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    >
                      {(chartData?.byType ?? []).map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<GlassTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                {donutTotal > 0 && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <p className="text-3xl font-bold tracking-tight">
                        {donutTotal}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {t("dashboard.total")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
                {(chartData?.byType ?? []).map((entry, idx) => (
                  <div
                    key={entry.name}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          DONUT_COLORS[idx % DONUT_COLORS.length],
                      }}
                    />
                    {entry.name}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("dashboard.recentCases")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentCasesLoading ? (
              <div className="space-y-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-4">
                    <Skeleton className="h-3 w-3 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentCases.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-2xl bg-muted/50 p-4">
                  <Briefcase className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <p className="mt-4 text-sm font-medium text-muted-foreground">
                  {t("dashboard.noCases")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground/60">
                  Cases will appear here as they are filed
                </p>
              </div>
            ) : (
              <div>
                {recentCases.map((c, i) => (
                  <div key={c._id} className="flex gap-4">
                    <div className="flex flex-col items-center pt-1.5">
                      <div
                        className={cn(
                          "h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-background",
                          statusDot(c.status)
                        )}
                      />
                      {i < recentCases.length - 1 && (
                        <div className="w-px flex-1 bg-border" />
                      )}
                    </div>
                    <div
                      className={cn(
                        "flex-1 pb-6",
                        i === recentCases.length - 1 && "pb-0"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold leading-none">
                            {c.caseNumber}
                          </p>
                          <p className="mt-1.5 text-xs capitalize text-muted-foreground">
                            {c.crimeType.replace(/_/g, " ")}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground/70">
                          {formatRelativeTime(c.createdAt)}
                        </span>
                      </div>
                      <div className="mt-2.5 flex gap-1.5">
                        <Badge
                          variant={statusVariant(c.status)}
                          className="px-2 py-0 text-[10px]"
                        >
                          {c.status.replace(/_/g, " ")}
                        </Badge>
                        <Badge
                          variant={priorityVariant(c.priority)}
                          className="px-2 py-0 text-[10px]"
                        >
                          {c.priority}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
