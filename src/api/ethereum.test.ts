import { describe, it, expect, vi } from 'vitest'
import { fetchEthBalance, fetchEthHistory } from './ethereum'

describe('fetchEthBalance', () => {
  it('returns human-readable ETH balance', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: '0x1BC16D674EC80000' }), // 2 ETH in wei hex
    } as Response)

    const balance = await fetchEthBalance('0xABC', 'https://eth-mainnet.g.alchemy.com/v2/test')
    expect(balance).toBe('2.0')
  })
})

describe('fetchEthHistory', () => {
  it('returns up to 20 transactions', async () => {
    const mockTxs = Array.from({ length: 5 }, (_, i) => ({
      hash: `0xhash${i}`,
      from: '0xABC',
      to: '0xDEF',
      value: '1000000000000000000',
      timeStamp: String(1700000000 + i),
      confirmations: '10',
    }))
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: '1', result: mockTxs }),
    } as Response)

    const txs = await fetchEthHistory('0xABC')
    expect(txs).toHaveLength(5)
    expect(txs[0].chain).toBe('eth')
    expect(txs[0].symbol).toBe('ETH')
    expect(txs[0].explorerUrl).toContain('etherscan.io')
  })
})
