import { create } from 'zustand'

export interface User {
  id: number
  username: string
  fullName: string
  roles: string[]
}

interface AuthState {
  user: User | null
  login: (user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  login: (user) => set({ user }),
  logout: () => set({ user: null })
}))

interface PrintState {
  printType: 'receipt' | 'issue' | 'transfer' | 'take' | 'barcode' | null
  printData: any | null
  setPrint: (type: 'receipt' | 'issue' | 'transfer' | 'take' | 'barcode' | null, data: any) => void
  clearPrint: () => void
}

export const usePrintStore = create<PrintState>((set) => ({
  printType: null,
  printData: null,
  setPrint: (type, data) => set({ printType: type, printData: data }),
  clearPrint: () => set({ printType: null, printData: null })
}))
