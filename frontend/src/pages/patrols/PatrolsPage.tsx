import { useState, useEffect, useCallback, useMemo, useRef, Fragment } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import {
  Radio,
  Play,
  Square,
  MapPin,
  Clock,
  Car,
  Route,
  Loader2,
  Users,
  Crosshair,
} from "lucide-react"
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { useAuth } from "@/contexts/AuthContext"
import { patrolsAPI, stationsAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { cn, formatDateTime } from "@/lib/utils"
import type { PatrolLog, User, Station } from "@/types"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
} from "@/components/ui/dialog"

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
}

const cardItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 280, damping: 22 } },
}

function getOfficerName(officerId: PatrolLog["officerId"]): string {
  if (typeof officerId === "object" && officerId !== null) return (officerId as User).fullName
  return "Unknown Officer"
}

function getOfficerInitials(officerId: PatrolLog["officerId"]): string {
  const name = getOfficerName(officerId)
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function getStationName(stationId: PatrolLog["stationId"]): string {
  if (typeof stationId === "object" && stationId !== null) return (stationId as Station).name
  return "—"
}

function getDuration(start: string, end?: string): string {
  const s = new Date(start).getTime()
  const e = end ? new Date(end).getTime() : Date.now()
  const mins = Math.floor((e - s) / 60000)
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  return `${hrs}h ${rem}m`
}

const ADAMA_CENTER: [number, number] = [8.54, 39.27]

const GEO_OPTS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 25_000,
}

function readCoordsFromNavigator(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("UNSUPPORTED"))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      GEO_OPTS,
    )
  })
}

const patrolIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

const ROUTE_COLORS = ["#2563eb", "#16a34a", "#dc2626", "#9333ea", "#ea580c", "#0891b2"]
const PATROL_ANIMATION_STEP_MS = 1400
const PATROL_MOCK_ROUTE_POINTS = 12

type PatrolTrack = {
  patrol: PatrolLog
  positions: [number, number][]
  color: string
  isLive: boolean
  isMockRoute: boolean
  animationOffset: number
}

function hashString(value: string) {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }
  return hash
}

function buildMockRoute(anchor: [number, number], seed: number): [number, number][] {
  const seedAngle = (seed % 360) * (Math.PI / 180)
  const latRadius = 0.0011 + (seed % 5) * 0.00012
  const lngRadius = 0.00135 + ((seed >> 3) % 5) * 0.00012

  const route = Array.from({ length: PATROL_MOCK_ROUTE_POINTS }, (_, index) => {
    const angle = (index / PATROL_MOCK_ROUTE_POINTS) * Math.PI * 2
    const wobble = Math.sin(angle * 3 + seedAngle) * 0.00018
    const lat = anchor[0] + Math.sin(angle + seedAngle / 8) * latRadius + Math.sin(angle * 2 + seedAngle) * 0.00012
    const lng = anchor[1] + Math.cos(angle + seedAngle / 10) * lngRadius + wobble
    return [lat, lng] as [number, number]
  })

  return [...route, route[0]]
}

function getPatrolAnchor(patrol: PatrolLog): [number, number] {
  const fallbackPoint = patrol.route?.[0]
  if (fallbackPoint) return [fallbackPoint.lat, fallbackPoint.lng]
  return ADAMA_CENTER
}

function FitBounds({ bounds }: { bounds: L.LatLngBoundsExpression | null }) {
  const map = useMap()
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 })
  }, [bounds, map])
  return null
}

