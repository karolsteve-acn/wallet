import { describe, it, expect, vi } from 'vitest'
import { fetchPrices } from './prices'
import type { Prices } from '../types'

describe('fetchPrices', () => {
  it('returns ETH and BTC prices in USD and EUR', async () => {
    const mockData = {
      ethereum: { usd: 2500, eur: 2300 },
      bitcoin: { usd: 65000, eur: 60000 },
    }
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockData,
    } as Response)

    const prices: Prices = await fetchPrices()
    expect(prices.eth.usd).toBe(2500)
    expect(prices.eth.eur).toBe(2300)
    expect(prices.btc.usd).toBe(65000)
    expect(prices.btc.eur).toBe(60000)
  })

  it('throws when fetch fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, statusText: 'Too Many Requests' } as Response)
    await expect(fetchPrices()).rejects.toThrow('Too Many Requests')
  })
})
