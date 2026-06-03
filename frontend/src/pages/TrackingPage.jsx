import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigation, Wifi, WifiOff, MapPin, Zap } from 'lucide-react'
import api from '../utils/api'
import { useAuthStore } from '../store/authStore'
import TopBar from '../components/layout/TopBar'
import { fmtRelative } from '../utils/helpers'

function DriverDot({ driver, selected, onClick }) {
  // Map lat/lon to canvas-like percentages within India bounding box
  // lat: 8–35, lon: 68–97
  const latRange = [8, 35], lonRange = [68, 97]
  const x = ((driver.longitude - lonRange[0]) / (lonRange[1] - lonRange[0])) * 100
  const y = 100 - ((driver.latitude - latRange[0]) / (latRange[1] - latRange[0])) * 100
  const clampedX = Math.max(2, Math.min(96, x))
  const clampedY = Math.max(2, Math.min(96, y))

  return (
    <div
      className={`absolute cursor-pointer transition-transform hover:scale-110 ${selected ? 'z-10' : 'z-0'}`}
      style={{ left: `${clampedX}%`, top: `${clampedY}%`, transform: 'translate(-50%, -50%)' }}
      onClick={() => onClick(driver)}
    >
      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold
        ${driver.is_available ? 'bg-emerald-500 border-emerald-300' : 'bg-brand-500 border-brand-300'}
        ${selected ? 'ring-2 ring-white ring-offset-1 ring-offset-transparent' : ''}
        shadow-lg`}
      >
        {driver.full_name?.[0] ?? '?'}
      </div>
      {!driver.is_available && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full border border-slate-900 animate-pulse" />
      )}
      {selected && (
        <div className="absolute top-9 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[10px] text-white whitespace-nowrap shadow-xl z-20">
          {driver.full_name}
        </div>
      )}
    </div>
  )
}

export default function TrackingPage() {
  const tenantId = useAuthStore(s => s.tenantId)
  const [wsStatus, setWsStatus] = useState('disconnected')
  const [liveEvents, setLiveEvents] = useState([])
  const [selectedDriver, setSelectedDriver] = useState(null)
  const wsRef = useRef(null)

  const { data: drivers, refetch } = useQuery({
    queryKey: ['live-drivers'],
    queryFn: () => api.get('/tracking/drivers/live').then(r => r.data),
    refetchInterval: 15_000,
  })

  // WebSocket connection
  useEffect(() => {
    if (!tenantId) return

    const wsBase = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'
    const ws = new WebSocket(`${wsBase}/api/v1/tracking/ws/${tenantId}`)
    wsRef.current = ws

    ws.onopen = () => setWsStatus('connected')
    ws.onclose = () => setWsStatus('disconnected')
    ws.onerror = () => setWsStatus('error')

    ws.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data)
        if (data.type === 'gps_update') {
          setLiveEvents(prev => [data, ...prev].slice(0, 20))
          refetch()
        }
      } catch (_) {}
    }

    // Keepalive
    const ping = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) ws.send('ping')
    }, 25_000)

    return () => {
      clearInterval(ping)
      ws.close()
    }
  }, [tenantId])

  const wsColor = {
    connected: 'text-emerald-400',
    disconnected: 'text-slate-500',
    error: 'text-red-400',
  }[wsStatus]

  const activeCount = drivers?.filter(d => !d.is_available)?.length ?? 0
  const totalCount = drivers?.length ?? 0

  return (
    <div className="animate-fade-in">
      <TopBar title="Live Tracking" />
      <div className="p-6 space-y-4">

        {/* Status bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="card-sm flex items-center gap-2 py-2">
              {wsStatus === 'connected'
                ? <Wifi size={14} className="text-emerald-400" />
                : <WifiOff size={14} className="text-slate-500" />
              }
              <span className={`text-xs font-medium capitalize ${wsColor}`}>
                {wsStatus}
              </span>
            </div>
            <div className="text-xs text-slate-500">
              <span className="text-white font-medium">{activeCount}</span> active ·{' '}
              <span className="text-white font-medium">{totalCount}</span> total drivers
            </div>
          </div>
          <div className="text-xs text-slate-600">
            Updates every 15s
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Map panel */}
          <div className="lg:col-span-2 card p-0 overflow-hidden" style={{ minHeight: 480 }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Navigation size={14} className="text-brand-400" />
                <span className="text-xs font-medium text-slate-300">Driver Map</span>
              </div>
              <span className="text-[10px] text-slate-600">Simulated positions</span>
            </div>

            {/* SVG map background */}
            <div className="relative w-full h-[420px] bg-slate-900 overflow-hidden">
              {/* Grid lines */}
              <svg className="absolute inset-0 w-full h-full opacity-10" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#475569" strokeWidth="0.5"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>

              {/* India outline shape (simplified decorative) */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                <MapPin size={200} className="text-brand-400" />
              </div>

              {/* Compass */}
              <div className="absolute top-3 right-3 text-[10px] text-slate-600 font-mono">
                <div className="text-center">N</div>
                <div className="flex gap-2"><span>W</span><span>E</span></div>
                <div className="text-center">S</div>
              </div>

              {/* Driver dots */}
              {drivers?.map(driver => (
                <DriverDot
                  key={driver.driver_id}
                  driver={{
                    ...driver,
                    // Demo: scatter drivers around India if no coords
                    latitude: driver.latitude || 18 + Math.random() * 10,
                    longitude: driver.longitude || 74 + Math.random() * 12,
                  }}
                  selected={selectedDriver?.driver_id === driver.driver_id}
                  onClick={setSelectedDriver}
                />
              ))}

              {!drivers?.length && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                  <Navigation size={32} className="text-slate-700" />
                  <p className="text-xs text-slate-600">No active drivers</p>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Selected driver info */}
            {selectedDriver && (
              <div className="card animate-slide-up">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-brand-500/20 flex items-center justify-center text-sm font-bold text-brand-400">
                    {selectedDriver.full_name?.[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{selectedDriver.full_name}</p>
                    <p className="text-xs text-slate-500">{selectedDriver.phone}</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className={selectedDriver.is_available ? 'text-emerald-400' : 'text-amber-400'}>
                      {selectedDriver.is_available ? 'Available' : 'On delivery'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Last ping</span>
                    <span className="text-slate-300">{fmtRelative(selectedDriver.last_ping_at)}</span>
                  </div>
                  {selectedDriver.latitude && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Coordinates</span>
                      <span className="font-mono text-slate-300 text-[10px]">
                        {selectedDriver.latitude?.toFixed(4)}, {selectedDriver.longitude?.toFixed(4)}
                      </span>
                    </div>
                  )}
                </div>
                <button
                  className="btn-ghost w-full justify-center mt-2 text-xs"
                  onClick={() => setSelectedDriver(null)}
                >
                  Deselect
                </button>
              </div>
            )}

            {/* All drivers list */}
            <div className="card">
              <p className="text-xs font-medium text-slate-400 mb-3">All Drivers</p>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {drivers?.length ? drivers.map(d => (
                  <div
                    key={d.driver_id}
                    className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-colors
                      ${selectedDriver?.driver_id === d.driver_id ? 'bg-brand-500/10' : 'hover:bg-slate-800/50'}`}
                    onClick={() => setSelectedDriver(d)}
                  >
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${d.is_available ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-300 truncate">{d.full_name}</p>
                      <p className="text-[10px] text-slate-600">{fmtRelative(d.last_ping_at)}</p>
                    </div>
                  </div>
                )) : (
                  <p className="text-xs text-slate-600 text-center py-6">No drivers online</p>
                )}
              </div>
            </div>

            {/* Live event feed */}
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Zap size={13} className="text-brand-400" />
                <p className="text-xs font-medium text-slate-400">Live Events</p>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {liveEvents.length ? liveEvents.map((ev, i) => (
                  <div key={i} className="text-[10px] text-slate-500 border-l-2 border-brand-500/30 pl-2">
                    <p className="text-slate-400">{ev.type?.replace('_', ' ')}</p>
                    {ev.geofence_triggered && (
                      <p className="text-emerald-400">Geofence triggered!</p>
                    )}
                  </div>
                )) : (
                  <p className="text-[10px] text-slate-600">Waiting for GPS pings…</p>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
