import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { TrendingUp, AlertTriangle, Clock, DollarSign } from 'lucide-react'
import api from '../utils/api'
import TopBar from '../components/layout/TopBar'
import { StatCard, PageLoader } from '../components/ui'
import { fmtCurrency } from '../utils/helpers'

const STATUS_COLORS = {
  draft: '#475569', confirmed: '#60a5fa', dispatched: '#a78bfa',
  in_transit: '#fbbf24', arrived: '#22d3ee', delivered: '#34d399',
  failed: '#f87171', cancelled: '#334155',
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  )
}

export default function AnalyticsPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/analytics/dashboard').then(r => r.data),
  })

  const { data: volume } = useQuery({
    queryKey: ['daily-volume-30'],
    queryFn: () => api.get('/analytics/orders/daily-volume?days=30').then(r => r.data),
  })

  const { data: breakdown } = useQuery({
    queryKey: ['status-breakdown'],
    queryFn: () => api.get('/analytics/orders/status-breakdown').then(r => r.data),
  })

  const { data: fleet } = useQuery({
    queryKey: ['fleet-utilization'],
    queryFn: () => api.get('/analytics/fleet/utilization').then(r => r.data),
  })

  if (isLoading) return <><TopBar title="Analytics" /><PageLoader /></>

  const s = stats || {}

  return (
    <div className="animate-fade-in">
      <TopBar title="Analytics" />
      <div className="p-6 space-y-6">
        <div>
          <h2 className="page-title mb-1">Analytics</h2>
          <p className="text-xs text-slate-500">Operational intelligence for your logistics network</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Monthly Revenue" value={fmtCurrency(s.revenue_month)} icon={DollarSign} color="emerald" />
          <StatCard label="SLA Breach Rate" value={`${s.sla_breach_rate ?? 0}%`} icon={AlertTriangle}
            color={s.sla_breach_rate > 5 ? 'red' : 'emerald'} />
          <StatCard label="Avg Delivery Time" value={s.avg_delivery_time_hours ? `${s.avg_delivery_time_hours.toFixed(1)}h` : '—'}
            icon={Clock} color="violet" />
          <StatCard label="Fleet Utilization" value={
            fleet?.length
              ? `${(fleet.reduce((s, v) => s + v.utilization_pct, 0) / fleet.length).toFixed(0)}%`
              : '—'
          } icon={TrendingUp} color="brand" />
        </div>

        {/* Charts row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card">
            <p className="text-xs font-medium text-slate-400 mb-4">Daily Order Volume — 30 Days</p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={volume || []} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false}
                  tickFormatter={v => v?.slice(5)} />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="total" name="Total" stroke="#2b5cff" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="delivered" name="Delivered" stroke="#34d399" strokeWidth={2} dot={false} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <p className="text-xs font-medium text-slate-400 mb-4">Order Status Distribution</p>
            {breakdown?.length ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie data={breakdown} dataKey="count" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2}>
                      {breakdown.map(entry => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#475569'} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 flex-1">
                  {breakdown.map(b => (
                    <div key={b.status} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[b.status] || '#475569' }} />
                        <span className="text-slate-400 capitalize">{b.status.replace('_', ' ')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300 font-medium">{b.count}</span>
                        <span className="text-slate-600">{b.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : <p className="text-xs text-slate-600 text-center py-10">No data</p>}
          </div>
        </div>

        {/* Fleet utilization bar chart */}
        {fleet?.length > 0 && (
          <div className="card">
            <p className="text-xs font-medium text-slate-400 mb-4">Fleet Utilization by Vehicle</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={fleet} margin={{ top: 0, right: 0, bottom: 20, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="registration_number" tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} unit="%" />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="utilization_pct" name="Utilization %" radius={[4, 4, 0, 0]}>
                  {fleet.map((entry, i) => (
                    <Cell key={i} fill={entry.utilization_pct > 80 ? '#34d399' : entry.utilization_pct > 50 ? '#2b5cff' : '#475569'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
