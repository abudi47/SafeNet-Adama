import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { useTranslation } from "react-i18next"
import {
  Shield, ArrowLeft, Loader2, CheckCircle2, Copy, AlertTriangle,
  Sun, Moon, Upload, MapPin, Navigation, Wand2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/contexts/ThemeContext"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { publicAPI } from "@/lib/api"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import Navbar from "@/components/layout/Navbar"
import LocationMapPicker from "@/components/maps/LocationMapPicker"


const CRIME_TYPES = [
  "assault", "burglary", "theft", "robbery", "vehicle_theft",
  "drug_related", "weapons", "cybercrime", "fraud", "homicide",
  "domestic_violence", "vandalism", "other",
]

interface PublicStation {
  _id: string
  stationCode: string
  name: string
  district: string
  coordinates?: { type?: string; coordinates?: [number, number] }
}

export default function ReportCrimePage() {
  const [isLoading, setIsLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [caseNumber, setCaseNumber] = useState("")
  const [photos, setPhotos] = useState<File[]>([])
  const { toast } = useToast()
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()

  const [stations, setStations] = useState<PublicStation[]>([])
  const [stationsLoading, setStationsLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [suggestedStationId, setSuggestedStationId] = useState<string>("")
  const [coords, setCoords] = useState<{ lng: number; lat: number } | null>(null)

  const [form, setForm] = useState({
    crimeType: "",
    description: "",
    location: "",
    stationId: "",
    reporterName: "",
    reporterPhone: "",
    reporterEmail: "",
    reporterNationalId: "",
    isAnonymous: false,
  })

  const update = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  useEffect(() => {
    let cancelled = false
    publicAPI
      .listStations()
      .then((res) => {
        if (cancelled) return
        const list: PublicStation[] = res.data?.data || []
        setStations(list)
      })
      .catch(() => {
        toast({
          title: "Could not load stations",
          description: "Please refresh and try again.",
          variant: "destructive",
        })
      })
      .finally(() => {
        if (!cancelled) setStationsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [toast])

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support geolocation. Please pick a station manually.",
        variant: "destructive",
      })
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lng = pos.coords.longitude
        const lat = pos.coords.latitude
        setCoords({ lng, lat })
        try {
          const res = await publicAPI.getNearestStation(lng, lat)
          const nearest: PublicStation | undefined = res.data?.data
          if (nearest?._id) {
            setSuggestedStationId(nearest._id)
            setForm((prev) => ({ ...prev, stationId: nearest._id }))
            toast({
              title: "Nearest station found",
              description: `Suggested: ${nearest.name}. You can change it below if needed.`,
              variant: "success",
            })
          }
        } catch {
          toast({
            title: "Could not auto-suggest",
            description: "Please pick a station manually.",
            variant: "destructive",
          })
        } finally {
          setLocating(false)
        }
      },
      () => {
        setLocating(false)
        toast({
          title: "Location denied",
          description: "Allow location access or pick a station manually.",
          variant: "destructive",
        })
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }
  const autoFillForTest = () => {
    const samples = [
      {
        crimeType: "theft",
        description:
          "Around 9pm someone broke into my parked car near the Adama Stadium parking lot and stole a laptop bag and phone from the back seat. The window was smashed and I saw a man in a dark hoodie running away.",
        location: "Adama Stadium parking lot, near gate 2",
      },
      {
        crimeType: "burglary",
        description:
          "Came home from work and found my apartment door forced open. The TV, two phones and some jewelry are missing. Neighbors said they heard noises around 2pm but didn't see anyone.",
        location: "Kebele 04, behind Bekele Molla Hotel, Adama",
      },
      {
        crimeType: "assault",
        description:
          "Two men attacked my brother on his way home from work near the Dembela area. He has bruises on his face and a cut on his arm. They took his phone and ran toward the main road.",
        location: "Dembela area, near the small bridge, Adama",
      },
    ]
    const pick = samples[Math.floor(Math.random() * samples.length)]
    setForm({
      crimeType: pick.crimeType,
      description: pick.description,
      location: pick.location,
      stationId: stations[0]?._id || "",
      reporterName: "Abdurahman Test",
      reporterPhone: "+251911223344",
      reporterEmail: "abduxbaba@gmail.com",
      reporterNationalId: "FYD-0000-0001",
      isAnonymous: false,
    })
    toast({
      title: "Test data filled",
      description: stations[0]
        ? `Form pre-filled. Station: ${stations[0].name}. Click Submit to test.`
        : "Form pre-filled. Stations still loading — pick one before submitting.",
      variant: "success",
    })
  }

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark")
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.crimeType || !form.description) {
      toast({ title: "Required fields", description: "Please select crime type and provide a description.", variant: "destructive" })
      return
    }
    if (form.description.trim().length < 20) {
      toast({ title: "Description too short", description: "Please provide at least 20 characters describing what happened.", variant: "destructive" })
      return
    }
    if (!form.stationId) {
      toast({
        title: "Station required",
        description: "Pick a station so your report reaches the right officers, or use your location to auto-detect.",
        variant: "destructive",
      })
      return
    }
    if (!form.isAnonymous && (!form.reporterName.trim() || !form.reporterPhone.trim())) {
      toast({ title: "Required fields", description: "Please provide your name and phone, or submit anonymously.", variant: "destructive" })
      return
    }
    setIsLoading(true)
    try {
      let response: any
      if (photos.length > 0) {
        const formData = new FormData()
        formData.append('crimeType', form.crimeType)
        formData.append('description', form.description)
        formData.append('stationId', form.stationId)
        if (form.location) formData.append('location[address]', form.location)
        if (coords) {
          formData.append('coordinates[lng]', String(coords.lng))
          formData.append('coordinates[lat]', String(coords.lat))
        }
        if (!form.isAnonymous) {
          if (form.reporterName) formData.append('reporterInfo[name]', form.reporterName)
          if (form.reporterPhone) formData.append('reporterInfo[phone]', form.reporterPhone)
          if (form.reporterEmail) formData.append('reporterInfo[email]', form.reporterEmail)
          if (form.reporterNationalId.trim())
            formData.append('reporterInfo[nationalId]', form.reporterNationalId.trim().toUpperCase())
        }
        photos.forEach(p => formData.append('photos', p))
        response = await publicAPI.submitReport(formData)
      } else {
        const payload: any = {
          crimeType: form.crimeType,
          description: form.description,
          stationId: form.stationId,
          location: form.location ? { address: form.location } : undefined,
        }
        if (coords) payload.coordinates = coords
        if (!form.isAnonymous) {
          payload.reporterInfo = {
            name: form.reporterName || undefined,
            phone: form.reporterPhone || undefined,
            email: form.reporterEmail || undefined,
            nationalId: form.reporterNationalId.trim()
              ? form.reporterNationalId.trim().toUpperCase()
              : undefined,
          }
        }
        response = await publicAPI.submitReport(payload)
      }
      const { data } = response
      setCaseNumber(data.data?.caseNumber || "Submitted")
      setPhotos([])
      setSubmitted(true)
    } catch (err: any) {
      const resData = err.response?.data
      const fieldErrors = resData?.errors?.map((e: any) => e.message).join(". ")
      toast({
        title: "Submission failed",
        description: fieldErrors || resData?.message || "Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const copyCase = () => {
    navigator.clipboard.writeText(caseNumber)
    toast({ title: "Copied!", description: "Case number copied to clipboard.", variant: "success" })
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <Navbar toggleTheme={toggleTheme} t={t} />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 pt-24">
        {!submitted ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <div className="rounded-xl bg-gradient-to-br from-destructive/20 to-destructive/5 p-2.5 ring-1 ring-destructive/10">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                </div>
                <Badge variant="destructive">Public Report</Badge>
              </div>
              <h1 className="text-3xl font-bold tracking-tight mb-2">{t("public.reportTitle")}</h1>
              <p className="text-muted-foreground">
                {t("public.reportSubtitle")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Dev-only: auto-fill button (hidden in production builds) */}
              {import.meta.env.DEV && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-amber-400/60 bg-amber-50/60 dark:bg-amber-500/10 px-4 py-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Wand2 className="h-4 w-4 text-amber-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">Developer mode</p>
                      <p className="text-[11px] text-amber-800/80 dark:text-amber-200/70 truncate">
                        Skip manual typing while testing — fills all fields with sample data.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={autoFillForTest}
                    className="h-8 gap-1.5 border-amber-400/70 text-amber-900 hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-amber-500/20 shrink-0"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Auto-fill test data
                  </Button>
                </div>
              )}

              {/* Crime Type */}
              <div className="space-y-2">
                <Label>{t("public.selectCrimeType")} *</Label>
                <Select value={form.crimeType} onValueChange={(v) => update("crimeType", v)}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder={t("public.selectCrimeType")} />
                  </SelectTrigger>
                  <SelectContent>
                    {CRIME_TYPES.map((ct) => (
                      <SelectItem key={ct} value={ct}>
                        {ct.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label>{t("public.whatHappened")} *</Label>
                <Textarea
                  placeholder={t("public.describeIncident")}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  rows={5}
                  className="resize-none"
                />
                <p className={`text-xs ${form.description.trim().length >= 20 ? "text-muted-foreground" : "text-destructive"}`}>
                  {form.description.trim().length}/20 characters minimum
                </p>
              </div>

              {/* Photos */}
              <div className="space-y-2">
                <Label>{t("common.attachPhotos")}</Label>
                <div className="rounded-lg border-2 border-dashed border-border p-4 text-center hover:border-primary/50 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    id="photo-upload"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).slice(0, 3 - photos.length)
                      setPhotos(prev => [...prev, ...files].slice(0, 3))
                    }}
                  />
                  <label htmlFor="photo-upload" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload photos</p>
                    <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP · Max 3 photos · 5MB each</p>
                  </label>
                </div>
                {photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {photos.map((file, i) => (
                      <div key={i} className="relative group">
                        <img src={URL.createObjectURL(file)} className="h-20 w-20 object-cover rounded-lg border" />
                        <button
                          type="button"
                          onClick={() => setPhotos(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Location — map picker */}
              <LocationMapPicker
                value={coords}
                address={form.location}
                onChange={(picked) => setCoords(picked)}
                onAddressChange={(v) => update("location", v)}
                addressLabel={t("public.incidentLocation")}
                mapHeight={240}
              />

              {/* Station picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    Police Station *
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    onClick={useMyLocation}
                    disabled={locating || stationsLoading}
                  >
                    {locating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Navigation className="h-3.5 w-3.5" />
                    )}
                    Use my location
                  </Button>
                </div>
                <Select
                  value={form.stationId}
                  onValueChange={(v) => update("stationId", v)}
                  disabled={stationsLoading}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder={stationsLoading ? "Loading stations..." : "Select the station for this report"} />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                        {s._id === suggestedStationId ? " (nearest)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Your report goes only to the officers of the station you choose. Admins always see every report.
                </p>
              </div>

              {/* Anonymous toggle */}
              <div className="rounded-xl border border-border/70 bg-card/90 p-5 shadow-sm ring-1 ring-border/50">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAnonymous}
                    onChange={(e) => update("isAnonymous", e.target.checked)}
                    className="w-4 h-4 rounded accent-primary"
                  />
                  <div>
                    <p className="text-sm font-medium">{t("public.anonymous")}</p>
                    <p className="text-xs text-muted-foreground">{t("public.anonymousDesc")}</p>
                  </div>
                </label>
              </div>

              {/* Reporter info (if not anonymous) */}
              {!form.isAnonymous && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-sm ring-1 ring-border/50"
                >
                  <p className="text-sm font-semibold">{t("public.contactInfo")}</p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t("public.yourName")}</Label>
                      <Input
                        placeholder={t("public.yourName")}
                        value={form.reporterName}
                        onChange={(e) => update("reporterName", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("public.yourPhone")}</Label>
                      <Input
                        placeholder="+251 ..."
                        value={form.reporterPhone}
                        onChange={(e) => update("reporterPhone", e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>{t("public.yourEmail")}</Label>
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={form.reporterEmail}
                      onChange={(e) => update("reporterEmail", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Fayda ID (optional)</Label>
                    <Input
                      placeholder="e.g. FYD-0000-0001"
                      value={form.reporterNationalId}
                      onChange={(e) => update("reporterNationalId", e.target.value.toUpperCase())}
                      className="font-mono uppercase"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your National ID (Fayda) helps police verify your identity and link the report to your record.
                    </p>
                  </div>
                </motion.div>
              )}

              <Button type="submit" size="lg" className="w-full h-12 text-base font-semibold" disabled={isLoading}>
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {t("common.submit")}...</>
                ) : (
                  t("common.submit")
                )}
              </Button>
            </form>
          </motion.div>
        ) : (
          /* Success */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-success" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-3">Report Submitted</h1>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Thank you for your report. It has been forwarded to the nearest police station.
              Use the tracking number below to check your case status.
            </p>

            <div className="inline-flex items-center gap-3 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 px-6 py-4 mb-8">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Your Case Number</p>
                <p className="text-2xl font-mono font-bold text-primary">{caseNumber}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={copyCase}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild variant="outline" size="lg">
                <Link to="/">{t("common.backToHome")}</Link>
              </Button>
              <Button asChild size="lg">
                <Link to="/">Track Your Case</Link>
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
