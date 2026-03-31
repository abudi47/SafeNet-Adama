import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  QrCode,
  Package,
  FileText,
  Camera,
  Video,
  Monitor,
  Clock,
  User,
  ArrowRightLeft,
  Loader2,
  ExternalLink,
  ImageIcon,
  Shield,
} from "lucide-react"
import { evidenceAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { cn, getStatusColor, formatDate, formatDateTime } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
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
import type { Evidence, User as UserType } from "@/types"

const EVIDENCE_STATUSES = [
  "collected",
  "in_transit",
  "in_storage",
  "in_analysis",
  "analyzed",
  "in_court",
  "archived",
  "disposed",
] as const

const TRANSFER_ACTIONS = [
  { value: "transferred", label: "Transferred" },
  { value: "transferred_to_lab", label: "Transferred to Lab" },
  { value: "returned_from_lab", label: "Returned from Lab" },
  { value: "sent_to_court", label: "Sent to Court" },
] as const

const typeIcons: Record<string, React.ElementType> = {
  physical: Package,
  digital: Monitor,
  document: FileText,
  photo: Camera,
  video: Video,
}

const typeColors: Record<string, string> = {
  physical: "bg-warning/15 text-warning border-warning/30",
  digital: "bg-info/15 text-info border-info/30",
  document: "bg-success/15 text-success border-success/30",
  forensic: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  testimony: "bg-primary/15 text-primary border-primary/30",
  photo: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  video: "bg-primary/15 text-primary border-primary/30",
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
}

const item = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
}

function getOfficerName(officer: UserType | string): string {
  if (typeof officer === "object" && officer !== null) return officer.fullName
  return officer
}

function getOfficerBadge(officer: UserType | string): string | null {
  if (typeof officer === "object" && officer !== null) return officer.badgeNumber
  return null
}

function isImageUrl(url: string) {
  return /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(url)
}

