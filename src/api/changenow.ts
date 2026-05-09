const BASE = 'https://api.changenow.io/v1'

export interface SwapQuote {
  estimatedAmount: number
  minAmount: number
  from: string
  to: string
  transactionSpeedForecast: string
}

export interface SwapOrder {
  id: string
  payinAddress: string
  payoutAddress: string
  fromAmount: number
  toAmount: number
  validUntil: string
}

export async function fetchSwapQuote(fromAmount: number): Promise<SwapQuote> {
  const [estimateRes, minRes] = await Promise.all([
    fetch(`${BASE}/exchange-amount/${fromAmount}/btc_eth`),
    fetch(`${BASE}/min-amount/btc_eth`),
  ])
  if (!estimateRes.ok) throw new Error(`ChangeNOW: ${estimateRes.statusText}`)
  if (!minRes.ok) throw new Error(`ChangeNOW: ${minRes.statusText}`)

  const estimate = await estimateRes.json()
  const min = await minRes.json()

  if (estimate.error) throw new Error(`ChangeNOW: ${estimate.error}`)

  return {
    estimatedAmount: estimate.estimatedAmount,
    minAmount: min.minAmount,
    from: 'BTC',
    to: 'ETH',
    transactionSpeedForecast: estimate.transactionSpeedForecast,
  }
}

export async function createSwapOrder(
  fromAmount: number,
  toAddress: string,
  apiKey: string
): Promise<SwapOrder> {
  const res = await fetch(`${BASE}/transactions/${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'btc',
      to: 'eth',
      address: toAddress,
      amount: fromAmount,
      flow: 'standard',
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`ChangeNOW: ${text}`)
  }
  const data = await res.json()
  if (data.error) throw new Error(`ChangeNOW: ${data.error}`)

  return {
    id: data.id,
    payinAddress: data.payinAddress,
    payoutAddress: data.payoutAddress,
    fromAmount: data.amount,
    toAmount: data.estimatedAmount,
    validUntil: data.validUntil ?? '',
  }
}
