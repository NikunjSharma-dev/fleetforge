import { useQuery } from '@tanstack/react-query'
import {
  Package, Truck, Users, AlertTriangle,
  TrendingUp, Clock, DollarSign, CheckCircle2,
  ArrowRight
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { Link } from 'react-router-dom'
import api from '../utils/api'
import { StatCard, PageLoader, StatusBadge } from '../components/ui'
import { fmtCurrency, fmtDateTime } from '../utils/helpers'
import TopBar from '../components/layout/TopBar'

const STATUS_COLORS = {
  draft: '#475569', confirmed: '#60a5fa', dispatched: '#a78bfa',
  in_transit: '#fbbf24', arrived: '#22d3ee', delivered: '#34d399',
  failed: '#f87171', cancelled: '#334155',
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/analytics/dashboard').then(r => r.data),
    refetchInterval: 30_000,
  })

  const { data: volume } = useQuery({
    queryKey: ['daily-volume'],
    queryFn: () => api.get('/analytics/orders/daily-volume?days=14').then(r => r.data),
  })

  const { data: breakdown } = useQuery({
    queryKey: ['status-breakdown'],
    queryFn: () => api.get('/analytics/orders/status-breakdown').then(r => r.data),
  })

  const { data: recentOrders } = useQuery({
    queryKey: ['recent-orders'],
    queryFn: () => api.get('/orders/?page=1&page_size=5').then(r => r.data),
  })

  const { data: fleet } = useQuery({
    queryKey: ['fleet-utilization'],
    queryFn: () => api.get('/analytics/fleet/utilization').then(r => r.data),
  })

  if (statsLoading) return <><TopBar title="Dashboard" /><PageLoader /></>

  const s = stats || {}

  return (
    <div className="animate-fade-in">
      <TopBar title="Dashboard" />
      <div className="p-6 space-y-6">

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Orders Today"
            value={s.orders_today ?? '—'}
            sub={`${s.total_orders ?? 0} total`}
            icon={Package}
            color="brand"
          />
          <StatCard
            label="In Transit"
            value={s.orders_in_transit ?? '—'}
            sub={`${s.orders_delivered_today ?? 0} delivered today`}
            icon={Truck}
            color="amber"
          />
          <StatCard
            label="Active Drivers"
            value={`${s.active_drivers ?? 0} / ${s.total_drivers ?? 0}`}
            sub={`${s.available_vehicles ?? 0} vehicles available`}
            icon={Users}
            color="emerald"
          />
          <StatCard
            label="SLA Breaches"
            value={s.sla_breach_count ?? 0}
            sub={`${s.sla_breach_rate ?? 0}% breach rate`}
            icon={AlertTriangle}
            color={s.sla_breach_count > 0 ? 'red' : 'emerald'}
          />
        </div>

        {/* Revenue Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Revenue Today"
            value={fmtCurrency(s.revenue_today)}
            icon={DollarSign}
            color="emerald"
          />
          <StatCard
            label="Revenue This Month"
            value={fmtCurrency(s.revenue_month)}
            icon={TrendingUp}
            color="brand"
          />
          <StatCard
            label="Avg Delivery Time"
            value={s.avg_delivery_time_hours ? `${s.avg_delivery_time_hours.toFixed(1)}h` : '—'}
            icon={Clock}
            color="violet"
          />
          <StatCard
            label="Delivered Today"
            value={s.orders_delivered_today ?? 0}
            icon={CheckCircle2}
            color="cyan"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Area chart: daily volume */}
          <div className="card lg:col-span-2">
            <p className="text-xs font-medium text-slate-400 mb-4">Order Volume — Last 14 Days</p>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={volume || []} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2b5cff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2b5cff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradDelivered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="total" name="Total" stroke="#2b5cff" fill="url(#gradTotal)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="delivered" name="Delivered" stroke="#34d399" fill="url(#gradDelivered)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Pie: status breakdown */}
          <div className="card flex flex-col">
            <p className="text-xs font-medium text-slate-400 mb-4">Orders by Status</p>
            <div className="flex-1 flex flex-col items-center justify-center">
              {breakdown?.length ? (
                <>
                  <ResponsiveContainer width="100%" height={130}>
                    <PieChart>
                      <Pie
                        data={breakdown}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={35}
                        outerRadius={55}
                        paddingAngle={2}
                      >
                        {breakdown.map(entry => (
                          <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#475569'} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1.5 w-full mt-2">
                    {breakdown.slice(0, 4).map(b => (
                      <div key={b.status} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[b.status] || '#475569' }} />
                          <span className="text-slate-400 capitalize">{b.status.replace('_', ' ')}</span>
                        </div>
                        <span className="text-slate-300 font-medium">{b.count}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-600">No data yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent orders */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-medium text-slate-400">Recent Orders</p>
              <Link to="/orders" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors">
                View all <ArrowRight size={11} />
              </Link>
            </div>
            <div className="space-y-2">
              {recentOrders?.items?.length ? recentOrders.items.map(o => (
                <div key={o.id} className="flex items-center justify-between py-2 border-b border-slate-800/60 last:border-0">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-200">{o.order_number}</p>
                    <p className="text-[10px] text-slate-500 truncate">{o.customer_name} · {o.delivery_city}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                    <StatusBadge status={o.status} />
                    <span className="text-[10px] text-slate-600">{fmtDateTime(o.created_at)}</span>
                  </div>
                </div>
              )) : <p className="text-xs text-slate-600 py-4 text-center">No orders yet</p>}
            </div>
          </div>

          {/* Fleet utilization */}
          <div className="card">
            <p className="text-xs font-medium text-slate-400 mb-4">Fleet Utilization</p>
            {fleet?.length ? (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={fleet.slice(0, 6)} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="registration_number" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="utilization_pct" name="Utilization %" fill="#2b5cff" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-600 text-center py-10">No fleet data yet</p>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
