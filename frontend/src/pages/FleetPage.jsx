import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Truck } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import TopBar from '../components/layout/TopBar'
import { PageLoader, EmptyState, VehicleStatusBadge, Modal, FormField, SectionHeader } from '../components/ui'
import { fmtDate, fmtKm } from '../utils/helpers'

function CreateVehicleModal({ open, onClose }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    registration_number: '', make: '', model: '', year: '',
    vehicle_type: 'van', fuel_type: 'diesel', payload_capacity_kg: '1000',
  })

  const create = useMutation({
    mutationFn: d => api.post('/vehicles/', d),
    onSuccess: () => { qc.invalidateQueries(['vehicles']); toast.success('Vehicle added!'); onClose() },
    onError: err => toast.error(err.response?.data?.detail || 'Failed'),
  })

  function set(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }
  function submit(e) {
    e.preventDefault()
    create.mutate({ ...form, year: form.year ? Number(form.year) : undefined, payload_capacity_kg: Number(form.payload_capacity_kg) })
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Vehicle">
      <form onSubmit={submit} className="space-y-4">
        <FormField label="Registration number" required>
          <input className="input" placeholder="MH-01-AB-1234" value={form.registration_number} onChange={set('registration_number')} required />
        </FormField>
        <div className="grid grid-cols-3 gap-3">
          <FormField label="Make">
            <input className="input" placeholder="Tata" value={form.make} onChange={set('make')} />
          </FormField>
          <FormField label="Model">
            <input className="input" placeholder="Ace" value={form.model} onChange={set('model')} />
          </FormField>
          <FormField label="Year">
            <input className="input" type="number" placeholder="2022" value={form.year} onChange={set('year')} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Type">
            <select className="select" value={form.vehicle_type} onChange={set('vehicle_type')}>
              {['truck','van','bike','car','motorcycle'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
          <FormField label="Fuel">
            <select className="select" value={form.fuel_type} onChange={set('fuel_type')}>
              {['petrol','diesel','electric','hybrid','cng'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
        </div>
        <FormField label="Payload capacity (kg)" required>
          <input className="input" type="number" value={form.payload_capacity_kg} onChange={set('payload_capacity_kg')} required />
        </FormField>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Adding…' : 'Add Vehicle'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function FleetPage() {
  const [showCreate, setShowCreate] = useState(false)

  const { data: vehicles, isLoading } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => api.get('/vehicles/').then(r => r.data),
  })

  if (isLoading) return <><TopBar title="Fleet" /><PageLoader /></>

  return (
    <div className="animate-fade-in">
      <TopBar title="Fleet" />
      <div className="p-6">
        <SectionHeader
          title="Fleet"
          subtitle={`${vehicles?.length ?? 0} vehicles`}
          actions={
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={15} /> Add Vehicle
            </button>
          }
        />
        {!vehicles?.length ? (
          <div className="card">
            <EmptyState icon={Truck} title="No vehicles yet"
              action={<button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={14}/> Add Vehicle</button>} />
          </div>
        ) : (
          <div className="card p-0 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr>
                  {['Registration', 'Make / Model', 'Type', 'Fuel', 'Capacity', 'Odometer', 'Status', 'Actions'].map(h => (
                    <th key={h} className="table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vehicles.map(v => (
                  <tr key={v.id} className="table-row">
                    <td className="table-cell font-mono text-xs text-brand-400">{v.registration_number}</td>
                    <td className="table-cell">
                      <p className="text-slate-200 text-xs">{v.make} {v.model}</p>
                      <p className="text-slate-500 text-[10px]">{v.year || '—'}</p>
                    </td>
                    <td className="table-cell capitalize text-xs">{v.vehicle_type}</td>
                    <td className="table-cell capitalize text-xs">{v.fuel_type}</td>
                    <td className="table-cell text-xs">{v.payload_capacity_kg}kg</td>
                    <td className="table-cell text-xs">{fmtKm(v.odometer_km)}</td>
                    <td className="table-cell"><VehicleStatusBadge status={v.status} /></td>
                    <td className="table-cell text-xs text-slate-500">{fmtDate(v.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <CreateVehicleModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  )
}
