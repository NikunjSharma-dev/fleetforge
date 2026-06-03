import clsx from 'clsx'
import { X, AlertCircle, Loader2 } from 'lucide-react'
import { STATUS_BADGE, VEHICLE_STATUS_COLOR } from '../utils/helpers.js'

// ─── Stat Card ────────────────────────────────────────────────────────────────

export function StatCard({ label, value, sub, icon: Icon, trend, color = 'brand', className }) {
  const colorMap = {
    brand:   'text-brand-400 bg-brand-500/10',
    emerald: 'text-emerald-400 bg-emerald-500/10',
    amber:   'text-amber-400 bg-amber-500/10',
    red:     'text-red-400 bg-red-500/10',
    violet:  'text-violet-400 bg-violet-500/10',
    cyan:    'text-cyan-400 bg-cyan-500/10',
  }

  return (
    <div className={clsx('stat-card animate-slide-up', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium mb-1">{label}</p>
          <p className="text-2xl font-semibold text-white tracking-tight">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
        </div>
        {Icon && (
          <div className={clsx('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', colorMap[color])}>
            <Icon size={18} />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={clsx(
          'text-xs font-medium mt-2',
          trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-slate-500'
        )}>
          {trend > 0 ? '↑' : trend < 0 ? '↓' : '—'} {Math.abs(trend)}% vs last period
        </div>
      )}
    </div>
  )
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

export function StatusBadge({ status }) {
  const cls = STATUS_BADGE[status] || 'badge-draft'
  return (
    <span className={clsx('badge', cls)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {status?.replace('_', ' ')}
    </span>
  )
}

export function VehicleStatusBadge({ status }) {
  const cls = VEHICLE_STATUS_COLOR[status] || 'bg-slate-800 text-slate-400'
  return (
    <span className={clsx('badge', cls)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {status?.replace('_', ' ')}
    </span>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

export function Spinner({ size = 20, className }) {
  return (
    <Loader2
      size={size}
      className={clsx('animate-spin text-brand-400', className)}
    />
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64 w-full">
      <div className="flex flex-col items-center gap-3">
        <Spinner size={28} />
        <p className="text-sm text-slate-500">Loading…</p>
      </div>
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mb-4">
          <Icon size={22} className="text-slate-500" />
        </div>
      )}
      <p className="text-sm font-medium text-slate-300 mb-1">{title}</p>
      {description && <p className="text-xs text-slate-500 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={clsx('relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full animate-slide-up', width)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 transition-colors">
            <X size={16} className="text-slate-400" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Form Field ───────────────────────────────────────────────────────────────

export function FormField({ label, error, required, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-medium text-slate-400">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle size={11} /> {error}
        </p>
      )}
    </div>
  )
}

// ─── Priority Pill ────────────────────────────────────────────────────────────

export function PriorityBadge({ priority }) {
  const map = {
    1: { label: 'Normal', cls: 'bg-slate-800 text-slate-400' },
    2: { label: 'High',   cls: 'bg-amber-900/50 text-amber-300' },
    3: { label: 'Urgent', cls: 'bg-red-900/50 text-red-300' },
  }
  const { label, cls } = map[priority] || map[1]
  return <span className={clsx('badge', cls)}>{label}</span>
}

// ─── Section Header ───────────────────────────────────────────────────────────

export function SectionHeader({ title, subtitle, actions }) {
  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        <h2 className="page-title">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
