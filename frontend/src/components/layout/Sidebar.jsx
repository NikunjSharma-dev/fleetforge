import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, Truck, Users, MapPin,
  Navigation, BarChart3, Settings, LogOut, Zap,
  Warehouse, Map
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { initials, avatarColor } from '../../utils/helpers'
import clsx from 'clsx'

const NAV_SECTIONS = [
  {
    label: 'Operations',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/orders',    icon: Package,         label: 'Orders' },
      { to: '/dispatch',  icon: Zap,             label: 'Dispatch' },
      { to: '/tracking',  icon: Navigation,      label: 'Live Tracking' },
    ],
  },
  {
    label: 'Resources',
    items: [
      { to: '/drivers', icon: Users,     label: 'Drivers' },
      { to: '/fleet',   icon: Truck,     label: 'Fleet' },
      { to: '/hubs',    icon: Warehouse, label: 'Hubs' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/analytics', icon: BarChart3, label: 'Analytics' },
      { to: '/settings',  icon: Settings,  label: 'Settings' },
    ],
  },
]

export default function Sidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <aside className="fixed inset-y-0 left-0 w-[var(--nav-width)] bg-slate-900 border-r border-slate-800 flex flex-col z-30">
      {/* Logo */}
      <div className="h-[var(--topbar-h)] flex items-center px-5 border-b border-slate-800 gap-3 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center flex-shrink-0">
          <Truck size={16} className="text-white" />
        </div>
        <span className="font-display text-white font-semibold text-base tracking-tight" style={{ fontFamily: 'Syne, sans-serif' }}>
          FleetForge
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {NAV_SECTIONS.map(section => (
          <div key={section.label}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-600 px-3 mb-1.5">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map(({ to, icon: Icon, label }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      clsx('nav-item', isActive && 'active')
                    }
                  >
                    <Icon size={16} className="flex-shrink-0" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-800/60 transition-colors group">
          <div className={clsx(
            'w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center text-xs font-semibold text-white flex-shrink-0',
            avatarColor(user?.full_name || '')
          )}>
            {initials(user?.full_name || 'U')}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-200 truncate">{user?.full_name}</p>
            <p className="text-[10px] text-slate-500 capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>
          <button
            onClick={handleLogout}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-slate-700"
            title="Logout"
          >
            <LogOut size={13} className="text-slate-400" />
          </button>
        </div>
      </div>
    </aside>
  )
}
