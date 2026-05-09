import { describe, it, expect, vi } from 'vitest'
import { fetchBtcBalance, fetchBtcHistory } from './bitcoin'

describe('fetchBtcBalance', () => {
  it('returns human-readable BTC balance from sat sum', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        chain_stats: { funded_txo_sum: 500000, spent_txo_sum: 100000 },
        mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 },
      }),
    } as Response)

    const balance = await fetchBtcBalance('bc1qtest')
    expect(balance).toBe('0.00400000')
  })
})

describe('fetchBtcHistory', () => {
  it('returns up to 20 transactions', async () => {
    const mockTxs = Array.from({ length: 3 }, (_, i) => ({
      txid: `txid${i}`,
      status: { confirmed: true, block_time: 1700000000 + i },
      vin: [{ prevout: { scriptpubkey_address: 'bc1qsender' } }],
      vout: [{ scriptpubkey_address: 'bc1qtest', value: 400000 }],
    }))
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockTxs,
    } as Response)

    const txs = await fetchBtcHistory('bc1qtest')
    expect(txs).toHaveLength(3)
    expect(txs[0].chain).toBe('btc')
    expect(txs[0].symbol).toBe('BTC')
  })
})
