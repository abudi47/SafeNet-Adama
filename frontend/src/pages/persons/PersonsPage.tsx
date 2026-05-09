import { useState, useEffect, useCallback, type Dispatch, type SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { motion, AnimatePresence } from "framer-motion"
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  FileX2,
  Phone,
  Loader2,
  Edit,
  IdCard,
  MessageSquare,
  AlertTriangle,
  Upload,
  Trash2,
} from "lucide-react"
import { personsAPI, casesAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { formatDate, getInitials } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { Person, Case } from "@/types"

const PAGE_SIZE = 15

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
}

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
}

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

const TYPE_STYLES: Record<string, string> = {
  victim: "bg-destructive/15 text-destructive border-destructive/30",
  witness: "bg-info/15 text-info border-info/30",
  complainant: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  relative: "bg-muted text-muted-foreground border-border",
}

const PERSON_TYPES = ["victim", "witness", "complainant", "relative"] as const

type CasePickRow = { _id: string; caseNumber: string; crimeType: string; status: string }

const emptyForm = {
  fullName: "",
  nationalId: "",
  type: "victim" as string,
  phone: "",
  address: "",
  statement: "",
  linkedCaseIds: [] as string[],
}

/** `_id` present when editing; omitted for create-new flow */
type PersonFormState = typeof emptyForm & { _id?: string }

