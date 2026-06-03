import { Bell, Search } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

export default function TopBar({ title }) {
  const user = useAuthStore(s => s.user)

  return (
    <header className="h-[var(--topbar-h)] flex items-center justify-between px-6 border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-20">
      <div className="flex items-center gap-4">
        {title && (
          <h1 className="page-title">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Global search */}
        <div className="relative hidden md:block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            className="input pl-9 w-56 h-8 text-xs"
            placeholder="Search orders, drivers…"
          />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-slate-800 transition-colors">
          <Bell size={16} className="text-slate-400" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-brand-500 rounded-full" />
        </button>
      </div>
    </header>
  )
}
