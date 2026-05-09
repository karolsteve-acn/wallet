// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { generateBtcWallet, getBtcAddress } from './bitcoin'

describe('bitcoin crypto', () => {
  it('generates a wallet with WIF private key and bech32 address', () => {
    const { privateKeyWIF, address } = generateBtcWallet()
    expect(privateKeyWIF).toBeTruthy()
    expect(address).toMatch(/^bc1q/)
  })

  it('derives address from WIF private key', () => {
    const { privateKeyWIF, address } = generateBtcWallet()
    expect(getBtcAddress(privateKeyWIF)).toBe(address)
  })
})