/** Must be declared outside `PersonsPage` — an inner component gets a new identity every render and remounts all inputs (focus loss after each key). */
function PersonFormFields({
  form,
  setForm,
  photo,
  onPhotoChange,
  cases,
  casesLoading,
  photoInputId = "person-photo-upload",
}: {
  form: PersonFormState
  setForm: Dispatch<SetStateAction<PersonFormState>>
  photo?: File | null
  onPhotoChange?: (file: File | null) => void
  cases: CasePickRow[]
  casesLoading: boolean
  photoInputId?: string
}) {
  const [caseToAdd, setCaseToAdd] = useState<string | undefined>(undefined)
  const availableCases = cases.filter((c) => !form.linkedCaseIds.includes(c._id))

  return (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label>Full Name *</Label>
        <Input
          placeholder="Enter full name"
          value={form.fullName}
          onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
        />
      </div>
      {onPhotoChange && (
        <div className="grid gap-2">
          <Label>Photo</Label>
          <div className="rounded-lg border-2 border-dashed border-border p-4 text-center hover:border-primary/50 transition-colors">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              id={photoInputId}
              onChange={(e) => onPhotoChange(e.target.files?.[0] || null)}
            />
            {photo ? (
              <div className="flex items-center justify-center gap-3">
                <img src={URL.createObjectURL(photo)} className="h-20 w-20 object-cover rounded-lg border" />
                <Button type="button" variant="ghost" size="sm" onClick={() => onPhotoChange(null)}>
                  Remove
                </Button>
              </div>
            ) : (
              <label htmlFor={photoInputId} className="cursor-pointer">
                <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-1" />
                <p className="text-sm text-muted-foreground">Click to upload photo</p>
                <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP · 5MB max</p>
              </label>
            )}
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label>National ID</Label>
          <Input
            placeholder="Optional"
            value={form.nationalId}
            onChange={(e) => setForm((f) => ({ ...f, nationalId: e.target.value }))}
          />
        </div>
        <div className="grid gap-2">
          <Label>Type *</Label>
          <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent className="z-[100]">
              {PERSON_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{label(t)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label>Phone</Label>
          <Input
            placeholder="Phone number"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
        </div>
        <div className="grid gap-2">
          <Label>Address</Label>
          <Input
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Statement</Label>
        <Textarea
          placeholder="Person's statement or notes..."
          value={form.statement}
          onChange={(e) => setForm((f) => ({ ...f, statement: e.target.value }))}
          rows={3}
        />
      </div>
      <div className="grid gap-2">
        <Label>Link to case(s)</Label>
        <p className="text-xs text-muted-foreground">
          Choose one or more cases this person is tied to (FIR). The list shows cases you are allowed to see.
        </p>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
          <div className="grid min-w-0 flex-1 gap-1.5">
            <Select
              value={caseToAdd}
              onValueChange={setCaseToAdd}
              disabled={casesLoading || availableCases.length === 0}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    casesLoading
                      ? "Loading cases…"
                      : availableCases.length === 0
                        ? "No more cases to link"
                        : "Select a case…"
                  }
                />
              </SelectTrigger>
              <SelectContent className="z-[100] max-h-64" position="popper">
                {availableCases.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    <span className="font-mono text-xs">{c.caseNumber}</span>
                    <span className="mx-1.5 text-muted-foreground">·</span>
                    <span className="capitalize">{c.crimeType.replace(/_/g, " ")}</span>
                    <span className="ml-1 text-xs text-muted-foreground">({c.status})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="w-full shrink-0 sm:w-auto"
            disabled={!caseToAdd || casesLoading}
            onClick={() => {
              if (!caseToAdd || form.linkedCaseIds.includes(caseToAdd)) return
              setForm((f) => ({
                ...f,
                linkedCaseIds: [...f.linkedCaseIds, caseToAdd],
              }))
              setCaseToAdd(undefined)
            }}
          >
            Add link
          </Button>
        </div>
        {form.linkedCaseIds.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {form.linkedCaseIds.map((id) => {
              const row = cases.find((c) => c._id === id)
              return (
                <Badge key={id} variant="secondary" className="gap-1 pr-1 font-normal">
                  <span className="font-mono text-xs">{row?.caseNumber ?? id.slice(-8)}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${row?.caseNumber ?? "case"} link`}
                    className="rounded-sm p-0.5 hover:bg-muted hover:text-destructive"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        linkedCaseIds: f.linkedCaseIds.filter((x) => x !== id),
                      }))
                    }
                  >
                    ×
                  </button>
                </Badge>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default function PersonsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation()

  const [persons, setPersons] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  const [lookupId, setLookupId] = useState("")
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupResult, setLookupResult] = useState<{ found: boolean; persons?: Person[] } | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ ...emptyForm })
  const [saving, setSaving] = useState(false)
  const [personPhoto, setPersonPhoto] = useState<File | null>(null)
  const [caseRows, setCaseRows] = useState<CasePickRow[]>([])
  const [casesLoading, setCasesLoading] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState<PersonFormState>({ ...emptyForm, _id: "" })

  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null)
  const [deleting, setDeleting] = useState(false)
  const canDelete = ["admin", "commander"].includes(user?.role || "")

  const typeFilter = activeTab === "all" ? "" : activeTab

  const fetchPersons = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = { page, limit: PAGE_SIZE, sort: "-createdAt" }
      if (search.trim()) params.search = search.trim()
      if (typeFilter) params.type = typeFilter
      const { data } = await personsAPI.list(params)
      setPersons(data.data ?? [])
      if (data.pagination) {
        setTotalPages(data.pagination.pages)
        setTotal(data.pagination.total)
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to load persons" })
      setPersons([])
    } finally {
      setLoading(false)
    }
  }, [page, search, typeFilter])

  useEffect(() => { fetchPersons() }, [fetchPersons])
  useEffect(() => { setPage(1) }, [search, activeTab])

  useEffect(() => {
    if (!addOpen && !editOpen) return
    let cancelled = false
    setCasesLoading(true)
    casesAPI
      .list({ limit: 150, sort: "-createdAt" })
      .then((res) => {
        if (cancelled) return
        const rows = Array.isArray(res.data?.data) ? res.data.data : []
        setCaseRows(
          rows.map((c: Case) => ({
            _id: c._id,
            caseNumber: c.caseNumber,
            crimeType: c.crimeType,
            status: c.status,
          })),
        )
      })
      .catch(() => {
        if (!cancelled) setCaseRows([])
      })
      .finally(() => {
        if (!cancelled) setCasesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [addOpen, editOpen])

  async function handleLookup() {
    if (!lookupId.trim()) return
    setLookupLoading(true)
    setLookupResult(null)
    try {
      const { data } = await personsAPI.lookup(lookupId.trim())
      const found = Array.isArray(data.data) ? data.data : data.data ? [data.data] : []
      setLookupResult({ found: found.length > 0, persons: found })
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setLookupResult({ found: false })
      } else {
        toast({ title: "Lookup failed", variant: "destructive" })
      }
    } finally {
      setLookupLoading(false)
    }
  }

  async function handleAdd() {
    if (!addForm.fullName.trim()) {
      toast({ title: "Full name is required", variant: "destructive" })
      return
    }
    setSaving(true)
    try {
      if (personPhoto) {
        const formData = new FormData()
        formData.append('fullName', addForm.fullName.trim())
        formData.append('type', addForm.type)
        if (addForm.nationalId.trim()) formData.append('nationalId', addForm.nationalId.trim())
        if (addForm.phone.trim()) formData.append('phone', addForm.phone.trim())
        if (addForm.address.trim()) formData.append('address', addForm.address.trim())
        if (addForm.statement.trim()) formData.append('statement', addForm.statement.trim())
        if (addForm.linkedCaseIds.length > 0) {
          formData.append("caseIds", addForm.linkedCaseIds.join(","))
        }
        formData.append('photo', personPhoto)
        await personsAPI.create(formData)
      } else {
        const payload: any = {
          fullName: addForm.fullName.trim(),
          type: addForm.type,
        }
        if (addForm.nationalId.trim()) payload.nationalId = addForm.nationalId.trim()
        if (addForm.phone.trim()) payload.phone = addForm.phone.trim()
        if (addForm.address.trim()) payload.address = addForm.address.trim()
        if (addForm.statement.trim()) payload.statement = addForm.statement.trim()
        if (addForm.linkedCaseIds.length > 0) payload.caseIds = [...addForm.linkedCaseIds]
        await personsAPI.create(payload)
      }
      toast({ title: "Person added", variant: "success" })
      setAddOpen(false)
      setPersonPhoto(null)
      setAddForm({ ...emptyForm })
      fetchPersons()
    } catch (err: any) {
      toast({ title: "Failed to add person", description: err?.response?.data?.message || "An error occurred.", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit() {
    if (!editForm._id || !editForm.fullName.trim()) return
    setSaving(true)
    try {
      const payload: any = {
        fullName: editForm.fullName.trim(),
        type: editForm.type,
      }
      if (editForm.nationalId.trim()) payload.nationalId = editForm.nationalId.trim()
      if (editForm.phone.trim()) payload.phone = editForm.phone.trim()
      if (editForm.address.trim()) payload.address = editForm.address.trim()
      if (editForm.statement.trim()) payload.statement = editForm.statement.trim()
      payload.caseIds = [...editForm.linkedCaseIds]
      await personsAPI.update(editForm._id, payload)
      toast({ title: "Person updated", variant: "success" })
      setEditOpen(false)
      fetchPersons()
    } catch (err: any) {
      toast({ title: "Failed to update", description: err?.response?.data?.message || "An error occurred.", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await personsAPI.remove(deleteTarget._id)
      toast({ title: "Person deleted", variant: "success" })
      setDeleteTarget(null)
      fetchPersons()
    } catch (err: any) {
      toast({
        title: "Failed to delete",
        description: err?.response?.data?.message || "An error occurred.",
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
    }
  }

  function openEdit(p: Person) {
    const linkedCaseIds = (p.caseIds ?? []).map((c) =>
      typeof c === "string" ? c : (c as Case)._id,
    )
    setEditForm({
      _id: p._id,
      fullName: p.fullName,
      nationalId: p.nationalId ?? "",
      type: p.type,
      phone: p.phone ?? "",
      address: p.address ?? "",
      statement: p.statement ?? "",
      linkedCaseIds,
    })
    setEditOpen(true)
  }

  function getCaseCount(p: Person) {
    return p.caseIds?.length ?? 0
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
          <h1 className="text-2xl font-bold tracking-tight">{t("persons.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("persons.subtitle")}
          </p>
        </div>
        {["admin", "investigator", "cso", "officer"].includes(user?.role || "") && (
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("persons.addPerson")}
            </Button>
          </DialogTrigger>
          <DialogContent
            className="sm:max-w-lg"
            onPointerDownOutside={(e) => {
              const t = e.target as HTMLElement | null
              if (t?.closest?.("[role=\"listbox\"]")) e.preventDefault()
            }}
          >
            <DialogHeader>
              <DialogTitle>Add Person</DialogTitle>
              <DialogDescription>Register a new person in the system.</DialogDescription>
            </DialogHeader>
            <PersonFormFields
              form={addForm}
              setForm={setAddForm}
              photo={personPhoto}
              onPhotoChange={setPersonPhoto}
              cases={caseRows}
              casesLoading={casesLoading}
              photoInputId="person-photo-add"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button onClick={handleAdd} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Person
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        )}
      </div>

      {/* National ID Lookup */}
      <Card className="border-success/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <IdCard className="h-4 w-4 text-primary" />
            National ID Lookup
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search persons by National ID..."
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLookup()}
                className="pl-9"
              />
            </div>
            <Button onClick={handleLookup} disabled={lookupLoading || !lookupId.trim()} variant="outline">
              {lookupLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Lookup
            </Button>
          </div>

          <AnimatePresence mode="wait">
            {lookupResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                {lookupResult.found && lookupResult.persons && lookupResult.persons.length > 0 ? (
                  <div className="space-y-2">
                    {lookupResult.persons.map((p) => (
                      <Card key={p._id}>
                        <CardContent className="flex items-center justify-between p-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback className="text-xs">{getInitials(p.fullName)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{p.fullName}</p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Badge variant="outline" className={TYPE_STYLES[p.type] ?? ""}>{label(p.type)}</Badge>
                                <span>{getCaseCount(p)} case(s)</span>
                              </div>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                    <AlertTriangle className="h-4 w-4" />
                    No persons found for National ID <strong>{lookupId}</strong>.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Tabs + Search */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="victim">Victims</TabsTrigger>
            <TabsTrigger value="witness">Witnesses</TabsTrigger>
            <TabsTrigger value="complainant">Complainants</TabsTrigger>
          </TabsList>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Shared content for all tabs (server-filtered) */}
        {["all", "victim", "witness", "complainant"].map((tab) => (
          <TabsContent key={tab} value={tab}>
            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="space-y-1 p-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : persons.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <FileX2 className="mb-4 h-12 w-12 text-muted-foreground/50" />
                    <h3 className="text-lg font-semibold">{t("persons.noPersons")}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Try adjusting your search or add a new person.
                    </p>
                    <Button className="mt-4" variant="outline" onClick={() => setAddOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" /> {t("persons.addPerson")}
                    </Button>
                  </div>
                ) : (
                  <motion.div variants={container} initial="hidden" animate="show">
                    <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Full Name</TableHead>
                          <TableHead>National ID</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead className="text-center">Cases</TableHead>
                          <TableHead>Statement</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {persons.map((p) => (
                          <motion.tr
                            key={p._id}
                            variants={item}
                            className="border-b transition-colors hover:bg-muted/50"
                          >
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback className="text-xs">
                                    {getInitials(p.fullName)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-medium">{p.fullName}</span>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-sm text-muted-foreground">
                              {p.nationalId || "—"}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={TYPE_STYLES[p.type] ?? ""}>
                                {label(p.type)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {p.phone ? (
                                <span className="flex items-center gap-1">
                                  <Phone className="h-3.5 w-3.5" />
                                  {p.phone}
                                </span>
                              ) : "—"}
                            </TableCell>
                            <TableCell className="text-center">{getCaseCount(p)}</TableCell>
                            <TableCell className="max-w-[200px]">
                              {p.statement ? (
                                <span className="flex items-center gap-1 truncate text-sm text-muted-foreground" title={p.statement}>
                                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                                  {p.statement.length > 60 ? p.statement.slice(0, 60) + "..." : p.statement}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                {canDelete && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteTarget(p)}
                                    title="Delete person"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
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
          </TabsContent>
        ))}
      </Tabs>

      {/* Pagination */}
      {!loading && persons.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium">{(page - 1) * PAGE_SIZE + 1}</span>
            {" – "}
            <span className="font-medium">{Math.min(page * PAGE_SIZE, total)}</span>{" "}
            of <span className="font-medium">{total}</span> persons
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="mr-1 h-4 w-4" /> Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this person record?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? (
                <>
                  This will hide <strong>{deleteTarget.fullName}</strong> from listings and lookups.
                  The record is retained for audit history and can be restored by an administrator.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleDelete() }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Person Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent
          className="sm:max-w-lg"
          onPointerDownOutside={(e) => {
            const t = e.target as HTMLElement | null
            if (t?.closest?.("[role=\"listbox\"]")) e.preventDefault()
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit Person</DialogTitle>
            <DialogDescription>Update this person's information.</DialogDescription>
          </DialogHeader>
          <PersonFormFields
            form={editForm}
            setForm={setEditForm}
            cases={caseRows}
            casesLoading={casesLoading}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
