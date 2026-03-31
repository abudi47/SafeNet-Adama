import { useState, useEffect, useCallback } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Calendar,
  User as UserIcon,
  IdCard,
  Edit,
  Scale,
  FileText,
  Loader2,
  ExternalLink,
  Ruler,
  Eye,
  Palette,
  Weight,
} from "lucide-react"
import { criminalRecordsAPI } from "@/lib/api"
import { formatDate, getInitials } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { CriminalRecord, Case } from "@/types"

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

const WANTED_STYLES: Record<string, { class: string; icon: typeof ShieldCheck; bg: string }> = {
  clear: { class: "bg-success/15 text-success border-success/30", icon: ShieldCheck, bg: "bg-gradient-to-br from-success/20 to-success/5 ring-1 ring-success/10" },
  wanted: { class: "bg-destructive/15 text-destructive border-destructive/30", icon: ShieldAlert, bg: "bg-gradient-to-br from-destructive/20 to-destructive/5 ring-1 ring-destructive/10" },
  missing: { class: "bg-warning/15 text-warning border-warning/30", icon: ShieldQuestion, bg: "bg-gradient-to-br from-warning/20 to-warning/5 ring-1 ring-warning/10" },
}

const CASE_STATUS_STYLES: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  registered: "bg-info/15 text-info border-info/30",
  assigned: "bg-primary/15 text-primary border-primary/30",
  investigating: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  under_review: "bg-warning/15 text-warning border-warning/30",
  pending_closure: "bg-muted text-muted-foreground border-border",
  closed: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
}

const PHYSICAL_DESC_ICONS: Record<string, typeof Ruler> = {
  height: Ruler,
  eyeColor: Eye,
  hairColor: Palette,
  weight: Weight,
}

