import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Bell,
  BellRing,
  Plus,
  AlertTriangle,
  Search as SearchIcon,
  Siren,
  UserX,
  Crosshair,
  CheckCircle2,
  Loader2,
  Clock,
  Users,
  Eye,
  Trash2,
} from "lucide-react"
import { alertsAPI, stationsAPI } from "@/lib/api"
import { getSocket } from "@/lib/socket"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { cn, getPriorityColor, formatRelativeTime } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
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
import LocationMapPicker, { type MapCoords } from "@/components/maps/LocationMapPicker"
import { normalizeAlert, normalizeAlerts } from "@/lib/alertHelpers"
import type { Alert, Station } from "@/types"

const ALERT_TYPES = ["crime", "missing", "wanted", "emergency"] as const
const ALERT_PRIORITIES = ["low", "medium", "high"] as const

const alertTypeConfig: Record<
  string,
  { icon: React.ElementType; color: string; bgColor: string; borderColor: string }
> = {
  crime: {
    icon: Siren,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    borderColor: "border-destructive/20",
  },
  missing: {
    icon: UserX,
    color: "text-info",
    bgColor: "bg-info/10",
    borderColor: "border-info/20",
  },
  wanted: {
    icon: Crosshair,
    color: "text-chart-5",
    bgColor: "bg-chart-5/10",
    borderColor: "border-chart-5/20",
  },
  emergency: {
    icon: AlertTriangle,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    borderColor: "border-destructive/20",
  },
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const cardAnim = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 280, damping: 22 } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2 } },
}

function getCreatorName(createdBy: Alert["createdBy"]): string {
  if (typeof createdBy === "object" && createdBy !== null) return createdBy.fullName
  return createdBy
}

