import type { Transaction } from '../types'

export async function fetchBtcBalance(address: string): Promise<string> {
  const res = await fetch(`https://mempool.space/api/address/${address}`)
  if (!res.ok) throw new Error(res.statusText)
  const data = await res.json()
  const confirmedSat = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum
  const mempoolSat = data.mempool_stats.funded_txo_sum - data.mempool_stats.spent_txo_sum
  const totalSat = confirmedSat + mempoolSat
  return (totalSat / 1e8).toFixed(8)
}

export async function fetchBtcHistory(address: string): Promise<Transaction[]> {
  const res = await fetch(`https://mempool.space/api/address/${address}/txs`)
  if (!res.ok) throw new Error(res.statusText)
  const txs: any[] = await res.json()

  return txs.slice(0, 20).map((tx): Transaction => {
    const isSender = tx.vin.some((input: any) => input.prevout?.scriptpubkey_address === address)
    const receivedSat = tx.vout
      .filter((o: any) => o.scriptpubkey_address === address)
      .reduce((sum: number, o: any) => sum + o.value, 0)
    const sentSat = tx.vin
      .filter((i: any) => i.prevout?.scriptpubkey_address === address)
      .reduce((sum: number, i: any) => sum + i.prevout.value, 0)
    const netSat = isSender ? sentSat - receivedSat : receivedSat

    return {
      hash: tx.txid,
      chain: 'btc',
      direction: isSender ? 'sent' : 'received',
      amount: (netSat / 1e8).toFixed(8),
      symbol: 'BTC',
      timestamp: tx.status.block_time ?? Math.floor(Date.now() / 1000),
      status: tx.status.confirmed ? 'confirmed' : 'pending',
      explorerUrl: `https://mempool.space/tx/${tx.txid}`,
    }
  })
}

export async function fetchBtcUtxos(address: string): Promise<Array<{ txid: string; vout: number; value: number; hex: string }>> {
  const res = await fetch(`https://mempool.space/api/address/${address}/utxo`)
  if (!res.ok) throw new Error(res.statusText)
  const utxos: any[] = await res.json()
  return utxos.map(u => ({ txid: u.txid, vout: u.vout, value: u.value, hex: '' }))
}
