import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useQuery } from '@tanstack/react-query'
import type { FeatureCollection } from 'geojson'
import { apiClient } from '../../api/client'
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, Tooltip } from 'react-leaflet'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'
import { useReduceMotion } from '../../hooks/useDashboardMotion'
import type { TruckSummary } from '../../types'
import { HYPERMARKETS, MAP_CENTER, MAP_ZOOM, PLACE_COLORS, PORTS, RISK_COLORS, SUPERMARKETS, WAREHOUSES } from './mapConfig'

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

/* ── Vessel icon (container ship, side view) ───────────────── */
function createVesselIcon(riskLevel: string, isActive: boolean) {
  const color = RISK_COLORS[riskLevel] ?? 'var(--color-text-secondary)'
  const dark = 'var(--color-on-accent)'
  const pulse = isActive
    ? `<circle class="risk-pulse" cx="24" cy="12" r="20" fill="${color}" opacity="0.3"/>`
    : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="28" viewBox="0 0 64 28">
    ${pulse}
    <!-- Hull -->
    <path d="M4,14 L4,22 Q4,24 6,24 L58,24 Q60,24 60,22 L60,14 Z" fill="${color}" stroke="${dark}" stroke-width="1.5"/>
    <!-- Bow (pointed front) -->
    <path d="M60,14 L64,20 L60,22" fill="${color}" stroke="${dark}" stroke-width="1.2"/>
    <!-- Deck containers -->
    <rect x="8" y="8" width="10" height="6" rx="1" fill="${dark}" opacity="0.5"/>
    <rect x="20" y="8" width="10" height="6" rx="1" fill="${dark}" opacity="0.5"/>
    <rect x="32" y="8" width="10" height="6" rx="1" fill="${dark}" opacity="0.5"/>
    <rect x="44" y="8" width="10" height="6" rx="1" fill="${dark}" opacity="0.5"/>
    <!-- Funnel/stack -->
    <rect x="12" y="2" width="6" height="8" rx="1" fill="${color}" stroke="${dark}" stroke-width="1.2"/>
    <!-- Water line -->
    <line x1="2" y1="24" x2="62" y2="24" stroke="${dark}" stroke-width="1" opacity="0.4"/>
  </svg>`
  return L.divIcon({
    html: svg, className: '', iconSize: [56, 32], iconAnchor: [28, 28], popupAnchor: [0, -28],
  })
}

/* ── Truck icon (side-view box truck SVG) ──────────────────── */
function createTruckIcon(riskLevel: string, isActive: boolean) {
  const color = RISK_COLORS[riskLevel] ?? 'var(--color-text-secondary)'
  const dark = 'var(--color-on-accent)'

  const pulse = isActive
    ? `<circle class="risk-pulse" cx="20" cy="12" r="18" fill="${color}" opacity="0.3"/>`
    : ''

  // Side-view box truck: cargo box + cab + wheels
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="24" viewBox="0 0 48 32">
    ${pulse}
    <rect x="2" y="5" width="26" height="16" rx="1" fill="${color}" stroke="${dark}" stroke-width="1.5"/>
    <rect x="28" y="9" width="14" height="12" rx="1" fill="${color}" stroke="${dark}" stroke-width="1.5"/>
    <rect x="30" y="10.5" width="8" height="6" rx="0.5" fill="${dark}" opacity="0.55"/>
    <rect x="2" y="20" width="40" height="3" rx="1" fill="${color}" stroke="${dark}" stroke-width="1"/>
    <circle cx="10" cy="25" r="5" fill="${dark}" stroke="${color}" stroke-width="2"/>
    <circle cx="10" cy="25" r="2" fill="${color}"/>
    <circle cx="36" cy="25" r="5" fill="${dark}" stroke="${color}" stroke-width="2"/>
    <circle cx="36" cy="25" r="2" fill="${color}"/>
    <circle cx="42" cy="5" r="3.5" fill="${color}" stroke="${dark}" stroke-width="1.5"/>
  </svg>`

  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [36, 24],
    iconAnchor: [18, 22],
    popupAnchor: [0, -22],
  })
}

