import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"
import { motion, AnimatePresence } from "framer-motion"
import {
  MapPin,
  Activity,
  BrainCircuit,
  Play,
  Info,
  Loader2,
  AlertTriangle,
  Target,
  TrendingUp,
  WifiOff,
  Filter,
  X,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Layers,
  Eye,
  Crosshair,
  RefreshCw,
} from "lucide-react"
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts"
import { MapContainer, TileLayer, Polygon, Popup, CircleMarker, Tooltip as LeafletTooltip, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet.heat"
import type { LatLngTuple } from "leaflet"
import { hotspotsAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/components/ui/use-toast"
import { cn, getRiskColor } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Hotspot } from "@/types"

const RISK_BADGE_COLORS: Record<string, string> = {
  low: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  high: "bg-red-500/15 text-red-600 border-red-500/30",
  critical: "bg-red-600 text-white border-red-700",
}

const TREND_COLORS = ["#3b82f6", "#ef4444", "#f59e0b", "#10b981", "#8b5cf6", "#ec4899"]

type TrendLongRow = { month?: string; crimeType?: string; count?: number }

/** ML returns long-format rows; Recharts expects one object per month with numeric series per crime type. */
function pivotMonthlyTrends(longRows: TrendLongRow[]): Record<string, string | number>[] {
  const byMonth = new Map<string, Record<string, string | number>>()
  for (const row of longRows) {
    const month = row.month
    if (!month) continue
    const crime =
      row.crimeType != null && String(row.crimeType).trim() !== ""
        ? String(row.crimeType)
        : "Unknown"
    const n =
      typeof row.count === "number" && !Number.isNaN(row.count)
        ? row.count
        : Number(row.count) || 0
    let acc = byMonth.get(month)
    if (!acc) {
      acc = { month }
      byMonth.set(month, acc)
    }
    const prev = typeof acc[crime] === "number" ? (acc[crime] as number) : 0
    acc[crime] = prev + n
  }
  return Array.from(byMonth.values()).sort((a, b) => String(a.month).localeCompare(String(b.month)))
}

function normalizeTrendChartData(payload: unknown): Record<string, string | number>[] | null {
  if (payload == null) return null
  if (Array.isArray(payload)) {
    if (payload.length === 0) return null
    const first = payload[0] as Record<string, unknown>
    if (first && ("crimeType" in first || "count" in first)) {
      return pivotMonthlyTrends(payload as TrendLongRow[])
    }
    return payload as Record<string, string | number>[]
  }
  if (typeof payload !== "object") return null
  const p = payload as { monthlyTrends?: TrendLongRow[]; trends?: TrendLongRow[] }
  const long = Array.isArray(p.monthlyTrends)
    ? p.monthlyTrends
    : Array.isArray(p.trends)
      ? p.trends
      : []
  if (long.length === 0) return null
  return pivotMonthlyTrends(long)
}

const RISK_MAP_COLORS: Record<string, string> = {
  low: "#10b981",
  medium: "#f59e0b",
  high: "#ef4444",
  critical: "#dc2626",
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
}

const cardAnim = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 280, damping: 22 } },
}

interface ModelStatus {
  online: boolean
  status?: string
  algorithms?: string[]
  totalZones?: number
  lastUpdated?: string
  trainingStats?: Record<string, any>
  savedModels?: string[]
  /** When offline: human-readable explanation from API */
  note?: string
  hint?: string
  lastError?: string
  configuredMlBase?: string
}

type MapFeature =
  | { type: "polygon"; positions: LatLngTuple[]; center: LatLngTuple; color: string; hotspot: Hotspot }
  | { type: "circle"; center: LatLngTuple; color: string; hotspot: Hotspot }

const TILE_LAYERS = {
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    label: "Street",
  },
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    label: "Dark",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attr: "&copy; Esri, Maxar, Earthstar Geographics",
    label: "Satellite",
  },
  topo: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attr: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    label: "Topo",
  },
} as const

type TileLayerKey = keyof typeof TILE_LAYERS

