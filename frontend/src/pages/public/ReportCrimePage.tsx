import { useState } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { useTranslation } from "react-i18next"
import {
  Shield, ArrowLeft, Loader2, CheckCircle2, Copy, AlertTriangle,
  Sun, Moon, Upload,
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

const CRIME_TYPES = [
  "assault", "burglary", "theft", "robbery", "vehicle_theft",
  "drug_related", "weapons", "cybercrime", "fraud", "homicide",
  "domestic_violence", "vandalism", "other",
]

export default function ReportCrimePage() {
  const [isLoading, setIsLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [caseNumber, setCaseNumber] = useState("")
  const [photos, setPhotos] = useState<File[]>([])
  const { toast } = useToast()
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()

  const [form, setForm] = useState({
    crimeType: "",
    description: "",
    location: "",
    reporterName: "",
    reporterPhone: "",
    reporterEmail: "",
    isAnonymous: false,
  })

  const update = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }))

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
        if (form.location) formData.append('location[address]', form.location)
        if (!form.isAnonymous) {
          if (form.reporterName) formData.append('reporterInfo[name]', form.reporterName)
          if (form.reporterPhone) formData.append('reporterInfo[phone]', form.reporterPhone)
          if (form.reporterEmail) formData.append('reporterInfo[email]', form.reporterEmail)
        }
        photos.forEach(p => formData.append('photos', p))
        response = await publicAPI.submitReport(formData)
      } else {
        const payload: any = {
          crimeType: form.crimeType,
          description: form.description,
          location: form.location ? { address: form.location } : undefined,
        }
        if (!form.isAnonymous) {
          payload.reporterInfo = {
            name: form.reporterName || undefined,
            phone: form.reporterPhone || undefined,
            email: form.reporterEmail || undefined,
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
      <div className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="SafeNet" className="w-6 h-6 rounded object-cover" />
            <span className="font-bold text-sm">SafeNet</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" className="h-8 w-8 relative" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
            <Link to="/" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> {t("common.backToHome")}
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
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

              {/* Location */}
              <div className="space-y-2">
                <Label>{t("public.incidentLocation")}</Label>
                <Input
                  placeholder="Where did it happen? (street, area, landmark)"
                  value={form.location}
                  onChange={(e) => update("location", e.target.value)}
                  className="h-11"
                />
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