function PatrolMap({ patrols }: { patrols: PatrolLog[] }) {
  const [animationTick, setAnimationTick] = useState(0)

  const tracks = useMemo<PatrolTrack[]>(() => {
    return patrols
      .filter((patrol) => patrol.status === "active" || (patrol.route?.length ?? 0) > 0)
      .map((patrol, idx) => {
        const realPositions = (patrol.route ?? [])
          .map((point) => [Number(point.lat), Number(point.lng)] as [number, number])
          .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng))

        const isLive = patrol.status === "active"
        const isMockRoute = isLive && realPositions.length < 2
        const seed = hashString(String(patrol._id))
        const positions = isMockRoute ? buildMockRoute(getPatrolAnchor(patrol), seed) : realPositions

        return {
          patrol,
          positions: positions.length > 0 ? positions : [getPatrolAnchor(patrol)],
          color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
          isLive,
          isMockRoute,
          animationOffset: seed % Math.max(positions.length, 1),
        }
      })
  }, [patrols])

  useEffect(() => {
    if (!tracks.some((track) => track.isLive)) return

    const intervalId = window.setInterval(() => {
      setAnimationTick((tick) => tick + 1)
    }, PATROL_ANIMATION_STEP_MS)

    return () => window.clearInterval(intervalId)
  }, [tracks])

  const bounds = useMemo(() => {
    const all = tracks.flatMap((track) => track.positions)
    if (all.length === 0) return null
    return L.latLngBounds(all)
  }, [tracks])

  return (
    <div className="relative min-h-[400px] lg:min-h-[500px]">
      <MapContainer
        center={ADAMA_CENTER}
        zoom={13}
        className="h-[400px] lg:h-[500px] w-full z-0"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {bounds && <FitBounds bounds={bounds} />}

        {tracks.map(({ patrol, positions, color, isLive, isMockRoute, animationOffset }) => {
          const currentIndex = isLive
            ? (animationTick + animationOffset) % positions.length
            : positions.length - 1
          const trail = isLive ? positions.slice(0, currentIndex + 1) : positions
          const currentPosition = trail[trail.length - 1] ?? positions[positions.length - 1]

          return (
            <Fragment key={patrol._id}>
              {positions.length > 1 && (
                <Polyline
                  positions={positions}
                  pathOptions={{
                    color,
                    weight: isLive ? 2 : 3,
                    opacity: isLive ? 0.3 : 0.8,
                    dashArray: isLive ? "8 8" : undefined,
                  }}
                />
              )}
              {isLive && trail.length > 1 && (
                <Polyline
                  positions={trail}
                  pathOptions={{
                    color,
                    weight: 4,
                    opacity: 0.95,
                  }}
                />
              )}
              <CircleMarker
                center={currentPosition}
                radius={isLive ? 8 : 6}
                interactive={false}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: isLive ? 0.9 : 0.75,
                  weight: 2,
                }}
              />
              <Marker position={currentPosition} icon={patrolIcon}>
                <Popup>
                  <div className="text-sm space-y-1">
                    <p className="font-semibold">{getOfficerName(patrol.officerId)}</p>
                    <p className="text-xs text-gray-500">{getStationName(patrol.stationId)}</p>
                    <p className="text-xs">
                      Status: <span className="font-medium capitalize">{patrol.status}</span>
                    </p>
                    <p className="text-xs">Duration: {getDuration(patrol.startTime, patrol.endTime)}</p>
                    <p className="text-xs">{positions.length} GPS point{positions.length !== 1 ? "s" : ""}</p>
                    {isMockRoute && <p className="text-[11px] font-medium text-amber-600">Visual demo loop</p>}
                  </div>
                </Popup>
              </Marker>
            </Fragment>
          )
        })}

        {tracks.length === 0 && (
          <Marker position={ADAMA_CENTER} icon={patrolIcon}>
            <Popup>Adama Central — No patrol routes to display</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}

export default function PatrolsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { toast } = useToast()

  const [allPatrols, setAllPatrols] = useState<PatrolLog[]>([])
  const [activePatrols, setActivePatrols] = useState<PatrolLog[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState("active")

  const [startOpen, setStartOpen] = useState(false)
  const [startForm, setStartForm] = useState({ vehicleId: "", lat: "", lng: "" })
  const [pickedLocation, setPickedLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [manualCoords, setManualCoords] = useState(false)
  const [fetchingFix, setFetchingFix] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [endingId, setEndingId] = useState<string | null>(null)

  const isOfficer = user?.role === "officer"
  const isAdminOnly = user?.role === "admin"
  const [stations, setStations] = useState<Station[]>([])
  const [stationFilter, setStationFilter] = useState<string>("")

  useEffect(() => {
    if (!isAdminOnly) return
    let cancelled = false
    stationsAPI
      .list()
      .then((res) => {
        if (!cancelled) setStations(res.data?.data ?? [])
      })
      .catch(() => {
        if (!cancelled) setStations([])
      })
    return () => {
      cancelled = true
    }
  }, [isAdminOnly])

  const watchIdRef = useRef<number | null>(null)
  const lastSentRef = useRef<number>(0)
  const trackedPatrolIdRef = useRef<string | null>(null)
  const [tracking, setTracking] = useState<{ patrolId: string | null; error: string | null }>({
    patrolId: null,
    error: null,
  })

  const fetchPatrols = useCallback(async () => {
    setLoading(true)
    try {
      const listParams: Record<string, any> = { limit: 50, sort: "-startTime" }
      if (isAdminOnly && stationFilter && stationFilter !== "all") {
        listParams.station = stationFilter
      }
      const [activeRes, allRes] = await Promise.all([
        patrolsAPI.getActive(),
        patrolsAPI.list(listParams),
      ])
      const activeData = activeRes.data.data ?? activeRes.data
      const filteredActive = isAdminOnly && stationFilter && stationFilter !== "all"
        ? (Array.isArray(activeData) ? activeData : []).filter((p: PatrolLog) => {
            const sid = typeof p.stationId === "object" && p.stationId !== null
              ? (p.stationId as Station)._id
              : p.stationId
            return sid === stationFilter
          })
        : activeData
      setActivePatrols(filteredActive)
      const allData = allRes.data.data ?? allRes.data
      setAllPatrols(Array.isArray(allData) ? allData : [])
    } catch {
      toast({ title: "Failed to load patrols", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast, isAdminOnly, stationFilter])

  useEffect(() => {
    fetchPatrols()
  }, [fetchPatrols])

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
    }
    watchIdRef.current = null
    trackedPatrolIdRef.current = null
    lastSentRef.current = 0
    setTracking({ patrolId: null, error: null })
  }, [])

  useEffect(() => {
    if (!isOfficer) return
    const myActive = activePatrols.find((p) => {
      const oid = typeof p.officerId === "object" ? (p.officerId as User)._id : p.officerId
      return oid === user?._id
    })

    if (!myActive) {
      if (watchIdRef.current !== null) stopTracking()
      return
    }

    if (trackedPatrolIdRef.current === myActive._id) return

    if (!("geolocation" in navigator)) {
      setTracking({ patrolId: null, error: "Geolocation not supported by this browser" })
      return
    }

    trackedPatrolIdRef.current = myActive._id
    setTracking({ patrolId: myActive._id, error: null })

    const MIN_INTERVAL_MS = 15000

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now()
        if (now - lastSentRef.current < MIN_INTERVAL_MS) return
        lastSentRef.current = now
        const patrolId = trackedPatrolIdRef.current
        if (!patrolId) return
        patrolsAPI
          .updateLocation(patrolId, pos.coords.latitude, pos.coords.longitude)
          .catch(() => { /* network blip — keep watching */ })
      },
      (err) => {
        setTracking({ patrolId: myActive._id, error: err.message })
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    )
    watchIdRef.current = id

    return () => {
      stopTracking()
    }
  }, [activePatrols, isOfficer, user?._id, stopTracking])

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
    }
  }, [])

  const resetStartDialog = useCallback(() => {
    setStartForm({ vehicleId: "", lat: "", lng: "" })
    setPickedLocation(null)
    setManualCoords(false)
    setFetchingFix(false)
  }, [])

  const requestDeviceFix = async () => {
    setFetchingFix(true)
    try {
      const loc = await readCoordsFromNavigator()
      setPickedLocation(loc)
      toast({ title: t("patrols.locationAcquired"), variant: "success" })
    } catch (_err: unknown) {
      setPickedLocation(null)
      toast({
        title: t("patrols.locationFailed"),
        description: t("patrols.locationPermissionHelp"),
        variant: "destructive",
      })
    } finally {
      setFetchingFix(false)
    }
  }

  const handleStart = async () => {
    setSubmitting(true)
    try {
      let location: { lat: number; lng: number } | undefined
      const manualFilled =
        manualCoords &&
        startForm.lat.trim().length > 0 &&
        startForm.lng.trim().length > 0
      if (manualFilled) {
        const lat = parseFloat(startForm.lat)
        const lng = parseFloat(startForm.lng)
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          toast({
            title: "Invalid coordinates",
            description: "Latitude and longitude must be valid numbers.",
            variant: "destructive",
          })
          setSubmitting(false)
          return
        }
        location = { lat, lng }
      } else if (pickedLocation) {
        location = pickedLocation
      } else {
        try {
          location = await readCoordsFromNavigator()
          setPickedLocation(location)
          toast({ title: t("patrols.locationAcquired"), variant: "success" })
        } catch {
          toast({
            title: t("patrols.locationFailed"),
            description: t("patrols.locationPermissionHelp"),
            variant: "destructive",
          })
          setSubmitting(false)
          return
        }
      }

      const payload: Record<string, any> = {}
      if (startForm.vehicleId.trim()) payload.vehicleId = startForm.vehicleId.trim()
      if (location) payload.location = location
      await patrolsAPI.start(payload)
      toast({ title: "Patrol started", variant: "success" })
      setStartOpen(false)
      resetStartDialog()
      fetchPatrols()
    } catch (err: any) {
      toast({
        title: "Failed to start patrol",
        description: err.response?.data?.message ?? "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEnd = async (id: string) => {
    setEndingId(id)
    try {
      await patrolsAPI.end(id)
      toast({ title: "Patrol ended", variant: "success" })
      fetchPatrols()
    } catch (err: any) {
      toast({
        title: "Failed to end patrol",
        description: err.response?.data?.message ?? "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setEndingId(null)
    }
  }

  const isOwnPatrol = (p: PatrolLog) => {
    const oid = typeof p.officerId === "object" ? (p.officerId as User)._id : p.officerId
    return oid === user?._id
  }

  const displayedPatrols = tab === "active" ? activePatrols : allPatrols

  const PatrolCard = ({ p }: { p: PatrolLog }) => (
    <motion.div variants={cardItem}>
      <Card className="group transition-shadow hover:shadow-md">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {getOfficerInitials(p.officerId)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium leading-tight">{getOfficerName(p.officerId)}</p>
                <p className="text-xs text-muted-foreground">{getStationName(p.stationId)}</p>
              </div>
            </div>
            <Badge variant={p.status === "active" ? "success" : "secondary"} className="capitalize">
              {p.status}
            </Badge>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>{getDuration(p.startTime, p.endTime)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Route className="h-3.5 w-3.5" />
              <span>{p.route?.length ?? 0} pts</span>
            </div>
            {p.vehicleId && (
              <div className="flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5" />
                <span>{p.vehicleId}</span>
              </div>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
            <span className="text-xs text-muted-foreground">
              {formatDateTime(p.startTime)}
            </span>
            {p.status === "active" && isOwnPatrol(p) && (
              <Button
                variant="destructive"
                size="sm"
                className="h-7 text-xs"
                onClick={() => handleEnd(p._id)}
                disabled={endingId === p._id}
              >
                {endingId === p._id ? (
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                ) : (
                  <Square className="mr-1 h-3 w-3" />
                )}
                End Patrol
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )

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
          <h1 className="text-2xl font-bold tracking-tight">{t("patrols.title")}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-1">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
              {activePatrols.length} Active Patrol{activePatrols.length !== 1 ? "s" : ""}
            </span>
            {tracking.patrolId && !tracking.error && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-600">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Live GPS sharing
              </span>
            )}
            {tracking.error && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-600">
                GPS: {tracking.error}
              </span>
            )}
          </div>
        </div>
        {isOfficer && (
          <Button onClick={() => setStartOpen(true)}>
            <Play className="mr-2 h-4 w-4" />
            {t("patrols.startPatrol")}
          </Button>
        )}
      </div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Patrol List */}
        <div className="lg:col-span-3">
          <Tabs value={tab} onValueChange={setTab}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <TabsList>
                <TabsTrigger value="active" className="gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-success" />
                  Active
                  {activePatrols.length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-[10px]">
                      {activePatrols.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="all">All Patrols</TabsTrigger>
              </TabsList>
              {isAdminOnly && (
                <Select value={stationFilter} onValueChange={setStationFilter}>
                  <SelectTrigger className="w-full sm:w-48">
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
              )}
            </div>

            <TabsContent value={tab} className="mt-4">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-9 w-9 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                          <Skeleton className="h-5 w-16" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : displayedPatrols.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-muted-foreground">
                  <Radio className="mb-3 h-10 w-10 opacity-30" />
                  <p className="font-medium">
                    {tab === "active" ? "No active patrols" : t("patrols.noPatrols")}
                  </p>
                  {tab === "active" && isOfficer && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => setStartOpen(true)}
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5" />
                      Start a Patrol
                    </Button>
                  )}
                </div>
              ) : (
                <motion.div
                  className="space-y-3"
                  variants={container}
                  initial="hidden"
                  animate="show"
                >
                  {displayedPatrols.map((p) => (
                    <PatrolCard key={p._id} p={p} />
                  ))}
                </motion.div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Right: Leaflet Map */}
        <div className="lg:col-span-2">
          <Card className="sticky top-6 overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4 text-primary" />
                Patrol Map
                {activePatrols.length > 0 && (
                  <Badge variant="secondary" className="ml-auto text-[10px]">
                    {activePatrols.length} active
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <PatrolMap patrols={activePatrols.length > 0 ? activePatrols : allPatrols.slice(0, 20)} />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Start Patrol Dialog */}
      <Dialog
        open={startOpen}
        onOpenChange={(open) => {
          setStartOpen(open)
          if (!open) resetStartDialog()
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Play className="h-5 w-5 text-primary" />
              Start New Patrol
            </DialogTitle>
            <DialogDescription>{t("patrols.startDialogDescription")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="patrol-vehicle">Vehicle ID (optional)</Label>
              <Input
                id="patrol-vehicle"
                placeholder="e.g. VH-042"
                value={startForm.vehicleId}
                onChange={(e) => setStartForm((f) => ({ ...f, vehicleId: e.target.value }))}
              />
            </div>
            {!manualCoords && (
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={requestDeviceFix}
                  disabled={fetchingFix || submitting}
                >
                  {fetchingFix ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Crosshair className="h-4 w-4" />
                  )}
                  {t("patrols.useMyLocation")}
                </Button>
                {pickedLocation && (
                  <p className="text-xs text-muted-foreground rounded-md border border-border bg-muted/40 px-2 py-1.5">
                    {pickedLocation.lat.toFixed(6)}, {pickedLocation.lng.toFixed(6)}{" "}
                    <span className="text-success">✓</span>
                  </p>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto px-2 py-1 text-xs text-muted-foreground"
                  onClick={() => {
                    setManualCoords(true)
                    setPickedLocation(null)
                  }}
                >
                  {t("patrols.manualCoordsToggle")}
                </Button>
              </div>
            )}
            {manualCoords && (
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-auto px-0 text-xs"
                    onClick={() => setManualCoords(false)}
                  >
                    ← {t("patrols.useMyLocation")}
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patrol-lat">{t("patrols.manualLat")}</Label>
                  <Input
                    id="patrol-lat"
                    type="number"
                    step="any"
                    placeholder="Lat"
                    value={startForm.lat}
                    onChange={(e) => setStartForm((f) => ({ ...f, lat: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patrol-lng">{t("patrols.manualLng")}</Label>
                  <Input
                    id="patrol-lng"
                    type="number"
                    step="any"
                    placeholder="Lng"
                    value={startForm.lng}
                    onChange={(e) => setStartForm((f) => ({ ...f, lng: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStartOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleStart}
              disabled={
                submitting ||
                fetchingFix ||
                (manualCoords &&
                  !(startForm.lat.trim() && startForm.lng.trim()))
              }
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Start Patrol
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
