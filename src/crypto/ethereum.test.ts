import { describe, it, expect } from 'vitest'
import { generateEthWallet, getEthAddress, signAndBroadcastEth } from './ethereum'

describe('ethereum crypto', () => {
  it('generates a wallet with address and private key', () => {
    const { privateKey, address } = generateEthWallet()
    expect(privateKey).toMatch(/^0x[0-9a-f]{64}$/)
    expect(address).toMatch(/^0x[0-9a-fA-F]{40}$/)
  })

  it('derives address from private key', () => {
    const { privateKey, address } = generateEthWallet()
    expect(getEthAddress(privateKey)).toBe(address)
  })

  it('getEthAddress throws on invalid key', () => {
    expect(() => getEthAddress('not-a-key')).toThrow()
  })
})
