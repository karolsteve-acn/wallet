import type { Prices } from '../types'

export async function fetchPrices(): Promise<Prices> {
  const url = 'https://api.coingecko.com/api/v3/simple/price?ids=ethereum,bitcoin&vs_currencies=usd,eur'
  const res = await fetch(url)
  if (!res.ok) throw new Error(res.statusText)
  const data = await res.json()
  return {
    eth: { usd: data.ethereum.usd, eur: data.ethereum.eur },
    btc: { usd: data.bitcoin.usd, eur: data.bitcoin.eur },
  }
}