/* ── Location icons ────────────────────────────────────────── */
function createPortIcon() {
  const c = PLACE_COLORS.port
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 38 38">
    <circle cx="19" cy="19" r="17" fill="${c}" opacity="0.15" stroke="${c}" stroke-width="2"/>
    <!-- Anchor symbol -->
    <circle cx="19" cy="13" r="3.5" fill="none" stroke="${c}" stroke-width="2"/>
    <line x1="19" y1="16.5" x2="19" y2="29" stroke="${c}" stroke-width="2"/>
    <path d="M12,22 Q19,30 26,22" fill="none" stroke="${c}" stroke-width="2"/>
    <line x1="12" y1="22" x2="9" y2="22" stroke="${c}" stroke-width="2"/>
    <line x1="26" y1="22" x2="29" y2="22" stroke="${c}" stroke-width="2"/>
  </svg>`
  return L.divIcon({ html: svg, className: '', iconSize: [38, 38], iconAnchor: [19, 19], popupAnchor: [0, -20] })
}

function createWarehouseIcon() {
  const c = PLACE_COLORS.warehouse
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34">
    <polygon points="17,3 32,14 32,31 2,31 2,14" fill="${c}" opacity="0.9" stroke="var(--color-on-accent)" stroke-width="1.5"/>
    <rect x="13" y="20" width="8" height="11" fill="var(--color-on-accent)" opacity="0.6"/>
    <text x="17" y="17" text-anchor="middle" font-size="9" font-weight="600" fill="var(--color-on-accent)" font-family="sans-serif">WH</text>
    <!-- Snowflake -->
    <line x1="17" y1="22" x2="17" y2="30" stroke="${c}" stroke-width="1" opacity="0.8"/>
    <line x1="13" y1="26" x2="21" y2="26" stroke="${c}" stroke-width="1" opacity="0.8"/>
  </svg>`
  return L.divIcon({ html: svg, className: '', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -34] })
}

function createHypermarketIcon() {
  const c = PLACE_COLORS.store
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30">
    <circle cx="15" cy="15" r="13" fill="${c}" opacity="0.9" stroke="var(--color-on-accent)" stroke-width="1.5"/>
    <!-- Cart body -->
    <rect x="9" y="11" width="12" height="8" rx="1" fill="var(--color-on-accent)" opacity="0.7"/>
    <line x1="7" y1="11" x2="9" y2="11" stroke="var(--color-on-accent)" stroke-width="1.5"/>
    <!-- Wheels -->
    <circle cx="11" cy="21" r="1.5" fill="var(--color-on-accent)" opacity="0.7"/>
    <circle cx="18" cy="21" r="1.5" fill="var(--color-on-accent)" opacity="0.7"/>
    <text x="15" y="11" text-anchor="middle" font-size="6" font-weight="700" fill="var(--color-on-accent)" font-family="sans-serif">H</text>
  </svg>`
  return L.divIcon({ html: svg, className: '', iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -30] })
}

function createSupermarketIcon() {
  const c = PLACE_COLORS.store
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26">
    <circle cx="13" cy="13" r="11" fill="${c}" opacity="0.9" stroke="var(--color-on-accent)" stroke-width="1.5"/>
    <!-- Bag -->
    <rect x="8" y="11" width="10" height="9" rx="1" fill="var(--color-on-accent)" opacity="0.7"/>
    <path d="M10 11 Q10 8 13 8 Q16 8 16 11" fill="none" stroke="var(--color-on-accent)" stroke-width="1.5"/>
    <text x="13" y="11" text-anchor="middle" font-size="5.5" font-weight="700" fill="var(--color-on-accent)" font-family="sans-serif">S</text>
  </svg>`
  return L.divIcon({ html: svg, className: '', iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -26] })
}

function createLabelIcon(text: string, color: string) {
  return L.divIcon({
    html: `<div style="color:${color};font-size:9px;font-weight:600;letter-spacing:0.04em;white-space:nowrap;text-shadow:0 0 3px var(--color-base),0 0 6px var(--color-base);pointer-events:none;">${text}</div>`,
    className: '',
    iconSize: [80, 12],
    iconAnchor: [40, 0],
  })
}

/* ── Popup content helpers ─────────────────────────────────── */
function LocationPopup({ name, type, color }: { name: string; type: string; color: string }) {
  return (
    <div style={{ minWidth: 130 }}>
      <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 2 }}>{name}</div>
      <div style={{ fontSize: 10, letterSpacing: '0.06em', color, fontWeight: 500 }}>{type}</div>
    </div>
  )
}

interface Props {
  trucks: TruckSummary[]
  onTruckClick: (id: string) => void
}