export default function CriminalRecordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [record, setRecord] = useState<CriminalRecord | null>(null)
  const [loading, setLoading] = useState(true)

  const [statusOpen, setStatusOpen] = useState(false)
  const [statusForm, setStatusForm] = useState({ status: "", reason: "", caseId: "" })
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    fullName: "", dateOfBirth: "", gender: "", address: "",
    height: "", weight: "", distinguishingMarks: "",
  })
  const [editPhoto, setEditPhoto] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchRecord = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const { data } = await criminalRecordsAPI.getById(id)
      setRecord(data.data)
    } catch {
      toast({ title: "Failed to load record", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [id, toast])

  useEffect(() => { fetchRecord() }, [fetchRecord])

  async function handleUpdateStatus() {
    if (!id || !statusForm.status) return
    setUpdatingStatus(true)
    try {
      const payload: any = { wantedStatus: statusForm.status, reason: statusForm.reason }
      if (statusForm.caseId.trim()) payload.caseId = statusForm.caseId.trim()
      await criminalRecordsAPI.updateWantedStatus(id, payload)
      toast({ title: "Wanted status updated", variant: "success" })
      setStatusOpen(false)
      setStatusForm({ status: "", reason: "", caseId: "" })
      fetchRecord()
    } catch (err: any) {
      toast({ title: "Update failed", description: err?.response?.data?.message || "An error occurred.", variant: "destructive" })
    } finally {
      setUpdatingStatus(false)
    }
  }

  function openEditDialog() {
    if (!record) return
    const pd = record.physicalDescription || {} as Record<string, any>
    setEditForm({
      fullName: record.fullName || "",
      dateOfBirth: record.dateOfBirth ? record.dateOfBirth.slice(0, 10) : "",
      gender: record.gender || "",
      address: record.address || "",
      height: pd.height || "",
      weight: pd.weight || "",
      distinguishingMarks: pd.distinguishingMarks || "",
    })
    setEditPhoto(null)
    setEditOpen(true)
  }

  async function handleEditSave() {
    if (!id) return
    setSaving(true)
    try {
      const formData = new FormData()
      formData.append("fullName", editForm.fullName)
      if (editForm.dateOfBirth) formData.append("dateOfBirth", editForm.dateOfBirth)
      if (editForm.gender) formData.append("gender", editForm.gender)
      if (editForm.address) formData.append("address", editForm.address)

      const physDesc: Record<string, string> = {}
      if (editForm.height) physDesc.height = editForm.height
      if (editForm.weight) physDesc.weight = editForm.weight
      if (editForm.distinguishingMarks) physDesc.distinguishingMarks = editForm.distinguishingMarks
      if (Object.keys(physDesc).length > 0) {
        formData.append("physicalDescription", JSON.stringify(physDesc))
      }

      if (editPhoto) formData.append("photo", editPhoto)

      await criminalRecordsAPI.update(id, formData)
      toast({ title: "Record updated", variant: "success" })
      setEditOpen(false)
      fetchRecord()
    } catch (err: any) {
      toast({ title: "Update failed", description: err?.response?.data?.message || "An error occurred.", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-6">
          <Skeleton className="h-24 w-24 rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-6 w-28" />
          </div>
        </div>
        <Skeleton className="h-10 w-full" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (!record) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h2 className="text-xl font-semibold">Record not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">The criminal record could not be loaded.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/criminal-records")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Records
        </Button>
      </div>
    )
  }

  const wStyle = WANTED_STYLES[record.wantedStatus] ?? WANTED_STYLES.clear
  const WantedIcon = wStyle.icon
  const isAuthorized = user?.role === "admin" || user?.role === "commander" || user?.role === "investigator"
  const physDesc = record.physicalDescription || {}
  const physKeys = Object.keys(physDesc).filter((k) => physDesc[k])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Back */}
      <Button variant="ghost" size="sm" asChild>
        <Link to="/criminal-records">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Records
        </Link>
      </Button>

      {/* Header card */}
      <Card>
        <CardContent className="flex flex-col gap-6 p-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-5">
            <div className="shrink-0 rounded-full bg-gradient-to-br from-warning/20 to-warning/5 p-[3px] ring-1 ring-warning/10">
              <Avatar className="h-20 w-20 border-2 border-background">
                {record.photo && <AvatarImage src={record.photo} alt={record.fullName} className="object-cover" />}
                <AvatarFallback className={`text-2xl font-bold ${wStyle.bg}`}>
                  {getInitials(record.fullName)}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight">{record.fullName}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <IdCard className="h-4 w-4" /> {record.nationalId}
                </span>
                {record.dateOfBirth && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" /> {formatDate(record.dateOfBirth)}
                  </span>
                )}
                {record.gender && (
                  <span className="flex items-center gap-1">
                    <UserIcon className="h-4 w-4" /> {label(record.gender)}
                  </span>
                )}
              </div>
              <Badge variant="outline" className={`${wStyle.class} px-3 py-1 text-sm`}>
                <WantedIcon className="mr-1.5 h-4 w-4" />
                {label(record.wantedStatus)}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isAuthorized && (
              <>
                <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" onClick={() => setStatusForm({ status: record.wantedStatus, reason: "", caseId: "" })}>
                      <ShieldAlert className="mr-2 h-4 w-4" />
                      Update Status
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Update Wanted Status</DialogTitle>
                      <DialogDescription>Change the wanted status for {record.fullName}.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label>New Status</Label>
                        <Select value={statusForm.status} onValueChange={(v) => setStatusForm((f) => ({ ...f, status: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="clear">Clear</SelectItem>
                            <SelectItem value="wanted">Wanted</SelectItem>
                            <SelectItem value="missing">Missing</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="status-reason">Reason *</Label>
                        <Textarea
                          id="status-reason"
                          placeholder="Provide a reason for the status change..."
                          value={statusForm.reason}
                          onChange={(e) => setStatusForm((f) => ({ ...f, reason: e.target.value }))}
                          rows={3}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="status-caseId">Linked Case ID (optional)</Label>
                        <Input
                          id="status-caseId"
                          placeholder="Enter case ID"
                          value={statusForm.caseId}
                          onChange={(e) => setStatusForm((f) => ({ ...f, caseId: e.target.value }))}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setStatusOpen(false)}>Cancel</Button>
                      <Button onClick={handleUpdateStatus} disabled={updatingStatus || !statusForm.reason.trim()}>
                        {updatingStatus && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Update Status
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Dialog open={editOpen} onOpenChange={setEditOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" onClick={openEditDialog}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Record
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Edit Record</DialogTitle>
                      <DialogDescription>Update details for {record.fullName}.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="edit-fullName">Full Name</Label>
                        <Input
                          id="edit-fullName"
                          value={editForm.fullName}
                          onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="edit-dob">Date of Birth</Label>
                          <Input
                            id="edit-dob"
                            type="date"
                            value={editForm.dateOfBirth}
                            onChange={(e) => setEditForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label>Gender</Label>
                          <Select value={editForm.gender} onValueChange={(v) => setEditForm((f) => ({ ...f, gender: v }))}>
                            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="edit-address">Address</Label>
                        <Input
                          id="edit-address"
                          value={editForm.address}
                          onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                        />
                      </div>

                      <Separator />
                      <p className="text-sm font-medium">Physical Description</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="edit-height">Height</Label>
                          <Input
                            id="edit-height"
                            placeholder="e.g. 178 cm"
                            value={editForm.height}
                            onChange={(e) => setEditForm((f) => ({ ...f, height: e.target.value }))}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="edit-weight">Weight</Label>
                          <Input
                            id="edit-weight"
                            placeholder="e.g. 75 kg"
                            value={editForm.weight}
                            onChange={(e) => setEditForm((f) => ({ ...f, weight: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="edit-marks">Distinguishing Marks</Label>
                        <Textarea
                          id="edit-marks"
                          placeholder="Scars, tattoos, birthmarks..."
                          rows={2}
                          value={editForm.distinguishingMarks}
                          onChange={(e) => setEditForm((f) => ({ ...f, distinguishingMarks: e.target.value }))}
                        />
                      </div>

                      <Separator />
                      <div className="grid gap-2">
                        <Label>Mugshot Photo</Label>
                        <div className="flex items-center gap-3">
                          {(editPhoto || record.photo) && (
                            <img
                              src={editPhoto ? URL.createObjectURL(editPhoto) : record.photo!}
                              alt="Preview"
                              className="h-16 w-16 rounded-md border object-cover"
                            />
                          )}
                          <div className="flex-1">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => setEditPhoto(e.target.files?.[0] ?? null)}
                            />
                            <p className="mt-1 text-xs text-muted-foreground">Upload a new photo to replace the current one</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                      <Button onClick={handleEditSave} disabled={saving || !editForm.fullName.trim()}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mugshot Photo */}
      {record.photo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserIcon className="h-5 w-5 text-primary" />
              Mugshot Photo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center">
              <a href={record.photo} target="_blank" rel="noopener noreferrer" className="group">
                <img
                  src={record.photo}
                  alt={`${record.fullName} mugshot`}
                  className="max-h-80 rounded-lg border object-contain shadow-sm transition-transform group-hover:scale-[1.02]"
                />
                <p className="mt-2 text-center text-xs text-muted-foreground">Click to view full size</p>
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">Criminal History</TabsTrigger>
          <TabsTrigger value="cases">Associated Cases</TabsTrigger>
          <TabsTrigger value="physical">Physical Description</TabsTrigger>
        </TabsList>

        {/* Criminal History */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Scale className="h-5 w-5 text-primary" />
                Criminal History
                <Badge variant="secondary" className="ml-auto tabular-nums">{record.criminalHistory?.length ?? 0}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!record.criminalHistory || record.criminalHistory.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No criminal history entries.</p>
              ) : (
                <div className="relative space-y-0">
                  <div className="absolute left-4 top-0 h-full w-px bg-border" />
                  {record.criminalHistory.map((entry, i) => {
                    const caseObj = typeof entry.caseId === "object" && entry.caseId ? (entry.caseId as Case) : null
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="relative flex gap-4 pb-6 last:pb-0"
                      >
                        <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-background text-xs font-semibold tabular-nums ring-2 ring-warning/20 ring-offset-2 ring-offset-background">
                          {i + 1}
                        </div>
                        <Card className="flex-1">
                          <CardContent className="p-4">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <h4 className="font-medium">{entry.offense}</h4>
                                {entry.disposition && (
                                  <Badge variant="outline" className="mt-1">{entry.disposition}</Badge>
                                )}
                              </div>
                              <div className="flex flex-col items-end gap-1 text-sm text-muted-foreground">
                                {entry.date && <span>{formatDate(entry.date)}</span>}
                                {caseObj && (
                                  <Link
                                    to={`/cases/${caseObj._id}`}
                                    className="flex items-center gap-1 text-primary hover:underline"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    {caseObj.caseNumber}
                                  </Link>
                                )}
                                {typeof entry.caseId === "string" && entry.caseId && (
                                  <Link
                                    to={`/cases/${entry.caseId}`}
                                    className="flex items-center gap-1 text-primary hover:underline"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    View Case
                                  </Link>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Associated Cases */}
        <TabsContent value="cases">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-primary" />
                Associated Cases
                <Badge variant="secondary" className="ml-auto tabular-nums">{record.associatedCases?.length ?? 0}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!record.associatedCases || record.associatedCases.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No associated cases.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case Number</TableHead>
                      <TableHead>Crime Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {record.associatedCases.map((c, i) => {
                      const caseObj = typeof c === "object" ? (c as Case) : null
                      const caseId = typeof c === "string" ? c : (c as Case)._id
                      return (
                        <motion.tr
                          key={caseId}
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04 }}
                          className="border-b"
                        >
                          <TableCell className="font-mono tabular-nums">
                            {caseObj ? caseObj.caseNumber : caseId}
                          </TableCell>
                          <TableCell>{caseObj ? label(caseObj.crimeType) : "—"}</TableCell>
                          <TableCell>
                            {caseObj ? (
                              <Badge variant="outline" className={CASE_STATUS_STYLES[caseObj.status] ?? ""}>
                                {label(caseObj.status)}
                              </Badge>
                            ) : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" asChild>
                              <Link to={`/cases/${caseId}`}>
                                <ExternalLink className="mr-1 h-3.5 w-3.5" /> View
                              </Link>
                            </Button>
                          </TableCell>
                        </motion.tr>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Physical Description */}
        <TabsContent value="physical">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserIcon className="h-5 w-5 text-primary" />
                Physical Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              {physKeys.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No physical description available.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {physKeys.map((key) => {
                    const Icon = PHYSICAL_DESC_ICONS[key] || UserIcon
                    return (
                      <motion.div
                        key={key}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex items-center gap-3 rounded-lg border p-4"
                      >
                        <div className="rounded-md bg-muted p-2">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{label(key)}</p>
                          <p className="font-medium">{String(physDesc[key])}</p>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  )
}
