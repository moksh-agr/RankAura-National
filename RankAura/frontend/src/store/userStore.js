import { create } from 'zustand'

const useUserStore = create((set) => ({
  user: {
    displayName: 'CHAMPION',
    rank: 'Elite',
    level: 42,
  },
  loading: false,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
}))

export default useUserStore