function getFeatureCenter(feature: MapFeature): LatLngTuple {
  if (feature.type === "circle") return feature.center
  return feature.center
}

function polygonCentroid(positions: LatLngTuple[]): LatLngTuple {
  const len = positions.length || 1
  const lat = positions.reduce((s, p) => s + p[0], 0) / len
  const lng = positions.reduce((s, p) => s + p[1], 0) / len
  return [lat, lng]
}

function FitBounds({ features }: { features: MapFeature[] }) {
  const map = useMap()
  useEffect(() => {
    if (features.length === 0) return
    const points: LatLngTuple[] = features.map(getFeatureCenter)
    if (points.length === 1) {
      map.setView(points[0], 15, { animate: true })
    } else {
      const bounds = L.latLngBounds(points.map((p) => L.latLng(p[0], p[1])))
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16, animate: true })
    }
  }, [features, map])
  return null
}

function FlyTo({ target }: { target: LatLngTuple | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, 16, { duration: 1.2 })
  }, [target, map])
  return null
}

function HeatLayer({ points }: { points: [number, number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (!points.length) return
    const heat = (L as any).heatLayer(points, {
      radius: 45,
      blur: 30,
      maxZoom: 17,
      max: 1.0,
      minOpacity: 0.5,
      gradient: {
        0.1: "#16a34a",   // low — solid green
        0.35: "#eab308",  // medium — yellow
        0.55: "#f97316",  // high — orange
        0.75: "#ef4444",  // critical — red
        1.0:  "#991b1b",  // peak — deep red
      },
    }).addTo(map)
    return () => { map.removeLayer(heat) }
  }, [map, points])
  return null
}

