import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Users, Star, Phone, Mail, Truck } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import TopBar from '../components/layout/TopBar'
import { PageLoader, EmptyState, Modal, FormField, SectionHeader } from '../components/ui'
import { fmtDate, fmtRelative, initials, avatarColor } from '../utils/helpers'
import clsx from 'clsx'

function CreateDriverModal({ open, onClose }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    full_name: '', phone: '', email: '',
    license_number: '', license_expiry: '', license_class: '',
    shift_start: '08:00', shift_end: '18:00',
  })

  const create = useMutation({
    mutationFn: data => api.post('/drivers/', data),
    onSuccess: () => { qc.invalidateQueries(['drivers']); toast.success('Driver added!'); onClose() },
    onError: err => toast.error(err.response?.data?.detail || 'Failed'),
  })

  function set(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  function submit(e) {
    e.preventDefault()
    create.mutate({
      ...form,
      license_expiry: new Date(form.license_expiry).toISOString(),
    })
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Driver">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Full name" required>
            <input className="input" value={form.full_name} onChange={set('full_name')} required />
          </FormField>
          <FormField label="Phone" required>
            <input className="input" value={form.phone} onChange={set('phone')} required />
          </FormField>
        </div>
        <FormField label="Email">
          <input className="input" type="email" value={form.email} onChange={set('email')} />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="License number" required>
            <input className="input" value={form.license_number} onChange={set('license_number')} required />
          </FormField>
          <FormField label="License class">
            <input className="input" placeholder="LMV, HMV…" value={form.license_class} onChange={set('license_class')} />
          </FormField>
        </div>
        <FormField label="License expiry" required>
          <input className="input" type="date" value={form.license_expiry} onChange={set('license_expiry')} required />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Shift start">
            <input className="input" type="time" value={form.shift_start} onChange={set('shift_start')} />
          </FormField>
          <FormField label="Shift end">
            <input className="input" type="time" value={form.shift_end} onChange={set('shift_end')} />
          </FormField>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Adding…' : 'Add Driver'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function DriversPage() {
  const [showCreate, setShowCreate] = useState(false)
  const qc = useQueryClient()

  const { data: drivers, isLoading } = useQuery({
    queryKey: ['drivers'],
    queryFn: () => api.get('/drivers/').then(r => r.data),
  })

  const toggleAvailable = useMutation({
    mutationFn: ({ id, is_available }) => api.patch(`/drivers/${id}`, { is_available }),
    onSuccess: () => qc.invalidateQueries(['drivers']),
  })

  const deactivate = useMutation({
    mutationFn: id => api.delete(`/drivers/${id}`),
    onSuccess: () => { qc.invalidateQueries(['drivers']); toast.success('Driver deactivated') },
  })

  if (isLoading) return <><TopBar title="Drivers" /><PageLoader /></>

  return (
    <div className="animate-fade-in">
      <TopBar title="Drivers" />
      <div className="p-6">
        <SectionHeader
          title="Drivers"
          subtitle={`${drivers?.length ?? 0} registered`}
          actions={
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={15} /> Add Driver
            </button>
          }
        />

        {!drivers?.length ? (
          <div className="card">
            <EmptyState icon={Users} title="No drivers yet" description="Add your first driver to start dispatching"
              action={<button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={14}/> Add Driver</button>} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {drivers.map(driver => (
              <div key={driver.id} className="card hover:border-slate-700 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={clsx(
                      'w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-sm font-semibold text-white flex-shrink-0',
                      avatarColor(driver.full_name)
                    )}>
                      {initials(driver.full_name)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-200">{driver.full_name}</p>
                      <p className="text-xs text-slate-500">{driver.license_class || 'LMV'} · {driver.license_number}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleAvailable.mutate({ id: driver.id, is_available: !driver.is_available })}
                    className={clsx(
                      'w-2.5 h-2.5 rounded-full transition-colors cursor-pointer flex-shrink-0 mt-1',
                      driver.is_available ? 'bg-emerald-400' : 'bg-amber-400'
                    )}
                    title={driver.is_available ? 'Mark unavailable' : 'Mark available'}
                  />
                </div>

                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Phone size={11} />
                    <span>{driver.phone}</span>
                  </div>
                  {driver.email && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Mail size={11} />
                      <span className="truncate">{driver.email}</span>
                    </div>
                  )}
                  {driver.vehicle_id && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Truck size={11} />
                      <span>Vehicle assigned</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                  <div className="bg-slate-800/60 rounded-lg py-2">
                    <p className="text-sm font-medium text-white">{driver.total_deliveries}</p>
                    <p className="text-[10px] text-slate-500">Deliveries</p>
                  </div>
                  <div className="bg-slate-800/60 rounded-lg py-2">
                    <div className="flex items-center justify-center gap-0.5">
                      <Star size={10} className="text-amber-400 fill-amber-400" />
                      <p className="text-sm font-medium text-white">{driver.rating?.toFixed(1)}</p>
                    </div>
                    <p className="text-[10px] text-slate-500">Rating</p>
                  </div>
                  <div className="bg-slate-800/60 rounded-lg py-2">
                    <p className={clsx('text-sm font-medium', driver.is_active ? 'text-emerald-400' : 'text-red-400')}>
                      {driver.is_active ? 'Active' : 'Off'}
                    </p>
                    <p className="text-[10px] text-slate-500">Status</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-600 border-t border-slate-800 pt-3">
                  <span>License expires {fmtDate(driver.license_expiry)}</span>
                  {driver.shift_start && (
                    <span>{driver.shift_start}–{driver.shift_end}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CreateDriverModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
