import { useEffect, useState } from "react"
import { BellRing, Loader2 } from "lucide-react"
import { alertsAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import LocationMapPicker, { type MapCoords } from "@/components/maps/LocationMapPicker"
import type { Case } from "@/types"

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

function caseAddress(caseData: Case): string {
  const loc = caseData.location
  if (!loc) return ""
  if (typeof loc === "string") return loc
  return loc.address?.trim() || ""
}

function caseCoordinates(caseData: Case): { lat: number; lng: number } | null {
  const coords = caseData.location?.coordinates?.coordinates
  if (!coords || coords.length < 2) return null
  const [lng, lat] = coords
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null
  return { lng, lat }
}

function defaultTitle(caseData: Case) {
  return `Active crime: ${label(caseData.crimeType)} — ${caseData.caseNumber}`
}

function defaultMessage(caseData: Case) {
  const lines: string[] = []
  if (caseData.description?.trim()) lines.push(caseData.description.trim())
  const addr = caseAddress(caseData)
  if (addr) lines.push(`Location: ${addr}`)
  if (caseData.reporterInfo?.name || caseData.reporterInfo?.phone) {
    lines.push(
      `Reporter: ${[caseData.reporterInfo.name, caseData.reporterInfo.phone].filter(Boolean).join(" · ")}`
    )
  }
  lines.push(`Respond to case ${caseData.caseNumber}.`)
  return lines.join("\n\n")
}

interface Props {
  caseData: Case
  onCreated?: () => void
  trigger?: React.ReactNode
}

export default function BroadcastCrimeAlertDialog({ caseData, onCreated, trigger }: Props) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    type: "crime" as string,
    priority: "high" as string,
    title: "",
    message: "",
    locationAddress: "",
  })
  const [mapCoords, setMapCoords] = useState<MapCoords | null>(null)

  useEffect(() => {
    if (!open) return
    const coords = caseCoordinates(caseData)
    const casePriority =
      caseData.priority === "critical" ? "high" : caseData.priority || "high"
    setMapCoords(coords)
    setForm({
      type: caseData.status === "pending" ? "emergency" : "crime",
      priority: ["low", "medium", "high"].includes(casePriority) ? casePriority : "high",
      title: defaultTitle(caseData),
      message: defaultMessage(caseData),
      locationAddress: caseAddress(caseData),
    })
  }, [open, caseData])

  async function handleSubmit() {
    if (!form.title.trim() || !form.message.trim()) {
      toast({ title: "Title and description are required", variant: "destructive" })
      return
    }
    const stationId =
      typeof user?.stationId === "object"
        ? (user.stationId as { _id: string })._id
        : user?.stationId
    if (!stationId) {
      toast({ title: "Your account has no station assigned", variant: "destructive" })
      return
    }

    setCreating(true)
    try {
      const payload: Record<string, unknown> = {
        type: form.type,
        priority: form.priority,
        title: form.title.trim(),
        message: form.message.trim(),
        caseId: caseData._id,
        locationAddress: form.locationAddress.trim() || undefined,
        recipientIds: [`station:${stationId}`],
      }
      if (mapCoords) {
        payload.location = { lat: mapCoords.lat, lng: mapCoords.lng }
      }
      await alertsAPI.create(payload)
      toast({
        title: "Alert broadcast",
        description: "Field officers at your station have been notified.",
        variant: "success",
      })
      setOpen(false)
      onCreated?.()
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to broadcast alert."
      toast({ title: "Broadcast failed", description: msg, variant: "destructive" })
    } finally {
      setCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="default" size="sm" className="gap-2 bg-destructive hover:bg-destructive/90">
            <BellRing className="h-4 w-4" />
            Alert officers
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Broadcast active crime alert</DialogTitle>
          <DialogDescription>
            Notify all officers at your station about this reported incident ({caseData.caseNumber}).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Alert type</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="crime">Crime</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm((f) => ({ ...f, priority: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="crimeAlertTitle">Title</Label>
            <Input
              id="crimeAlertTitle"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="crimeAlertMessage">Description</Label>
            <Textarea
              id="crimeAlertMessage"
              rows={5}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
            />
          </div>
          <LocationMapPicker
            value={mapCoords}
            address={form.locationAddress}
            onChange={(coords) => setMapCoords(coords)}
            onAddressChange={(locationAddress) =>
              setForm((f) => ({ ...f, locationAddress }))
            }
            mapHeight={200}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={creating} className="gap-2">
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Broadcast to station officers
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
