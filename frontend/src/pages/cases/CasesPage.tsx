import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import {

  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Users,
  FileX2,
} from "lucide-react"
import { casesAPI, stationsAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { getStatusColor, getPriorityColor, formatDate } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Case, Station } from "@/types"

const CRIME_TYPES = [
  "assault",
  "burglary",
  "theft",
  "robbery",
  "vehicle_theft",
  "drug_related",
  "weapons",
  "cybercrime",
  "fraud",
  "homicide",
  "domestic_violence",
  "vandalism",
  "other",
] as const

const STATUSES = [
  "pending",
  "registered",
  "assigned",
  "investigating",
  "under_review",
  "pending_closure",
  "closed",
  "rejected",
] as const

const PRIORITIES = ["low", "medium", "high", "critical"] as const

const PAGE_SIZE = 15

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
}

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function CasesPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [cases, setCases] = useState<Case[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [priority, setPriority] = useState("")
  const [crimeType, setCrimeType] = useState("")
  const [stationFilter, setStationFilter] = useState("")
  const [stations, setStations] = useState<Station[]>([])

  const isAdmin = user?.role === "admin"

  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false
    stationsAPI
      .list()
      .then((res) => {
        if (cancelled) return
        setStations(res.data?.data ?? [])
      })
      .catch(() => {
        if (cancelled) return
        setStations([])
      })
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  const fetchCases = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = {
        page,
        limit: PAGE_SIZE,
        sort: "-createdAt",
      }
      if (search.trim()) params.search = search.trim()
      if (status && status !== "all") params.status = status
      if (priority && priority !== "all") params.priority = priority
      if (crimeType && crimeType !== "all") params.crimeType = crimeType
      if (isAdmin && stationFilter && stationFilter !== "all") {
        params.station = stationFilter
      }

      const { data } = await casesAPI.list(params)
      setCases(data.data ?? [])
      if (data.pagination) {
        setTotalPages(data.pagination.pages)
        setTotal(data.pagination.total)
      }
    } catch {
      setCases([])
    } finally {
      setLoading(false)
    }
  }, [page, search, status, priority, crimeType, isAdmin, stationFilter])

  useEffect(() => {
    fetchCases()
  }, [fetchCases])

  useEffect(() => {
    setPage(1)
  }, [search, status, priority, crimeType, stationFilter])

  function getStationName(c: Case) {
    if (!c.stationId) return "—"
    if (typeof c.stationId === "string") return c.stationId
    return (c.stationId as Station).name
  }

  function getOfficerCount(c: Case) {
    return c.assignedOfficerIds?.length ?? 0
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("cases.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("cases.subtitle")}
          </p>
        </div>
        {["cso", "admin", "commander"].includes(user?.role || "") && (
          <Button asChild>
            <Link to="/cases/new">
              <Plus className="mr-2 h-4 w-4" />
              {t("cases.newCase")}
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("common.filters")}</span>
          <div className={`mt-3 grid gap-3 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("cases.searchByCaseNumber")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder={t("cases.allStatuses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("cases.allStatuses")}</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {label(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue placeholder={t("cases.allPriorities")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("cases.allPriorities")}</SelectItem>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {label(p)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={crimeType} onValueChange={setCrimeType}>
              <SelectTrigger>
                <SelectValue placeholder="All Crime Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Crime Types</SelectItem>
                {CRIME_TYPES.map((ct) => (
                  <SelectItem key={ct} value={ct}>
                    {label(ct)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isAdmin && (
              <Select value={stationFilter} onValueChange={setStationFilter}>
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
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-1 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : cases.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <FileX2 className="mb-4 h-12 w-12 text-muted-foreground/50" />
              <h3 className="text-lg font-semibold">{t("cases.noCases")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("cases.adjustFilters")}
              </p>
              {["cso", "admin", "commander"].includes(user?.role || "") && (
                <Button asChild className="mt-4" variant="outline">
                  <Link to="/cases/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Case
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <motion.div variants={container} initial="hidden" animate="show">
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case #</TableHead>
                    <TableHead>Crime Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead className="text-center">
                      <Users className="mx-auto h-4 w-4" />
                    </TableHead>
                    <TableHead>Station</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cases.map((c) => (
                    <motion.tr
                      key={c._id}
                      variants={item}
                      className="border-b transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="font-medium">
                        <Link
                          to={`/cases/${c._id}`}
                          className="font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {c.caseNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="capitalize">
                        {label(c.crimeType)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={getStatusColor(c.status)}
                        >
                          {label(c.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={getPriorityColor(c.priority)}
                        >
                          {label(c.priority)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {getOfficerCount(c)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {getStationName(c)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDate(c.createdAt)}
                      </TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {!loading && cases.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium">{(page - 1) * PAGE_SIZE + 1}</span>
            {" – "}
            <span className="font-medium">
              {Math.min(page * PAGE_SIZE, total)}
            </span>{" "}
            of <span className="font-medium">{total}</span> cases
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  )
}
