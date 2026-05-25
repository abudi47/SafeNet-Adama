import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Bell,
  AlertTriangle,
  Siren,
  UserX,
  Crosshair,
  CheckCircle2,
  Clock,
  User,
  Users,
  ExternalLink,
  Loader2,
  MessageSquare,
} from "lucide-react"
import { alertsAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { cn, getPriorityColor, formatDateTime, formatRelativeTime } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { normalizeAlert } from "@/lib/alertHelpers"
import type { Alert, User as UserType } from "@/types"

const alertTypeConfig: Record<
  string,
  { icon: React.ElementType; color: string; bgColor: string; label: string; iconRing: string }
> = {
  crime: {
    icon: Siren,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    label: "Crime Alert",
    iconRing: "ring-destructive/10",
  },
  missing: {
    icon: UserX,
    color: "text-info",
    bgColor: "bg-info/10",
    label: "Missing Person",
    iconRing: "ring-info/10",
  },
  wanted: {
    icon: Crosshair,
    color: "text-chart-5",
    bgColor: "bg-chart-5/10",
    label: "Wanted Person",
    iconRing: "ring-chart-5/10",
  },
  emergency: {
    icon: AlertTriangle,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    label: "Emergency",
    iconRing: "ring-destructive/10",
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
}

const listItem = {
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
}

function getUserName(u: UserType | string): string {
  if (typeof u === "object" && u !== null) return u.fullName
  return u
}

function getUserBadge(u: UserType | string): string | null {
  if (typeof u === "object" && u !== null) return u.badgeNumber
  return null
}

function getUserRole(u: UserType | string): string | null {
  if (typeof u === "object" && u !== null) return u.role
  return null
}

export default function AlertDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [alert, setAlert] = useState<Alert | null>(null)
  const [loading, setLoading] = useState(true)
  const [acknowledging, setAcknowledging] = useState(false)
  const [resolving, setResolving] = useState(false)

  const isAdmin = user?.role === "admin" || user?.role === "commander"

  useEffect(() => {
    async function load() {
      if (!id) return
      setLoading(true)
      try {
        const { data } = await alertsAPI.getById(id)
        setAlert(data.data ? normalizeAlert(data.data) : null)
      } catch {
        toast({ title: "Failed to load alert", variant: "destructive" })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, toast])

  function isAcknowledgedByMe() {
    if (!user || !alert) return false
    return (alert.acknowledgedBy ?? []).some((a) => {
      const officerId = typeof a.officerId === "object" ? a.officerId._id : a.officerId
      return officerId === user._id
    })
  }

  async function handleAcknowledge() {
    if (!id) return
    setAcknowledging(true)
    try {
      await alertsAPI.acknowledge(id)
      toast({ title: "Alert acknowledged", variant: "success" })
      const { data } = await alertsAPI.getById(id)
      setAlert(data.data ? normalizeAlert(data.data) : null)
    } catch {
      toast({ title: "Failed to acknowledge", variant: "destructive" })
    } finally {
      setAcknowledging(false)
    }
  }

  async function handleResolve() {
    if (!id) return
    setResolving(true)
    try {
      await alertsAPI.resolve(id)
      toast({ title: "Alert resolved", variant: "success" })
      const { data } = await alertsAPI.getById(id)
      setAlert(data.data ? normalizeAlert(data.data) : null)
    } catch {
      toast({ title: "Failed to resolve", variant: "destructive" })
    } finally {
      setResolving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-md" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (!alert) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Bell className="h-12 w-12 text-muted-foreground" />
        <h2 className="mt-4 text-lg font-semibold">Alert not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/alerts")}>
          Back to Alerts
        </Button>
      </div>
    )
  }

  const config = alertTypeConfig[alert.type] || alertTypeConfig.crime
  const TypeIcon = config.icon

  const caseDisplay =
    alert.caseId && typeof alert.caseId === "object"
      ? alert.caseId.caseNumber
      : alert.caseId

  const caseLink =
    alert.caseId && typeof alert.caseId === "object"
      ? `/cases/${alert.caseId._id}`
      : alert.caseId
        ? `/cases/${alert.caseId}`
        : null

  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/alerts")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <div className={cn("rounded-xl p-2.5 ring-1", config.bgColor, config.iconRing)}>
              <TypeIcon className={cn("h-6 w-6", config.color)} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">{alert.title}</h1>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="outline" className={cn("capitalize", config.bgColor, config.color)}>
                  {config.label}
                </Badge>
                <Badge variant="outline" className={cn("capitalize", getPriorityColor(alert.priority))}>
                  {alert.priority}
                </Badge>
                <Badge variant={alert.status === "active" ? "default" : "secondary"} className="capitalize">
                  {alert.status}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {alert.status === "active" && (
          <div className="flex items-center gap-2">
            {!isAcknowledgedByMe() && (
              <Button
                variant="outline"
                onClick={handleAcknowledge}
                disabled={acknowledging}
                className="gap-2"
              >
                {acknowledging ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Acknowledge
              </Button>
            )}
            {isAdmin && (
              <Button
                onClick={handleResolve}
                disabled={resolving}
                className="gap-2 bg-success hover:bg-success/90"
              >
                {resolving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Resolve
              </Button>
            )}
          </div>
        )}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Message */}
          <motion.div variants={fadeUp} initial="hidden" animate="show">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Alert Message
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap leading-relaxed">{alert.message}</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Details */}
          <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.08 }}>
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Created By</p>
                    <div className="mt-1 flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{getUserName(alert.createdBy)}</span>
                      {getUserBadge(alert.createdBy) && (
                        <span className="text-xs text-muted-foreground">
                          (#{getUserBadge(alert.createdBy)})
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Created</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{formatDateTime(alert.createdAt)}</span>
                    </div>
                  </div>
                  {caseDisplay && caseLink && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Related Case</p>
                      <Link
                        to={caseLink}
                        className="mt-1 flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        {caseDisplay}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                  {alert.expiresAt && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Expires</p>
                      <p className="mt-1">{formatDateTime(alert.expiresAt)}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Acknowledged By */}
          <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.12 }}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 tabular-nums">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  Acknowledged By ({(alert.acknowledgedBy ?? []).length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(alert.acknowledgedBy ?? []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No one has acknowledged this alert yet.
                  </p>
                ) : (
                  <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-2">
                    {(alert.acknowledgedBy ?? []).map((ack, i) => (
                      <motion.div
                        key={i}
                        variants={listItem}
                        className="flex items-center justify-between rounded-lg border border-border p-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-success/15 ring-1 ring-success/10">
                            <User className="h-4 w-4 text-success" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{getUserName(ack.officerId)}</p>
                            <div className="flex items-center gap-2">
                              {getUserBadge(ack.officerId) && (
                                <span className="text-xs text-muted-foreground">
                                  Badge #{getUserBadge(ack.officerId)}
                                </span>
                              )}
                              {getUserRole(ack.officerId) && (
                                <Badge variant="outline" className="h-4 px-1.5 text-[10px] capitalize">
                                  {getUserRole(ack.officerId)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(ack.acknowledgedAt)}
                        </span>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Info */}
          <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.06 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Quick Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <div className="flex items-center gap-1.5">
                    <TypeIcon className={cn("h-3.5 w-3.5", config.color)} />
                    <span className="capitalize">{alert.type}</span>
                  </div>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Priority</span>
                  <span className="capitalize">{alert.priority}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="capitalize">{alert.status}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Acknowledged</span>
                  <span className="tabular-nums">{(alert.acknowledgedBy ?? []).length}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recipients</span>
                  <span className="tabular-nums">{alert.recipientIds.length}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatRelativeTime(alert.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recipients */}
          <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base tabular-nums">
                  <Users className="h-4 w-4" />
                  Recipients ({alert.recipientIds.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {alert.recipientIds.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Broadcast to all officers</p>
                ) : (
                  <div className="space-y-2">
                    {alert.recipientIds.slice(0, 10).map((recipient, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">
                          <User className="h-3 w-3 text-muted-foreground" />
                        </div>
                        <span>{getUserName(recipient)}</span>
                      </div>
                    ))}
                    {alert.recipientIds.length > 10 && (
                      <p className="text-xs text-muted-foreground">
                        +{alert.recipientIds.length - 10} more
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
