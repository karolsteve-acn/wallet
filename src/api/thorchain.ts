export interface ThorQuote {
  expectedAmountOut: string
  expectedAmountOutEth: string
  inboundAddress: string
  memo: string
  fees: { total: string; totalEth: string }
  slippageBps: number
  outboundDelaySeconds: number
  warning?: string
}

const THORNODE = '/thorchain-api'

export async function fetchThorBtcToEthQuote(
  amountSats: number,
  destinationEth: string
): Promise<ThorQuote> {
  const params = new URLSearchParams({
    from_asset: 'BTC.BTC',
    to_asset: 'ETH.ETH',
    amount: String(amountSats),
    destination: destinationEth,
  })
  const res = await fetch(`${THORNODE}/thorchain/quote/swap?${params}`)
  if (!res.ok) throw new Error(`THORChain: ${res.statusText}`)
  const data = await res.json()
  if (data.error) throw new Error(`THORChain: ${data.error}`)

  // expected_amount_out is in ETH base units (1e8 for THORChain = 1 ETH base)
  const outBase = Number(data.expected_amount_out)
  const ethAmount = (outBase / 1e8).toFixed(6)
  const feesBase = Number(data.fees?.total ?? 0)
  const feesEth = (feesBase / 1e8).toFixed(6)

  return {
    expectedAmountOut: data.expected_amount_out,
    expectedAmountOutEth: ethAmount,
    inboundAddress: data.inbound_address,
    memo: data.memo,
    fees: { total: data.fees?.total ?? '0', totalEth: feesEth },
    slippageBps: data.slippage_bps ?? 0,
    outboundDelaySeconds: data.outbound_delay_seconds ?? 0,
    warning: data.warning,
  }
}

export async function fetchThorInboundBtcAddress(): Promise<string> {
  const res = await fetch(`${THORNODE}/thorchain/inbound_addresses`)
  if (!res.ok) throw new Error(`THORChain: ${res.statusText}`)
  const data: Array<{ chain: string; address: string; halted: boolean }> = await res.json()
  const btc = data.find(d => d.chain === 'BTC')
  if (!btc) throw new Error('THORChain BTC inbound address non disponible')
  if (btc.halted) throw new Error('THORChain BTC chain est temporairement suspendue')
  return btc.address
}
