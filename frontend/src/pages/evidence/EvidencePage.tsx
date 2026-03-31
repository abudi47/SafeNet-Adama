import { useState, useEffect, useCallback, useRef } from "react"
import { useTranslation } from "react-i18next"
import { motion, AnimatePresence } from "framer-motion"
import { Link, useNavigate } from "react-router-dom"
import {
  Package,
  Plus,
  Search,
  QrCode,
  Upload,
  FileText,
  Camera,
  Video,
  HardDrive,
  Monitor,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from "lucide-react"
import { evidenceAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { cn, getStatusColor, formatDate } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Evidence, PaginatedResponse } from "@/types"

const EVIDENCE_TYPES = ["physical", "digital", "document", "photo", "video"] as const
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

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
}

const row = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
}

export default function EvidencePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [evidence, setEvidence] = useState<Evidence[]>([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 1 })

  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")

  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadForm, setUploadForm] = useState({ caseId: "", type: "physical" as string, description: "" })
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [qrSearch, setQrSearch] = useState("")
  const [qrSearching, setQrSearching] = useState(false)

  const fetchEvidence = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = { page: pagination.page, limit: pagination.limit }
      if (search) params.search = search
      if (typeFilter !== "all") params.type = typeFilter
      if (statusFilter !== "all") params.status = statusFilter

      const { data } = await evidenceAPI.list(params)
      const res = data as PaginatedResponse<Evidence>
      setEvidence(res.data)
      setPagination((prev) => ({ ...prev, ...res.pagination }))
    } catch {
      toast({ title: "Failed to load evidence", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.limit, search, typeFilter, statusFilter, toast])

  useEffect(() => {
    fetchEvidence()
  }, [fetchEvidence])

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }))
  }, [search, typeFilter, statusFilter])

  async function handleQRScan() {
    if (!qrSearch.trim()) return
    setQrSearching(true)
    try {
      const { data } = await evidenceAPI.scanQR(qrSearch.trim())
      const ev = data.data as Evidence
      navigate(`/evidence/${ev._id}`)
    } catch {
      toast({ title: "Evidence not found", description: "No evidence matches that QR code.", variant: "destructive" })
    } finally {
      setQrSearching(false)
    }
  }

  async function handleUpload() {
    if (!uploadForm.caseId.trim()) {
      toast({ title: "Case ID is required", variant: "destructive" })
      return
    }
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("caseId", uploadForm.caseId)
      formData.append("type", uploadForm.type)
      formData.append("description", uploadForm.description)
      uploadFiles.forEach((f) => formData.append("files", f))

      await evidenceAPI.create(formData)
      toast({ title: "Evidence uploaded", variant: "success" })
      setUploadOpen(false)
      setUploadForm({ caseId: "", type: "physical", description: "" })
      setUploadFiles([])
      fetchEvidence()
    } catch {
      toast({ title: "Upload failed", variant: "destructive" })
    } finally {
      setUploading(false)
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    setUploadFiles((prev) => [...prev, ...files])
  }

  function getCaseDisplay(caseId: Evidence["caseId"]) {
    if (typeof caseId === "object" && caseId !== null) return caseId.caseNumber
    return caseId
  }

  function getCaseLink(caseId: Evidence["caseId"]) {
    if (typeof caseId === "object" && caseId !== null) return `/cases/${caseId._id}`
    return `/cases/${caseId}`
  }

  function getCollectorName(collectedBy: Evidence["collectedBy"]) {
    if (typeof collectedBy === "object" && collectedBy !== null) return collectedBy.fullName
    return collectedBy
  }

  const TypeIcon = ({ type }: { type: string }) => {
    const Icon = typeIcons[type] || Package
    return <Icon className="h-3.5 w-3.5" />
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
          <h1 className="text-2xl font-bold tracking-tight">{t("evidence.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("evidence.subtitle")}
          </p>
        </div>
        {["admin", "commander", "investigator", "officer"].includes(user?.role || "") && (
          <Button onClick={() => setUploadOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {t("evidence.uploadEvidence")}
          </Button>
        )}
      </motion.div>

      {/* QR Scan Bar */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2">
              <QrCode className="h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Scan or enter QR code to find evidence..."
                value={qrSearch}
                onChange={(e) => setQrSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleQRScan()}
                className="flex-1"
              />
            </div>
            <Button
              variant="secondary"
              onClick={handleQRScan}
              disabled={qrSearching || !qrSearch.trim()}
              className="gap-2"
            >
              {qrSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Scan QR
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="space-y-3"
      >
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("common.filters")}</span>
        <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by description, QR code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {EVIDENCE_TYPES.map((et) => (
              <SelectItem key={et} value={et} className="capitalize">
                {et}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {EVIDENCE_STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        </div>
      </motion.div>

      {/* Evidence Table */}
      {loading ? (
        <Card>
          <CardContent className="p-0">
            <div className="space-y-0">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 border-b border-border p-4 last:border-b-0">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-48 flex-1" />
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : evidence.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="rounded-full bg-muted p-4">
                <Package className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{t("evidence.noEvidence")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Try adjusting your filters or upload new evidence.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>QR Code</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Case</TableHead>
                    <TableHead className="hidden md:table-cell">Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Collected By</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence mode="popLayout">
                    {evidence.map((ev) => (
                      <motion.tr
                        key={ev._id}
                        variants={row}
                        layout
                        className="group cursor-pointer border-b border-border transition-colors hover:bg-muted/50"
                        onClick={() => navigate(`/evidence/${ev._id}`)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <QrCode className="h-4 w-4 text-muted-foreground" />
                            <span className="font-mono text-sm font-medium">{ev.qrCode}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("gap-1 capitalize", typeColors[ev.type])}>
                            <TypeIcon type={ev.type} />
                            {ev.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Link
                            to={getCaseLink(ev.caseId)}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium text-primary hover:underline"
                          >
                            {getCaseDisplay(ev.caseId)}
                          </Link>
                        </TableCell>
                        <TableCell className="hidden max-w-[200px] truncate md:table-cell">
                          <span className="text-muted-foreground">
                            {ev.description || "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("capitalize", getStatusColor(ev.status))}>
                            {ev.status.replace(/_/g, " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <span className="text-sm text-muted-foreground">
                            {getCollectorName(ev.collectedBy)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {formatDate(ev.createdAt)}
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Pagination */}
      {!loading && pagination.pages > 1 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-between"
        >
          <p className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * pagination.limit + 1}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
            {pagination.total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: pagination.pages }, (_, i) => i + 1)
              .filter(
                (p) =>
                  p === 1 ||
                  p === pagination.pages ||
                  Math.abs(p - pagination.page) <= 1
              )
              .reduce<(number | "ellipsis")[]>((acc, p, i, arr) => {
                if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("ellipsis")
                acc.push(p)
                return acc
              }, [])
              .map((p, i) =>
                p === "ellipsis" ? (
                  <span key={`e-${i}`} className="px-1 text-muted-foreground">
                    ...
                  </span>
                ) : (
                  <Button
                    key={p}
                    variant={pagination.page === p ? "default" : "outline"}
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setPagination((prev) => ({ ...prev, page: p as number }))}
                  >
                    {p}
                  </Button>
                )
              )}
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      )}

      {/* Upload Evidence Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Evidence</DialogTitle>
            <DialogDescription>
              Add new evidence to an existing case.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="caseId">Case ID</Label>
              <Input
                id="caseId"
                placeholder="Enter case ID or case number"
                value={uploadForm.caseId}
                onChange={(e) => setUploadForm((f) => ({ ...f, caseId: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Evidence Type</Label>
              <Select
                value={uploadForm.type}
                onValueChange={(v) => setUploadForm((f) => ({ ...f, type: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVIDENCE_TYPES.map((et) => (
                    <SelectItem key={et} value={et} className="capitalize">
                      {et}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe the evidence..."
                rows={3}
                value={uploadForm.description}
                onChange={(e) => setUploadForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Files</Label>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-8 transition-colors hover:border-primary/40 hover:bg-muted/50"
              >
                <div className="rounded-full bg-primary/10 p-3">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <p className="text-sm font-medium">
                  Drag & drop files here or click to browse
                </p>
                <p className="text-xs text-muted-foreground">
                  Images, documents, videos up to 50MB
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) setUploadFiles((prev) => [...prev, ...Array.from(e.target.files!)])
                }}
              />
              {uploadFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {uploadFiles.map((f, i) => (
                    <div
                      key={`${f.name}-${i}`}
                      className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-1.5 text-sm"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="truncate">{f.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({(f.size / 1024).toFixed(0)} KB)
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          setUploadFiles((prev) => prev.filter((_, idx) => idx !== i))
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={uploading} className="gap-2">
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              Upload Evidence
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
