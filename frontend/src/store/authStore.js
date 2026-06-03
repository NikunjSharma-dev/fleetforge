import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../utils/api'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      tenantId: null,

      login: async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password })
        set({
          token: data.access_token,
          user: {
            id: data.user_id,
            email: data.email,
            full_name: data.full_name,
            role: data.role,
          },
          tenantId: data.tenant_id,
        })
        api.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`
        return data
      },

      register: async (payload) => {
        const { data } = await api.post('/auth/register', payload)
        set({
          token: data.access_token,
          user: {
            id: data.user_id,
            email: data.email,
            full_name: data.full_name,
            role: data.role,
          },
          tenantId: data.tenant_id,
        })
        api.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`
        return data
      },

      logout: () => {
        set({ token: null, user: null, tenantId: null })
        delete api.defaults.headers.common['Authorization']
      },

      hydrate: () => {
        const { token } = get()
        if (token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        }
      },
    }),
    {
      name: 'fleetforge-auth',
      partialize: (s) => ({ token: s.token, user: s.user, tenantId: s.tenantId }),
    }
  )
)
