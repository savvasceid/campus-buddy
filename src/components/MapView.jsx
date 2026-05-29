import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { supabase } from '../lib/supabaseClient'

// --- Διόρθωση για τα default icons του Leaflet με Vite ---
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

// Ξεχωριστό (πράσινο) icon για τις στάσεις λεωφορείου
const busIcon = L.divIcon({
  className: '',
  html: '<div style="background:#16a34a;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.4);font-size:15px;">🚌</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

// Icon για events (κόκκινο)
const eventIcon = L.divIcon({
  className: '',
  html: '<div style="background:#dc2626;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.4);font-size:15px;">🎉</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

// Κέντρο χάρτη: πανεπιστημιούπολη Πατρών
const CAMPUS_CENTER = [38.2885, 21.7880]

export default function MapView() {
  const [buildings, setBuildings] = useState([])
  const [busStops, setBusStops] = useState([])
  const [showBuildings, setShowBuildings] = useState(true)
  const [showBusStops, setShowBusStops] = useState(true)
  const [events, setEvents] = useState([])
  const [showEvents, setShowEvents] = useState(true)

  useEffect(() => {
    supabase.from('buildings').select('*').then(({ data }) => setBuildings(data || []))
    supabase.from('bus_stops').select('*').then(({ data }) => setBusStops(data || []))
    supabase.from('events').select('*').then(({ data }) => setEvents(data || []))
  }, [])

  return (
    <div className="relative h-full w-full">
      {/* Φίλτρα χάρτη — πάνω δεξιά (Use Case E) */}
      <div className="absolute top-4 right-4 z-[1000] bg-white rounded-lg shadow-md p-3 space-y-2 text-sm">
        <p className="font-semibold mb-1">Φίλτρα</p>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={showBuildings}
            onChange={(e) => setShowBuildings(e.target.checked)} />
          Κτίρια
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={showBusStops}
            onChange={(e) => setShowBusStops(e.target.checked)} />
          Στάσεις λεωφορείου
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={showEvents}
            onChange={(e) => setShowEvents(e.target.checked)} />
          Events
        </label>
      </div>

      <MapContainer center={CAMPUS_CENTER} zoom={16} className="h-full w-full">
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {showBuildings && buildings.map((b) => (
          <Marker key={b.id} position={[b.lat, b.lng]}>
            <Popup>
              <strong>{b.name}</strong>
              {b.description && <><br />{b.description}</>}
            </Popup>
          </Marker>
        ))}

        {showBusStops && busStops.map((s) => (
          <Marker key={s.id} position={[s.lat, s.lng]} icon={busIcon}>
            <Popup>
              <strong>{s.name}</strong>
              {s.routes && <><br />{s.routes}</>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {showEvents && events.filter((ev) => ev.lat && ev.lng).map((ev) => (
          <Marker key={ev.id} position={[ev.lat, ev.lng]} icon={eventIcon}>
            <Popup>
              <strong>{ev.title}</strong><br />
              {ev.event_type}
            </Popup>
          </Marker>
        ))}
    </div>
  )
}