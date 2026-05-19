import { useState, useEffect, useMemo } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { useTranslation } from "react-i18next"
import { Shield, ArrowLeft, Flame, MapPin, ShieldAlert, BarChart3, Sun, Moon, Map as MapIcon, Satellite, Activity } from "lucide-react"
import { MapContainer, TileLayer, useMap, Polygon, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet.heat"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/contexts/ThemeContext"
import { useAuth } from "@/contexts/AuthContext"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { publicAPI } from "@/lib/api"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import "leaflet/dist/leaflet.css"
import Navbar from "@/components/layout/Navbar"

const ADAMA_CENTER: [number, number] = [8.54, 39.27]

const RISK_COLORS: Record<string, string> = {
  critical: "#dc2626",
  high: "#f97316",
  medium: "#facc15",
  low: "#22c55e",
}

const RISK_INTENSITY: Record<string, number> = {
  critical: 1.0,
  high: 0.75,
  medium: 0.5,
  low: 0.25,
}

/* ── Heatmap layer (powered by leaflet.heat) ── */
function HeatmapLayer({ points }: { points: [number, number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 0) return
    const layer = (L as any).heatLayer(points, {
      radius: 50,
      blur: 35,
      maxZoom: 17,
      max: 1.0,
      minOpacity: 0.45,
      gradient: {
        0.1: "#16a34a",   // low — solid green
        0.35: "#eab308",  // medium — yellow
        0.55: "#f97316",  // high — orange
        0.75: "#ef4444",  // critical — red
        1.0:  "#991b1b",  // peak — deep red
      },
    }).addTo(map)
    return () => { map.removeLayer(layer) }
  }, [points, map])
  return null
}

/* ── Polygon outline for each cluster, colored by risk ── */
function getClusterPolygon(spot: any): [number, number][] | null {
  const geo = spot.geometry?.coordinates
  if (spot.geometry?.type === "Polygon" && Array.isArray(geo?.[0])) {
    return geo[0].map((p: number[]) => [p[1], p[0]] as [number, number])
  }
  return null
}


function getHotspotCoords(spot: any): [number, number] | null {
  const geo = spot.geometry?.coordinates
  if (!geo) return null
  if (spot.geometry?.type === "Point" && Array.isArray(geo) && geo.length >= 2) {
    return [geo[1], geo[0]]
  }
  if (spot.geometry?.type === "Polygon" && Array.isArray(geo?.[0])) {
    const ring = geo[0]
    const lat = ring.reduce((s: number, c: number[]) => s + c[1], 0) / ring.length
    const lng = ring.reduce((s: number, c: number[]) => s + c[0], 0) / ring.length
    return [lat, lng]
  }
  if (spot.center) return [spot.center[1], spot.center[0]]
  return null
}

function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (positions.length > 0) {
      const L = (window as any).L
      if (L) {
        const bounds = L.latLngBounds(positions)
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 })
      }
    }
  }, [positions, map])
  return null
}

