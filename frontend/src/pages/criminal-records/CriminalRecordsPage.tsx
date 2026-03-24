import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {

  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  FileX2,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  ScanSearch,
  UserCheck,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Upload,
} from "lucide-react"
import { criminalRecordsAPI, faydaAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { formatDate, getInitials } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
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
import type { CriminalRecord } from "@/types"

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

const WANTED_STYLES: Record<string, { class: string; icon: typeof ShieldCheck }> = {
  clear: { class: "bg-success/15 text-success border-success/30", icon: ShieldCheck },
  wanted: { class: "bg-destructive/15 text-destructive border-destructive/30", icon: ShieldAlert },
  missing: { class: "bg-warning/15 text-warning border-warning/30", icon: ShieldQuestion },
}

function WantedBadge({ status, size = "sm" }: { status: string; size?: "sm" | "lg" }) {
  const style = WANTED_STYLES[status] ?? WANTED_STYLES.clear
  const Icon = style.icon
  return (
    <Badge variant="outline" className={`${style.class} ${size === "lg" ? "px-3 py-1 text-sm" : ""}`}>
      <Icon className={`mr-1 ${size === "lg" ? "h-4 w-4" : "h-3 w-3"}`} />
      {label(status)}
    </Badge>
  )
}

interface LookupResult {
  found: boolean
  record?: CriminalRecord
  faydaChecked?: boolean
  faydaData?: any
}

export default function CriminalRecordsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation()

  const [records, setRecords] = useState<CriminalRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [search, setSearch] = useState("")
  const [wantedFilter, setWantedFilter] = useState("")

  const [lookupId, setLookupId] = useState("")
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null)
  const [faydaLoading, setFaydaLoading] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createForm, setCreateForm] = useState({
    nationalId: "",
    fullName: "",
    dateOfBirth: "",
    gender: "",
    wantedStatus: "clear",
    offense: "",
  })
  const [mugshot, setMugshot] = useState<File | null>(null)

  const fetchRecords = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = { page, limit: PAGE_SIZE, sort: "-createdAt" }
      if (search.trim()) params.search = search.trim()
      if (wantedFilter && wantedFilter !== "all") params.wantedStatus = wantedFilter
      const { data } = await criminalRecordsAPI.list(params)
      setRecords(data.data ?? [])
      if (data.pagination) {
        setTotalPages(data.pagination.pages)
        setTotal(data.pagination.total)
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to load criminal records" })
      setRecords([])
    } finally {
      setLoading(false)
    }
  }, [page, search, wantedFilter])

  useEffect(() => { fetchRecords() }, [fetchRecords])
  useEffect(() => { setPage(1) }, [search, wantedFilter])

  async function handleLookup() {
    if (!lookupId.trim()) return
    setLookupLoading(true)
    setLookupResult(null)
    try {
      const { data } = await criminalRecordsAPI.lookup(lookupId.trim())
      setLookupResult({ found: true, record: data.data })
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setLookupResult({ found: false })
      } else {
        toast({ title: "Lookup failed", description: "Could not perform lookup. Try again.", variant: "destructive" })
      }
    } finally {
      setLookupLoading(false)
    }
  }

  async function handleFaydaCheck() {
    if (!lookupId.trim()) return
    setFaydaLoading(true)
    try {
      const { data } = await faydaAPI.verify(lookupId.trim())
      setLookupResult((prev) => prev ? { ...prev, faydaChecked: true, faydaData: data.data } : prev)
      toast({ title: "Fayda verification complete", variant: "success" })
    } catch {
      toast({ title: "Fayda verification failed", description: "Could not verify identity with Fayda.", variant: "destructive" })
    } finally {
      setFaydaLoading(false)
    }
  }

  async function handleCreate() {
    if (!createForm.nationalId.trim() || !createForm.fullName.trim()) {
      toast({ title: "Missing fields", description: "National ID and Full Name are required.", variant: "destructive" })
      return
    }
    setCreating(true)
    try {
      if (mugshot) {
        const formData = new FormData()
        formData.append('nationalId', createForm.nationalId.trim())
        formData.append('fullName', createForm.fullName.trim())
        formData.append('wantedStatus', createForm.wantedStatus)
        if (createForm.dateOfBirth) formData.append('dateOfBirth', createForm.dateOfBirth)
        if (createForm.gender) formData.append('gender', createForm.gender)
        if (createForm.offense.trim()) {
          formData.append('criminalHistory', JSON.stringify([{ offense: createForm.offense.trim(), date: new Date().toISOString() }]))
        }
        formData.append('photo', mugshot)
        await criminalRecordsAPI.create(formData)
      } else {
        const payload: any = {
          nationalId: createForm.nationalId.trim(),
          fullName: createForm.fullName.trim(),
          wantedStatus: createForm.wantedStatus,
        }
        if (createForm.dateOfBirth) payload.dateOfBirth = createForm.dateOfBirth
        if (createForm.gender) payload.gender = createForm.gender
        if (createForm.offense.trim()) {
          payload.criminalHistory = [{ offense: createForm.offense.trim(), date: new Date().toISOString() }]
        }
        await criminalRecordsAPI.create(payload)
      }
      toast({ title: "Record created", variant: "success" })
      setCreateOpen(false)
      setMugshot(null)
      setCreateForm({ nationalId: "", fullName: "", dateOfBirth: "", gender: "", wantedStatus: "clear", offense: "" })
      fetchRecords()
    } catch (err: any) {
      toast({ title: "Failed to create record", description: err?.response?.data?.message || "An error occurred.", variant: "destructive" })
    } finally {
      setCreating(false)
    }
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
          <h1 className="text-2xl font-bold tracking-tight">{t("criminalRecords.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("criminalRecords.subtitle")}
          </p>
        </div>
        <div className="flex gap-2">
          {["admin", "commander", "investigator"].includes(user?.role || "") && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("criminalRecords.addRecord")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Criminal Record</DialogTitle>
                <DialogDescription>
                  Add a new individual to the criminal records database.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="cr-nationalId">National ID *</Label>
                  <Input
                    id="cr-nationalId"
                    placeholder="Enter national ID"
                    value={createForm.nationalId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, nationalId: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cr-fullName">Full Name *</Label>
                  <Input
                    id="cr-fullName"
                    placeholder="Enter full name"
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Mugshot Photo</Label>
                  <div className="rounded-lg border-2 border-dashed border-border p-4 text-center hover:border-primary/50 transition-colors">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      id="mugshot-upload"
                      onChange={(e) => setMugshot(e.target.files?.[0] || null)}
                    />
                    {mugshot ? (
                      <div className="flex items-center justify-center gap-3">
                        <img src={URL.createObjectURL(mugshot)} className="h-20 w-20 object-cover rounded-lg border" />
                        <Button type="button" variant="ghost" size="sm" onClick={() => setMugshot(null)}>
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <label htmlFor="mugshot-upload" className="cursor-pointer">
                        <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-1" />
                        <p className="text-sm text-muted-foreground">Click to upload mugshot</p>
                        <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP · 5MB max</p>
                      </label>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="cr-dob">Date of Birth</Label>
                    <Input
                      id="cr-dob"
                      type="date"
                      value={createForm.dateOfBirth}
                      onChange={(e) => setCreateForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Gender</Label>
                    <Select
                      value={createForm.gender}
                      onValueChange={(v) => setCreateForm((f) => ({ ...f, gender: v }))}
                    >
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Wanted Status</Label>
                  <Select
                    value={createForm.wantedStatus}
                    onValueChange={(v) => setCreateForm((f) => ({ ...f, wantedStatus: v }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="clear">Clear</SelectItem>
                      <SelectItem value="wanted">Wanted</SelectItem>
                      <SelectItem value="missing">Missing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cr-offense">Initial Offense</Label>
                  <Textarea
                    id="cr-offense"
                    placeholder="Describe the offense (optional)"
                    value={createForm.offense}
                    onChange={(e) => setCreateForm((f) => ({ ...f, offense: e.target.value }))}
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button onClick={handleCreate} disabled={creating}>
                  {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Record
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          )}
        </div>
      </div>

      {/* National ID Lookup */}
      <Card className="border-warning/20 bg-gradient-to-br from-warning/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ScanSearch className="h-5 w-5 text-primary" />
            National ID Lookup
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Enter National ID to search criminal records..."
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLookup()}
                className="h-11 pl-9 text-base"
              />
            </div>
            <Button
              onClick={handleLookup}
              disabled={lookupLoading || !lookupId.trim()}
              className="h-11 px-6"
            >
              {lookupLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Search
            </Button>
          </div>

          <AnimatePresence mode="wait">
            {lookupResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                {lookupResult.found && lookupResult.record ? (
                  <Card>
                    <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-14 w-14">
                          <AvatarFallback className="bg-primary/15 text-lg font-semibold text-primary">
                            {getInitials(lookupResult.record.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="text-lg font-semibold">{lookupResult.record.fullName}</h3>
                          <p className="text-sm text-muted-foreground">
                            National ID: {lookupResult.record.nationalId}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <WantedBadge status={lookupResult.record.wantedStatus} />
                            <span className="text-xs text-muted-foreground">
                              {lookupResult.record.criminalHistory?.length ?? 0} offense(s)
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" asChild>
                        <Link to={`/criminal-records/${lookupResult.record._id}`}>
                          View Full Record
                          <ExternalLink className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                      <div className="rounded-full bg-muted p-3">
                        <AlertTriangle className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="font-semibold">No Criminal Record Found</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          No record exists for National ID <strong>{lookupId}</strong> in the criminal database.
                        </p>
                      </div>

                      {!lookupResult.faydaChecked ? (
                        <Button variant="outline" onClick={handleFaydaCheck} disabled={faydaLoading} className="mt-2">
                          {faydaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserCheck className="mr-2 h-4 w-4" />}
                          Verify with Fayda
                        </Button>
                      ) : lookupResult.faydaData ? (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="w-full max-w-md"
                        >
                          <Separator className="my-3" />
                          <div className="flex items-center gap-2 text-sm font-medium text-success">
                            <UserCheck className="h-4 w-4" />
                            Fayda Identity Verified
                          </div>
                          <div className="mt-2 rounded-lg bg-muted/50 p-3 text-sm">
                            {lookupResult.faydaData.fullName && (
                              <p><span className="text-muted-foreground">Name:</span> {lookupResult.faydaData.fullName}</p>
                            )}
                            {lookupResult.faydaData.dateOfBirth && (
                              <p><span className="text-muted-foreground">DOB:</span> {formatDate(lookupResult.faydaData.dateOfBirth)}</p>
                            )}
                            {lookupResult.faydaData.gender && (
                              <p><span className="text-muted-foreground">Gender:</span> {label(lookupResult.faydaData.gender)}</p>
                            )}
                            {lookupResult.faydaData.status && (
                              <p><span className="text-muted-foreground">Status:</span> {lookupResult.faydaData.status}</p>
                            )}
                          </div>
                        </motion.div>
                      ) : (
                        <p className="text-sm text-muted-foreground">Fayda identity not found for this National ID.</p>
                      )}
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Filters</span>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or national ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={wantedFilter} onValueChange={setWantedFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="clear">Clear</SelectItem>
                <SelectItem value="wanted">Wanted</SelectItem>
                <SelectItem value="missing">Missing</SelectItem>
              </SelectContent>
            </Select>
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
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <FileX2 className="mb-4 h-12 w-12 text-muted-foreground/50" />
              <h3 className="text-lg font-semibold">{t("criminalRecords.noRecords")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Try adjusting your filters or add a new record.
              </p>
              <Button className="mt-4" variant="outline" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                {t("criminalRecords.addRecord")}
              </Button>
            </div>
          ) : (
            <motion.div variants={container} initial="hidden" animate="show">
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>National ID</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Wanted Status</TableHead>
                    <TableHead className="text-center">History</TableHead>
                    <TableHead className="text-center">Cases</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <motion.tr
                      key={r._id}
                      variants={item}
                      className="border-b transition-colors hover:bg-muted/50"
                    >
                      <TableCell className="font-mono text-sm">
                        <Link
                          to={`/criminal-records/${r._id}`}
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          {r.nationalId}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {getInitials(r.fullName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{r.fullName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <WantedBadge status={r.wantedStatus} />
                      </TableCell>
                      <TableCell className="text-center">
                        {r.criminalHistory?.length ?? 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {r.associatedCases?.length ?? 0}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDate(r.createdAt)}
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
      {!loading && records.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium">{(page - 1) * PAGE_SIZE + 1}</span>
            {" – "}
            <span className="font-medium">{Math.min(page * PAGE_SIZE, total)}</span>{" "}
            of <span className="font-medium">{total}</span> records
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  )
}