function HotspotMap({
  hotspots,
  focusId,
  onFocusClear,
}: {
  hotspots: Hotspot[]
  focusId: string | null
  onFocusClear: () => void
}) {
  const [tileKey, setTileKey] = useState<TileLayerKey>("dark")
  const [expanded, setExpanded] = useState(false)
  const [showLegend, setShowLegend] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(true)
  const [visibleRisks, setVisibleRisks] = useState<Set<string>>(new Set(["low", "medium", "high", "critical"]))
  const mapRef = useRef<L.Map | null>(null)
  const ADAMA_CENTER: LatLngTuple = [8.54, 39.27]

  const mapFeatures = useMemo<MapFeature[]>(() => {
    return hotspots.map((h) => {
      const color = RISK_MAP_COLORS[h.riskLevel] ?? "#6b7280"
      const coords = h.geometry?.coordinates
      if (coords && Array.isArray(coords) && coords.length > 0 && Array.isArray(coords[0]) && coords[0].length > 2) {
        const positions: LatLngTuple[] = coords[0].map(
          (pair: number[]) => [pair[1], pair[0]] as LatLngTuple
        )
        return { type: "polygon" as const, positions, center: polygonCentroid(positions), color, hotspot: h }
      }
      if (coords && Array.isArray(coords) && coords.length > 0) {
        const flat = coords.flat(Infinity) as number[]
        if (flat.length >= 2) {
          const center: LatLngTuple = [flat[1], flat[0]]
          return { type: "circle" as const, center, color, hotspot: h }
        }
      }
      return null
    }).filter(Boolean) as MapFeature[]
  }, [hotspots])

  const visibleFeatures = useMemo(
    () => mapFeatures.filter((f) => visibleRisks.has(f.hotspot.riskLevel)),
    [mapFeatures, visibleRisks]
  )

  const flyTarget = useMemo<LatLngTuple | null>(() => {
    if (!focusId) return null
    const f = mapFeatures.find((feat) => feat.hotspot._id === focusId)
    return f ? getFeatureCenter(f) : null
  }, [focusId, mapFeatures])

  const stats = useMemo(() => {
    const byRisk: Record<string, number> = {}
    visibleFeatures.forEach((f) => {
      byRisk[f.hotspot.riskLevel] = (byRisk[f.hotspot.riskLevel] ?? 0) + 1
    })
    return byRisk
  }, [visibleFeatures])

  function toggleRisk(risk: string) {
    setVisibleRisks((prev) => {
      const next = new Set(prev)
      if (next.has(risk)) next.delete(risk)
      else next.add(risk)
      return next
    })
  }

  const heatPoints = useMemo<[number, number, number][]>(() => {
    return visibleFeatures.map((f) => {
      const c = getFeatureCenter(f)
      const intensity = f.hotspot.riskLevel === "critical" ? 1.0
        : f.hotspot.riskLevel === "high" ? 0.8
        : f.hotspot.riskLevel === "medium" ? 0.5 : 0.3
      return [c[0], c[1], intensity * (f.hotspot.predictedCount ?? 1)]
    })
  }, [visibleFeatures])

  const tile = TILE_LAYERS[tileKey]

  return (
    <div className={cn("relative rounded-lg overflow-hidden border transition-all duration-300", expanded ? "h-[80vh]" : "h-[500px]")}>
      <MapContainer
        center={ADAMA_CENTER}
        zoom={13}
        className="h-full w-full z-0"
        scrollWheelZoom
        ref={mapRef}
        zoomControl={false}
      >
        <TileLayer attribution={tile.attr} url={tile.url} />
        <FitBounds features={visibleFeatures} />
        <FlyTo target={flyTarget} />
        {showHeatmap && <HeatLayer points={heatPoints} />}

        {visibleFeatures.map((feature, idx) => {
          const h = feature.hotspot
          const isFocused = focusId === h._id
          const isHighRisk = h.riskLevel === "high" || h.riskLevel === "critical"
          const confPct = h.confidenceScore != null ? (h.confidenceScore * 100).toFixed(0) : null

          const popupContent = (
            <Popup closeButton={true} maxWidth={280} className="hotspot-popup">
              <div style={{ minWidth: 220, fontFamily: "system-ui, sans-serif" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: "50%",
                    background: feature.color, boxShadow: `0 0 6px ${feature.color}`,
                  }} />
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{h.zoneName ?? "Unknown Zone"}</span>
                </div>
                <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                  <span style={{
                    padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600,
                    background: `${feature.color}22`, color: feature.color, border: `1px solid ${feature.color}44`,
                    textTransform: "capitalize",
                  }}>{h.riskLevel} risk</span>
                  {h.algorithm && (
                    <span style={{
                      padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 500,
                      background: "#3b82f622", color: "#3b82f6", border: "1px solid #3b82f644",
                    }}>{h.algorithm}</span>
                  )}
                </div>
                {h.crimeType && (
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
                    <strong>Crime:</strong> {h.crimeType}
                  </div>
                )}
                {confPct && (
                  <div style={{ marginBottom: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#6b7280", marginBottom: 3 }}>
                      <span>Confidence</span>
                      <span style={{ fontWeight: 600 }}>{confPct}%</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 4, background: "#e5e7eb", overflow: "hidden" }}>
                      <div style={{
                        height: "100%", borderRadius: 4, width: `${confPct}%`,
                        background: `linear-gradient(90deg, ${feature.color}88, ${feature.color})`,
                        transition: "width 0.6s ease",
                      }} />
                    </div>
                  </div>
                )}
                {h.predictedCount != null && (
                  <div style={{ fontSize: 12, color: "#6b7280" }}>
                    <strong>{h.predictedCount}</strong> predicted incident{h.predictedCount !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            </Popup>
          )

          const tooltipContent = (
            <LeafletTooltip
              direction="top"
              offset={[0, -8]}
              opacity={0.95}
              className="hotspot-tooltip"
            >
              <div style={{ fontFamily: "system-ui, sans-serif", padding: "2px 0" }}>
                <strong style={{ fontSize: 12 }}>{h.zoneName ?? "Unknown"}</strong>
                <span style={{ marginLeft: 6, fontSize: 10, color: feature.color, fontWeight: 600, textTransform: "capitalize" }}>
                  {h.riskLevel}
                </span>
                {h.crimeType && <div style={{ fontSize: 10, color: "#888", marginTop: 1 }}>{h.crimeType}</div>}
              </div>
            </LeafletTooltip>
          )

          if (feature.type === "polygon") {
            return (
              <Polygon
                key={h._id ?? idx}
                positions={feature.positions}
                pathOptions={{
                  color: isFocused ? "#fff" : feature.color,
                  fillColor: feature.color,
                  fillOpacity: showHeatmap ? 0 : isFocused ? 0.5 : isHighRisk ? 0.35 : 0.2,
                  weight: isFocused ? 4 : isHighRisk ? 3 : 2,
                  dashArray: isFocused ? "6 3" : isHighRisk ? undefined : "4 4",
                }}
                eventHandlers={{ click: () => onFocusClear() }}
              >
                {tooltipContent}
                {popupContent}
              </Polygon>
            )
          }

          const baseRadius = Math.max(10, (h.confidenceScore ?? 0.5) * 22)

          return (
            <CircleMarker
              key={h._id ?? idx}
              center={feature.center}
              radius={isFocused ? baseRadius + 4 : baseRadius}
              pathOptions={{
                color: isFocused ? "#fff" : feature.color,
                fillColor: feature.color,
                fillOpacity: isFocused ? 0.6 : isHighRisk ? 0.45 : 0.3,
                weight: isFocused ? 4 : isHighRisk ? 3 : 2,
                dashArray: isFocused ? "6 3" : undefined,
                className: isHighRisk ? "hotspot-pulse" : undefined,
              }}
              eventHandlers={{ click: () => onFocusClear() }}
            >
              {tooltipContent}
              {popupContent}
            </CircleMarker>
          )
        })}
      </MapContainer>

      {/* Map Controls - Top Right */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1.5">
        <button
          onClick={() => setExpanded((e) => !e)}
          className="flex h-8 w-8 items-center justify-center rounded-md bg-background/90 shadow-md border backdrop-blur-sm hover:bg-background transition-colors"
          title={expanded ? "Collapse map" : "Expand map"}
        >
          {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setShowHeatmap((h) => !h)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-md shadow-md border backdrop-blur-sm transition-colors",
            showHeatmap ? "bg-red-500 text-white" : "bg-background/90 hover:bg-background"
          )}
          title="Toggle heatmap"
        >
          <Activity className="h-4 w-4" />
        </button>
        <button
          onClick={() => setShowLegend((l) => !l)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-md shadow-md border backdrop-blur-sm transition-colors",
            showLegend ? "bg-primary text-primary-foreground" : "bg-background/90 hover:bg-background"
          )}
          title="Toggle legend"
        >
          <Eye className="h-4 w-4" />
        </button>
      </div>

      {/* Tile Layer Switcher - Top Left */}
      <div className="absolute top-3 left-3 z-[1000]">
        <div className="flex items-center gap-1 rounded-lg bg-background/90 shadow-md border backdrop-blur-sm p-1">
          <Layers className="h-3.5 w-3.5 text-muted-foreground ml-1.5" />
          {(Object.keys(TILE_LAYERS) as TileLayerKey[]).map((key) => (
            <button
              key={key}
              onClick={() => setTileKey(key)}
              className={cn(
                "px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors",
                tileKey === key
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {TILE_LAYERS[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend - Bottom Left */}
      <AnimatePresence>
        {showLegend && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-3 left-3 z-[1000] rounded-lg bg-background/95 shadow-lg border backdrop-blur-sm p-3 min-w-[140px]"
          >
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Risk Level</p>
            {(["critical", "high", "medium", "low"] as const).map((risk) => (
              <button
                key={risk}
                onClick={() => toggleRisk(risk)}
                className={cn(
                  "flex items-center gap-2 w-full py-1 text-xs transition-opacity",
                  visibleRisks.has(risk) ? "opacity-100" : "opacity-40"
                )}
              >
                <span
                  className={cn("h-3 w-3 rounded-full shrink-0", risk === "high" || risk === "critical" ? "animate-pulse" : "")}
                  style={{ background: RISK_MAP_COLORS[risk], boxShadow: `0 0 6px ${RISK_MAP_COLORS[risk]}60` }}
                />
                <span className="capitalize font-medium">{risk}</span>
                {stats[risk] != null && (
                  <span className="ml-auto text-muted-foreground tabular-nums">{stats[risk]}</span>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats - Bottom Right */}
      <div className="absolute bottom-3 right-3 z-[1000] rounded-lg bg-background/95 shadow-lg border backdrop-blur-sm px-3 py-2">
        <div className="flex items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <Crosshair className="h-3 w-3 text-muted-foreground" />
            <span className="font-semibold">{visibleFeatures.length}</span>
            <span className="text-muted-foreground">zones</span>
          </div>
          {stats.high || stats.critical ? (
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              <span className="font-semibold text-red-500">{(stats.high ?? 0) + (stats.critical ?? 0)}</span>
              <span className="text-muted-foreground">high risk</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default function HotspotsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation()

  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [loading, setLoading] = useState(true)
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null)
  const [modelLoading, setModelLoading] = useState(true)
  const [showModelInfo, setShowModelInfo] = useState(false)

  const [predictOpen, setPredictOpen] = useState(false)
  const [predicting, setPredicting] = useState(false)
  const [retraining, setRetraining] = useState(false)
  const [predictForm, setPredictForm] = useState({
    crimeType: "",
    algorithm: "all",
    nClusters: "5",
  })
  const [predictResults, setPredictResults] = useState<Hotspot[] | null>(null)

  const [riskFilter, setRiskFilter] = useState("all")
  const [crimeFilter, setCrimeFilter] = useState("all")
  const [focusHotspotId, setFocusHotspotId] = useState<string | null>(null)
  const mapSectionRef = useRef<HTMLDivElement>(null)

  const [trendData, setTrendData] = useState<any[] | null>(null)
  const [trendLoading, setTrendLoading] = useState(false)

  const fetchHotspots = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await hotspotsAPI.list()
      setHotspots(data.data ?? [])
    } catch {
      toast({ title: "Failed to load hotspots", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  const fetchModelStatus = useCallback(async () => {
    setModelLoading(true)
    try {
      const { data } = await hotspotsAPI.getModelStatus()
      const raw = data.data ?? data
      const mlReachable = raw.status !== "ml_service_offline"
      setModelStatus({
        online: mlReachable,
        status: raw.status,
        algorithms: raw.algorithms,
        totalZones: raw.trainingStats?.kmeansNClusters ?? raw.totalZones ?? 0,
        lastUpdated: raw.lastTrained ?? raw.trainingStats?.trainedAt,
        trainingStats: raw.trainingStats,
        savedModels: raw.savedModels,
        note: raw.note,
        hint: raw.hint,
        lastError: raw.lastError,
        configuredMlBase: raw.configuredMlBase,
      })
    } catch {
      setModelStatus({
        online: false,
        note: "Could not reach the API to load ML status.",
      })
    } finally {
      setModelLoading(false)
    }
  }, [])

  const fetchTrends = useCallback(async () => {
    setTrendLoading(true)
    try {
      const { data } = await hotspotsAPI.getCrimeTrends(6)
      const raw = data.data ?? data
      const chartRows = normalizeTrendChartData(raw)
      setTrendData(chartRows && chartRows.length > 0 ? chartRows : null)
    } catch {
      setTrendData(null)
    } finally {
      setTrendLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchHotspots()
    fetchModelStatus()
  }, [fetchHotspots, fetchModelStatus])

  useEffect(() => {
    if (modelStatus?.online) fetchTrends()
  }, [modelStatus, fetchTrends])

  async function handleRetrain() {
    if (retraining) return
    setRetraining(true)
    try {
      await hotspotsAPI.retrain()
      toast({ title: "Model retraining started", variant: "success" })
      await Promise.all([fetchHotspots(), fetchModelStatus(), fetchTrends()])
    } catch (err: any) {
      const msg = err.response?.data?.message || "Retrain failed. ML service may be offline."
      toast({ title: msg, variant: "destructive" })
    } finally {
      setRetraining(false)
    }
  }

  async function handlePredict() {
    setPredicting(true)
    setPredictResults(null)
    try {
      const { data } = await hotspotsAPI.predict({
        ...(predictForm.crimeType && { crimeType: predictForm.crimeType }),
        algorithm: predictForm.algorithm,
        nClusters: parseInt(predictForm.nClusters) || 5,
      })
      const results = data.data ?? data
      setPredictResults(Array.isArray(results) ? results : results.hotspots ?? [])
      toast({ title: "Prediction complete", variant: "success" })
      fetchHotspots()
    } catch {
      toast({ title: "Prediction failed. ML service may be offline.", variant: "destructive" })
    } finally {
      setPredicting(false)
    }
  }

  const filteredHotspots = hotspots.filter((h) => {
    if (riskFilter && riskFilter !== "all" && h.riskLevel !== riskFilter) return false
    if (crimeFilter && crimeFilter !== "all" && h.crimeType && !h.crimeType.toLowerCase().includes(crimeFilter.toLowerCase())) return false
    return true
  })

  const crimeTypes = [...new Set(hotspots.map((h) => h.crimeType).filter(Boolean))]
  const hasActiveFilters = (riskFilter && riskFilter !== "all") || (crimeFilter && crimeFilter !== "all")

  const trendLines = trendData && Array.isArray(trendData) && trendData.length > 0
    ? Object.keys(trendData[0]).filter((k) => k !== "month" && k !== "date" && k !== "period")
    : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("hotspots.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("hotspots.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowModelInfo(true)} className="gap-2">
            <Info className="h-4 w-4" />
            Model Status
          </Button>
          {["admin", "commander"].includes(user?.role || "") && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRetrain}
                disabled={retraining}
                className="gap-2"
                title="Retrain the prediction model with the latest case data"
              >
                {retraining ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                {retraining ? "Retraining…" : "Retrain Model"}
              </Button>
              <Button onClick={() => setPredictOpen(true)} className="gap-2">
                <Play className="h-4 w-4" />
                {t("hotspots.runPrediction")}
              </Button>
            </>
          )}
        </div>
      </motion.div>

      {/* Model Status Banner */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        {modelLoading ? (
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className={cn("border", modelStatus?.online ? "border-emerald-500/30" : "border-amber-500/30")}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className={cn("rounded-lg p-2.5", modelStatus?.online ? "bg-emerald-500/10" : "bg-amber-500/10")}>
                {modelStatus?.online ? (
                  <BrainCircuit className="h-5 w-5 text-primary" />
                ) : (
                  <WifiOff className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">{t("hotspots.mlService")}</p>
                  <Badge variant="outline" className={cn("text-xs", modelStatus?.online ? "border-emerald-500/30 text-emerald-600" : "border-amber-500/30 text-amber-600")}>
                    {modelStatus?.online ? t("hotspots.online") : t("hotspots.offline")}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {modelStatus?.online
                    ? `${modelStatus.status === "trained" ? "Model trained" : "Model not yet trained"} · ${modelStatus.algorithms?.join(", ") ?? "N/A"}${modelStatus.trainingStats?.casesUsed ? ` · ${modelStatus.trainingStats.casesUsed} cases analyzed` : ""}`
                    : (modelStatus?.note ?? "ML service unavailable. Showing cached data.")}
                </p>
                {!modelStatus?.online && (modelStatus?.hint || modelStatus?.lastError || modelStatus?.configuredMlBase) && (
                  <div className="mt-2 space-y-1 rounded-md border border-amber-500/20 bg-amber-500/5 p-2 text-[11px] leading-snug text-muted-foreground">
                    {modelStatus.hint && <p>{modelStatus.hint}</p>}
                    {modelStatus.configuredMlBase && (
                      <p className="font-mono text-[10px] text-amber-700/90 dark:text-amber-400/90">
                        API ML_SERVICE_URL: {modelStatus.configuredMlBase}
                      </p>
                    )}
                    {modelStatus.lastError && (
                      <p className="font-mono text-[10px] opacity-90">{modelStatus.lastError}</p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-4">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Risk Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            <Select value={crimeFilter} onValueChange={setCrimeFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Crime Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {crimeTypes.map((t) => (
                  <SelectItem key={t} value={t!}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={() => { setRiskFilter("all"); setCrimeFilter("all") }} className="gap-1 text-muted-foreground">
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
            <Badge variant="secondary" className="ml-auto">
              {filteredHotspots.length} hotspot{filteredHotspots.length !== 1 && "s"}
            </Badge>
          </CardContent>
        </Card>
      </motion.div>

      {/* Hotspot Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-2 w-full rounded-full" />
                <div className="flex gap-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredHotspots.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-muted p-4">
              <MapPin className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">No hotspots found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasActiveFilters ? "Try adjusting your filters." : "Run a prediction to generate hotspots."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredHotspots.map((hotspot) => (
              <motion.div key={hotspot._id} variants={cardAnim} layout>
                <Card
                  className={cn(
                    "group border transition-all hover:shadow-md cursor-pointer",
                    focusHotspotId === hotspot._id && "ring-2 ring-primary shadow-lg"
                  )}
                  onClick={() => {
                    setFocusHotspotId(hotspot._id)
                    mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Target className={cn("h-5 w-5", getRiskColor(hotspot.riskLevel))} />
                        <h3 className="font-semibold leading-tight">{hotspot.zoneName ?? "Unknown Zone"}</h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        <Badge variant="outline" className={cn("capitalize text-xs", RISK_BADGE_COLORS[hotspot.riskLevel])}>
                          {hotspot.riskLevel}
                        </Badge>
                      </div>
                    </div>

                    {hotspot.crimeType && (
                      <p className="mt-2 text-sm text-muted-foreground">{hotspot.crimeType}</p>
                    )}

                    {hotspot.confidenceScore != null && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Confidence</span>
                          <span className="font-medium tabular-nums">
                            {(hotspot.confidenceScore * 100).toFixed(0)}%
                          </span>
                        </div>
                        <Progress value={hotspot.confidenceScore * 100} className="h-1.5" />
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                      {hotspot.predictedCount != null && (
                        <span className="flex items-center gap-1">
                          <Activity className="h-3 w-3" />
                          {hotspot.predictedCount} predicted
                        </span>
                      )}
                      {hotspot.algorithm && (
                        <span className="flex items-center gap-1">
                          <BrainCircuit className="h-3 w-3" />
                          {hotspot.algorithm}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Crime Trends */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-primary" />
              Crime Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!modelStatus?.online ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-amber-500/10 p-4">
                  <WifiOff className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="mt-4 text-sm font-semibold">ML Service Offline</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Crime trend analysis requires the API server to reach the ML service (same checks as model status above).
                </p>
              </div>
            ) : trendLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : trendData && Array.isArray(trendData) && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trendData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey={Object.keys(trendData[0]).find((k) => ["month", "date", "period"].includes(k)) ?? "month"}
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                  />
                  <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {trendLines.map((line, idx) => (
                    <Line
                      key={line}
                      type="monotone"
                      dataKey={line}
                      stroke={TREND_COLORS[idx % TREND_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">
                No trend data available
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Hotspot Map */}
      <motion.div ref={mapSectionRef} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapIcon className="h-5 w-5 text-primary" />
              Hotspot Map
            </CardTitle>
            <p className="text-xs text-muted-foreground">Click a hotspot card to fly to its location</p>
          </CardHeader>
          <CardContent className="p-3">
            <HotspotMap
              hotspots={filteredHotspots}
              focusId={focusHotspotId}
              onFocusClear={() => setFocusHotspotId(null)}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Model Info Dialog */}
      <Dialog open={showModelInfo} onOpenChange={setShowModelInfo}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BrainCircuit className="h-5 w-5" />
              ML Model Status
            </DialogTitle>
            <DialogDescription>Details about the prediction model.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Service</span>
              <Badge variant="outline" className={cn(modelStatus?.online ? "border-emerald-500/30 text-emerald-600" : "border-red-500/30 text-red-600")}>
                {modelStatus?.online ? "Online" : "Offline"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Model</span>
              <Badge variant="outline" className={cn(modelStatus?.status === "trained" ? "border-emerald-500/30 text-emerald-600" : "border-amber-500/30 text-amber-600")}>
                {modelStatus?.status === "trained" ? "Trained" : "Not Trained"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Algorithms</span>
              <span className="text-sm font-medium">{modelStatus?.algorithms?.join(", ") ?? "N/A"}</span>
            </div>
            {modelStatus?.trainingStats?.casesUsed != null && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Cases Used</span>
                <span className="text-sm font-medium">{modelStatus.trainingStats.casesUsed}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Clusters</span>
              <span className="text-sm font-medium">{modelStatus?.totalZones ?? "N/A"}</span>
            </div>
            {modelStatus?.trainingStats?.crimeTypes && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Crime Types</span>
                <span className="text-sm font-medium">{modelStatus.trainingStats.crimeTypes.length}</span>
              </div>
            )}
            {modelStatus?.lastUpdated && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Last Trained</span>
                <span className="text-sm font-medium">{new Date(modelStatus.lastUpdated).toLocaleString()}</span>
              </div>
            )}
            {modelStatus?.savedModels && modelStatus.savedModels.length > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Saved Models</span>
                <span className="text-sm font-medium">{modelStatus.savedModels.join(", ")}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModelInfo(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Run Prediction Dialog */}
      <Dialog open={predictOpen} onOpenChange={(open) => { setPredictOpen(open); if (!open) setPredictResults(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Play className="h-5 w-5" />
              Run Prediction
            </DialogTitle>
            <DialogDescription>Configure and run a hotspot prediction analysis.</DialogDescription>
          </DialogHeader>

          {!predictResults ? (
            <>
              <div className="space-y-4">
                {!modelStatus?.online && (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-600">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    ML service is offline. Prediction may fail.
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Crime Type (Optional)</Label>
                  <Input
                    placeholder="e.g., theft, assault"
                    value={predictForm.crimeType}
                    onChange={(e) => setPredictForm((f) => ({ ...f, crimeType: e.target.value }))}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Algorithm</Label>
                    <Select
                      value={predictForm.algorithm}
                      onValueChange={(v) => setPredictForm((f) => ({ ...f, algorithm: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Algorithms</SelectItem>
                        <SelectItem value="kmeans">K-Means</SelectItem>
                        <SelectItem value="dbscan">DBSCAN</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nClusters">Number of Clusters</Label>
                    <Input
                      id="nClusters"
                      type="number"
                      min={2}
                      max={20}
                      value={predictForm.nClusters}
                      onChange={(e) => setPredictForm((f) => ({ ...f, nClusters: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPredictOpen(false)}>Cancel</Button>
                <Button onClick={handlePredict} disabled={predicting} className="gap-2">
                  {predicting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Run Analysis
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {predictResults.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No hotspots predicted.</p>
                ) : (
                  predictResults.map((h, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <Target className={cn("h-4 w-4", getRiskColor(h.riskLevel))} />
                        <div>
                          <p className="text-sm font-medium">{h.zoneName ?? `Zone ${idx + 1}`}</p>
                          {h.crimeType && <p className="text-xs text-muted-foreground">{h.crimeType}</p>}
                        </div>
                      </div>
                      <Badge variant="outline" className={cn("text-xs capitalize", RISK_BADGE_COLORS[h.riskLevel])}>
                        {h.riskLevel}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => { setPredictOpen(false); setPredictResults(null) }}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
