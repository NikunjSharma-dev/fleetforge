import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Zap, CheckSquare, Square, AlertCircle, BarChart2, Clock, MapPin, User } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import TopBar from '../components/layout/TopBar'
import { PageLoader, EmptyState, StatusBadge, SectionHeader } from '../components/ui'
import { fmtKm } from '../utils/helpers'

export default function DispatchPage() {
  const [selected, setSelected] = useState(new Set())
  const [result, setResult] = useState(null)
  const [optimMode, setOptimMode] = useState('distance')

  const { data: orders, isLoading } = useQuery({
    queryKey: ['dispatchable-orders'],
    queryFn: () =>
      api.get('/orders/', { params: { page: 1, page_size: 50, status: 'confirmed' } })
        .then(r => r.data),
  })

  const { data: drivers } = useQuery({
    queryKey: ['available-drivers'],
    queryFn: () => api.get('/drivers/').then(r => r.data),
  })

  const optimize = useMutation({
    mutationFn: payload => api.post('/dispatch/optimize', payload),
    onSuccess: r => {
      setResult(r.data)
      toast.success(`Optimized ${r.data.total_orders} orders in ${r.data.optimization_time_ms.toFixed(0)}ms`)
    },
    onError: err => toast.error(err.response?.data?.detail || 'Optimization failed'),
  })

  function toggleAll() {
    if (selected.size === orders?.items?.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(orders?.items?.map(o => o.id)))
    }
  }

  function toggle(id) {
    setSelected(s => {
      const ns = new Set(s)
      ns.has(id) ? ns.delete(id) : ns.add(id)
      return ns
    })
  }

  function runOptimize() {
    if (selected.size === 0) return toast.error('Select at least one order')
    optimize.mutate({
      order_ids: Array.from(selected),
      optimization_mode: optimMode,
      max_orders_per_driver: 20,
      respect_capacity: true,
    })
  }

  const driverMap = {}
  drivers?.forEach(d => { driverMap[d.id] = d })

  return (
    <div className="animate-fade-in">
      <TopBar title="Dispatch" />
      <div className="p-6 space-y-6">
        <SectionHeader
          title="Dispatch Optimizer"
          subtitle="Select confirmed orders and run the VRP solver to auto-assign drivers"
          actions={
            <div className="flex items-center gap-3">
              <select
                className="select h-8 text-xs w-36"
                value={optimMode}
                onChange={e => setOptimMode(e.target.value)}
              >
                <option value="distance">Min Distance</option>
                <option value="time">Min Time</option>
                <option value="cost">Min Cost</option>
              </select>
              <button
                className="btn-primary"
                onClick={runOptimize}
                disabled={optimize.isPending || selected.size === 0}
              >
                {optimize.isPending ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Optimizing…
                  </span>
                ) : (
                  <><Zap size={14} /> Run Optimizer ({selected.size})</>
                )}
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Order selection */}
          <div className="lg:col-span-2 card p-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <button onClick={toggleAll} className="text-slate-400 hover:text-slate-200 transition-colors">
                  {selected.size === orders?.items?.length
                    ? <CheckSquare size={16} className="text-brand-400" />
                    : <Square size={16} />
                  }
                </button>
                <span className="text-xs font-medium text-slate-400">
                  Confirmed Orders ({orders?.total ?? 0})
                </span>
              </div>
              {selected.size > 0 && (
                <span className="text-xs text-brand-400">{selected.size} selected</span>
              )}
            </div>

            {isLoading ? <PageLoader /> : !orders?.items?.length ? (
              <EmptyState
                icon={Zap}
                title="No confirmed orders"
                description="Confirm orders from the Orders page to dispatch them"
              />
            ) : (
              <div className="divide-y divide-slate-800/60 max-h-[500px] overflow-y-auto">
                {orders.items.map(order => (
                  <div
                    key={order.id}
                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-slate-800/30 transition-colors
                      ${selected.has(order.id) ? 'bg-brand-500/5' : ''}`}
                    onClick={() => toggle(order.id)}
                  >
                    <div className="mt-0.5 text-slate-400">
                      {selected.has(order.id)
                        ? <CheckSquare size={15} className="text-brand-400" />
                        : <Square size={15} />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-mono text-brand-400">{order.order_number}</span>
                        <StatusBadge status={order.status} />
                        {order.priority > 1 && (
                          <span className={`text-[10px] ${order.priority === 3 ? 'text-red-400' : 'text-amber-400'}`}>
                            {order.priority === 3 ? '🔴 Urgent' : '🟡 High'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300">{order.customer_name}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <MapPin size={10} className="text-slate-600" />
                        <p className="text-[10px] text-slate-500 truncate">{order.delivery_address}, {order.delivery_city}</p>
                      </div>
                    </div>
                    {order.weight_kg && (
                      <span className="text-[10px] text-slate-600 flex-shrink-0">{order.weight_kg}kg</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Driver list / result */}
          <div className="space-y-4">
            <div className="card">
              <p className="text-xs font-medium text-slate-400 mb-3">Available Drivers ({drivers?.filter(d => d.is_available).length ?? 0})</p>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {drivers?.filter(d => d.is_available).slice(0, 8).map(d => (
                  <div key={d.id} className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center text-[10px] font-semibold text-brand-400 flex-shrink-0">
                      {d.full_name[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-300 truncate">{d.full_name}</p>
                      <p className="text-[10px] text-slate-600">{d.phone}</p>
                    </div>
                    <div className="ml-auto w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                  </div>
                ))}
                {!drivers?.filter(d => d.is_available).length && (
                  <p className="text-xs text-slate-600 py-4 text-center">No available drivers</p>
                )}
              </div>
            </div>

            {/* Optimization result */}
            {result && (
              <div className="card animate-slide-up">
                <div className="flex items-center gap-2 mb-3">
                  <Zap size={14} className="text-brand-400" />
                  <p className="text-xs font-medium text-slate-300">Optimization Result</p>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                    <p className="text-lg font-semibold text-white">{result.assignments.length}</p>
                    <p className="text-[10px] text-slate-500">Drivers assigned</p>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                    <p className="text-lg font-semibold text-white">{result.total_orders}</p>
                    <p className="text-[10px] text-slate-500">Orders routed</p>
                  </div>
                </div>

                {result.unassigned_order_ids?.length > 0 && (
                  <div className="flex items-center gap-1.5 text-amber-400 text-xs mb-3 bg-amber-900/20 rounded-lg px-2 py-1.5">
                    <AlertCircle size={12} />
                    {result.unassigned_order_ids.length} orders unassigned
                  </div>
                )}

                <div className="space-y-2 max-h-[220px] overflow-y-auto">
                  {result.assignments.map(a => (
                    <div key={a.driver_id} className="border border-slate-700/60 rounded-lg p-2.5">
                      <div className="flex items-center gap-2 mb-1.5">
                        <User size={12} className="text-brand-400" />
                        <p className="text-xs font-medium text-slate-200 truncate">{a.driver_name}</p>
                      </div>
                      <div className="flex gap-3 text-[10px] text-slate-500">
                        <span className="flex items-center gap-1"><BarChart2 size={10} /> {a.assigned_order_ids.length} orders</span>
                        <span className="flex items-center gap-1"><MapPin size={10} /> {fmtKm(a.estimated_distance_km)}</span>
                        <span className="flex items-center gap-1"><Clock size={10} /> {a.estimated_duration_minutes}m</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
