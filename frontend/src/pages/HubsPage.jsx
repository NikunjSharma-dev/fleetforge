import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Warehouse, MapPin, Phone } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import TopBar from '../components/layout/TopBar'
import { PageLoader, EmptyState, Modal, FormField, SectionHeader } from '../components/ui'
import clsx from 'clsx'

const HUB_COLORS = {
  warehouse: 'bg-brand-500/10 text-brand-400',
  distribution_center: 'bg-violet-500/10 text-violet-400',
  pickup_point: 'bg-emerald-500/10 text-emerald-400',
  cross_dock: 'bg-amber-500/10 text-amber-400',
}

function CreateHubModal({ open, onClose }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    name: '', hub_type: 'warehouse', address: '', city: '',
    country: 'India', latitude: '', longitude: '',
    contact_name: '', contact_phone: '', geofence_radius_meters: 200,
  })

  const create = useMutation({
    mutationFn: d => api.post('/hubs/', d),
    onSuccess: () => { qc.invalidateQueries(['hubs']); toast.success('Hub created!'); onClose() },
    onError: err => toast.error(err.response?.data?.detail || 'Failed'),
  })

  function set(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }
  function submit(e) {
    e.preventDefault()
    create.mutate({ ...form, latitude: Number(form.latitude), longitude: Number(form.longitude), geofence_radius_meters: Number(form.geofence_radius_meters) })
  }

  return (
    <Modal open={open} onClose={onClose} title="Create Hub" width="max-w-xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Hub name" required>
            <input className="input" value={form.name} onChange={set('name')} required />
          </FormField>
          <FormField label="Hub type">
            <select className="select" value={form.hub_type} onChange={set('hub_type')}>
              {['warehouse','distribution_center','pickup_point','cross_dock'].map(t => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField label="Address" required>
          <input className="input" value={form.address} onChange={set('address')} required />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="City" required>
            <input className="input" value={form.city} onChange={set('city')} required />
          </FormField>
          <FormField label="Country">
            <input className="input" value={form.country} onChange={set('country')} />
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="Latitude" required>
            <input className="input" type="number" step="0.0001" value={form.latitude} onChange={set('latitude')} required />
          </FormField>
          <FormField label="Longitude" required>
            <input className="input" type="number" step="0.0001" value={form.longitude} onChange={set('longitude')} required />
          </FormField>
          <FormField label="Geofence (m)">
            <input className="input" type="number" value={form.geofence_radius_meters} onChange={set('geofence_radius_meters')} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Contact name">
            <input className="input" value={form.contact_name} onChange={set('contact_name')} />
          </FormField>
          <FormField label="Contact phone">
            <input className="input" value={form.contact_phone} onChange={set('contact_phone')} />
          </FormField>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create Hub'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function HubsPage() {
  const [showCreate, setShowCreate] = useState(false)

  const { data: hubs, isLoading } = useQuery({
    queryKey: ['hubs'],
    queryFn: () => api.get('/hubs/').then(r => r.data),
  })

  if (isLoading) return <><TopBar title="Hubs" /><PageLoader /></>

  return (
    <div className="animate-fade-in">
      <TopBar title="Hubs" />
      <div className="p-6">
        <SectionHeader
          title="Hubs"
          subtitle={`${hubs?.length ?? 0} locations`}
          actions={
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={15} /> Create Hub
            </button>
          }
        />

        {!hubs?.length ? (
          <div className="card">
            <EmptyState icon={Warehouse} title="No hubs yet" description="Add warehouses and distribution centres"
              action={<button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={14}/> Create Hub</button>} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {hubs.map(hub => (
              <div key={hub.id} className="card hover:border-slate-700 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className={clsx('badge text-xs capitalize', HUB_COLORS[hub.hub_type] || 'bg-slate-800 text-slate-400')}>
                    {hub.hub_type.replace('_', ' ')}
                  </div>
                  <div className={clsx('w-2 h-2 rounded-full mt-1', hub.is_active ? 'bg-emerald-400' : 'bg-slate-600')} />
                </div>
                <p className="text-sm font-medium text-white mb-1">{hub.name}</p>
                <div className="flex items-start gap-1.5 mb-3">
                  <MapPin size={11} className="text-slate-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-slate-500 leading-relaxed">{hub.address}, {hub.city}, {hub.country}</p>
                </div>
                {hub.contact_name && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <Phone size={11} className="text-slate-600" />
                    <p className="text-xs text-slate-500">{hub.contact_name} · {hub.contact_phone}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800">
                  <div className="text-center">
                    <p className="text-xs font-medium text-slate-300">{hub.geofence_radius_meters}m</p>
                    <p className="text-[10px] text-slate-600">Geofence</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-mono text-slate-400">{hub.latitude?.toFixed(3)}, {hub.longitude?.toFixed(3)}</p>
                    <p className="text-[10px] text-slate-600">Coordinates</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <CreateHubModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
