import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import {
  Users,
  Plus,
  Search,
  Pencil,
  UserX,
  ChevronLeft,
  ChevronRight,
  Shield,
  Loader2,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { usersAPI, stationsAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { cn, getInitials, formatDate, getRoleColor } from "@/lib/utils"
import type { User, Station, PaginatedResponse } from "@/types"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
} from "@/components/ui/dialog"

const ROLES = ["officer", "investigator", "admin", "commander", "cso"] as const
const STATUSES = ["active", "suspended", "inactive"] as const

const STATUS_VARIANT: Record<string, "success" | "destructive" | "warning" | "secondary"> = {
  active: "success",
  suspended: "destructive",
  inactive: "destructive",
  on_leave: "warning",
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
}

const row = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
}

const EMPTY_FORM = {
  badgeNumber: "",
  fullName: "",
  email: "",
  password: "",
  role: "officer" as User["role"],
  stationId: "",
  phone: "",
  rank: "",
}

export default function UsersPage() {
  const { t } = useTranslation()
  const { user: currentUser } = useAuth()
  const { toast } = useToast()

  const [users, setUsers] = useState<User[]>([])
  const [stations, setStations] = useState<Station[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })

  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [stationFilter, setStationFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")

  const [registerOpen, setRegisterOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, any> = { page, limit: 10 }
      if (search) params.search = search
      if (roleFilter !== "all") params.role = roleFilter
      if (stationFilter !== "all") params.stationId = stationFilter
      if (statusFilter !== "all") params.status = statusFilter

      const { data } = await usersAPI.list(params)
      const res = data as PaginatedResponse<User>
      setUsers(res.data)
      setPagination(res.pagination)
    } catch {
      toast({ title: "Failed to load users", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [page, search, roleFilter, stationFilter, statusFilter, toast])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    stationsAPI.list().then(({ data }) => setStations(data.data ?? data)).catch(() => {})
  }, [])

  const handleRegister = async () => {
    setSubmitting(true)
    try {
      await usersAPI.register(formData)
      toast({ title: "Officer registered successfully", variant: "success" })
      setRegisterOpen(false)
      setFormData(EMPTY_FORM)
      fetchUsers()
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.response?.data?.message ?? "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async () => {
    if (!selectedUser) return
    setSubmitting(true)
    try {
      const { password, ...rest } = formData
      await usersAPI.update(selectedUser._id, rest)
      toast({ title: "User updated successfully", variant: "success" })
      setEditOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.response?.data?.message ?? "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeactivate = async () => {
    if (!selectedUser) return
    setSubmitting(true)
    try {
      await usersAPI.deactivate(selectedUser._id)
      toast({ title: "User deactivated", variant: "success" })
      setDeactivateOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err: any) {
      toast({
        title: "Deactivation failed",
        description: err.response?.data?.message ?? "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (u: User) => {
    setSelectedUser(u)
    setFormData({
      badgeNumber: u.badgeNumber,
      fullName: u.fullName,
      email: u.email,
      password: "",
      role: u.role,
      stationId: typeof u.stationId === "string" ? u.stationId : u.stationId?._id ?? "",
      phone: u.phone ?? "",
      rank: u.rank ?? "",
    })
    setEditOpen(true)
  }

  const openDeactivate = (u: User) => {
    setSelectedUser(u)
    setDeactivateOpen(true)
  }

  const getStationName = (sid: User["stationId"]) => {
    if (typeof sid === "object" && sid?.name) return sid.name
    const found = stations.find((s) => s._id === sid)
    return found?.name ?? "—"
  }

  const isAdmin = currentUser?.role === "admin"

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
          <h1 className="text-2xl font-bold tracking-tight">{t("users.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("users.subtitle")}
          </p>
        </div>
        {(currentUser?.role === "admin" || currentUser?.role === "commander") && (
          <Button
            onClick={() => {
              setFormData(EMPTY_FORM)
              setRegisterOpen(true)
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            {t("users.registerUser")}
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("common.filters")}</span>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label className="mb-1.5 text-xs text-muted-foreground">Search</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Name, badge number, email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="pl-9"
            />
          </div>
        </div>
        <div className="w-full sm:w-40">
          <Label className="mb-1.5 text-xs text-muted-foreground">Role</Label>
          <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v); setPage(1) }}>
            <SelectTrigger>
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r} className="capitalize">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-44">
          <Label className="mb-1.5 text-xs text-muted-foreground">Station</Label>
          <Select value={stationFilter} onValueChange={(v) => { setStationFilter(v); setPage(1) }}>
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
        </div>
        <div className="w-full sm:w-36">
          <Label className="mb-1.5 text-xs text-muted-foreground">Status</Label>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="space-y-4 p-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Users className="mb-3 h-12 w-12 opacity-30" />
            <p className="text-lg font-medium">{t("users.noUsers")}</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Badge #</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden lg:table-cell">Station</TableHead>
                  <TableHead className="hidden xl:table-cell">Rank</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <motion.tbody variants={container} initial="hidden" animate="show">
                {users.map((u) => (
                  <motion.tr
                    key={u._id}
                    variants={row}
                    className="border-b border-border transition-colors hover:bg-muted/50"
                  >
                    <TableCell className="font-mono text-sm">{u.badgeNumber}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {getInitials(u.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{u.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {u.email}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("capitalize", getRoleColor(u.role))}
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {getStationName(u.stationId)}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground xl:table-cell">
                      {u.rank || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[u.status] ?? "secondary"} className="capitalize">
                        {u.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEdit(u)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {u.status === "active" && u._id !== currentUser?._id && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => openDeactivate(u)}
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </motion.tbody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <p className="text-sm text-muted-foreground">
              Page {page} of {pagination.pages} &middot; {pagination.total} users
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
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Register Dialog */}
      <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Register New Officer
            </DialogTitle>
            <DialogDescription>
              Create a new account for a police department member.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="reg-badge">Badge Number *</Label>
                <Input
                  id="reg-badge"
                  placeholder="e.g. OFF-1234"
                  value={formData.badgeNumber}
                  onChange={(e) => setFormData((f) => ({ ...f, badgeNumber: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reg-rank">Rank</Label>
                <Input
                  id="reg-rank"
                  placeholder="e.g. Sergeant"
                  value={formData.rank}
                  onChange={(e) => setFormData((f) => ({ ...f, rank: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-name">Full Name *</Label>
              <Input
                id="reg-name"
                placeholder="Full name"
                value={formData.fullName}
                onChange={(e) => setFormData((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="reg-email">Email *</Label>
                <Input
                  id="reg-email"
                  type="email"
                  placeholder="officer@police.gov"
                  value={formData.email}
                  onChange={(e) => setFormData((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reg-phone">Phone</Label>
                <Input
                  id="reg-phone"
                  placeholder="+251..."
                  value={formData.phone}
                  onChange={(e) => setFormData((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-password">Password *</Label>
              <Input
                id="reg-password"
                type="password"
                placeholder="Minimum 8 characters"
                value={formData.password}
                onChange={(e) => setFormData((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Role *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(v) => setFormData((f) => ({ ...f, role: v as User["role"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className="capitalize">
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Station *</Label>
                <Select
                  value={formData.stationId}
                  onValueChange={(v) => setFormData((f) => ({ ...f, stationId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select station" />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRegisterOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRegister} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update information for {selectedUser?.fullName}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-badge">Badge Number</Label>
                <Input
                  id="edit-badge"
                  value={formData.badgeNumber}
                  onChange={(e) => setFormData((f) => ({ ...f, badgeNumber: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-rank">Rank</Label>
                <Input
                  id="edit-rank"
                  value={formData.rank}
                  onChange={(e) => setFormData((f) => ({ ...f, rank: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input
                id="edit-name"
                value={formData.fullName}
                onChange={(e) => setFormData((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(v) => setFormData((f) => ({ ...f, role: v as User["role"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className="capitalize">
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Station</Label>
                <Select
                  value={formData.stationId}
                  onValueChange={(v) => setFormData((f) => ({ ...f, stationId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select station" />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate Confirmation Dialog */}
      <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Deactivate User</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate{" "}
              <span className="font-semibold text-foreground">{selectedUser?.fullName}</span>?
              They will no longer be able to access the system.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeactivateOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeactivate} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
