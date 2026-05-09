import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Account, Balances, Prices, Transaction } from '../types'

interface WalletState {
  accounts: Account[]
  activeAccountId: string | null
  balances: Balances | null
  prices: Prices | null
  history: Transaction[]
  isOffline: boolean

  addAccount: (account: Account) => void
  removeAccount: (id: string) => void
  renameAccount: (id: string, name: string) => void
  setActiveAccount: (id: string) => void
  setBalances: (balances: Balances) => void
  setPrices: (prices: Prices) => void
  setHistory: (history: Transaction[]) => void
  setOffline: (offline: boolean) => void
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      accounts: [],
      activeAccountId: null,
      balances: null,
      prices: null,
      history: [],
      isOffline: false,

      addAccount: (account) => set(s => ({
        accounts: [...s.accounts, account],
        activeAccountId: s.activeAccountId ?? account.id,
      })),

      removeAccount: (id) => set(s => {
        const accounts = s.accounts.filter(a => a.id !== id)
        const activeAccountId = s.activeAccountId === id
          ? (accounts[0]?.id ?? null)
          : s.activeAccountId
        return { accounts, activeAccountId }
      }),

      renameAccount: (id, name) => set(s => ({
        accounts: s.accounts.map(a => a.id === id ? { ...a, name } : a),
      })),

      setActiveAccount: (id) => set({ activeAccountId: id }),
      setBalances: (balances) => set({ balances }),
      setPrices: (prices) => set({ prices }),
      setHistory: (history) => set({ history }),
      setOffline: (isOffline) => set({ isOffline }),
    }),
    { name: 'wallet-storage' }
  )
)

export function getActiveAccount(state: WalletState): Account | undefined {
  return state.accounts.find(a => a.id === state.activeAccountId)
}
