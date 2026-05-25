import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  Star,
  Fingerprint,
  Phone,
  Loader2,
  Settings2,
  FileWarning,
  CheckCircle2,
  XCircle,
  Gavel,
  Shield,
  Camera,
  Upload,
  Trash2,
} from "lucide-react"
import { casesAPI, criminalRecordDraftsAPI } from "@/lib/api"
import { getInitials } from "@/lib/utils"
import { resolveMediaUrl } from "@/lib/mediaUrl"
import { useToast } from "@/components/ui/use-toast"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Case, CasePersonLink, CriminalRecord, CriminalRecordDraft, User } from "@/types"

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

const PRIORITY_COLORS: Record<string, string> = {
  low: "border-muted bg-muted/20 text-muted-foreground",
  medium: "border-warning/30 bg-warning/15 text-warning",
  high: "border-destructive/30 bg-destructive/15 text-destructive",
  main: "border-destructive/60 bg-destructive/25 text-destructive",
  final: "border-destructive bg-destructive/30 text-destructive font-bold",
}

const DRAFT_STATUS_COLORS: Record<string, string> = {
  pending: "border-warning/30 bg-warning/15 text-warning",
  approved: "border-success/30 bg-success/15 text-success",
  rejected: "border-destructive/30 bg-destructive/15 text-destructive",
}

function suspectPhotoUrl(link: CasePersonLink): string | undefined {
  return resolveMediaUrl(link.mugshotUrl) || resolveMediaUrl(link.citizenSnapshot?.photo)
}

