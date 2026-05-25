import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { motion } from "framer-motion"
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  FileText,
  HeartHandshake,
  IdCard,
  Loader2,
  MapPin,
  Phone,
  Ruler,
  Scale,
  ShieldAlert,
  User,
  Weight,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { publicAPI } from "@/lib/api"
import { cn, formatDate, getInitials } from "@/lib/utils"
import { resolveMediaUrl } from "@/lib/mediaUrl"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Navbar from "@/components/layout/Navbar"
import { useTheme } from "@/contexts/ThemeContext"

export interface PublicPersonDetail {
  _id: string
  fullName: string
  photo?: string
  dateOfBirth?: string
  gender?: string
  address?: string
  physicalDescription?: {
    height?: string
    weight?: string
    distinguishingMarks?: string
  }
  wantedStatus: "wanted" | "missing"
  nationalId?: string
  fnNumber?: string
  charges?: string[]
  wantedFor?: string[]
  criminalHistory?: Array<{
    crimeType?: string
    date?: string
    disposition?: string
    sentence?: string
  }>
  summary?: string
  caseNumber?: string
  relatedCase?: {
    caseNumber?: string
    crimeType?: string
    description?: string
    status?: string
  }
  lastSeenLocation?: string
  createdAt?: string
}

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

interface Props {
  kind: "wanted" | "missing"
}

const HELPLINE = "911"

