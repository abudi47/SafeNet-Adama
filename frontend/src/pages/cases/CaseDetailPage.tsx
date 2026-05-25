import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  FileText,
  Download,
  MapPin,
  User as UserIcon,
  Phone,
  IdCard,
  Clock,
  Plus,
  Send,
  Users,
  Shield,
  Package,
  UserSearch,
  UserPlus,
  Heart,
  Building2,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Eye,
  Search as SearchIcon,
  QrCode,
  Edit,
  Upload,
  X,
  HardDrive,
  Loader2,
  Trash2,
  Star,
  Fingerprint,
} from "lucide-react"
import { casesAPI, usersAPI, evidenceAPI, personsAPI, criminalRecordDraftsAPI } from "@/lib/api"
import { SuspectInvestigationPanel } from "@/components/cases/SuspectInvestigationPanel"
import BroadcastCrimeAlertDialog from "@/components/alerts/BroadcastCrimeAlertDialog"
import {
  getStatusColor,
  getPriorityColor,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getInitials,
} from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { Case, User, Station, Evidence, CriminalRecord, Person, CasePersonLink, CitizenRecord, CriminalRecordDraft } from "@/types"

interface TimelineEntry {
  _id: string
  type: string
  text: string
  user?: { fullName: string; badgeNumber: string }
  createdAt: string
}

const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["registered", "rejected"],
  registered: ["assigned"],
  assigned: ["investigating"],
  investigating: ["under_review"],
  under_review: ["pending_closure", "investigating"],
  pending_closure: ["closed"],
  closed: [],
  rejected: [],
}

const ROLE_ALLOWED_TRANSITIONS: Record<string, Record<string, string[]> | null> = {
  cso: {
    pending: ["registered", "rejected"],
  },
  officer: {
    assigned: ["investigating"],
    investigating: ["under_review"],
  },
  investigator: {
    assigned: ["investigating"],
    investigating: ["under_review"],
  },
  commander: {
    under_review: ["pending_closure", "investigating"],
    pending_closure: ["closed"],
  },
  admin: null,
}

const STATUS_ICONS: Record<string, typeof CheckCircle2> = {
  registered: CheckCircle2,
  assigned: Users,
  investigating: SearchIcon,
  under_review: Eye,
  pending_closure: Clock,
  closed: CheckCircle2,
  rejected: XCircle,
}

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

function getTimelineIcon(type: string) {
  switch (type) {
    case "status_change":
      return RotateCcw
    case "person_record":
    case "suspect_linked":
      return UserIcon
    case "suspect_classification":
    case "suspect_mugshot":
      return Star
    case "criminal_draft":
    case "criminal_record":
      return Shield
    case "note":
    case "general":
    case "investigation_update":
      return MessageSquare
    case "evidence":
    case "evidence_note":
      return Package
    case "assignment":
      return Users
    default:
      return Clock
  }
}