function VehicleMarker({ truck, onTruckClick }: { truck: TruckSummary; onTruckClick: Props['onTruckClick'] }) {
  const marker = useRef<L.Marker>(null)
  const reduced = useReduceMotion()
  const [initial] = useState<L.LatLngTuple>(() => [truck.latitude, truck.longitude])
  useEffect(() => {
    const pin = marker.current
    if (!pin) return
    const point = pin.getLatLng()
    if (reduced) {
      pin.setLatLng([truck.latitude, truck.longitude])
      return
    }
    const cursor = { lat: point.lat, lng: point.lng }
    const movement = animate(cursor, {
      lat: truck.latitude, lng: truck.longitude, duration: 3000, ease: 'linear',
      onUpdate: () => pin.setLatLng([cursor.lat, cursor.lng]),
    })
    return () => { movement.cancel() }
  }, [truck.latitude, truck.longitude, reduced])
  const active = truck.activeIncident || truck.riskLevel === 'CRITICAL'
  const icon = useMemo(() => truck.vehicleType === 'vessel'
    ? createVesselIcon(truck.riskLevel, active)
    : createTruckIcon(truck.riskLevel, active), [truck.vehicleType, truck.riskLevel, active])
  useEffect(() => {
    const halo = marker.current?.getElement()?.querySelector('.risk-pulse')
    if (!halo || reduced) return
    const pulse = animate(halo, { opacity: [0.55, 0.12], duration: 1000, alternate: true, loop: true, ease: 'inOutSine' })
    return () => { pulse.revert() }
  }, [icon, reduced])
  return (
        <Marker
          ref={marker}
          position={initial}
          title={`${truck.id} · ${truck.name} · View cargo and sensors`}
          icon={icon}
          eventHandlers={{ click: () => onTruckClick(truck.id) }}
        >
          <Popup>
            <div style={{ minWidth: 140 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{truck.id}</span>
                <span style={{ fontSize: 10, letterSpacing: '0.06em', fontWeight: 600, color: RISK_COLORS[truck.riskLevel] }}>
                  {truck.riskLevel}
                </span>
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: 12, marginBottom: 2 }}>
                {truck.temperatureC != null ? truck.temperatureC.toFixed(1) : '—'}°C · {truck.humidityPct ?? '—'}% RH
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: 11, opacity: 0.7 }}>
                {truck.speedKmh} km/h · Score {truck.riskScore}
              </div>
              <button
                onClick={() => onTruckClick(truck.id)}
                style={{ marginTop: 8, fontSize: 11, color: 'var(--color-primary)', letterSpacing: '0.04em', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                VIEW DETAILS →
              </button>
            </div>
          </Popup>
        </Marker>
  )
}