function SuspectMugshot({
  link,
  size = "md",
}: {
  link: CasePersonLink
  size?: "sm" | "md" | "lg"
}) {
  const name = link.citizenSnapshot?.fullName ?? link.citizenFaydaId
  const src = suspectPhotoUrl(link)
  const sizeClass = size === "lg" ? "h-24 w-24" : size === "sm" ? "h-12 w-12" : "h-16 w-16"
  return (
    <Avatar className={`${sizeClass} shrink-0 rounded-lg border border-border`}>
      {src && <AvatarImage src={src} alt={name} className="rounded-lg object-cover" />}
      <AvatarFallback className="rounded-lg bg-primary/10 text-xs font-semibold text-primary">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

interface Props {
  caseId: string
  caseData: Case
  nidSuspects: CasePersonLink[]
  legacySuspects: CriminalRecord[]
  drafts: CriminalRecordDraft[]
  canManage: boolean
  isCommanderOrAdmin: boolean
  onRefresh: () => void
}

export function SuspectInvestigationPanel({
  caseId,
  caseData,
  nidSuspects,
  legacySuspects,
  drafts,
  canManage,
  isCommanderOrAdmin,
  onRefresh,
}: Props) {
  const { toast } = useToast()
  const [classifyLink, setClassifyLink] = useState<CasePersonLink | null>(null)
  const [priority, setPriority] = useState("low")
  const [suspectStatus, setSuspectStatus] = useState("under_investigation")
  const [classifyNotes, setClassifyNotes] = useState("")
  const [evidenceRefs, setEvidenceRefs] = useState("")
  const [savingClassify, setSavingClassify] = useState(false)

  const [draftLink, setDraftLink] = useState<CasePersonLink | null>(null)
  const [draftCharges, setDraftCharges] = useState("")
  const [draftEvidence, setDraftEvidence] = useState("")
  const [draftNotes, setDraftNotes] = useState("")
  const [creatingDraft, setCreatingDraft] = useState(false)

  const [rejectDraft, setRejectDraft] = useState<CriminalRecordDraft | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [draftActionLoading, setDraftActionLoading] = useState("")
  const [mugshotUploading, setMugshotUploading] = useState("")
  const mugshotInputRef = useRef<HTMLInputElement>(null)
  const [mugshotTarget, setMugshotTarget] = useState<CasePersonLink | null>(null)

  const draftByLinkId = new Map(
    drafts.map((d) => [
      typeof d.casePersonLinkId === "string" ? d.casePersonLinkId : d.casePersonLinkId._id,
      d,
    ])
  )

  function openClassify(link: CasePersonLink) {
    setClassifyLink(link)
    setPriority(link.suspectPriority || "low")
    setSuspectStatus(link.suspectStatus || "under_investigation")
    setClassifyNotes(link.notes || "")
    setEvidenceRefs((link.evidenceReferences || []).join(", "))
  }

  function triggerMugshotUpload(link: CasePersonLink) {
    setMugshotTarget(link)
    mugshotInputRef.current?.click()
  }

  async function handleMugshotFile(file: File | undefined) {
    if (!file || !mugshotTarget) return
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please choose an image (JPEG, PNG, WebP).", variant: "destructive" })
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum size is 10 MB.", variant: "destructive" })
      return
    }
    setMugshotUploading(mugshotTarget._id)
    try {
      const formData = new FormData()
      formData.append("mugshot", file)
      await casesAPI.uploadSuspectMugshot(caseId, mugshotTarget._id, formData)
      toast({ title: "Mugshot uploaded", variant: "success" })
      onRefresh()
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err?.response?.data?.message || "Could not upload mugshot.",
        variant: "destructive",
      })
    } finally {
      setMugshotUploading("")
      setMugshotTarget(null)
      if (mugshotInputRef.current) mugshotInputRef.current.value = ""
    }
  }

  async function handleRemoveMugshot(link: CasePersonLink) {
    setMugshotUploading(link._id)
    try {
      await casesAPI.removeSuspectMugshot(caseId, link._id)
      toast({ title: "Mugshot removed", variant: "success" })
      onRefresh()
    } catch {
      toast({ title: "Failed to remove mugshot", variant: "destructive" })
    } finally {
      setMugshotUploading("")
    }
  }

  async function handleSaveClassification() {
    if (!classifyLink) return
    setSavingClassify(true)
    try {
      const evidenceReferences = evidenceRefs
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      await casesAPI.updateSuspectClassification(caseId, classifyLink._id, {
        suspectPriority: priority,
        suspectStatus,
        notes: classifyNotes.trim() || undefined,
      })
      if (evidenceReferences.length > 0) {
        await casesAPI.updatePersonLink(caseId, classifyLink._id, { evidenceReferences })
      }
      toast({
        title: "Suspect updated",
        description: `${classifyLink.citizenSnapshot?.fullName || "Suspect"} — ${label(priority)} priority`,
        variant: "success",
      })
      setClassifyLink(null)
      onRefresh()
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err?.response?.data?.message || "Could not update suspect.",
        variant: "destructive",
      })
    } finally {
      setSavingClassify(false)
    }
  }

  function openDraftDialog(link: CasePersonLink) {
    const existing = draftByLinkId.get(link._id)
    if (existing?.status === "pending") {
      toast({
        title: "Draft already pending",
        description: "Await commander approval before creating another draft.",
        variant: "destructive",
      })
      return
    }
    setDraftLink(link)
    setDraftCharges(caseData.crimeType || "")
    setDraftEvidence("")
    setDraftNotes("")
  }

  async function handleCreateDraft() {
    if (!draftLink) return
    setCreatingDraft(true)
    try {
      const charges = draftCharges
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      await casesAPI.createPersonLinkDraft(caseId, draftLink._id, {
        charges: charges.length ? charges : [caseData.crimeType],
        crimeTypes: charges.length ? charges : [caseData.crimeType],
        evidenceSummary: draftEvidence.trim() || undefined,
        notes: draftNotes.trim() || undefined,
      })
      toast({
        title: "Criminal record draft submitted",
        description: "Pending commander approval. No official record created yet.",
        variant: "success",
      })
      setDraftLink(null)
      onRefresh()
    } catch (err: any) {
      toast({
        title: "Draft failed",
        description: err?.response?.data?.message || "Could not create draft.",
        variant: "destructive",
      })
    } finally {
      setCreatingDraft(false)
    }
  }

  async function handleApproveDraft(draft: CriminalRecordDraft) {
    setDraftActionLoading(draft._id)
    try {
      const { data } = await criminalRecordDraftsAPI.approve(draft._id)
      toast({
        title: "Draft approved",
        description: data?.message || "Official criminal record created or linked.",
        variant: "success",
      })
      onRefresh()
    } catch (err: any) {
      toast({
        title: "Approval failed",
        description: err?.response?.data?.message || "Could not approve draft.",
        variant: "destructive",
      })
    } finally {
      setDraftActionLoading("")
    }
  }

  async function handleRejectDraft() {
    if (!rejectDraft || !rejectReason.trim()) return
    setDraftActionLoading(rejectDraft._id)
    try {
      await criminalRecordDraftsAPI.reject(rejectDraft._id, rejectReason.trim())
      toast({ title: "Draft rejected", variant: "success" })
      setRejectDraft(null)
      setRejectReason("")
      onRefresh()
    } catch (err: any) {
      toast({
        title: "Rejection failed",
        description: err?.response?.data?.message || "Could not reject draft.",
        variant: "destructive",
      })
    } finally {
      setDraftActionLoading("")
    }
  }

  const pendingDrafts = drafts.filter((d) => d.status === "pending")
  const total = legacySuspects.length + nidSuspects.length

  return (
    <div className="space-y-4">
      <input
        ref={mugshotInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleMugshotFile(e.target.files?.[0])}
      />

      {/* Criminal record drafts — commander review */}
      {drafts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Gavel className="h-4 w-4" />
              Criminal Record Drafts
              {pendingDrafts.length > 0 && (
                <Badge variant="outline" className="border-warning/30 bg-warning/15 text-warning">
                  {pendingDrafts.length} pending
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {drafts.map((draft) => {
              const snap = draft.citizenSnapshot
              const recommender =
                typeof draft.recommendedByOfficerId === "object"
                  ? (draft.recommendedByOfficerId as User).fullName
                  : undefined
              return (
                <div key={draft._id} className="rounded-lg border p-3 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{snap?.fullName ?? draft.citizenFaydaId}</p>
                      <p className="text-xs text-muted-foreground">
                        {draft.charges?.join(", ") || label(caseData.crimeType)}
                        {recommender && ` · Recommended by ${recommender}`}
                      </p>
                    </div>
                    <Badge variant="outline" className={DRAFT_STATUS_COLORS[draft.status]}>
                      {label(draft.status)}
                    </Badge>
                  </div>
                  {draft.evidenceSummary && (
                    <p className="text-xs text-muted-foreground">{draft.evidenceSummary}</p>
                  )}
                  {draft.status === "pending" && isCommanderOrAdmin && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        size="sm"
                        onClick={() => handleApproveDraft(draft)}
                        disabled={!!draftActionLoading}
                      >
                        {draftActionLoading === draft._id ? (
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                        )}
                        Approve & Create Record
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRejectDraft(draft)
                          setRejectReason("")
                        }}
                        disabled={!!draftActionLoading}
                      >
                        <XCircle className="mr-1 h-3 w-3" />
                        Reject
                      </Button>
                    </div>
                  )}
                  {draft.status === "approved" && draft.criminalRecordId && (
                    <Button size="sm" variant="link" className="h-auto p-0" asChild>
                      <Link to={`/criminal-records/${draft.criminalRecordId}`}>
                        View official criminal record →
                      </Link>
                    </Button>
                  )}
                  {draft.status === "rejected" && draft.rejectionReason && (
                    <p className="text-xs text-destructive">Rejected: {draft.rejectionReason}</p>
                  )}
                </div>
              )
            })}
            <p className="text-xs text-muted-foreground">
              Official criminal records are only created after commander approval — not when a suspect is linked.
            </p>
          </CardContent>
        </Card>
      )}

      {/* NID-linked suspects */}
      {nidSuspects.length > 0 && (
        <>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Investigation suspects (National ID)
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {nidSuspects.map((link) => {
              const snap = link.citizenSnapshot
              const draft = draftByLinkId.get(link._id)
              const canPromoteDraft =
                canManage && ["main", "final"].includes(link.suspectPriority || "") && draft?.status !== "pending"

              return (
                <Card key={link._id} className="hover:border-primary/30">
                  <CardContent className="space-y-3 pt-4">
                    <div className="flex items-start gap-3">
                      <SuspectMugshot link={link} />
                      <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate font-medium">{snap?.fullName ?? link.citizenFaydaId}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Fingerprint className="h-3 w-3 shrink-0" />
                          {link.citizenFaydaId}
                        </p>
                        {snap?.phone && (
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />{snap.phone}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {link.suspectPriority && (
                          <Badge variant="outline" className={`text-[10px] capitalize ${PRIORITY_COLORS[link.suspectPriority] ?? ""}`}>
                            <Star className="mr-1 h-3 w-3" />
                            {link.suspectPriority}
                          </Badge>
                        )}
                        {link.suspectStatus && (
                          <Badge variant="secondary" className="text-[10px] capitalize">
                            {label(link.suspectStatus)}
                          </Badge>
                        )}
                      </div>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          disabled={mugshotUploading === link._id}
                          onClick={() => triggerMugshotUpload(link)}
                        >
                          {mugshotUploading === link._id ? (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          ) : (
                            <Camera className="mr-1 h-3 w-3" />
                          )}
                          {link.mugshotUrl ? "Change mugshot" : "Add mugshot"}
                        </Button>
                        {link.mugshotUrl && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs text-muted-foreground hover:text-destructive"
                            disabled={mugshotUploading === link._id}
                            onClick={() => handleRemoveMugshot(link)}
                          >
                            <Trash2 className="mr-1 h-3 w-3" />
                            Remove
                          </Button>
                        )}
                      </div>
                    )}

                    {link.notes && (
                      <p className="text-xs italic text-muted-foreground line-clamp-2">{link.notes}</p>
                    )}
                    {link.evidenceReferences && link.evidenceReferences.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Evidence: {link.evidenceReferences.join(", ")}
                      </p>
                    )}

                    {draft && (
                      <Badge variant="outline" className={`text-[10px] ${DRAFT_STATUS_COLORS[draft.status]}`}>
                        <FileWarning className="mr-1 h-3 w-3" />
                        Draft {label(draft.status)}
                      </Badge>
                    )}

                    {canManage && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <Button size="sm" variant="outline" onClick={() => openClassify(link)}>
                          <Settings2 className="mr-1 h-3 w-3" />
                          Classify
                        </Button>
                        {canPromoteDraft && (
                          <Button size="sm" onClick={() => openDraftDialog(link)}>
                            <Shield className="mr-1 h-3 w-3" />
                            Submit Draft
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {/* Legacy criminal records */}
      {legacySuspects.length > 0 && (
        <>
          {nidSuspects.length > 0 && (
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Legacy criminal records
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {legacySuspects.map((suspect) => (
              <Link key={suspect._id} to={`/criminal-records/${suspect._id}`} className="block">
                <Card className="cursor-pointer hover:border-primary/30">
                  <CardContent className="pt-4">
                    <p className="font-medium">{suspect.fullName}</p>
                    <p className="text-xs text-muted-foreground">NID: {suspect.nationalId}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}

      {total === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <p className="text-sm text-muted-foreground">No suspects linked to this case.</p>
          </CardContent>
        </Card>
      )}

      {/* Classify suspect dialog */}
      <Dialog open={!!classifyLink} onOpenChange={(o) => !o && setClassifyLink(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspect classification</DialogTitle>
            <DialogDescription>
              {classifyLink?.citizenSnapshot?.fullName} — set priority, status, and investigation notes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {classifyLink && (
              <div className="flex items-center gap-4 rounded-lg border bg-muted/30 p-3">
                <SuspectMugshot link={classifyLink} size="lg" />
                <div className="space-y-2">
                  <p className="text-sm font-medium">{classifyLink.citizenSnapshot?.fullName}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={mugshotUploading === classifyLink._id}
                      onClick={() => triggerMugshotUpload(classifyLink)}
                    >
                      {mugshotUploading === classifyLink._id ? (
                        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="mr-1 h-3 w-3" />
                      )}
                      Upload mugshot
                    </Button>
                    {classifyLink.mugshotUrl && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => handleRemoveMugshot(classifyLink)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Investigation mugshot (shown on case; used on official record if approved).
                  </p>
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Priority level</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                  <SelectItem value="main">Main Suspect</SelectItem>
                  <SelectItem value="final">Final Suspect</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Promoting to Main or Final will demote the previous holder on this case.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Investigation status</Label>
              <Select value={suspectStatus} onValueChange={setSuspectStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="under_investigation">Under Investigation</SelectItem>
                  <SelectItem value="cleared">Cleared</SelectItem>
                  <SelectItem value="wanted">Wanted</SelectItem>
                  <SelectItem value="confirmed_criminal_candidate">Confirmed Criminal Candidate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Evidence references</Label>
              <Input
                placeholder="QR codes or evidence IDs, comma-separated"
                value={evidenceRefs}
                onChange={(e) => setEvidenceRefs(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Investigation notes</Label>
              <Textarea
                rows={3}
                value={classifyNotes}
                onChange={(e) => setClassifyNotes(e.target.value)}
                placeholder="Reason for classification, observations..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClassifyLink(null)}>Cancel</Button>
            <Button onClick={handleSaveClassification} disabled={savingClassify}>
              {savingClassify && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save classification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submit criminal record draft */}
      <Dialog open={!!draftLink} onOpenChange={(o) => !o && setDraftLink(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Submit criminal record draft</DialogTitle>
            <DialogDescription>
              Recommends {draftLink?.citizenSnapshot?.fullName} for an official record after commander approval.
              No record is created until approved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Charges (comma-separated)</Label>
              <Input
                value={draftCharges}
                onChange={(e) => setDraftCharges(e.target.value)}
                placeholder={caseData.crimeType}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Evidence summary</Label>
              <Textarea
                rows={2}
                value={draftEvidence}
                onChange={(e) => setDraftEvidence(e.target.value)}
                placeholder="Summary of evidence supporting prosecution..."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Recommendation notes</Label>
              <Textarea
                rows={2}
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraftLink(null)}>Cancel</Button>
            <Button onClick={handleCreateDraft} disabled={creatingDraft}>
              {creatingDraft && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit for approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject draft */}
      <Dialog open={!!rejectDraft} onOpenChange={(o) => !o && setRejectDraft(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject criminal record draft</DialogTitle>
            <DialogDescription>
              {rejectDraft?.citizenSnapshot?.fullName} — provide a reason for rejection.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDraft(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleRejectDraft}
              disabled={!rejectReason.trim() || !!draftActionLoading}
            >
              Reject draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
