import { describe, it, expect, beforeEach } from 'vitest'
import { useWalletStore } from './walletStore'
import type { Account } from '../types'

const mockAccount: Account = {
  id: 'test-id',
  name: 'Test Account',
  eth: { address: '0xABC', encrypted: { iv: '', salt: '', ciphertext: '' } },
  btc: { address: 'bc1qtest', encrypted: { iv: '', salt: '', ciphertext: '' } },
}

describe('walletStore', () => {
  beforeEach(() => {
    useWalletStore.setState({ accounts: [], activeAccountId: null, balances: null, prices: null, isOffline: false })
    localStorage.clear()
  })

  it('adds an account and sets it as active', () => {
    useWalletStore.getState().addAccount(mockAccount)
    const state = useWalletStore.getState()
    expect(state.accounts).toHaveLength(1)
    expect(state.activeAccountId).toBe('test-id')
  })

  it('removes an account', () => {
    useWalletStore.getState().addAccount(mockAccount)
    useWalletStore.getState().removeAccount('test-id')
    expect(useWalletStore.getState().accounts).toHaveLength(0)
  })

  it('renames an account', () => {
    useWalletStore.getState().addAccount(mockAccount)
    useWalletStore.getState().renameAccount('test-id', 'New Name')
    expect(useWalletStore.getState().accounts[0].name).toBe('New Name')
  })
})
