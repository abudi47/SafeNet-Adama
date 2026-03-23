import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import {
  BarChart3,
  Plus,
  Download,
  Eye,
  FileText,
  Loader2,
  Calendar,
  TrendingUp,
  Users,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts"
import { reportsAPI, stationsAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { cn, formatDate, CHART_COLORS } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Report, Station } from "@/types"

const TYPE_COLORS: Record<string, string> = {
  daily: "bg-info/15 text-info border-info/30",
  weekly: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  monthly: "bg-warning/15 text-warning border-warning/30",
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
}

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } },
}

function getGeneratedByName(generatedBy: Report["generatedBy"]): string {
  if (typeof generatedBy === "object" && generatedBy !== null) return generatedBy.fullName
  return generatedBy ?? "System"
}

function getStationName(station: Report["stationId"]): string {
  if (typeof station === "object" && station !== null) return (station as Station).name
  return station ?? "All Stations"
}

export default function ReportsPage() {
  const { toast } = useToast()
  const { t } = useTranslation()
  const [tab, setTab] = useState("list")

  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [dashboardData, setDashboardData] = useState<Record<string, any> | null>(null)
  const [dashLoading, setDashLoading] = useState(false)

  const [generateOpen, setGenerateOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [stations, setStations] = useState<Station[]>([])
  const [genForm, setGenForm] = useState({
    type: "daily",
    periodStart: "",
    periodEnd: "",
    stationId: "",
  })

  const [exporting, setExporting] = useState<string | null>(null)

  const fetchReports = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await reportsAPI.list({ page, limit: 10, sort: "-createdAt" })
      setReports(data.data ?? [])
      setTotalPages(data.pagination?.pages ?? 1)
    } catch {
      toast({ title: "Failed to load reports", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [page, toast])

  const fetchDashboard = useCallback(async () => {
    setDashLoading(true)
    try {
      const { data } = await reportsAPI.getDashboard()
      setDashboardData(data.data ?? data)
    } catch {
      toast({ title: "Failed to load dashboard data", variant: "destructive" })
    } finally {
      setDashLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  useEffect(() => {
    if (tab === "dashboard" && !dashboardData) {
      fetchDashboard()
    }
  }, [tab, dashboardData, fetchDashboard])

  useEffect(() => {
    stationsAPI.list().then((res) => setStations(res.data.data ?? [])).catch(() => {})
  }, [])

  async function handleGenerate() {
    if (!genForm.periodStart || !genForm.periodEnd) {
      toast({ title: "Start and end dates are required", variant: "destructive" })
      return
    }
    setGenerating(true)
    try {
      await reportsAPI.generate({
        type: genForm.type,
        period: { start: genForm.periodStart, end: genForm.periodEnd },
        ...(genForm.stationId && genForm.stationId !== "all" && { stationId: genForm.stationId }),
      })
      toast({ title: "Report generated successfully", variant: "success" })
      setGenerateOpen(false)
      setGenForm({ type: "daily", periodStart: "", periodEnd: "", stationId: "" })
      fetchReports()
    } catch {
      toast({ title: "Failed to generate report", variant: "destructive" })
    } finally {
      setGenerating(false)
    }
  }

  async function handleExport(id: string) {
    setExporting(id)
    try {
      const response = await reportsAPI.export(id, "csv")
      const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: "text/csv" })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `report-${id}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      toast({ title: "Report exported", variant: "success" })
    } catch {
      toast({ title: "Failed to export report", variant: "destructive" })
    } finally {
      setExporting(null)
    }
  }

  const statCards = [
    { label: "Total Cases", value: dashboardData?.totalCases ?? 0, icon: FileText, color: "text-primary", bg: "bg-primary/10" },
    { label: "Open Cases", value: dashboardData?.openCases ?? 0, icon: TrendingUp, color: "text-primary", bg: "bg-primary/10" },
    { label: "Closed This Month", value: dashboardData?.closedThisMonth ?? 0, icon: ShieldCheck, color: "text-primary", bg: "bg-primary/10" },
    { label: "Active Officers", value: dashboardData?.activeOfficers ?? 0, icon: Users, color: "text-primary", bg: "bg-primary/10" },
  ]

  const caseStatusData = dashboardData?.casesByStatus
    ? Object.entries(dashboardData.casesByStatus).map(([name, value]) => ({
        name: name.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()),
        value: value as number,
      }))
    : []

  const crimeTypeData = dashboardData?.casesByCrimeType
    ? Object.entries(dashboardData.casesByCrimeType).map(([name, value]) => ({
        name: name.replace(/\b\w/g, (c: string) => c.toUpperCase()),
        value: value as number,
      }))
    : []

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("reports.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("reports.subtitle")}</p>
        </div>
        <Button onClick={() => setGenerateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          {t("reports.generateReport")}
        </Button>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="list" className="gap-1.5">
              <FileText className="h-4 w-4" />
              Reports List
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="gap-1.5">
              <BarChart3 className="h-4 w-4" />
              Dashboard Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            {loading ? (
              <Card>
                <CardContent className="p-0">
                  <div className="space-y-3 p-6">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-4">
                        <Skeleton className="h-5 w-1/4" />
                        <Skeleton className="h-5 w-16" />
                        <Skeleton className="h-5 w-1/5" />
                        <Skeleton className="h-5 w-1/6" />
                        <Skeleton className="h-5 w-20" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : reports.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <div className="rounded-full bg-muted p-4">
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{t("reports.noReports")}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Generate your first report to get started.
                  </p>
                  <Button onClick={() => setGenerateOpen(true)} className="mt-4 gap-2" variant="outline">
                    <Plus className="h-4 w-4" />
                    {t("reports.generateReport")}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Period</TableHead>
                        <TableHead className="hidden md:table-cell">Generated By</TableHead>
                        <TableHead className="hidden lg:table-cell">Station</TableHead>
                        <TableHead className="hidden sm:table-cell">Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map((report, idx) => (
                        <motion.tr
                          key={report._id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.03 }}
                          className="group border-b transition-colors hover:bg-muted/50"
                        >
                          <TableCell className="font-medium">{report.title}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("capitalize", TYPE_COLORS[report.type])}>
                              {report.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(report.period.start)} - {formatDate(report.period.end)}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {getGeneratedByName(report.generatedBy)}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                            {getStationName(report.stationId)}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                            {formatDate(report.createdAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="View report">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Export CSV"
                                disabled={exporting === report._id}
                                onClick={() => handleExport(report._id)}
                              >
                                {exporting === report._id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t px-4 py-3">
                      <p className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => p - 1)}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="dashboard">
            {dashLoading ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                          <Skeleton className="h-12 w-12 rounded-lg" />
                          <div className="space-y-2">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-7 w-16" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
                  <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
                </div>
              </div>
            ) : (
              <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {statCards.map((stat) => {
                    const Icon = stat.icon
                    return (
                      <motion.div key={stat.label} variants={item}>
                        <Card className="transition-shadow hover:shadow-md">
                          <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                              <div className={cn("rounded-lg p-3", stat.bg)}>
                                <Icon className={cn("h-6 w-6", stat.color)} />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                                <p className="text-2xl font-bold tabular-nums">{stat.value.toLocaleString()}</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )
                  })}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <motion.div variants={item}>
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <BarChart3 className="h-5 w-5 text-primary" />
                          Case Status Distribution
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {caseStatusData.length > 0 ? (
                          <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={caseStatusData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                              <XAxis dataKey="name" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                              <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                              <RechartsTooltip
                                contentStyle={{
                                  backgroundColor: "hsl(var(--card))",
                                  borderColor: "hsl(var(--border))",
                                  borderRadius: 8,
                                  fontSize: 12,
                                }}
                              />
                              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={50}>
                                {caseStatusData.map((_, index) => (
                                  <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-64 items-center justify-center text-muted-foreground">
                            No status data available
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>

                  <motion.div variants={item}>
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <TrendingUp className="h-5 w-5 text-primary" />
                          Crime Type Breakdown
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {crimeTypeData.length > 0 ? (
                          <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                              <Pie
                                data={crimeTypeData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={110}
                                paddingAngle={3}
                                dataKey="value"
                                nameKey="name"
                                label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                                labelLine={false}
                              >
                                {crimeTypeData.map((_, index) => (
                                  <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip
                                contentStyle={{
                                  backgroundColor: "hsl(var(--card))",
                                  borderColor: "hsl(var(--border))",
                                  borderRadius: 8,
                                  fontSize: 12,
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-64 items-center justify-center text-muted-foreground">
                            No crime type data available
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </TabsContent>
        </Tabs>
      </motion.div>

      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Generate Report</DialogTitle>
            <DialogDescription>Create a new report for a specific time period.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select value={genForm.type} onValueChange={(v) => setGenForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="periodStart">Period Start</Label>
                <Input
                  id="periodStart"
                  type="date"
                  value={genForm.periodStart}
                  onChange={(e) => setGenForm((f) => ({ ...f, periodStart: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="periodEnd">Period End</Label>
                <Input
                  id="periodEnd"
                  type="date"
                  value={genForm.periodEnd}
                  onChange={(e) => setGenForm((f) => ({ ...f, periodEnd: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Station (Optional)</Label>
              <Select
                value={genForm.stationId}
                onValueChange={(v) => setGenForm((f) => ({ ...f, stationId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Stations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Stations</SelectItem>
                  {stations.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={generating} className="gap-2">
              {generating && <Loader2 className="h-4 w-4 animate-spin" />}
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
