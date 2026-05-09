import { ethers } from 'ethers'
import type { Transaction } from '../types'

export async function fetchEthBalance(address: string, rpcUrl: string): Promise<string> {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBalance', params: [address, 'latest'] }),
  })
  if (!res.ok) throw new Error(res.statusText)
  const { result } = await res.json()
  return ethers.formatEther(BigInt(result))
}

export async function fetchEthHistory(address: string): Promise<Transaction[]> {
  const url = `https://api.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=20&sort=desc`
  const res = await fetch(url)
  if (!res.ok) throw new Error(res.statusText)
  const { result } = await res.json()
  if (!Array.isArray(result)) return []

  return result.map((tx: any): Transaction => ({
    hash: tx.hash,
    chain: 'eth',
    direction: tx.from.toLowerCase() === address.toLowerCase() ? 'sent' : 'received',
    amount: ethers.formatEther(BigInt(tx.value)),
    symbol: 'ETH',
    timestamp: Number(tx.timeStamp),
    status: Number(tx.confirmations) > 0 ? 'confirmed' : 'pending',
    explorerUrl: `https://etherscan.io/tx/${tx.hash}`,
  }))
}
