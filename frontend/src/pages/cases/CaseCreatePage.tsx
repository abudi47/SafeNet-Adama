import { useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate, Link } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowLeft, FilePlus, Loader2, Navigation, Paperclip } from "lucide-react"
import { casesAPI, stationsAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Station } from "@/types"

const CRIME_TYPES = [
  "assault",
  "burglary",
  "theft",
  "robbery",
  "vehicle_theft",
  "drug_related",
  "weapons",
  "cybercrime",
  "fraud",
  "homicide",
  "domestic_violence",
  "vandalism",
  "other",
] as const

const PRIORITIES = ["low", "medium", "high", "critical"] as const

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function CaseCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [stations, setStations] = useState<Station[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [coords, setCoords] = useState<{ lng: number; lat: number } | null>(null)
  const [locating, setLocating] = useState(false)

  const canChooseStation =
    user?.role === "admin" || user?.role === "commander" || user?.role === "cso"

  const [form, setForm] = useState({
    crimeType: "",
    priority: "medium",
    description: "",
    reporterName: "",
    reporterPhone: "",
    reporterNationalId: "",
    locationAddress: "",
    stationId: "",
  })

  useEffect(() => {
    if (canChooseStation) {
      stationsAPI.list().then(({ data }) => {
        setStations(data.data ?? [])
      }).catch(() => {})
    }
  }, [canChooseStation])

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      toast({
        title: "Location not supported",
        description: "Your browser does not support geolocation. Coordinates will use the assigned station.",
        variant: "destructive",
      })
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lng: pos.coords.longitude, lat: pos.coords.latitude })
        setLocating(false)
        toast({ title: "Location captured", description: "Incident coordinates will be saved with this case." })
      },
      () => {
        setLocating(false)
        toast({
          title: "Location unavailable",
          description: "Could not get GPS. The server will use station coordinates if no pin is provided.",
          variant: "destructive",
        })
      },
      { enableHighAccuracy: true, timeout: 15000 }
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.crimeType) {
      toast({ title: "Validation", description: "Please select a crime type.", variant: "destructive" })
      return
    }

    setSubmitting(true)
    try {
      const payload: Record<string, any> = {
        crimeType: form.crimeType,
        priority: form.priority,
        description: form.description || undefined,
        location: form.locationAddress ? { address: form.locationAddress } : undefined,
      }
      if (coords) {
        payload.coordinates = coords
        payload.location = {
          ...(form.locationAddress ? { address: form.locationAddress } : {}),
          coordinates: {
            type: "Point",
            coordinates: [coords.lng, coords.lat],
          },
        }
      }

      if (form.reporterName || form.reporterPhone || form.reporterNationalId) {
        payload.reporterInfo = {
          name: form.reporterName || undefined,
          phone: form.reporterPhone || undefined,
          nationalId: form.reporterNationalId || undefined,
        }
      }

      if (canChooseStation && form.stationId) {
        payload.stationId = form.stationId
      }

      const { data } = await casesAPI.create(payload)
      const newId = data.data?._id || data.data?.id
      toast({ title: "Case created", description: `Case ${data.data?.caseNumber ?? ""} has been registered.`, variant: "success" })
      navigate(`/cases/${newId}`)
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to create case."
      toast({ title: "Error", description: msg, variant: "destructive" })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-3xl space-y-6"
    >
      {/* Back */}
      <Button asChild variant="ghost" size="sm">
        <Link to="/cases">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Cases
        </Link>
      </Button>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-success/10 p-2">
          <FilePlus className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("cases.createCase")}</h1>
          <p className="text-sm text-muted-foreground">
            Register a new case by filling out the details below.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Case Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Case Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="crimeType">
                  Crime Type <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.crimeType}
                  onValueChange={(v) => updateField("crimeType", v)}
                >
                  <SelectTrigger id="crimeType">
                    <SelectValue placeholder="Select crime type" />
                  </SelectTrigger>
                  <SelectContent>
                    {CRIME_TYPES.map((ct) => (
                      <SelectItem key={ct} value={ct}>
                        {label(ct)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => updateField("priority", v)}
                >
                  <SelectTrigger id="priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {label(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe the incident in detail..."
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                rows={5}
              />
            </div>
          </CardContent>
        </Card>

        {/* Reporter Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reporter Information</CardTitle>
            <p className="text-xs text-muted-foreground">Optional — details of the person reporting</p>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="reporterName">Name</Label>
                <Input
                  id="reporterName"
                  placeholder="Full name"
                  value={form.reporterName}
                  onChange={(e) => updateField("reporterName", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reporterPhone">Phone</Label>
                <Input
                  id="reporterPhone"
                  placeholder="+251..."
                  value={form.reporterPhone}
                  onChange={(e) => updateField("reporterPhone", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reporterNationalId">National ID</Label>
                <Input
                  id="reporterNationalId"
                  placeholder="Optional"
                  value={form.reporterNationalId}
                  onChange={(e) => updateField("reporterNationalId", e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Location</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="locationAddress">Address</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={useMyLocation}
                  disabled={locating}
                >
                  {locating ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Navigation className="mr-2 h-3.5 w-3.5" />
                  )}
                  Use my location
                </Button>
              </div>
              <Input
                id="locationAddress"
                placeholder="Street address or location description"
                value={form.locationAddress}
                onChange={(e) => updateField("locationAddress", e.target.value)}
              />
              {coords && (
                <p className="text-xs text-muted-foreground">
                  GPS: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Station */}
        {canChooseStation && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assign to Station</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="stationId">Station</Label>
                <Select
                  value={form.stationId}
                  onValueChange={(v) => updateField("stationId", v)}
                >
                  <SelectTrigger id="stationId">
                    <SelectValue placeholder="Select a station" />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name} ({s.stationCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Evidence note */}
        <Card className="border-dashed border-info/30 bg-info/5">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="rounded-lg bg-info/10 p-1.5 mt-0.5">
              <Paperclip className="h-4 w-4 text-info" />
            </div>
            <div className="text-sm">
              <p className="font-medium text-foreground">{t("cases.attachEvidence")}</p>
              <p className="text-muted-foreground mt-0.5">
                {t("cases.attachEvidenceDesc")}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <Separator />
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" asChild>
            <Link to="/cases">Cancel</Link>
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Creating..." : t("cases.createCase")}
          </Button>
        </div>
      </form>
    </motion.div>
  )
}
