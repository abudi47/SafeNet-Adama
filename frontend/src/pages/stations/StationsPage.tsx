import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { motion, AnimatePresence } from "framer-motion"
import {
  Building2,
  Plus,
  LayoutGrid,
  List,
  Phone,
  MapPin,
  Users,
  Pencil,
  Trash2,
  Loader2,
  BarChart3,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { stationsAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import type { Station } from "@/types"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
} from "@/components/ui/dialog"

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
}

const cardItem = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 260, damping: 20 } },
}

const EMPTY_FORM = {
  stationCode: "",
  name: "",
  district: "",
  lat: "",
  lng: "",
  contactPhone: "",
}

type StationStats = {
  officerCount: number
  casesByStatus: { _id: string; count: number }[]
}

export default function StationsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { toast } = useToast()

  const [stations, setStations] = useState<Station[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<"grid" | "table">("grid")

  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [statsOpen, setStatsOpen] = useState(false)
  const [editingStation, setEditingStation] = useState<Station | null>(null)
  const [selectedStation, setSelectedStation] = useState<Station | null>(null)
  const [stationStats, setStationStats] = useState<StationStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const isAdmin = user?.role === "admin"

  const fetchStations = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await stationsAPI.list()
      setStations(data.data ?? data)
    } catch {
      toast({ title: "Failed to load stations", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchStations()
  }, [fetchStations])

  const openCreate = () => {
    setEditingStation(null)
    setFormData(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (s: Station) => {
    setEditingStation(s)
    const coords = s.coordinates?.coordinates
    setFormData({
      stationCode: s.stationCode,
      name: s.name,
      district: s.district,
      lat: coords?.[1]?.toString() ?? "",
      lng: coords?.[0]?.toString() ?? "",
      contactPhone: s.contactPhone ?? "",
    })
    setFormOpen(true)
  }

  const openDelete = (s: Station) => {
    setSelectedStation(s)
    setDeleteOpen(true)
  }

  const openStats = async (s: Station) => {
    setSelectedStation(s)
    setStatsOpen(true)
    setStatsLoading(true)
    try {
      const { data } = await stationsAPI.getStats(s._id)
      setStationStats(data.data ?? data)
    } catch {
      toast({ title: "Failed to load station stats", variant: "destructive" })
    } finally {
      setStatsLoading(false)
    }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const payload: Record<string, any> = {
        stationCode: formData.stationCode,
        name: formData.name,
        district: formData.district,
        contactPhone: formData.contactPhone || undefined,
      }
      if (formData.lat && formData.lng) {
        payload.coordinates = {
          type: "Point",
          coordinates: [parseFloat(formData.lng), parseFloat(formData.lat)],
        }
      }
      if (editingStation) {
        await stationsAPI.update(editingStation._id, payload)
        toast({ title: "Station updated", variant: "success" })
      } else {
        await stationsAPI.create(payload)
        toast({ title: "Station created", variant: "success" })
      }
      setFormOpen(false)
      fetchStations()
    } catch (err: any) {
      toast({
        title: editingStation ? "Update failed" : "Creation failed",
        description: err.response?.data?.message ?? "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedStation) return
    setSubmitting(true)
    try {
      await stationsAPI.remove(selectedStation._id)
      toast({ title: "Station deleted", variant: "success" })
      setDeleteOpen(false)
      setSelectedStation(null)
      fetchStations()
    } catch (err: any) {
      toast({
        title: "Delete failed",
        description: err.response?.data?.message ?? "Cannot delete station with active officers",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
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
          <h1 className="text-2xl font-bold tracking-tight">{t("stations.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {stations.length} station{stations.length !== 1 ? "s" : ""} registered
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border p-0.5">
            <Button
              variant={view === "grid" ? "default" : "ghost"}
              size="sm"
              className="h-8 px-3"
              onClick={() => setView("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "table" ? "default" : "ghost"}
              size="sm"
              className="h-8 px-3"
              onClick={() => setView("table")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
          {isAdmin && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              {t("stations.addStation")}
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className={cn(
          view === "grid"
            ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            : "space-y-2"
        )}>
          {Array.from({ length: 6 }).map((_, i) =>
            view === "grid" ? (
              <Card key={i}>
                <CardHeader className="pb-3">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            ) : (
              <Skeleton key={i} className="h-12 w-full" />
            )
          )}
        </div>
      ) : stations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Building2 className="mb-3 h-12 w-12 opacity-30" />
          <p className="text-lg font-medium">{t("stations.noStations")}</p>
          {isAdmin && (
            <Button variant="outline" className="mt-4" onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add First Station
            </Button>
          )}
        </div>
      ) : view === "grid" ? (
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          variants={container}
          initial="hidden"
          animate="show"
        >
          <AnimatePresence>
            {stations.map((s) => (
              <motion.div key={s._id} variants={cardItem} layout>
                <Card className="group relative overflow-hidden transition-shadow hover:shadow-md">
                  <div
                    className={cn(
                      "absolute left-0 top-0 h-full w-1",
                      s.isActive ? "bg-success" : "bg-muted"
                    )}
                  />
                  <CardHeader className="pb-3 pl-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{s.name}</CardTitle>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {s.stationCode}
                        </p>
                      </div>
                      <Badge variant={s.isActive ? "success" : "destructive"}>
                        {s.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 pl-5">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{s.district}</span>
                    </div>
                    {s.contactPhone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{s.contactPhone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      <span>{s.officerCount ?? 0} officers</span>
                    </div>

                    <div className="flex items-center gap-1 border-t border-border pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => openStats(s)}
                      >
                        <BarChart3 className="mr-1 h-3.5 w-3.5" />
                        Stats
                      </Button>
                      {isAdmin && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => openEdit(s)}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-destructive hover:text-destructive"
                            onClick={() => openDelete(s)}
                          >
                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-border bg-card"
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead className="hidden md:table-cell">Phone</TableHead>
                  <TableHead>Officers</TableHead>
                  <TableHead>Status</TableHead>
                  {isAdmin && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {stations.map((s) => (
                  <TableRow key={s._id}>
                    <TableCell className="font-mono text-sm">{s.stationCode}</TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-muted-foreground">{s.district}</TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {s.contactPhone || "—"}
                    </TableCell>
                    <TableCell>{s.officerCount ?? 0}</TableCell>
                    <TableCell>
                      <Badge variant={s.isActive ? "success" : "destructive"}>
                        {s.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openStats(s)}
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(s)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => openDelete(s)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </motion.div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingStation ? "Edit Station" : "Add New Station"}
            </DialogTitle>
            <DialogDescription>
              {editingStation
                ? `Update details for ${editingStation.name}`
                : "Register a new police station in the system."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="st-code">Station Code *</Label>
                <Input
                  id="st-code"
                  placeholder="e.g. STN-001"
                  value={formData.stationCode}
                  onChange={(e) => setFormData((f) => ({ ...f, stationCode: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="st-district">District *</Label>
                <Input
                  id="st-district"
                  placeholder="e.g. Bole"
                  value={formData.district}
                  onChange={(e) => setFormData((f) => ({ ...f, district: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="st-name">Station Name *</Label>
              <Input
                id="st-name"
                placeholder="Full station name"
                value={formData.name}
                onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="st-phone">Contact Phone</Label>
              <Input
                id="st-phone"
                placeholder="+251..."
                value={formData.contactPhone}
                onChange={(e) => setFormData((f) => ({ ...f, contactPhone: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="st-lat">Latitude</Label>
                <Input
                  id="st-lat"
                  type="number"
                  step="any"
                  placeholder="e.g. 9.0222"
                  value={formData.lat}
                  onChange={(e) => setFormData((f) => ({ ...f, lat: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="st-lng">Longitude</Label>
                <Input
                  id="st-lng"
                  type="number"
                  step="any"
                  placeholder="e.g. 38.7468"
                  value={formData.lng}
                  onChange={(e) => setFormData((f) => ({ ...f, lng: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingStation ? "Save Changes" : "Create Station"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Station</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">{selectedStation?.name}</span>?
              This action cannot be undone. Stations with active officers cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Station
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Station Stats Dialog */}
      <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              {selectedStation?.name} — Stats
            </DialogTitle>
            <DialogDescription>
              Station performance overview
            </DialogDescription>
          </DialogHeader>
          {statsLoading ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-3/4" />
            </div>
          ) : stationStats ? (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                <span className="text-sm font-medium">Active Officers</span>
                <span className="text-lg font-bold">{stationStats.officerCount}</span>
              </div>
              {stationStats.casesByStatus?.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-medium text-muted-foreground">Cases by Status</p>
                  <div className="space-y-2">
                    {stationStats.casesByStatus.map((cs) => (
                      <div
                        key={cs._id}
                        className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-2"
                      >
                        <span className="text-sm capitalize">
                          {cs._id.replace(/_/g, " ")}
                        </span>
                        <Badge variant="outline">{cs.count}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No stats available
            </p>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