export default function SafetyMapPage() {
  const [hotspots, setHotspots] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [mapType, setMapType] = useState<"street" | "satellite">("street")
  const { resolvedTheme, setTheme } = useTheme()
  const { isAuthenticated } = useAuth()
  const { t } = useTranslation()

  useEffect(() => {
    Promise.all([publicAPI.getHotspots(), publicAPI.getStats()])
      .then(([hotspotsRes, statsRes]) => {
        setHotspots(hotspotsRes.data.data || [])
        setStats(statsRes.data.data || null)
      })
      .catch(() => { })
      .finally(() => setLoading(false))
  }, [])

  const riskBadge = (level: string) => {
    const map: Record<string, "destructive" | "warning" | "success" | "secondary"> = {
      critical: "destructive", high: "destructive", medium: "warning", low: "success",
    }
    return map[level] || "secondary"
  }

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark")


  return (
    <div className="min-h-screen bg-background">
      <Navbar toggleTheme={toggleTheme} t={t} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ring-1 ring-primary/10">
              <ShieldAlert className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{t("public.safetyTitle")}</h1>
              <p className="text-muted-foreground">{t("public.safetySubtitle")}</p>
            </div>
          </div>

          {/* Stats */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
            </div>
          ) : stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              {[
                { label: t("public.safety.statCasesResolved"), value: stats.casesResolved, icon: BarChart3, color: "text-success" },
                { label: t("public.safety.statActiveOfficers"), value: stats.activeOfficers, icon: Shield, color: "text-primary" },
                { label: t("public.safety.statWantedPersons"), value: stats.wantedPersons, icon: Flame, color: "text-destructive" },
                { label: t("public.safety.statMissingPersons"), value: stats.missingPersons, icon: MapPin, color: "text-warning" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-lg bg-muted flex items-center justify-center", stat.color)}>
                          <stat.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold">{stat.value}</p>
                          <p className="text-xs text-muted-foreground">{stat.label}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Map */}
          <div className="mb-10">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-extrabold tracking-wide mb-1 uppercase">
                  Adama City AI-Predicted Safety Map
                </h2>
                <p className="text-sm text-muted-foreground">
                  Interactive map showing AI-predicted crime risk probability. Intensity and color density indicate risk levels.
                </p>
              </div>
              <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setMapType("street")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                    mapType === "street"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-pressed={mapType === "street"}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  Street
                </button>
                <button
                  type="button"
                  onClick={() => setMapType("satellite")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                    mapType === "satellite"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-pressed={mapType === "satellite"}
                >
                  <Satellite className="w-3.5 h-3.5" />
                  Satellite
                </button>
              </div>
            </div>
            <div className="relative rounded-xl border border-border overflow-hidden" style={{ height: 420 }}>
              {loading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <MapContainer center={ADAMA_CENTER} zoom={13} className="h-full w-full" scrollWheelZoom>
                  {mapType === "satellite" ? (
                    <>
                      <TileLayer
                        attribution='Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                        maxZoom={19}
                      />
                      <TileLayer
                        attribution=''
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                        maxZoom={19}
                      />
                    </>
                  ) : (
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url={resolvedTheme === "dark"
                        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      }
                    />
                  )}
                  <FitBounds positions={hotspots.map(getHotspotCoords).filter(Boolean) as [number, number][]} />
                  <HeatmapLayer
                    points={hotspots
                      .map((spot) => {
                        const pos = getHotspotCoords(spot)
                        if (!pos) return null
                        const intensity = RISK_INTENSITY[spot.riskLevel] ?? 0.4
                        return [pos[0], pos[1], intensity] as [number, number, number]
                      })
                      .filter(Boolean) as [number, number, number][]}
                  />

                  {/* Cluster boundary outlines */}
                  {hotspots.map((spot) => {
                    const ring = getClusterPolygon(spot)
                    if (!ring) return null
                    const color = RISK_COLORS[spot.riskLevel] || RISK_COLORS.low
                    const isHigh = spot.riskLevel === "critical" || spot.riskLevel === "high"
                    return (
                      <Polygon
                        key={spot._id}
                        positions={ring}
                        pathOptions={{
                          color,
                          weight: isHigh ? 2.5 : 1.5,
                          opacity: 0.9,
                          fillOpacity: 0,
                          dashArray: isHigh ? undefined : "4 4",
                        }}
                      >
                        <Popup>
                          <div className="text-sm space-y-2 min-w-[200px]">
                            <div>
                              <p className="font-semibold text-base">{spot.zoneName || "Zone"}</p>
                              {spot.crimeType && (
                                <p className="text-muted-foreground">
                                  {spot.crimeType.replace(/_/g, " ")}
                                </p>
                              )}
                            </div>
                            <Badge variant={riskBadge(spot.riskLevel)} className="text-[10px]">
                              {spot.riskLevel?.toUpperCase()} RISK
                            </Badge>
                            {spot.confidenceScore && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Activity className="w-3.5 h-3.5" />
                                <span>Confidence: {Math.round(spot.confidenceScore * 100)}%</span>
                              </div>
                            )}
                            {spot.predictedCount && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <BarChart3 className="w-3.5 h-3.5" />
                                <span>Predicted Incidents: {spot.predictedCount}</span>
                              </div>
                            )}
                            {spot.algorithm && (
                              <p className="text-[10px] text-muted-foreground italic">
                                AI Model: {spot.algorithm}
                              </p>
                            )}
                            {spot.lastUpdated && (
                              <p className="text-[10px] text-muted-foreground">
                                Updated: {new Date(spot.lastUpdated).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </Popup>
                      </Polygon>
                    )
                  })}
                </MapContainer>
              )}

              {/* Floating MODEL STATUS overlay */}
              {!loading && (
                <div className="absolute bottom-3 left-3 z-[1000] rounded-lg border border-border bg-card/90 backdrop-blur-md shadow-lg px-3 py-2 text-[11px] leading-tight pointer-events-none">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Activity className="w-3 h-3 text-emerald-500" />
                    <span>MODEL STATUS:</span>
                    <span className="text-emerald-600 dark:text-emerald-400">Active.</span>
                  </div>
                  <div className="font-semibold mt-0.5">
                    LAST UPDATE: <span className="font-normal">{new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })} EAT.</span>
                  </div>
                  <div className="text-muted-foreground">
                    (Prediction Window: 20:00–00:00 EAT)
                  </div>
                </div>
              )}
            </div>

            {/* Gradient legend */}
            <div className="mt-3 space-y-1.5">
              <div
                className="h-2.5 w-full rounded-full"
                style={{
                  background:
                    "linear-gradient(to right, #dc2626 0%, #ef4444 15%, #f97316 40%, #facc15 70%, #22c55e 100%)",
                }}
              />
              <div className="flex justify-between text-[11px] font-medium text-muted-foreground px-0.5">
                <span className="text-red-600 dark:text-red-400">Critical</span>
                <span className="text-orange-500">High</span>
                <span className="text-yellow-500">Medium</span>
                <span className="text-emerald-600 dark:text-emerald-400">Low</span>
              </div>
            </div>
          </div>

          {/* Hotspots */}
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-1">{t("public.safety.hotspotsTitle")}</h2>
            <p className="text-sm text-muted-foreground mb-6">{t("public.safety.hotspotsDesc")}</p>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
            </div>
          ) : hotspots.length === 0 ? (
            <div className="text-center py-16">
              <MapPin className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-lg font-medium">{t("public.safety.noHotspotsTitle")}</p>
              <p className="text-muted-foreground">{t("public.safety.noHotspotsSubtitle")}</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {hotspots.map((spot, i) => (
                <motion.div
                  key={spot._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{spot.zoneName || "Zone"}</CardTitle>
                        <Badge variant={riskBadge(spot.riskLevel)}>
                          {spot.riskLevel?.toUpperCase()}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {spot.crimeType && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("public.safety.primaryCrime")}: <span className="font-medium text-foreground">{spot.crimeType.replace(/_/g, " ")}</span>
                        </p>
                      )}
                      <div className="space-y-2">
                        {spot.confidenceScore && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">AI Confidence</span>
                            <span className="font-medium">{Math.round(spot.confidenceScore * 100)}%</span>
                          </div>
                        )}
                        {spot.predictedCount && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Predicted Incidents</span>
                            <span className="font-medium">{spot.predictedCount}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1 border-t border-border/50">
                          <MapPin className="w-3 h-3" />
                          {spot.geometry?.coordinates ? t("public.safety.locationMapped") : t("public.safety.areaZone")}
                          {spot.lastUpdated && (
                            <span className="ml-auto">
                              Updated {new Date(spot.lastUpdated).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Safety tips */}
          <div className="mt-12 rounded-xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-xl font-bold mb-4">{t("public.safety.tipsTitle")}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                "Stay aware of your surroundings, especially at night.",
                "Avoid walking alone in poorly lit areas.",
                "Keep valuables out of sight in public places.",
                "Report suspicious activities to police immediately.",
                "Save the emergency number 911 in your phone.",
                "Share your location with trusted contacts when traveling.",
              ].map((tip, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[10px] font-bold text-primary">{i + 1}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