export default function PublicPersonDetailPage({ kind }: Props) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { resolvedTheme, setTheme } = useTheme()
  const [person, setPerson] = useState<PublicPersonDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const isWanted = kind === "wanted"
  const listPath = isWanted ? "/wanted" : "/missing"
  const listLabel = isWanted ? "Wanted persons" : "Missing persons"

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setError(null)
    const fetcher = isWanted ? publicAPI.getWantedById : publicAPI.getMissingById
    fetcher(id)
      .then((res) => {
        if (!cancelled) setPerson(res.data?.data ?? null)
      })
      .catch(() => {
        if (!cancelled) setError("Could not load this profile.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, isWanted])

  const photoUrl = resolveMediaUrl(person?.photo)
  const charges = person?.charges?.length ? person.charges : person?.wantedFor ?? []

  return (
    <div className="min-h-screen bg-background">
      <Navbar toggleTheme={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} t={t} />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pt-24">
        <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate(listPath)}>
          <ArrowLeft className="h-4 w-4" />
          Back to {listLabel}
        </Button>

        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading profile...</p>
          </div>
        )}

        {error && !loading && (
          <Card className="border-destructive/30">
            <CardContent className="py-12 text-center">
              <p className="text-destructive font-semibold">{error}</p>
              <Button className="mt-4" onClick={() => navigate(listPath)}>
                Return to list
              </Button>
            </CardContent>
          </Card>
        )}

        {person && !loading && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* Hero */}
            <Card
              className={cn(
                "overflow-hidden border-2",
                isWanted ? "border-destructive/40" : "border-warning/40"
              )}
            >
              <div
                className={cn(
                  "p-6 sm:p-8 flex flex-col sm:flex-row gap-6",
                  isWanted
                    ? "bg-gradient-to-br from-destructive/10 to-background"
                    : "bg-gradient-to-br from-warning/10 to-background"
                )}
              >
                <div className="shrink-0 mx-auto sm:mx-0">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={person.fullName}
                      className="h-40 w-40 rounded-2xl object-cover border-4 border-background shadow-lg"
                    />
                  ) : (
                    <div
                      className={cn(
                        "h-40 w-40 rounded-2xl flex items-center justify-center text-4xl font-bold border-4 border-background shadow-lg",
                        isWanted ? "bg-destructive/20 text-destructive" : "bg-warning/20 text-warning"
                      )}
                    >
                      {getInitials(person.fullName)}
                    </div>
                  )}
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <Badge
                    variant="outline"
                    className={cn(
                      "mb-3",
                      isWanted
                        ? "border-destructive/50 text-destructive"
                        : "border-warning/50 text-warning"
                    )}
                  >
                    {isWanted ? (
                      <>
                        <ShieldAlert className="h-3 w-3 mr-1" />
                        WANTED PERSON
                      </>
                    ) : (
                      <>
                        <HeartHandshake className="h-3 w-3 mr-1" />
                        MISSING PERSON
                      </>
                    )}
                  </Badge>
                  <h1 className="text-3xl font-bold tracking-tight">{person.fullName}</h1>
                  {person.nationalId && (
                    <p className="mt-2 font-mono text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-2">
                      <IdCard className="h-4 w-4" />
                      Fayda ID: {person.nationalId}
                    </p>
                  )}
                  {person.caseNumber && (
                    <p className="mt-1 text-sm text-muted-foreground">Case: {person.caseNumber}</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
                    {person.dateOfBirth && (
                      <Badge variant="secondary" className="gap-1">
                        <Calendar className="h-3 w-3" />
                        DOB {formatDate(person.dateOfBirth)}
                      </Badge>
                    )}
                    {person.gender && (
                      <Badge variant="secondary" className="capitalize gap-1">
                        <User className="h-3 w-3" />
                        {person.gender}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Summary */}
            {person.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {isWanted ? "Why this person is wanted" : "About this missing person"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                    {person.summary}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Charges */}
            {charges.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Scale className="h-5 w-5" />
                    {isWanted ? "Charges / offenses" : "Circumstances"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {charges.map((c) => (
                    <Badge key={c} variant="outline" className="capitalize">
                      {label(c)}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Physical description */}
            {person.physicalDescription && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Physical description</CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4 text-sm">
                  {person.physicalDescription.height && (
                    <div className="flex items-center gap-2">
                      <Ruler className="h-4 w-4 text-muted-foreground" />
                      <span>Height: {person.physicalDescription.height}</span>
                    </div>
                  )}
                  {person.physicalDescription.weight && (
                    <div className="flex items-center gap-2">
                      <Weight className="h-4 w-4 text-muted-foreground" />
                      <span>Weight: {person.physicalDescription.weight}</span>
                    </div>
                  )}
                  {person.physicalDescription.distinguishingMarks && (
                    <div className="sm:col-span-2 flex gap-2">
                      <AlertTriangle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <span>{person.physicalDescription.distinguishingMarks}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Location */}
            {(person.address || person.lastSeenLocation) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Last known location
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{person.address || person.lastSeenLocation}</p>
                </CardContent>
              </Card>
            )}

            {/* Related case */}
            {person.relatedCase?.description && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Related case details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {person.relatedCase.caseNumber && (
                    <p className="text-xs font-mono text-muted-foreground">
                      {person.relatedCase.caseNumber}
                      {person.relatedCase.crimeType && ` · ${label(person.relatedCase.crimeType)}`}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                    {person.relatedCase.description}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* History */}
            {person.criminalHistory && person.criminalHistory.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Record history</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {person.criminalHistory.map((entry, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-border p-3 text-sm flex flex-wrap justify-between gap-2"
                    >
                      <span className="font-medium capitalize">{label(entry.crimeType ?? "offense")}</span>
                      <span className="text-muted-foreground text-xs">
                        {entry.date ? formatDate(entry.date) : ""}
                        {entry.disposition ? ` · ${label(entry.disposition)}` : ""}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Safety + CTA */}
            <Card
              className={cn(
                "border-2",
                isWanted ? "border-destructive/30 bg-destructive/5" : "border-warning/30 bg-warning/5"
              )}
            >
              <CardContent className="py-6 space-y-4">
                <p className="text-sm font-medium">
                  {isWanted
                    ? "If you see this person, do not confront them. Contact police immediately."
                    : "If you have any information about this person, please contact police."}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button asChild size="lg" className={isWanted ? "bg-destructive hover:bg-destructive/90" : ""}>
                    <a href={`tel:${HELPLINE}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      Call {HELPLINE}
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link to="/report">Submit a tip / report</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}
