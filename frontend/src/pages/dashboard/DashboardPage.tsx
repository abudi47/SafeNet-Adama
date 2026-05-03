import { useState, useEffect } from "react"
import {
  motion,
  useSpring,
  useTransform,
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
  const reduceMotion = useReducedMotion()

  const isCommander = user?.role === "commander"
  const [scope, setScope] = useState<"own" | "all">("own")
  const scopeParams =
    isCommander
      ? scope === "all"
        ? { stationId: "all" }
        : user?.stationId
          ? { stationId: user.stationId }
          : undefined
      : undefined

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
            className="space-y-6"
            variants={container}
            initial="hidden"
            animate="show"
          >
            {/* Quick Stats Grid - Modern Cards */}
            <motion.div variants={cardItem}>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Total Cases - Gradient Card */}
                <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/90 to-primary shadow-lg shadow-primary/20">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-primary-foreground/80 uppercase tracking-wider">
                          Total Cases
                        </p>
                        <p className="text-4xl font-bold text-primary-foreground">
                          <AnimatedCounter value={stats.totalCases} />
                        </p>
                        <div className="flex items-center gap-2 text-xs text-primary-foreground/90">
                          <FolderOpen className="h-3.5 w-3.5" />
                          <span>{stats.openCases} open</span>
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                        <Briefcase className="h-6 w-6 text-primary-foreground" />
                      </div>
                    </div>
                  </CardContent>
                  <div className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
                </Card>

                {/* Closed This Month - Success Card */}
                <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-500/20">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-white/80 uppercase tracking-wider">
                          Closed This Month
                        </p>
                        <p className="text-4xl font-bold text-white">
                          <AnimatedCounter value={stats.closedThisMonth} />
                        </p>
                        <div className="flex items-center gap-1 text-xs text-white/90">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {stats.totalCases > 0
                              ? Math.round((stats.closedThisMonth / stats.totalCases) * 100)
                              : 0}
                            % completion
                          </span>
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                        <CheckCircle2 className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                  <div className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
                </Card>

                {/* Active Officers - Info Card */}
                <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-blue-500 to-cyan-600 shadow-lg shadow-blue-500/20">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-white/80 uppercase tracking-wider">
                          Active Officers
                        </p>
                        <p className="text-4xl font-bold text-white">
                          <AnimatedCounter value={stats.activeOfficers} />
                        </p>
                        <div className="flex items-center gap-1 text-xs text-white/90">
                          <Users className="h-3.5 w-3.5" />
                          <span>On duty</span>
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                        <Users className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                  <div className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
                </Card>

                {/* Active Alerts - Warning Card */}
                <Card
                  className={cn(
                    "relative overflow-hidden border-0 shadow-lg",
                    stats.activeAlerts > 0
                      ? "bg-gradient-to-br from-red-500 to-orange-600 shadow-red-500/20"
                      : "bg-gradient-to-br from-slate-500 to-slate-600 shadow-slate-500/20"
                  )}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-white/80 uppercase tracking-wider">
                          Active Alerts
                        </p>
                        <p className="text-4xl font-bold text-white">
                          <AnimatedCounter value={stats.activeAlerts} />
                        </p>
                        <div className="flex items-center gap-1 text-xs text-white/90">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>
                            {stats.activeAlerts > 0 ? "Requires attention" : "All clear"}
                          </span>
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                        <ShieldAlert className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                  {stats.activeAlerts > 0 && (
                    <motion.div
                      className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-white/10"
                      animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.3, 0.5, 0.3],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    />
                  )}
                </Card>
              </div>
            </motion.div>

            {/* Secondary Stats - Compact Row */}
            <motion.div variants={cardItem}>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-lg bg-primary/10 p-3">
                      <Radio className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        <AnimatedCounter value={stats.activePatrols} />
                      </p>
                      <p className="text-xs text-muted-foreground">Active Patrols</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-lg bg-orange-500/10 p-3">
                      <FolderOpen className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        <AnimatedCounter value={stats.openCases} />
                      </p>
                      <p className="text-xs text-muted-foreground">Open Cases</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-lg bg-green-500/10 p-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        {stats.totalCases > 0
                          ? Math.round((stats.closedThisMonth / stats.totalCases) * 100)
                          : 0}
                        %
                      </p>
                      <p className="text-xs text-muted-foreground">Completion Rate</p>
                    </div>
                  </CardContent>
                </Card>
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