export default function AlertsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [allAlerts, setAllAlerts] = useState<Alert[]>([])
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState("all")

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createForm, setCreateForm] = useState({
    type: "crime" as string,
    priority: "medium" as string,
    title: "",
    message: "",
    locationAddress: "",
    recipients: "all" as string,
  })
  const [alertMapCoords, setAlertMapCoords] = useState<MapCoords | null>(null)

  const [acknowledging, setAcknowledging] = useState<string | null>(null)
  const [resolving, setResolving] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const isCso = user?.role === "cso"
  const canCreateAlert = ["admin", "commander", "cso"].includes(user?.role || "")
  const canManageAlerts = canCreateAlert
  const isAdminOnly = user?.role === "admin"
  const [stations, setStations] = useState<Station[]>([])
  const [stationFilter, setStationFilter] = useState<string>("")

  useEffect(() => {
    if (!isAdminOnly) return
    let cancelled = false
    stationsAPI
      .list()
      .then((res) => {
        if (!cancelled) setStations(res.data?.data ?? [])
      })
      .catch(() => {
        if (!cancelled) setStations([])
      })
    return () => {
      cancelled = true
    }
  }, [isAdminOnly])

  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    try {
      const baseParams: Record<string, any> = { sort: "-createdAt" }
      const activeParams: Record<string, any> = {}
      if (isAdminOnly && stationFilter && stationFilter !== "all") {
        baseParams.station = stationFilter
        activeParams.station = stationFilter
      }
      const [allRes, activeRes] = await Promise.all([
        alertsAPI.list(baseParams),
        alertsAPI.getActive(activeParams),
      ])
      setAllAlerts(normalizeAlerts(allRes.data.data ?? []))
      setActiveAlerts(normalizeAlerts(activeRes.data.data ?? []))
    } catch {
      toast({ title: "Failed to load alerts", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast, isAdminOnly, stationFilter])

  useEffect(() => {
    fetchAlerts()
  }, [fetchAlerts])

  useEffect(() => {
    if (createOpen && isCso) {
      setCreateForm((f) => ({
        ...f,
        recipients: "station",
        type: "crime",
        priority: "high",
      }))
    }
  }, [createOpen, isCso])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    function handleNewAlert(alert: Partial<Alert> & { _id: string }) {
      const normalized = normalizeAlert(alert)
      setAllAlerts((prev) => [normalized, ...prev.filter((a) => a._id !== normalized._id)])
      if (normalized.status === "active") {
        setActiveAlerts((prev) => [normalized, ...prev.filter((a) => a._id !== normalized._id)])
      }
      toast({ title: "New Alert", description: normalized.title })
    }

    socket.on("alert:new", handleNewAlert)
    return () => {
      socket.off("alert:new", handleNewAlert)
    }
  }, [toast])

  async function handleCreate() {
    if (!createForm.title.trim() || !createForm.message.trim()) {
      toast({ title: "Title and message are required", variant: "destructive" })
      return
    }
    setCreating(true)
    try {
      const stationId =
        typeof user?.stationId === "object"
          ? (user.stationId as { _id: string })._id
          : user?.stationId
      let recipientIds: string[]
      if ((isCso || createForm.recipients === "station") && stationId) {
        recipientIds = [`station:${stationId}`]
      } else {
        recipientIds = ["all"]
      }
      const payload: Record<string, unknown> = {
        type: createForm.type,
        priority: createForm.priority,
        title: createForm.title,
        message: createForm.message,
        recipientIds,
        locationAddress: createForm.locationAddress.trim() || undefined,
      }
      if (alertMapCoords) {
        payload.location = { lat: alertMapCoords.lat, lng: alertMapCoords.lng }
      }
      await alertsAPI.create(payload)
      toast({ title: "Alert created", variant: "success" })
      setCreateOpen(false)
      setCreateForm({
        type: "crime",
        priority: "medium",
        title: "",
        message: "",
        locationAddress: "",
        recipients: isCso ? "station" : "all",
      })
      setAlertMapCoords(null)
      fetchAlerts()
    } catch {
      toast({ title: "Failed to create alert", variant: "destructive" })
    } finally {
      setCreating(false)
    }
  }

  async function handleAcknowledge(e: React.MouseEvent, alertId: string) {
    e.stopPropagation()
    setAcknowledging(alertId)
    try {
      await alertsAPI.acknowledge(alertId)
      toast({ title: "Alert acknowledged", variant: "success" })
      fetchAlerts()
    } catch {
      toast({ title: "Failed to acknowledge", variant: "destructive" })
    } finally {
      setAcknowledging(null)
    }
  }

  async function handleResolve(e: React.MouseEvent, alertId: string) {
    e.stopPropagation()
    setResolving(alertId)
    try {
      await alertsAPI.resolve(alertId)
      toast({ title: "Alert resolved", variant: "success" })
      fetchAlerts()
    } catch {
      toast({ title: "Failed to resolve", variant: "destructive" })
    } finally {
      setResolving(null)
    }
  }

  async function handleDelete(e: React.MouseEvent, alertId: string) {
    e.stopPropagation()
    setDeleting(alertId)
    try {
      await alertsAPI.remove(alertId)
      toast({ title: "Alert deleted", variant: "success" })
      fetchAlerts()
    } catch {
      toast({ title: "Failed to delete alert", variant: "destructive" })
    } finally {
      setDeleting(null)
    }
  }

  function isAcknowledgedByMe(alert: Alert) {
    if (!user) return false
    const acks = alert.acknowledgedBy ?? []
    return acks.some((a) => {
      const officerId = typeof a.officerId === "object" ? a.officerId._id : a.officerId
      return officerId === user._id
    })
  }

  const resolvedAlerts = allAlerts.filter((a) => a.status === "resolved")
  const activeCount = activeAlerts.length

  function getDisplayAlerts() {
    switch (tab) {
      case "active":
        return activeAlerts
      case "resolved":
        return resolvedAlerts
      default:
        return allAlerts
    }
  }

  const displayAlerts = getDisplayAlerts()

  function AlertCard({ alert }: { alert: Alert }) {
    const config = alertTypeConfig[alert.type] || alertTypeConfig.crime
    const TypeIcon = config.icon

    return (
      <motion.div variants={cardAnim} layout>
        <Card
          className={cn(
            "group cursor-pointer border transition-all hover:shadow-md",
            config.borderColor,
            alert.status === "resolved" && "opacity-70"
          )}
          onClick={() => navigate(`/alerts/${alert._id}`)}
        >
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className={cn("rounded-lg p-2", config.bgColor)}>
                <TypeIcon className={cn("h-5 w-5", config.color)} />
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn("capitalize", getPriorityColor(alert.priority))}
                >
                  {alert.priority}
                </Badge>
                <Badge variant={alert.status === "active" ? "default" : "secondary"} className="capitalize">
                  {alert.status}
                </Badge>
              </div>
            </div>

            <h3 className="mt-3 font-semibold leading-tight transition-colors group-hover:text-primary">
              {alert.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
              {alert.message}
            </p>

            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {getCreatorName(alert.createdBy)}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {(alert.acknowledgedBy ?? []).length}
                </span>
              </div>
              <span className="flex items-center gap-1 tabular-nums">
                <Clock className="h-3 w-3" />
                {formatRelativeTime(alert.createdAt)}
              </span>
            </div>

            {alert.status !== "active" && canManageAlerts && user?.role !== "cso" && (
              <div className="mt-3 flex items-center justify-end border-t border-border pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
                  disabled={deleting === alert._id}
                  onClick={(e) => handleDelete(e, alert._id)}
                >
                  {deleting === alert._id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete
                </Button>
              </div>
            )}

            {alert.status === "active" && (
              <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                {!isAcknowledgedByMe(alert) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    disabled={acknowledging === alert._id}
                    onClick={(e) => handleAcknowledge(e, alert._id)}
                  >
                    {acknowledging === alert._id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Acknowledge
                  </Button>
                )}
                {canManageAlerts && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-1.5 border-success/30 text-success hover:bg-success/10"
                      disabled={resolving === alert._id}
                      onClick={(e) => handleResolve(e, alert._id)}
                    >
                      {resolving === alert._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      Resolve
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10"
                      disabled={deleting === alert._id}
                      onClick={(e) => handleDelete(e, alert._id)}
                    >
                      {deleting === alert._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{t("alerts.title")}</h1>
            {activeCount > 0 && (
              <Badge variant="destructive" className="gap-1 tabular-nums">
                <BellRing className="h-3 w-3" />
                {activeCount} Active
              </Badge>
            )}
          </div>
        </div>
        {canCreateAlert && (
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {isCso ? "Broadcast crime alert" : t("alerts.createAlert")}
          </Button>
        )}
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Tabs value={tab} onValueChange={setTab}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList>
              <TabsTrigger value="all" className="gap-1.5">
                All Alerts
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                  {allAlerts.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="active" className="gap-1.5">
                Active
                {activeCount > 0 && (
                  <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-[10px]">
                    {activeCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="resolved" className="gap-1.5">
                Resolved
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                  {resolvedAlerts.length}
                </Badge>
              </TabsTrigger>
            </TabsList>

            {isAdminOnly && (
              <Select value={stationFilter} onValueChange={setStationFilter}>
                <SelectTrigger className="w-full sm:w-56">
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

          {["all", "active", "resolved"].map((tabKey) => (
            <TabsContent key={tabKey} value={tabKey}>
              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="space-y-3 p-5">
                        <div className="flex items-center justify-between">
                          <Skeleton className="h-9 w-9 rounded-lg" />
                          <div className="flex gap-2">
                            <Skeleton className="h-5 w-14" />
                            <Skeleton className="h-5 w-14" />
                          </div>
                        </div>
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : displayAlerts.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <div className="rounded-full bg-muted p-4">
                      <Bell className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{t("alerts.noAlerts")}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {tabKey === "active"
                        ? "There are no active alerts at this time."
                        : tabKey === "resolved"
                          ? "No resolved alerts to display."
                          : "No alerts have been created yet."}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <motion.div
                  variants={container}
                  initial="hidden"
                  animate="show"
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <AnimatePresence mode="popLayout">
                    {displayAlerts.map((alert) => (
                      <AlertCard key={alert._id} alert={alert} />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </motion.div>

      {/* Create Alert Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Alert</DialogTitle>
            <DialogDescription>
              {isCso
                ? "When a citizen reports an active crime, broadcast title, description, and location to all officers at your station."
                : "Broadcast an alert to officers and stations."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Alert Type</Label>
                <Select
                  value={createForm.type}
                  onValueChange={(v) => setCreateForm((f) => ({ ...f, type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(isCso ? (["crime", "emergency"] as const) : ALERT_TYPES).map((at) => {
                      const cfg = alertTypeConfig[at]
                      const Icon = cfg.icon
                      return (
                        <SelectItem key={at} value={at}>
                          <div className="flex items-center gap-2 capitalize">
                            <Icon className={cn("h-4 w-4", cfg.color)} />
                            {at}
                          </div>
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select
                  value={createForm.priority}
                  onValueChange={(v) => setCreateForm((f) => ({ ...f, priority: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALERT_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="alertTitle">Title</Label>
              <Input
                id="alertTitle"
                placeholder="Alert title"
                value={createForm.title}
                onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alertMessage">Description</Label>
              <Textarea
                id="alertMessage"
                placeholder="What happened, suspect info, instructions for officers..."
                rows={4}
                value={createForm.message}
                onChange={(e) => setCreateForm((f) => ({ ...f, message: e.target.value }))}
              />
            </div>
            <LocationMapPicker
              value={alertMapCoords}
              address={createForm.locationAddress}
              onChange={setAlertMapCoords}
              onAddressChange={(locationAddress) =>
                setCreateForm((f) => ({ ...f, locationAddress }))
              }
              mapHeight={200}
            />
            <div className="space-y-2">
              <Label>Recipients</Label>
              <Select
                value={createForm.recipients}
                onValueChange={(v) => setCreateForm((f) => ({ ...f, recipients: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {!isCso && <SelectItem value="all">All Officers</SelectItem>}
                  <SelectItem value="station">My Station Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating} className="gap-2">
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
