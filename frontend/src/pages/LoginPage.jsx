import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { Truck, Eye, EyeOff, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, register } = useAuthStore()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  const [form, setForm] = useState({
    email: '',
    password: '',
    admin_name: '',
    tenant_name: '',
    tenant_slug: '',
  })

  function set(key) {
    return e => setForm(f => ({ ...f, [key]: e.target.value }))
  }

  function autoSlug(name) {
    return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(form.email, form.password)
        toast.success('Welcome back!')
      } else {
        await register({
          admin_email: form.email,
          admin_password: form.password,
          admin_name: form.admin_name,
          tenant_name: form.tenant_name,
          tenant_slug: form.tenant_slug || autoSlug(form.tenant_name),
        })
        toast.success('Organisation created!')
      }
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex w-[420px] flex-col bg-slate-900 border-r border-slate-800 p-10">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center">
            <Truck size={18} className="text-white" />
          </div>
          <span className="text-white font-semibold text-lg" style={{ fontFamily: 'Syne, sans-serif' }}>
            FleetForge
          </span>
        </div>

        <div className="flex-1">
          <h2 className="text-3xl font-bold text-white leading-tight mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
            Logistics OS for modern fleets
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-10">
            Multi-tenant SaaS for dispatch, real-time tracking, route optimisation, and supply chain analytics.
          </p>

          <div className="space-y-4">
            {[
              { title: 'VRP Route Optimization', desc: 'Pandas + OR-Tools solves 500 orders in seconds' },
              { title: 'PostGIS Live Geofencing', desc: 'Auto-trigger status on arrival within delivery radius' },
              { title: 'Embedded Power BI', desc: 'Per-tenant executive dashboards with RLS' },
            ].map(f => (
              <div key={f.title} className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-200">{f.title}</p>
                  <p className="text-xs text-slate-500">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600 mt-auto">
          FleetForge OSS — MIT Licensed
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[380px] animate-fade-in">
          <div className="flex items-center gap-3 mb-1 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <Truck size={15} className="text-white" />
            </div>
            <span className="text-white font-semibold" style={{ fontFamily: 'Syne, sans-serif' }}>FleetForge</span>
          </div>

          <h1 className="text-xl font-semibold text-white mb-1 mt-6" style={{ fontFamily: 'Syne, sans-serif' }}>
            {mode === 'login' ? 'Sign in' : 'Create organisation'}
          </h1>
          <p className="text-sm text-slate-500 mb-7">
            {mode === 'login'
              ? 'Enter your credentials to continue'
              : 'Set up your FleetForge workspace'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="text-xs font-medium text-slate-400 block mb-1.5">Your name</label>
                  <input className="input" placeholder="Nik Sharma" value={form.admin_name} onChange={set('admin_name')} required />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400 block mb-1.5">Organisation name</label>
                  <input
                    className="input"
                    placeholder="Acme Logistics"
                    value={form.tenant_name}
                    onChange={e => {
                      setForm(f => ({
                        ...f,
                        tenant_name: e.target.value,
                        tenant_slug: autoSlug(e.target.value),
                      }))
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400 block mb-1.5">Workspace slug</label>
                  <div className="flex items-center input gap-1 px-3">
                    <span className="text-slate-500 text-xs">fleetforge.io/</span>
                    <input
                      className="bg-transparent flex-1 outline-none text-slate-100 text-sm"
                      placeholder="acme-logistics"
                      value={form.tenant_slug}
                      onChange={set('tenant_slug')}
                      pattern="^[a-z0-9-]+$"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1.5">Email</label>
              <input
                className="input"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={set('email')}
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1.5">Password</label>
              <div className="relative">
                <input
                  className="input pr-10"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={set('password')}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  onClick={() => setShowPwd(v => !v)}
                >
                  {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center h-10 mt-1"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {mode === 'login' ? 'Signing in…' : 'Creating…'}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {mode === 'login' ? 'Sign in' : 'Create workspace'}
                  <ArrowRight size={14} />
                </span>
              )}
            </button>
          </form>

          <p className="text-xs text-slate-500 text-center mt-5">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              className="text-brand-400 hover:text-brand-300 font-medium transition-colors"
              onClick={() => setMode(m => m === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Create workspace' : 'Sign in'}
            </button>
          </p>

          {mode === 'login' && (
            <div className="mt-5 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <p className="text-[10px] text-slate-500 font-medium mb-1">Demo credentials</p>
              <p className="text-xs text-slate-400 font-mono">admin@demo.com / demo1234</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
