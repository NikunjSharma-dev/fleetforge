import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Sidebar from './Sidebar'
import { useAuthStore } from '../../store/authStore'

const PAGE_TITLES = {
  '/dashboard':  'Dashboard',
  '/orders':     'Orders',
  '/dispatch':   'Dispatch',
  '/tracking':   'Live Tracking',
  '/drivers':    'Drivers',
  '/fleet':      'Fleet',
  '/hubs':       'Hubs',
  '/analytics':  'Analytics',
  '/settings':   'Settings',
}

export default function AppLayout() {
  const location = useLocation()
  const hydrate = useAuthStore(s => s.hydrate)

  useEffect(() => {
    hydrate()
  }, [])

  const title = PAGE_TITLES[location.pathname] || 'FleetForge'

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />
      <div
        className="flex-1 flex flex-col min-h-screen"
        style={{ marginLeft: 'var(--nav-width)' }}
      >
        <main className="flex-1 overflow-y-auto">
          <Outlet context={{ title }} />
        </main>
      </div>
    </div>
  )
}
