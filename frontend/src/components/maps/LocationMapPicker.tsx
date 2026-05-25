import { useEffect, useState } from "react"
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import { Loader2, MapPin, Navigation } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import "leaflet/dist/leaflet.css"

// Fix default marker icons in Vite
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png"
import markerIcon from "leaflet/dist/images/marker-icon.png"
import markerShadow from "leaflet/dist/images/marker-shadow.png"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

const DEFAULT_CENTER: [number, number] = [8.54, 39.27]

export interface MapCoords {
  lat: number
  lng: number
}

interface Props {
  value: MapCoords | null
  address?: string
  onChange: (coords: MapCoords | null, address?: string) => void
  onAddressChange?: (address: string) => void
  addressLabel?: string
  mapHeight?: number
  className?: string
  showAddressField?: boolean
}

function MapClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, map.getZoom())
  }, [center, map])
  return null
}

export default function LocationMapPicker({
  value,
  address = "",
  onChange,
  onAddressChange,
  addressLabel = "Address or landmark",
  mapHeight = 220,
  className,
  showAddressField = true,
}: Props) {
  const [locating, setLocating] = useState(false)
  const center: [number, number] = value ? [value.lat, value.lng] : DEFAULT_CENTER

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        onChange(coords, address)
        setLocating(false)
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label className="flex items-center gap-1.5 text-sm">
          <MapPin className="h-3.5 w-3.5" />
          Pick location on map
        </Label>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={useMyLocation} disabled={locating}>
          {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Navigation className="h-3.5 w-3.5" />}
          My location
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Tap the map to place the incident marker.</p>
      <div
        className="overflow-hidden rounded-xl border border-border ring-1 ring-border/50"
        style={{ height: mapHeight }}
      >
        <MapContainer center={center} zoom={value ? 15 : 13} className="h-full w-full" scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler
            onPick={(lat, lng) => onChange({ lat, lng }, address)}
          />
          {value && (
            <>
              <Marker position={[value.lat, value.lng]} />
              <RecenterMap center={[value.lat, value.lng]} />
            </>
          )}
        </MapContainer>
      </div>
      {value && (
        <p className="text-xs font-mono text-muted-foreground">
          {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
        </p>
      )}
      {showAddressField && (
        <div className="space-y-2">
          <Label>{addressLabel}</Label>
          <Input
            placeholder="Kebele, street, landmark..."
            value={address}
            onChange={(e) => onAddressChange?.(e.target.value)}
          />
        </div>
      )}
    </div>
  )
}