export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [caseData, setCaseData] = useState<Case | null>(null)
  /** Persons whose `caseIds` include this case (authoritative for registry links). */
  const [personRegistry, setPersonRegistry] = useState<Person[]>([])
  const [timeline, setTimeline] = useState<TimelineEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [timelineLoading, setTimelineLoading] = useState(false)

  const [noteText, setNoteText] = useState("")
  const [submittingNote, setSubmittingNote] = useState(false)
  const [statusChanging, setStatusChanging] = useState("")

  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [evidenceUploading, setEvidenceUploading] = useState(false)
  const [evidenceForm, setEvidenceForm] = useState({ type: "physical" as string, description: "" })
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([])
  const evidenceFileRef = useRef<HTMLInputElement>(null)

  // Link Person dialog (replaces old "Link Suspect" flow)
  const [linkPersonOpen, setLinkPersonOpen] = useState(false)
  const [nidQuery, setNidQuery] = useState("")
  const [nidResults, setNidResults] = useState<CitizenRecord[]>([])
  const [nidSearching, setNidSearching] = useState(false)
  const [nidSearchError, setNidSearchError] = useState<string | null>(null)
  const [selectedCitizen, setSelectedCitizen] = useState<CitizenRecord | null>(null)
  const [linkRelType, setLinkRelType] = useState("suspect")
  const [linkNotes, setLinkNotes] = useState("")
  const [linkingPerson, setLinkingPerson] = useState(false)
  // Case person links from the CasePersonLink collection (NID-backed)
  const [personLinks, setPersonLinks] = useState<CasePersonLink[]>([])
  const [personLinksLoading, setPersonLinksLoading] = useState(false)
  const [criminalDrafts, setCriminalDrafts] = useState<CriminalRecordDraft[]>([])

  const [assignOpen, setAssignOpen] = useState(false)
  const [officers, setOfficers] = useState<User[]>([])
  const [selectedOfficerIds, setSelectedOfficerIds] = useState<string[]>([])
  const [officerSearch, setOfficerSearch] = useState("")
  const [assignLoading, setAssignLoading] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ description: "", priority: "", crimeType: "" })
  const [editSaving, setEditSaving] = useState(false)
  const [peopleTypeFilter, setPeopleTypeFilter] = useState<string>("all")

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteReason, setDeleteReason] = useState("")
  const [deleting, setDeleting] = useState(false)
  const canDelete = user?.role === "admin" || user?.role === "commander"

  const [downloadingReport, setDownloadingReport] = useState(false)

  async function handleDownloadReport() {
    if (!id) return
    setDownloadingReport(true)
    try {
      const response = await casesAPI.downloadClosureReport(id)
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Case-Closure-Report-${caseData?.caseNumber ?? id}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast({ title: 'Report downloaded', variant: 'success' })
    } catch {
      toast({ title: 'Failed to download report', description: 'Could not generate the closure report.', variant: 'destructive' })
    } finally {
      setDownloadingReport(false)
    }
  }

  const isAssigned = caseData?.assignedOfficerIds?.some(
    (o: any) => (typeof o === "string" ? o : o._id) === user?._id
  )
  const canManage =
    user?.role === "admin" || user?.role === "commander" || user?.role === "cso" ||
    ((user?.role === "investigator" || user?.role === "officer") && isAssigned)
  const canAssign = user?.role === "admin" || user?.role === "commander"
  const canBroadcastCrimeAlert =
    (user?.role === "cso" || user?.role === "commander") &&
    caseData &&
    ["pending", "registered", "assigned", "investigating", "under_review"].includes(caseData.status)

  const fetchCase = useCallback(async () => {
    if (!id) return
    try {
      const settled = await Promise.allSettled([
        casesAPI.getById(id),
        personsAPI.list({ caseId: id, limit: 200 }),
      ])
      if (settled[0].status === "fulfilled") {
        setCaseData(settled[0].value.data.data)
      } else {
        setCaseData(null)
        toast({ title: "Error", description: "Failed to load case.", variant: "destructive" })
      }
      if (settled[1].status === "fulfilled") {
        const body = settled[1].value.data
        const rows = Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : []
        setPersonRegistry(rows)
      } else {
        setPersonRegistry([])
      }
    } catch {
      setCaseData(null)
      setPersonRegistry([])
      toast({ title: "Error", description: "Failed to load case.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [id, toast])

  const fetchTimeline = useCallback(async () => {
    if (!id) return
    setTimelineLoading(true)
    try {
      const { data } = await casesAPI.getTimeline(id)
      const raw = data.data
      setTimeline(Array.isArray(raw) ? raw : raw?.timeline ?? [])
    } catch {
      /* timeline may not exist yet */
    } finally {
      setTimelineLoading(false)
    }
  }, [id])

  const fetchPersonLinks = useCallback(async () => {
    if (!id) return
    setPersonLinksLoading(true)
    try {
      const { data } = await casesAPI.getPersonLinks(id)
      const rows = Array.isArray(data?.data) ? data.data : []
      setPersonLinks(rows)
    } catch {
      // Non-fatal — page still works without personLinks
    } finally {
      setPersonLinksLoading(false)
    }
  }, [id])

  const fetchCriminalDrafts = useCallback(async () => {
    if (!id) return
    try {
      const { data } = await criminalRecordDraftsAPI.list({ caseId: id, limit: 50 })
      setCriminalDrafts(Array.isArray(data?.data) ? data.data : [])
    } catch {
      setCriminalDrafts([])
    }
  }, [id])

  const refreshInvestigation = useCallback(() => {
    fetchPersonLinks()
    fetchCriminalDrafts()
    fetchCase()
    fetchTimeline()
  }, [fetchPersonLinks, fetchCriminalDrafts, fetchCase, fetchTimeline])

  useEffect(() => {
    fetchCase()
    fetchTimeline()
    fetchPersonLinks()
    fetchCriminalDrafts()
  }, [fetchCase, fetchTimeline, fetchPersonLinks, fetchCriminalDrafts])

  async function handleAddNote() {
    if (!id || !noteText.trim()) return
    setSubmittingNote(true)
    try {
      await casesAPI.addNote(id, noteText.trim(), "general")
      toast({ title: "Note added", variant: "success" })
      setNoteText("")
      fetchTimeline()
      fetchCase()
    } catch {
      toast({ title: "Error", description: "Failed to add note.", variant: "destructive" })
    } finally {
      setSubmittingNote(false)
    }
  }

  async function handleEvidenceUpload() {
    if (!id || !evidenceForm.description.trim()) {
      toast({ title: "Description is required", variant: "destructive" })
      return
    }
    setEvidenceUploading(true)
    try {
      const formData = new FormData()
      formData.append("caseId", id)
      formData.append("type", evidenceForm.type)
      formData.append("description", evidenceForm.description)
      evidenceFiles.forEach((f) => formData.append("files", f))
      await evidenceAPI.create(formData)
      toast({ title: "Evidence uploaded", variant: "success" })
      setEvidenceOpen(false)
      setEvidenceForm({ type: "physical", description: "" })
      setEvidenceFiles([])
      fetchCase()
    } catch {
      toast({ title: "Upload failed", variant: "destructive" })
    } finally {
      setEvidenceUploading(false)
    }
  }

  async function handleNidSearch() {
    const q = nidQuery.trim()
    if (!q || q.length < 2) return
    setNidSearching(true)
    setNidResults([])
    setNidSearchError(null)
    try {
      const { data } = await casesAPI.citizenSearch(q)
      const results: CitizenRecord[] = Array.isArray(data?.data) ? data.data : []
      setNidResults(results)
      if (results.length === 0) {
        toast({ title: "No citizens found", description: "Try a different name, Fayda ID, or FN Number.", variant: "destructive" })
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Could not reach the National ID service."
      setNidSearchError(msg)
      toast({ title: "Search failed", description: msg, variant: "destructive" })
    } finally {
      setNidSearching(false)
    }
  }

  async function handleLinkPerson() {
    if (!id || !selectedCitizen) return
    setLinkingPerson(true)
    try {
      await casesAPI.linkPerson(id, {
        citizenFaydaId: selectedCitizen.faydaId,
        citizenFnNumber: selectedCitizen.fnNumber,
        relationshipType: linkRelType,
        notes: linkNotes.trim() || undefined,
      })
      const roleLabel = linkRelType.charAt(0).toUpperCase() + linkRelType.slice(1)
      toast({ title: `${selectedCitizen.fullName} linked as ${roleLabel}`, variant: "success" })
      setLinkPersonOpen(false)
      setNidQuery(""); setNidResults([]); setSelectedCitizen(null)
      setLinkRelType("suspect"); setLinkNotes("")
      refreshInvestigation()
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to link person."
      toast({ title: "Error", description: msg, variant: "destructive" })
    } finally {
      setLinkingPerson(false)
    }
  }

  async function handleRemovePersonLink(linkId: string, name: string) {
    if (!id) return
    try {
      await casesAPI.removePersonLink(id, linkId)
      toast({ title: `${name} removed from case`, variant: "success" })
      refreshInvestigation()
    } catch {
      toast({ title: "Failed to remove link", variant: "destructive" })
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (!id) return
    setStatusChanging(newStatus)
    try {
      const { data } = await casesAPI.updateStatus(id, newStatus)
      const updated = data?.data
      if (updated) {
        setCaseData((prev) =>
          prev
            ? {
                ...prev,
                status: updated.status,
                notes: Array.isArray(updated.notes) ? updated.notes : prev.notes,
              }
            : updated,
        )
      }
      toast({ title: "Status updated", description: `Case is now ${label(newStatus)}.`, variant: "success" })
      void fetchTimeline()
    } catch {
      toast({ title: "Error", description: "Failed to update status.", variant: "destructive" })
    } finally {
      setStatusChanging("")
    }
  }

  async function openAssignDialog() {
    setAssignOpen(true)
    try {
      const { data } = await usersAPI.list({ status: "active", limit: 200 })
      setOfficers(data.data ?? [])
    } catch {
      toast({ title: "Error", description: "Failed to load officers.", variant: "destructive" })
    }
    const current = (caseData?.assignedOfficerIds ?? []).map((o) =>
      typeof o === "string" ? o : o._id,
    )
    setSelectedOfficerIds(current)
  }

  async function handleAssign() {
    if (!id) return
    setAssignLoading(true)
    try {
      await casesAPI.assign(id, selectedOfficerIds)
      toast({ title: "Officers assigned", variant: "success" })
      setAssignOpen(false)
      fetchCase()
      fetchTimeline()
    } catch {
      toast({ title: "Error", description: "Failed to assign officers.", variant: "destructive" })
    } finally {
      setAssignLoading(false)
    }
  }

  function toggleOfficer(officerId: string) {
    setSelectedOfficerIds((prev) =>
      prev.includes(officerId)
        ? prev.filter((id) => id !== officerId)
        : [...prev, officerId],
    )
  }

  function openEditDialog() {
    if (!caseData) return
    setEditForm({
      description: caseData.description || "",
      priority: caseData.priority || "medium",
      crimeType: caseData.crimeType || "",
    })
    setEditOpen(true)
  }

  async function handleEditSave() {
    if (!id) return
    setEditSaving(true)
    try {
      await casesAPI.update(id, editForm)
      toast({ title: "Case updated", variant: "success" })
      setEditOpen(false)
      fetchCase()
    } catch {
      toast({ title: "Error", description: "Failed to update case.", variant: "destructive" })
    } finally {
      setEditSaving(false)
    }
  }

  async function handleDeleteCase() {
    if (!id) return
    setDeleting(true)
    try {
      await casesAPI.remove(id, deleteReason.trim() || undefined)
      toast({ title: "Case deleted", variant: "success" })
      setDeleteOpen(false)
      navigate("/cases", { replace: true })
    } catch (err: any) {
      toast({
        title: "Failed to delete case",
        description: err?.response?.data?.message || "An error occurred.",
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
    }
  }

  const personsFromCaseDoc = (caseData?.personIds ?? []).filter(
    (p): p is Person => p != null && typeof p !== "string",
  ) as Person[]
  const persons = useMemo(() => {
    const map = new Map<string, Person>()
    for (const p of personsFromCaseDoc) map.set(p._id, p)
    for (const p of personRegistry) {
      const prev = map.get(p._id)
      map.set(p._id, prev ? ({ ...prev, ...p } as Person) : p)
    }
    return [...map.values()]
  }, [personRegistry, personsFromCaseDoc])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-6 w-80" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  if (!caseData) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <AlertCircle className="mb-4 h-12 w-12 text-muted-foreground/50" />
        <h2 className="text-lg font-semibold">Case not found</h2>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/cases">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Cases
          </Link>
        </Button>
      </div>
    )
  }

  const assignedOfficers = (caseData.assignedOfficerIds ?? []).filter(
    (o) => typeof o !== "string",
  ) as User[]
  const evidenceItems = (caseData.evidenceIds ?? []).filter(
    (e) => typeof e !== "string",
  ) as Evidence[]
  const suspects = (caseData.suspectIds ?? []).filter(
    (s) => typeof s !== "string",
  ) as CriminalRecord[]
  const station = typeof caseData.stationId === "object" ? (caseData.stationId as Station) : null
  const allTransitions = STATUS_TRANSITIONS[caseData.status] ?? []
  const roleMap = user?.role ? ROLE_ALLOWED_TRANSITIONS[user.role] : undefined
  const validTransitions = roleMap === null
    ? allTransitions
    : roleMap
      ? allTransitions.filter((t) => (roleMap[caseData.status] ?? []).includes(t))
      : []
  const filteredOfficers = officers.filter(
    (o) =>
      o.fullName.toLowerCase().includes(officerSearch.toLowerCase()) ||
      o.badgeNumber.toLowerCase().includes(officerSearch.toLowerCase()),
  )
  const isCommanderOrAdmin = user?.role === "admin" || user?.role === "commander"
  const nidSuspects = personLinks.filter((l) => l.relationshipType === "suspect")

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Back */}
      <Button asChild variant="ghost" size="sm">
        <Link to="/cases">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Cases
        </Link>
      </Button>

      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight tabular-nums">
              {caseData.caseNumber}
            </h1>
            <Badge variant="outline" className={getStatusColor(caseData.status)}>
              {label(caseData.status)}
            </Badge>
            <Badge variant="outline" className={getPriorityColor(caseData.priority)}>
              {label(caseData.priority)}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="capitalize">{label(caseData.crimeType)}</span>
            <span>Created {formatDate(caseData.createdAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {caseData.status === 'closed' && (
            <Button
              variant="default"
              size="sm"
              className="bg-green-700 hover:bg-green-800 text-white"
              onClick={handleDownloadReport}
              disabled={downloadingReport}
            >
              {downloadingReport
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : <Download className="mr-2 h-4 w-4" />}
              {downloadingReport ? 'Generating...' : 'Download Closure Report'}
            </Button>
          )}
          {canBroadcastCrimeAlert && caseData && (
            <BroadcastCrimeAlertDialog caseData={caseData} />
          )}
          {canManage && (<>
            {canAssign && (
            <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" onClick={openAssignDialog}>
                  <Users className="mr-2 h-4 w-4" />
                  Assign Officers
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[80vh] overflow-hidden sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Assign Officers</DialogTitle>
                  <DialogDescription>
                    Select officers to assign to this case.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="relative">
                    <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or badge..."
                      value={officerSearch}
                      onChange={(e) => setOfficerSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <div className="max-h-60 space-y-1 overflow-y-auto rounded-md border p-2">
                    {filteredOfficers.length === 0 ? (
                      <p className="py-4 text-center text-sm text-muted-foreground">
                        No officers found.
                      </p>
                    ) : (
                      filteredOfficers.map((officer) => (
                        <label
                          key={officer._id}
                          className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 hover:bg-accent"
                        >
                          <Checkbox
                            checked={selectedOfficerIds.includes(officer._id)}
                            onCheckedChange={() => toggleOfficer(officer._id)}
                          />
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                            {getInitials(officer.fullName)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {officer.fullName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {officer.badgeNumber} · {label(officer.role)}
                            </p>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedOfficerIds.length} officer(s) selected
                  </p>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleAssign}
                    disabled={assignLoading}
                  >
                    {assignLoading ? "Assigning..." : "Save Assignment"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            )}

            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" onClick={openEditDialog}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Case
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit Case</DialogTitle>
                  <DialogDescription>
                    Update case details for {caseData.caseNumber}.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-desc">Description</Label>
                    <Textarea
                      id="edit-desc"
                      value={editForm.description}
                      onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                      rows={4}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Priority</Label>
                    <Select value={editForm.priority} onValueChange={(v) => setEditForm((f) => ({ ...f, priority: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-crimeType">Crime Type</Label>
                    <Input
                      id="edit-crimeType"
                      value={editForm.crimeType}
                      onChange={(e) => setEditForm((f) => ({ ...f, crimeType: e.target.value }))}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                  <Button onClick={handleEditSave} disabled={editSaving}>
                    {editSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {canDelete && (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => { setDeleteReason(""); setDeleteOpen(true) }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Case
              </Button>
            )}
          </>)}
        </div>
      </div>

      {/* Main content */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Tabs defaultValue="overview">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="evidence">
                Evidence{evidenceItems.length > 0 && ` (${evidenceItems.length})`}
              </TabsTrigger>
              <TabsTrigger value="suspects">
                Suspects{(suspects.length + personLinks.filter(l => l.relationshipType === 'suspect').length) > 0 && ` (${suspects.length + personLinks.filter(l => l.relationshipType === 'suspect').length})`}
              </TabsTrigger>
              <TabsTrigger value="people">
                People{(persons.length + personLinks.length) > 0 && ` (${persons.length + personLinks.length})`}
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4 pt-4">
              {user?.role === "cso" && caseData.status === "pending" && (
                <Card className="border-destructive/30 bg-destructive/5">
                  <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-destructive">Citizen crime report — action needed</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Review the report below, then broadcast an alert with location and description so
                        field officers can respond.
                      </p>
                    </div>
                    <BroadcastCrimeAlertDialog caseData={caseData} />
                  </CardContent>
                </Card>
              )}
              {/* Description */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {(caseData.description || "No description provided.").replace(/\n*\[Attached photos:.*\]$/s, "").trim() || "No description provided."}
                  </p>
                </CardContent>
              </Card>

              {/* Attached Photos */}
              {(() => {
                const urls = caseData.mediaUrls?.length
                  ? caseData.mediaUrls
                  : (caseData.description?.match(/\[Attached photos:\s*(.*?)\]/s)?.[1]?.split(/,\s*/).filter(Boolean) ?? [])
                return urls.length > 0 ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Attached Photos</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                        {urls.map((url: string, idx: number) => (
                          <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-lg border">
                            <img
                              src={url}
                              alt={`Attachment ${idx + 1}`}
                              className="h-48 w-full object-cover transition-transform group-hover:scale-105"
                              loading="lazy"
                            />
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ) : null
              })()}

              {/* Reporter Info */}
              {caseData.reporterInfo && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Reporter Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {caseData.reporterInfo.name && (
                        <div className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">Name</p>
                            <p className="text-sm font-medium">{caseData.reporterInfo.name}</p>
                          </div>
                        </div>
                      )}
                      {caseData.reporterInfo.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">Phone</p>
                            <p className="text-sm font-medium">{caseData.reporterInfo.phone}</p>
                          </div>
                        </div>
                      )}
                      {caseData.reporterInfo.nationalId && (
                        <div className="flex items-center gap-2">
                          <IdCard className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">National ID</p>
                            <p className="text-sm font-medium">{caseData.reporterInfo.nationalId}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Location */}
              {caseData.location?.address && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <p className="text-sm">{caseData.location.address}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Assigned Officers */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Assigned Officers</CardTitle>
                </CardHeader>
                <CardContent>
                  {assignedOfficers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No officers assigned yet.</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {assignedOfficers.map((officer) => (
                        <div
                          key={officer._id}
                          className="flex items-center gap-3 rounded-lg border p-3"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                            {getInitials(officer.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{officer.fullName}</p>
                            <p className="text-xs text-muted-foreground">
                              {officer.badgeNumber} · {label(officer.role)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Station */}
              {station && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Station</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <Building2 className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{station.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {station.stationCode} · {station.district}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="space-y-4 pt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Case Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  {timelineLoading ? (
                    <div className="space-y-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="flex gap-4">
                          <Skeleton className="h-8 w-8 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-48" />
                            <Skeleton className="h-3 w-32" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : timeline.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      No timeline entries yet.
                    </p>
                  ) : (
                    <div className="relative ml-4 border-l border-border pl-6">
                      {timeline.map((entry, idx) => {
                        const Icon = getTimelineIcon(entry.type)
                        return (
                          <motion.div
                            key={entry._id || idx}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="relative pb-8 last:pb-0"
                          >
                            <div className="absolute -left-[37px] flex h-8 w-8 items-center justify-center rounded-full border bg-background">
                              <Icon className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="text-sm">{entry.text}</p>
                              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {formatDateTime(entry.createdAt)}
                                {entry.user && (
                                  <>
                                    <span>·</span>
                                    <span>{entry.user.fullName}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Add Note */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add Note</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    placeholder="Write a note or update..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                  />
                  <Button
                    onClick={handleAddNote}
                    disabled={!noteText.trim() || submittingNote}
                    size="sm"
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {submittingNote ? "Adding..." : "Add Note"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Evidence Tab */}
            <TabsContent value="evidence" className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {evidenceItems.length} evidence item{evidenceItems.length !== 1 ? "s" : ""} linked
                </p>
                <div className="flex gap-2">
                  {["admin", "commander", "investigator", "officer"].includes(user?.role || "") && (
                    <Button size="sm" onClick={() => setEvidenceOpen(true)}>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Evidence
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/evidence">
                      <Package className="mr-2 h-4 w-4" />
                      All Evidence
                    </Link>
                  </Button>
                </div>
              </div>
              {evidenceItems.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center py-12">
                    <Package className="mb-3 h-10 w-10 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      No evidence linked to this case yet.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {evidenceItems.map((ev) => (
                    <Link key={ev._id} to={`/evidence/${ev._id}`} className="block transition-transform hover:scale-[1.01]">
                      <Card className="h-full cursor-pointer hover:border-primary/30">
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <QrCode className="h-4 w-4 text-muted-foreground" />
                                <span className="font-mono text-sm font-medium">
                                  {ev.qrCode}
                                </span>
                              </div>
                              <p className="text-sm capitalize text-muted-foreground">
                                {ev.type}
                              </p>
                              {ev.description && (
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {ev.description}
                                </p>
                              )}
                            </div>
                            <Badge variant="outline" className={getStatusColor(ev.status)}>
                              {label(ev.status)}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}

              {/* Upload Evidence Dialog */}
              <Dialog open={evidenceOpen} onOpenChange={setEvidenceOpen}>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Upload Evidence</DialogTitle>
                    <DialogDescription>
                      Add evidence to case {caseData.caseNumber}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Evidence Type</Label>
                      <Select value={evidenceForm.type} onValueChange={(v) => setEvidenceForm((f) => ({ ...f, type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["physical", "digital", "document", "photo", "video"].map((t) => (
                            <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        placeholder="Describe the evidence..."
                        rows={3}
                        value={evidenceForm.description}
                        onChange={(e) => setEvidenceForm((f) => ({ ...f, description: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Files</Label>
                      <div
                        onClick={() => evidenceFileRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => { e.preventDefault(); setEvidenceFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]) }}
                        className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-6 transition-colors hover:border-primary/40"
                      >
                        <Upload className="h-6 w-6 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">Click or drag files here</p>
                      </div>
                      <input ref={evidenceFileRef} type="file" multiple className="hidden" onChange={(e) => { if (e.target.files) setEvidenceFiles((prev) => [...prev, ...Array.from(e.target.files!)]) }} />
                      {evidenceFiles.length > 0 && (
                        <div className="space-y-1">
                          {evidenceFiles.map((f, i) => (
                            <div key={`${f.name}-${i}`} className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-1.5 text-sm">
                              <div className="flex items-center gap-2 truncate">
                                <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="truncate">{f.name}</span>
                                <span className="text-xs text-muted-foreground">({(f.size / 1024).toFixed(0)} KB)</span>
                              </div>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setEvidenceFiles((prev) => prev.filter((_, idx) => idx !== i))}>
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEvidenceOpen(false)}>Cancel</Button>
                    <Button onClick={handleEvidenceUpload} disabled={evidenceUploading}>
                      {evidenceUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Upload
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>

            {/* Suspects Tab — classification, drafts, commander approval */}
            <TabsContent value="suspects" className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {suspects.length + nidSuspects.length} suspect{suspects.length + nidSuspects.length !== 1 ? "s" : ""} linked
                  {criminalDrafts.filter((d) => d.status === "pending").length > 0 &&
                    ` · ${criminalDrafts.filter((d) => d.status === "pending").length} draft(s) pending approval`}
                </p>
                {["admin", "commander", "investigator", "officer"].includes(user?.role || "") && (
                  <Button size="sm" onClick={() => { setLinkRelType("suspect"); setLinkPersonOpen(true) }}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Link Suspect
                  </Button>
                )}
              </div>
              {personLinksLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <SuspectInvestigationPanel
                  caseId={id!}
                  caseData={caseData}
                  nidSuspects={nidSuspects}
                  legacySuspects={suspects}
                  drafts={criminalDrafts}
                  canManage={!!canManage}
                  isCommanderOrAdmin={isCommanderOrAdmin}
                  onRefresh={refreshInvestigation}
                />
              )}
            </TabsContent>

            {/* People Tab */}
            <TabsContent value="people" className="space-y-4 pt-4">
              {(() => {
                const ROLE_TYPES = ["all", "suspect", "witness", "victim", "complainant", "relative", "informant", "associate", "other"] as const
                const [roleFilter, setRoleFilter] = [peopleTypeFilter, setPeopleTypeFilter]

                // NID-linked persons (primary source)
                const filteredLinks = roleFilter === "all"
                  ? personLinks
                  : personLinks.filter((l) => l.relationshipType === roleFilter)

                // Legacy Person records
                const filteredLegacy = roleFilter === "all"
                  ? persons
                  : persons.filter((p) => p.type === roleFilter)

                const roleBadgeClass = (type: string) => {
                  switch (type) {
                    case "suspect": return "bg-destructive/15 text-destructive border-destructive/30"
                    case "victim": return "bg-orange-500/15 text-orange-600 border-orange-500/30"
                    case "witness": return "bg-blue-500/15 text-blue-600 border-blue-500/30"
                    case "complainant": return "bg-purple-500/15 text-purple-600 border-purple-500/30"
                    case "informant": return "bg-yellow-500/15 text-yellow-700 border-yellow-500/30"
                    default: return "bg-muted/60 text-muted-foreground"
                  }
                }

                const totalForFilter = filteredLinks.length + filteredLegacy.length

                return (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">
                        {persons.length + personLinks.length} person{(persons.length + personLinks.length) !== 1 ? "s" : ""} linked
                      </p>
                      {["admin", "commander", "investigator", "officer"].includes(user?.role || "") && (
                        <Button size="sm" onClick={() => { setLinkRelType("witness"); setLinkPersonOpen(true) }}>
                          <UserPlus className="mr-2 h-4 w-4" />
                          Link Person
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {ROLE_TYPES.map((t) => {
                        const count = t === "all"
                          ? persons.length + personLinks.length
                          : personLinks.filter((l) => l.relationshipType === t).length + persons.filter((p) => p.type === t).length
                        return (
                          <Button
                            key={t}
                            variant={roleFilter === t ? "default" : "outline"}
                            size="sm"
                            className="h-7 text-xs capitalize"
                            onClick={() => setRoleFilter(t)}
                          >
                            {t === "all" ? "All" : t}
                            {count > 0 && <span className="ml-1.5 tabular-nums text-[10px] opacity-70">{count}</span>}
                          </Button>
                        )
                      })}
                    </div>

                    {totalForFilter === 0 ? (
                      <Card>
                        <CardContent className="flex flex-col items-center py-12">
                          <Heart className="mb-3 h-10 w-10 text-muted-foreground/50" />
                          <p className="text-sm text-muted-foreground">
                            {roleFilter === "all" ? "No persons linked to this case." : `No ${roleFilter}s linked to this case.`}
                          </p>
                          <Button variant="outline" size="sm" className="mt-3" onClick={() => { setLinkRelType(roleFilter === "all" ? "witness" : roleFilter); setLinkPersonOpen(true) }}>
                            <UserPlus className="mr-2 h-4 w-4" />
                            Link Person
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {/* NID-linked persons */}
                        {filteredLinks.map((link) => {
                          const snap = link.citizenSnapshot
                          return (
                            <Card key={link._id} className="hover:border-primary/30">
                              <CardContent className="pt-4">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <p className="truncate font-medium">{snap?.fullName ?? link.citizenFaydaId}</p>
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <Fingerprint className="h-3 w-3" />
                                      {link.citizenFaydaId}
                                      {link.citizenFnNumber && ` · ${link.citizenFnNumber}`}
                                    </p>
                                    {snap?.phone && (
                                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Phone className="h-3 w-3" />{snap.phone}
                                      </p>
                                    )}
                                    {snap?.address?.woreda && (
                                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin className="h-3 w-3" />
                                        {[snap.address.woreda, snap.address.region].filter(Boolean).join(", ")}
                                      </p>
                                    )}
                                    {link.notes && (
                                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2 italic">"{link.notes}"</p>
                                    )}
                                  </div>
                                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                                    <Badge variant="outline" className={`text-[10px] capitalize ${roleBadgeClass(link.relationshipType)}`}>
                                      {link.relationshipType}
                                    </Badge>
                                    {canManage && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                        onClick={() => handleRemovePersonLink(link._id, snap?.fullName ?? link.citizenFaydaId)}
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}

                        {/* Legacy Person records */}
                        {filteredLegacy.map((person) => (
                          <Card key={person._id}>
                            <CardContent className="pt-4">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1 space-y-1">
                                  <p className="truncate font-medium">{person.fullName}</p>
                                  {person.phone && (
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <Phone className="h-3 w-3" />{person.phone}
                                    </p>
                                  )}
                                  {person.address && (
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <MapPin className="h-3 w-3" />{person.address}
                                    </p>
                                  )}
                                  {person.nationalId && (
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <IdCard className="h-3 w-3" />{person.nationalId}
                                    </p>
                                  )}
                                  {person.statement && (
                                    <>
                                      <Separator className="my-2" />
                                      <p className="text-xs text-muted-foreground line-clamp-3">{person.statement}</p>
                                    </>
                                  )}
                                </div>
                                <Badge variant="outline" className={`text-[10px] capitalize shrink-0 ${roleBadgeClass(person.type)}`}>
                                  {person.type}
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </>
                )
              })()}
            </TabsContent>

            {/* Link Person Dialog — shared across Suspects & People tabs */}
            <Dialog
              open={linkPersonOpen}
              onOpenChange={(open) => {
                setLinkPersonOpen(open)
                if (!open) {
                  setNidQuery(""); setNidResults([]); setSelectedCitizen(null)
                  setLinkRelType("suspect"); setLinkNotes(""); setNidSearchError(null)
                }
              }}
            >
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Link Person to Case</DialogTitle>
                  <DialogDescription>
                    Search the National ID database and link a citizen to {caseData.caseNumber}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  {/* NID Search */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="Name, Fayda ID (FYD-...), or FN Number (FN-)..."
                      value={nidQuery}
                      onChange={(e) => setNidQuery(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") handleNidSearch() }}
                      autoFocus
                    />
                    <Button
                      variant="outline"
                      onClick={handleNidSearch}
                      disabled={nidSearching || nidQuery.trim().length < 2}
                    >
                      {nidSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <SearchIcon className="h-4 w-4" />}
                    </Button>
                  </div>

                  {/* Search results */}
                  {nidResults.length > 0 && (
                    <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-md border p-1.5">
                      {nidResults.map((citizen) => {
                        const isSelected = selectedCitizen?.faydaId === citizen.faydaId
                        return (
                          <div
                            key={citizen.faydaId}
                            onClick={() => setSelectedCitizen(isSelected ? null : citizen)}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 transition-colors select-none ${
                              isSelected ? "border-primary bg-primary/5" : "hover:bg-muted/50 border-transparent"
                            }`}
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                              {getInitials(citizen.fullName)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{citizen.fullName}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {citizen.faydaId}
                                {citizen.gender ? ` · ${citizen.gender}` : ""}
                                {citizen.address?.woreda ? ` · ${citizen.address.woreda}` : ""}
                                {citizen.address?.region ? `, ${citizen.address.region}` : ""}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className={`shrink-0 text-[10px] capitalize ${
                                citizen.verificationStatus === "active"
                                  ? "border-success/30 bg-success/15 text-success"
                                  : citizen.verificationStatus === "suspended"
                                    ? "border-warning/30 bg-warning/15 text-warning"
                                    : "border-destructive/30 bg-destructive/15 text-destructive"
                              }`}
                            >
                              {citizen.verificationStatus}
                            </Badge>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {nidSearchError && !nidSearching && (
                    <p className="py-2 text-center text-sm text-destructive">
                      {nidSearchError}
                    </p>
                  )}
                  {nidQuery.trim().length >= 2 && nidResults.length === 0 && !nidSearching && !nidSearchError && (
                    <p className="py-2 text-center text-sm text-muted-foreground">
                      No citizens found in the National ID database.
                    </p>
                  )}

                  {selectedCitizen && (
                    <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
                      <UserPlus className="h-4 w-4 shrink-0 text-primary" />
                      <p className="flex-1 truncate text-sm font-medium text-primary">{selectedCitizen.fullName}</p>
                      <button onClick={() => setSelectedCitizen(null)} className="text-muted-foreground hover:text-foreground">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Relationship type */}
                  <div className="space-y-1.5">
                    <Label>Role in this case</Label>
                    <Select value={linkRelType} onValueChange={setLinkRelType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="suspect">Suspect</SelectItem>
                        <SelectItem value="witness">Witness</SelectItem>
                        <SelectItem value="victim">Victim</SelectItem>
                        <SelectItem value="complainant">Complainant</SelectItem>
                        <SelectItem value="relative">Relative</SelectItem>
                        <SelectItem value="informant">Informant</SelectItem>
                        <SelectItem value="associate">Associate</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <Label>Notes <span className="text-muted-foreground">(optional)</span></Label>
                    <Textarea
                      placeholder="Add investigation notes about this person's involvement..."
                      value={linkNotes}
                      onChange={(e) => setLinkNotes(e.target.value)}
                      rows={2}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setLinkPersonOpen(false)}>Cancel</Button>
                  <Button onClick={handleLinkPerson} disabled={linkingPerson || !selectedCitizen}>
                    {linkingPerson && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Link as {label(linkRelType)}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </Tabs>
        </div>

        {/* Sidebar - Status & Actions */}
        <div className="space-y-4">
          {/* Status Change Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Case Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={`text-sm ${getStatusColor(caseData.status)}`}
                >
                  {label(caseData.status)}
                </Badge>
              </div>

              {canManage && validTransitions.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      Transition to:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {validTransitions.map((next) => {
                        const Icon = STATUS_ICONS[next] || RotateCcw
                        return (
                          <Button
                            key={next}
                            variant="outline"
                            size="sm"
                            disabled={!!statusChanging}
                            onClick={() => handleStatusChange(next)}
                          >
                            <Icon className="mr-1.5 h-3.5 w-3.5" />
                            {statusChanging === next
                              ? "Updating..."
                              : label(next)}
                          </Button>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Quick Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Priority</span>
                <Badge variant="outline" className={getPriorityColor(caseData.priority)}>
                  {label(caseData.priority)}
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Crime Type</span>
                <span className="capitalize">{label(caseData.crimeType)}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Officers</span>
                <span className="tabular-nums">{caseData.assignedOfficerIds?.length ?? 0}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Evidence</span>
                <span className="tabular-nums">{caseData.evidenceIds?.length ?? 0}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Notes</span>
                <span className="tabular-nums">{caseData.notes?.length ?? 0}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>{formatRelativeTime(caseData.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Updated</span>
                <span>{formatRelativeTime(caseData.updatedAt)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={(open) => { if (!open) setDeleteOpen(false) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete case {caseData.caseNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will hide the case from all listings. The record is retained for audit history
              and can be restored by an administrator.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-reason">Reason (optional)</Label>
            <Textarea
              id="delete-reason"
              placeholder="e.g. Duplicate FIR, created by mistake, …"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleDeleteCase() }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Case
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}