export default function EvidenceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [evidence, setEvidence] = useState<Evidence | null>(null)
  const [loading, setLoading] = useState(true)

  const [transferOpen, setTransferOpen] = useState(false)
  const [transferring, setTransferring] = useState(false)
  const [transferForm, setTransferForm] = useState({ officerId: "", action: "transferred", notes: "" })

  const [statusUpdating, setStatusUpdating] = useState<string | null>(null)

  const canTransfer = ["admin", "officer", "investigator"].includes(user?.role || "")
  const canUpdateStatus = ["admin", "investigator"].includes(user?.role || "")

  useEffect(() => {
    async function load() {
      if (!id) return
      setLoading(true)
      try {
        const { data } = await evidenceAPI.getById(id)
        setEvidence(data.data)
      } catch {
        toast({ title: "Failed to load evidence", variant: "destructive" })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, toast])

  async function handleTransfer() {
    if (!id || !transferForm.officerId.trim()) {
      toast({ title: "Officer ID is required", variant: "destructive" })
      return
    }
    setTransferring(true)
    try {
      await evidenceAPI.transfer(id, transferForm)
      toast({ title: "Transfer recorded", variant: "success" })
      setTransferOpen(false)
      setTransferForm({ officerId: "", action: "transferred", notes: "" })
      const { data } = await evidenceAPI.getById(id)
      setEvidence(data.data)
    } catch {
      toast({ title: "Transfer failed", variant: "destructive" })
    } finally {
      setTransferring(false)
    }
  }

  async function handleStatusUpdate(newStatus: string) {
    if (!id) return
    setStatusUpdating(newStatus)
    try {
      await evidenceAPI.updateStatus(id, newStatus)
      toast({ title: `Status updated to ${newStatus.replace(/_/g, " ")}`, variant: "success" })
      const { data } = await evidenceAPI.getById(id)
      setEvidence(data.data)
    } catch {
      toast({ title: "Status update failed", variant: "destructive" })
    } finally {
      setStatusUpdating(null)
    }
  }

  const TypeIcon = evidence ? (typeIcons[evidence.type] || Package) : Package

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-md" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!evidence) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Package className="h-12 w-12 text-muted-foreground" />
        <h2 className="mt-4 text-lg font-semibold">Evidence not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/evidence")}>
          Back to Evidence
        </Button>
      </div>
    )
  }

  const caseDisplay =
    typeof evidence.caseId === "object" && evidence.caseId !== null
      ? evidence.caseId.caseNumber
      : evidence.caseId
  const caseLink =
    typeof evidence.caseId === "object" && evidence.caseId !== null
      ? `/cases/${evidence.caseId._id}`
      : `/cases/${evidence.caseId}`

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
          <Button variant="ghost" size="icon" onClick={() => navigate("/evidence")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 p-2.5 ring-1 ring-primary/10">
              <TypeIcon className="h-6 w-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-muted-foreground" />
                <h1 className="font-mono text-xl font-bold tracking-tight tabular-nums">{evidence.qrCode}</h1>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="outline" className={cn("gap-1 capitalize", typeColors[evidence.type])}>
                  <TypeIcon className="h-3 w-3" />
                  {evidence.type}
                </Badge>
                <Badge variant="outline" className={cn("capitalize", getStatusColor(evidence.status))}>
                  {evidence.status.replace(/_/g, " ")}
                </Badge>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canTransfer && (
            <Button variant="outline" onClick={() => setTransferOpen(true)} className="gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              Transfer
            </Button>
          )}
        </div>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Details Card */}
          <motion.div variants={fadeUp} initial="hidden" animate="show">
            <Card>
              <CardHeader>
                <CardTitle>Evidence Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Case</p>
                    <Link to={caseLink} className="mt-1 flex items-center gap-1 font-medium text-primary hover:underline">
                      {caseDisplay}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Collected By</p>
                    <div className="mt-1 flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{getOfficerName(evidence.collectedBy)}</span>
                      {getOfficerBadge(evidence.collectedBy) && (
                        <span className="text-xs text-muted-foreground">
                          (#{getOfficerBadge(evidence.collectedBy)})
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Date Collected</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{formatDateTime(evidence.createdAt)}</span>
                    </div>
                  </div>
                  {evidence.location && (
                    typeof evidence.location === "string"
                      ? evidence.location
                      : evidence.location.coordinates?.length === 2
                  ) && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Location</p>
                      <p className="mt-1">
                        {typeof evidence.location === "string"
                          ? evidence.location
                          : `${evidence.location.coordinates![1]}, ${evidence.location.coordinates![0]}`}
                      </p>
                    </div>
                  )}
                </div>
                {evidence.description && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Description</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                        {evidence.description}
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Media URLs */}
          {evidence.mediaUrls.length > 0 && (
            <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 tabular-nums">
                    <ImageIcon className="h-5 w-5" />
                    Media ({evidence.mediaUrls.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {evidence.mediaUrls.map((url, i) =>
                      isImageUrl(url) ? (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative overflow-hidden rounded-lg border border-border"
                        >
                          <img
                            src={url}
                            alt={`Evidence media ${i + 1}`}
                            className="aspect-video w-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                            <ExternalLink className="h-5 w-5 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>
                        </a>
                      ) : (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                        >
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <span className="truncate text-sm text-primary hover:underline">
                            {url.split("/").pop() || `File ${i + 1}`}
                          </span>
                        </a>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Chain of Custody */}
          <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Chain of Custody
                </CardTitle>
              </CardHeader>
              <CardContent>
                {evidence.chainOfCustody.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No custody records yet.
                  </p>
                ) : (
                  <motion.div
                    variants={stagger}
                    initial="hidden"
                    animate="show"
                    className="relative ml-4 border-l-2 border-border pl-6"
                  >
                    {evidence.chainOfCustody.map((entry, i) => (
                      <motion.div
                        key={i}
                        variants={item}
                        className="relative pb-8 last:pb-0"
                      >
                        <div className="absolute -left-[31px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-primary bg-background ring-2 ring-primary/25 ring-offset-2 ring-offset-background">
                          <div className="h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-primary/40" />
                        </div>
                        <div className="rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-md">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">
                                {getOfficerName(entry.officerId)}
                              </span>
                              {getOfficerBadge(entry.officerId) && (
                                <span className="text-xs text-muted-foreground">
                                  (#{getOfficerBadge(entry.officerId)})
                                </span>
                              )}
                            </div>
                            <Badge variant="outline" className="capitalize">
                              {entry.action.replace(/_/g, " ")}
                            </Badge>
                          </div>
                          {entry.notes && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              {entry.notes}
                            </p>
                          )}
                          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(entry.timestamp)}
                          </p>
                        </div>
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
          {/* Status Update */}
          {canUpdateStatus && (
            <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Update Status</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {EVIDENCE_STATUSES.filter((s) => s !== evidence.status).map((s) => (
                    <Button
                      key={s}
                      variant="outline"
                      size="sm"
                      disabled={statusUpdating !== null}
                      className={cn("capitalize", getStatusColor(s))}
                      onClick={() => handleStatusUpdate(s)}
                    >
                      {statusUpdating === s && <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />}
                      {s.replace(/_/g, " ")}
                    </Button>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Quick Info */}
          <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Quick Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">QR Code</span>
                  <span className="font-mono font-medium">{evidence.qrCode}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="capitalize">{evidence.type}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="capitalize">{evidence.status.replace(/_/g, " ")}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Custody Events</span>
                  <span className="tabular-nums">{evidence.chainOfCustody.length}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Media Files</span>
                  <span className="tabular-nums">{evidence.mediaUrls.length}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span>{formatDate(evidence.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* Transfer Dialog */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer Evidence</DialogTitle>
            <DialogDescription>
              Record a chain of custody transfer for this evidence.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="officerId">Officer ID / Badge Number</Label>
              <Input
                id="officerId"
                placeholder="Enter receiving officer's ID"
                value={transferForm.officerId}
                onChange={(e) => setTransferForm((f) => ({ ...f, officerId: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Action</Label>
              <Select
                value={transferForm.action}
                onValueChange={(v) => setTransferForm((f) => ({ ...f, action: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRANSFER_ACTIONS.map((a) => (
                    <SelectItem key={a.value} value={a.value}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="transferNotes">Notes (optional)</Label>
              <Textarea
                id="transferNotes"
                placeholder="Add any relevant notes..."
                rows={3}
                value={transferForm.notes}
                onChange={(e) => setTransferForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleTransfer} disabled={transferring} className="gap-2">
              {transferring && <Loader2 className="h-4 w-4 animate-spin" />}
              Record Transfer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
