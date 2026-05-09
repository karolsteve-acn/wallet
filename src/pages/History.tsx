import { useEffect } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { fetchEthHistory } from '../api/ethereum'
import { fetchBtcHistory } from '../api/bitcoin'
import type { Transaction } from '../types'

function TxRow({ tx }: { tx: Transaction }) {
  const date = new Date(tx.timestamp * 1000).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  const isReceived = tx.direction === 'received'

  return (
    <a href={tx.explorerUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 bg-gray-800 hover:bg-gray-750 rounded-xl p-3 transition-colors">
      <span className="text-xl">{isReceived ? '📥' : '📤'}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{tx.chain.toUpperCase()}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded ${tx.status === 'confirmed' ? 'bg-green-900/40 text-green-400' : 'bg-yellow-900/40 text-yellow-400'}`}>{tx.status}</span>
        </div>
        <p className="text-gray-500 text-xs truncate">{date}</p>
      </div>
      <span className={`text-sm font-semibold ${isReceived ? 'text-green-400' : 'text-red-400'}`}>
        {isReceived ? '+' : '-'}{tx.amount} {tx.symbol}
      </span>
    </a>
  )
}

export function History() {
  const store = useWalletStore()
  const account = getActiveAccount(store)
  const { history, setHistory, setOffline } = store

  useEffect(() => {
    if (!account) return
    const load = async () => {
      try {
        const [eth, btc] = await Promise.all([
          fetchEthHistory(account.eth.address),
          fetchBtcHistory(account.btc.address),
        ])
        const merged = [...eth, ...btc].sort((a, b) => b.timestamp - a.timestamp).slice(0, 20)
        setHistory(merged)
        setOffline(false)
      } catch {
        setOffline(true)
      }
    }
    load()
  }, [account, setHistory, setOffline])

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-2xl font-bold">Historique</h1>
      {history.length === 0
        ? <p className="text-gray-500 text-sm text-center py-8">Aucune transaction trouvée</p>
        : history.map(tx => <TxRow key={`${tx.chain}-${tx.hash}`} tx={tx} />)
      }
    </div>
  )
}
