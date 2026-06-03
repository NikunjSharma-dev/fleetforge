import { useQuery } from '@tanstack/react-query'
import { Building2, Shield, Bell, Database, Key } from 'lucide-react'
import api from '../utils/api'
import { useAuthStore } from '../store/authStore'
import TopBar from '../components/layout/TopBar'

function Section({ title, icon: Icon, children }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-800">
        <Icon size={15} className="text-brand-400" />
        <h3 className="text-sm font-medium text-slate-200">{title}</h3>
      </div>
      {children}
    </div>
  )
}

function SettingRow({ label, description, value }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-800/60 last:border-0">
      <div>
        <p className="text-xs font-medium text-slate-300">{label}</p>
        {description && <p className="text-[10px] text-slate-600 mt-0.5">{description}</p>}
      </div>
      <div className="text-xs text-slate-400 font-mono ml-4 text-right flex-shrink-0">{value}</div>
    </div>
  )
}

export default function SettingsPage() {
  const user = useAuthStore(s => s.user)
  const tenantId = useAuthStore(s => s.tenantId)

  const { data: tenant } = useQuery({
    queryKey: ['tenant'],
    queryFn: () => api.get('/tenants/me').then(r => r.data),
  })

  return (
    <div className="animate-fade-in">
      <TopBar title="Settings" />
      <div className="p-6 space-y-4 max-w-2xl">
        <div>
          <h2 className="page-title mb-1">Settings</h2>
          <p className="text-xs text-slate-500">Workspace and account configuration</p>
        </div>

        <Section title="Organisation" icon={Building2}>
          <SettingRow label="Name" value={tenant?.name || '—'} />
          <SettingRow label="Slug" value={tenant?.slug || '—'} />
          <SettingRow label="Plan" value={<span className="badge bg-brand-500/10 text-brand-400 capitalize">{tenant?.plan || 'starter'}</span>} />
          <SettingRow label="Status" value={
            <span className={`badge ${tenant?.is_active ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
              {tenant?.is_active ? 'Active' : 'Inactive'}
            </span>
          } />
        </Section>

        <Section title="Your Account" icon={Shield}>
          <SettingRow label="Full name" value={user?.full_name || '—'} />
          <SettingRow label="Email" value={user?.email || '—'} />
          <SettingRow label="Role" value={<span className="capitalize">{user?.role?.replace('_', ' ')}</span>} />
        </Section>

        <Section title="Tenant IDs" icon={Key}>
          <SettingRow
            label="Tenant ID"
            description="Used in Power BI RLS and WebSocket URL"
            value={<span className="text-[10px]">{tenantId}</span>}
          />
          <SettingRow
            label="WebSocket URL"
            description="For live GPS tracking integration"
            value={<span className="text-[10px] truncate max-w-[200px] block">/api/v1/tracking/ws/{tenantId}</span>}
          />
        </Section>

        <Section title="Tech Stack" icon={Database}>
          <SettingRow label="Backend" value="FastAPI + Python 3.12" />
          <SettingRow label="Database" value="PostgreSQL 16 + PostGIS 3.4" />
          <SettingRow label="Optimizer" value="Pandas + Greedy VRP" />
          <SettingRow label="Queue" value="Celery + Redis 7" />
          <SettingRow label="Auth" value="JWT (RS256) + OAuth2" />
          <SettingRow label="Frontend" value="React 18 + Vite + Tailwind" />
        </Section>
      </div>
    </div>
  )
}
