import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import {
  ScrollText,
  Search,
  Loader2,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  ExternalLink,
  Globe,
  Calendar,
  User,
  Filter,
  X,
} from "lucide-react"
import { Link } from "react-router-dom"
import { auditLogsAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { cn, formatDateTime } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { AuditLog, User as UserType } from "@/types"

function formatActionName(action: string): string {
  return action
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

type ActionCategory = "create" | "update" | "delete" | "login" | "logout" | "view" | "other"

function getActionCategory(action: string): ActionCategory {
  const lower = action.toLowerCase()
  if (lower.includes("create") || lower.includes("register") || lower.includes("add")) return "create"
  if (lower.includes("update") || lower.includes("edit") || lower.includes("change") || lower.includes("assign")) return "update"
  if (lower.includes("delete") || lower.includes("remove") || lower.includes("deactivate")) return "delete"
  if (lower.includes("login") || lower.includes("sign_in")) return "login"
  if (lower.includes("logout") || lower.includes("sign_out")) return "logout"
  if (lower.includes("view") || lower.includes("read") || lower.includes("get") || lower.includes("export")) return "view"
  return "other"
}

const ACTION_STYLES: Record<ActionCategory, { color: string; bg: string; border: string; icon: React.ElementType }> = {
  create: { color: "text-success", bg: "bg-success/10", border: "border-success/30", icon: PlusCircle },
  update: { color: "text-info", bg: "bg-info/10", border: "border-info/30", icon: Pencil },
  delete: { color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/30", icon: Trash2 },
  login: { color: "text-muted-foreground", bg: "bg-muted", border: "border-border", icon: LogIn },
  logout: { color: "text-muted-foreground", bg: "bg-muted", border: "border-border", icon: LogOut },
  view: { color: "text-chart-5", bg: "bg-chart-5/10", border: "border-chart-5/30", icon: Eye },
  other: { color: "text-muted-foreground", bg: "bg-muted", border: "border-border", icon: ScrollText },
}

const ENTITY_TYPES = ["case", "evidence", "user", "alert", "patrol", "station", "report", "criminal_record", "person"]

const ENTITY_ROUTES: Record<string, string> = {
  case: "/cases",
  evidence: "/evidence",
  user: "/users",
  alert: "/alerts",
  patrol: "/patrols",
  station: "/stations",
  report: "/reports",
  criminal_record: "/criminal-records",
  person: "/persons",
}

function getUserName(userId: AuditLog["userId"]): string {
  if (typeof userId === "object" && userId !== null) return (userId as UserType).fullName
  return userId ?? "System"
}

function getUserBadge(userId: AuditLog["userId"]): string | null {
  if (typeof userId === "object" && userId !== null) return (userId as UserType).badgeNumber
  return null
}

export default function AuditLogsPage() {
  const { toast } = useToast()
  const { t } = useTranslation()

  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [pageSize, setPageSize] = useState(20)

  const [actionSearch, setActionSearch] = useState("")
  const [entityType, setEntityType] = useState("")
  const [userSearch, setUserSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = { page, limit: pageSize, sort: "-timestamp" }
      if (actionSearch) params.action = actionSearch
      if (entityType && entityType !== "all") params.entityType = entityType
      if (userSearch) params.user = userSearch
      if (dateFrom) params.startDate = dateFrom
      if (dateTo) params.endDate = dateTo

      const { data } = await auditLogsAPI.list(params)
      setLogs(data.data ?? [])
      setTotalPages(data.pagination?.pages ?? 1)
      setTotal(data.pagination?.total ?? 0)
    } catch {
      toast({ title: "Failed to load audit logs", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, actionSearch, entityType, userSearch, dateFrom, dateTo, toast])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  useEffect(() => {
    setPage(1)
  }, [actionSearch, entityType, userSearch, dateFrom, dateTo, pageSize])

  const hasFilters = actionSearch || (entityType && entityType !== "all") || userSearch || dateFrom || dateTo

  function clearFilters() {
    setActionSearch("")
    setEntityType("")
    setUserSearch("")
    setDateFrom("")
    setDateTo("")
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("auditLogs.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("auditLogs.subtitle")} · {total.toLocaleString()} total entries
          </p>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Filters</span>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto gap-1 text-xs text-muted-foreground">
                  <X className="h-3 w-3" />
                  Clear all
                </Button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search action..."
                  value={actionSearch}
                  onChange={(e) => setActionSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={entityType} onValueChange={setEntityType}>
                <SelectTrigger>
                  <SelectValue placeholder="Entity Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Entities</SelectItem>
                  {ENTITY_TYPES.map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">
                      {t.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search user..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="date"
                  placeholder="From"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="date"
                  placeholder="To"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        {loading ? (
          <Card>
            <CardContent className="p-6 space-y-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-28" />
                </div>
              ))}
            </CardContent>
          </Card>
        ) : logs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="rounded-full bg-muted p-4">
                <ScrollText className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{t("auditLogs.noLogs")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {hasFilters ? "Try adjusting your filters." : "No activity has been logged yet."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
              <TooltipProvider>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead className="hidden md:table-cell">Entity</TableHead>
                      <TableHead className="hidden lg:table-cell">Entity ID</TableHead>
                      <TableHead className="hidden xl:table-cell">IP Address</TableHead>
                      <TableHead className="hidden 2xl:table-cell">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log, idx) => {
                      const category = getActionCategory(log.action)
                      const style = ACTION_STYLES[category]
                      const ActionIcon = style.icon
                      const badge = getUserBadge(log.userId)
                      const entityRoute = log.entityType ? ENTITY_ROUTES[log.entityType.toLowerCase()] : null
                      const detailsStr = log.details ? JSON.stringify(log.details, null, 2) : null

                      return (
                        <motion.tr
                          key={log._id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.02 }}
                          className="group border-b transition-colors hover:bg-muted/50"
                        >
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatDateTime(log.timestamp)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{getUserName(log.userId)}</span>
                              {badge && (
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                  {badge}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className={cn("rounded p-1", style.bg)}>
                                <ActionIcon className={cn("h-3.5 w-3.5", style.color)} />
                              </div>
                              <Badge variant="outline" className={cn("text-xs", style.border, style.color)}>
                                {formatActionName(log.action)}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className="text-sm capitalize text-muted-foreground">
                              {log.entityType?.replace(/_/g, " ") ?? "—"}
                            </span>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {log.entityId && entityRoute ? (
                              <Link
                                to={`${entityRoute}/${log.entityId}`}
                                className="inline-flex items-center gap-1 text-sm font-mono text-primary hover:underline"
                              >
                                {log.entityId.slice(-8)}
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            ) : log.entityId ? (
                              <span className="text-sm font-mono text-muted-foreground">{log.entityId.slice(-8)}</span>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="hidden xl:table-cell">
                            {log.ipAddress ? (
                              <span className="flex items-center gap-1 text-sm font-mono text-muted-foreground">
                                <Globe className="h-3 w-3" />
                                {log.ipAddress}
                              </span>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="hidden 2xl:table-cell max-w-xs">
                            {detailsStr ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="cursor-help text-xs text-muted-foreground truncate block max-w-[200px]">
                                    {detailsStr.slice(0, 60)}…
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="left" className="max-w-sm">
                                  <pre className="text-xs whitespace-pre-wrap">{detailsStr}</pre>
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </motion.tr>
                      )
                    })}
                  </TableBody>
                </Table>
              </TooltipProvider>
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </p>
                  <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(Number(v))}>
                    <SelectTrigger className="h-8 w-[70px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">per page</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>
    </div>
  )
}
