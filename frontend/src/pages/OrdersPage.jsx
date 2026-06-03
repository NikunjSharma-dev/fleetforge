import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Filter, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import TopBar from '../components/layout/TopBar'
import {
  PageLoader, EmptyState, StatusBadge, PriorityBadge,
  Modal, FormField, SectionHeader
} from '../components/ui'
import { fmtDate, fmtCurrency } from '../utils/helpers'

const STATUSES = ['', 'draft', 'confirmed', 'dispatched', 'in_transit', 'arrived', 'delivered', 'failed', 'cancelled']

function CreateOrderModal({ open, onClose }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    customer_name: '', customer_phone: '', delivery_address: '',
    delivery_city: '', weight_kg: '', priority: 1,
    delivery_fee: '', currency: 'USD', notes: '',
  })

  const create = useMutation({
    mutationFn: data => api.post('/orders/', data),
    onSuccess: () => {
      qc.invalidateQueries(['orders'])
      qc.invalidateQueries(['dashboard-stats'])
      toast.success('Order created!')
      onClose()
    },
    onError: err => toast.error(err.response?.data?.detail || 'Failed to create order'),
  })

  function set(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  function submit(e) {
    e.preventDefault()
    create.mutate({
      ...form,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : undefined,
      delivery_fee: form.delivery_fee ? Number(form.delivery_fee) : undefined,
      priority: Number(form.priority),
    })
  }

  return (
    <Modal open={open} onClose={onClose} title="New Order" width="max-w-xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Customer name" required>
            <input className="input" value={form.customer_name} onChange={set('customer_name')} required />
          </FormField>
          <FormField label="Phone">
            <input className="input" value={form.customer_phone} onChange={set('customer_phone')} />
          </FormField>
        </div>
        <FormField label="Delivery address" required>
          <input className="input" value={form.delivery_address} onChange={set('delivery_address')} required />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="City" required>
            <input className="input" value={form.delivery_city} onChange={set('delivery_city')} required />
          </FormField>
          <FormField label="Priority">
            <select className="select" value={form.priority} onChange={set('priority')}>
              <option value={1}>Normal</option>
              <option value={2}>High</option>
              <option value={3}>Urgent</option>
            </select>
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="Weight (kg)">
            <input className="input" type="number" step="0.1" value={form.weight_kg} onChange={set('weight_kg')} />
          </FormField>
          <FormField label="Fee">
            <input className="input" type="number" step="0.01" value={form.delivery_fee} onChange={set('delivery_fee')} />
          </FormField>
          <FormField label="Currency">
            <select className="select" value={form.currency} onChange={set('currency')}>
              <option>USD</option><option>EUR</option><option>GBP</option><option>INR</option>
            </select>
          </FormField>
        </div>
        <FormField label="Notes">
          <textarea className="input resize-none h-16" value={form.notes} onChange={set('notes')} />
        </FormField>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create Order'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function OrdersPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['orders', page, status, search],
    queryFn: () =>
      api.get('/orders/', {
        params: {
          page,
          page_size: 15,
          ...(status && { status }),
          ...(search && { search }),
        },
      }).then(r => r.data),
    keepPreviousData: true,
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/orders/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries(['orders'])
      qc.invalidateQueries(['dashboard-stats'])
      toast.success('Status updated')
    },
    onError: err => toast.error(err.response?.data?.detail || 'Invalid transition'),
  })

  return (
    <div className="animate-fade-in">
      <TopBar title="Orders" />
      <div className="p-6">
        <SectionHeader
          title="Orders"
          subtitle={data ? `${data.total} total orders` : ''}
          actions={
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={15} /> New Order
            </button>
          }
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              className="input pl-8 h-8 w-56 text-xs"
              placeholder="Search order, customer…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
          </div>
          <div className="flex items-center gap-1">
            <Filter size={13} className="text-slate-500" />
            <select
              className="select h-8 text-xs w-36"
              value={status}
              onChange={e => { setStatus(e.target.value); setPage(1) }}
            >
              {STATUSES.map(s => (
                <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="card p-0 overflow-hidden">
          {isLoading ? (
            <PageLoader />
          ) : !data?.items?.length ? (
            <EmptyState
              icon={Package}
              title="No orders found"
              description="Create your first order to get started"
              action={
                <button className="btn-primary" onClick={() => setShowCreate(true)}>
                  <Plus size={14} /> New Order
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {['Order #', 'Customer', 'Destination', 'Status', 'Priority', 'Fee', 'Created', 'Actions'].map(h => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map(order => (
                    <tr key={order.id} className="table-row">
                      <td className="table-cell font-mono text-xs text-brand-400">{order.order_number}</td>
                      <td className="table-cell">
                        <p className="text-slate-200 text-xs">{order.customer_name}</p>
                        {order.customer_phone && (
                          <p className="text-slate-500 text-[10px]">{order.customer_phone}</p>
                        )}
                      </td>
                      <td className="table-cell">
                        <p className="text-slate-300 text-xs truncate max-w-[160px]">{order.delivery_address}</p>
                        <p className="text-slate-500 text-[10px]">{order.delivery_city}</p>
                      </td>
                      <td className="table-cell"><StatusBadge status={order.status} /></td>
                      <td className="table-cell"><PriorityBadge priority={order.priority} /></td>
                      <td className="table-cell text-xs">
                        {order.delivery_fee ? fmtCurrency(order.delivery_fee, order.currency) : '—'}
                      </td>
                      <td className="table-cell text-xs text-slate-500">{fmtDate(order.created_at)}</td>
                      <td className="table-cell">
                        {order.status === 'draft' && (
                          <button
                            className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                            onClick={() => updateStatus.mutate({ id: order.id, status: 'confirmed' })}
                          >
                            Confirm
                          </button>
                        )}
                        {order.status === 'confirmed' && (
                          <button
                            className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
                            onClick={() => updateStatus.mutate({ id: order.id, status: 'dispatched' })}
                          >
                            Dispatch
                          </button>
                        )}
                        {order.status === 'dispatched' && (
                          <button
                            className="text-xs text-amber-400 hover:text-amber-300 transition-colors"
                            onClick={() => updateStatus.mutate({ id: order.id, status: 'in_transit' })}
                          >
                            In Transit
                          </button>
                        )}
                        {order.status === 'in_transit' && (
                          <button
                            className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                            onClick={() => updateStatus.mutate({ id: order.id, status: 'delivered' })}
                          >
                            Delivered
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-xs text-slate-500">
              Page {data.page} of {data.total_pages} · {data.total} orders
            </p>
            <div className="flex gap-2">
              <button
                className="btn-secondary h-8 px-3 text-xs"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >Previous</button>
              <button
                className="btn-secondary h-8 px-3 text-xs"
                disabled={page === data.total_pages}
                onClick={() => setPage(p => p + 1)}
              >Next</button>
            </div>
          </div>
        )}
      </div>

      <CreateOrderModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