const MapLocations = memo(function MapLocations() {
  return <>
      {/* ── Ports ───────────────────────────────────────────── */}
      {PORTS.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lon]} icon={createPortIcon()}>
          <Tooltip direction="top" offset={[0, -20]} permanent opacity={0.9}>
            <span style={{ fontWeight: 700, fontSize: 10, color: PLACE_COLORS.port, letterSpacing: '0.08em' }}>
              ⚓ {p.name.toUpperCase()}
            </span>
          </Tooltip>
          <Popup>
            <LocationPopup name={p.name} type="SUPPLY PORT" color={PLACE_COLORS.port} />
          </Popup>
        </Marker>
      ))}

      {/* ── Warehouses ──────────────────────────────────────── */}
      {WAREHOUSES.map((wh) => (
        <Marker key={wh.id} position={[wh.lat, wh.lon]} icon={createWarehouseIcon()}>
          <Tooltip direction="top" offset={[0, -34]} opacity={0.95}>
            <LocationPopup name={wh.name} type="COLD STORAGE" color={PLACE_COLORS.warehouse} />
          </Tooltip>
          <Popup><LocationPopup name={wh.name} type="COLD STORAGE WAREHOUSE" color={PLACE_COLORS.warehouse} /></Popup>
        </Marker>
      ))}
      {WAREHOUSES.map((wh) => (
        <Marker key={`${wh.id}-label`} position={[wh.lat - 0.003, wh.lon]} icon={createLabelIcon(wh.id, PLACE_COLORS.warehouse)} interactive={false} />
      ))}

      {/* ── Hypermarkets ────────────────────────────────────── */}
      {HYPERMARKETS.map((h) => (
        <Marker key={h.id} position={[h.lat, h.lon]} icon={createHypermarketIcon()}>
          <Tooltip direction="top" offset={[0, -30]} opacity={0.95}>
            <LocationPopup name={h.name} type="HYPERMARKET" color={PLACE_COLORS.store} />
          </Tooltip>
          <Popup><LocationPopup name={h.name} type="HYPERMARKET" color={PLACE_COLORS.store} /></Popup>
        </Marker>
      ))}
      {HYPERMARKETS.map((h) => (
        <Marker key={`${h.id}-label`} position={[h.lat - 0.0025, h.lon]} icon={createLabelIcon(h.name.split(' ')[0], PLACE_COLORS.store)} interactive={false} />
      ))}

      {/* ── Supermarkets ────────────────────────────────────── */}
      {SUPERMARKETS.map((s) => (
        <Marker key={s.id} position={[s.lat, s.lon]} icon={createSupermarketIcon()}>
          <Tooltip direction="top" offset={[0, -26]} opacity={0.95}>
            <LocationPopup name={s.name} type="SUPERMARKET" color={PLACE_COLORS.store} />
          </Tooltip>
          <Popup><LocationPopup name={s.name} type="SUPERMARKET" color={PLACE_COLORS.store} /></Popup>
        </Marker>
      ))}
      {SUPERMARKETS.map((s) => (
        <Marker key={`${s.id}-label`} position={[s.lat - 0.002, s.lon]} icon={createLabelIcon(s.name.split(' ')[0], PLACE_COLORS.store)} interactive={false} />
      ))}

  </>
})

export function LiveMap({ trucks, onTruckClick }: Props) {
  const { data: routes } = useQuery({
    queryKey: ['mapRoutes'], staleTime: Infinity,
    queryFn: async () => (await apiClient.get<FeatureCollection>('/api/routes/geojson')).data,
  })
  const [viewport] = useState(() => {
    const positions: L.LatLngTuple[] = trucks.flatMap(t =>
      t.latitude != null && t.longitude != null ? [[t.latitude, t.longitude]] : [])
    return positions.length
      ? { bounds: L.latLngBounds(positions), boundsOptions: { padding: L.point(80, 80), maxZoom: 13 } }
      : { center: MAP_CENTER, zoom: MAP_ZOOM }
  })
  return (
    <MapContainer {...viewport} className="h-full w-full" zoomControl={false}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
        maxZoom={19}
        keepBuffer={4}
        updateWhenZooming={false}
      />

      {routes && <GeoJSON data={routes} interactive={false} style={{ color: '#087f89', weight: 3, opacity: 0.72, dashArray: '7 5' }} />}
      <MapLocations />
      {/* ── Trucks — only render markers once GPS is known ────── */}
      {trucks.filter((t) => t.latitude != null && t.longitude != null).map((truck) => (
<<<<<<< Updated upstream
        <VehicleMarker key={truck.id} truck={truck} onTruckClick={onTruckClick} />
=======
        <Marker
          key={truck.id}
          position={[truck.latitude!, truck.longitude!]}
          icon={truck.vehicleType === 'vessel'
            ? createVesselIcon(truck.riskLevel, truck.activeIncident)
            : createTruckIcon(truck.riskLevel, truck.activeIncident)}
          eventHandlers={{ click: () => onTruckClick(truck.id) }}
        >
          <Popup>
            <div style={{ minWidth: 140 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{truck.id}</span>
                <span style={{ fontSize: 10, letterSpacing: '0.06em', fontWeight: 600, color: RISK_COLORS[truck.riskLevel] }}>
                  {truck.riskLevel}
                </span>
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: 12, marginBottom: 2 }}>
                {truck.temperatureC != null ? truck.temperatureC.toFixed(1) : '—'}°C · {truck.humidityPct ?? '—'}% RH
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, opacity: 0.7 }}>
                {truck.speedKmh} km/h · Score {truck.riskScore}
              </div>
              <button
                onClick={() => onTruckClick(truck.id)}
                style={{ marginTop: 8, fontSize: 11, color: 'var(--color-primary)', letterSpacing: '0.04em', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                VIEW DETAILS →
              </button>
            </div>
          </Popup>
        </Marker>
>>>>>>> Stashed changes
      ))}
    </MapContainer>
  )
}
