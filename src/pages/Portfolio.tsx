import { useEffect, useCallback } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { fetchEthBalance } from '../api/ethereum'
import { fetchBtcBalance } from '../api/bitcoin'
import { fetchPrices } from '../api/prices'
import { CopyButton } from '../components/CopyButton'

export function Portfolio() {
  const store = useWalletStore()
  const account = getActiveAccount(store)
  const { balances, prices, isOffline, setBalances, setPrices, setOffline, accounts, activeAccountId, setActiveAccount } = store

  const refresh = useCallback(async () => {
    if (!account) return
    try {
      const rpcUrl = `https://eth-mainnet.g.alchemy.com/v2/${import.meta.env.VITE_ALCHEMY_API_KEY}`
      const [ethBal, btcBal, p] = await Promise.all([
        fetchEthBalance(account.eth.address, rpcUrl),
        fetchBtcBalance(account.btc.address),
        fetchPrices(),
      ])
      setBalances({ eth: ethBal, btc: btcBal })
      setPrices(p)
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [account, setBalances, setPrices, setOffline])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 60_000)
    return () => clearInterval(id)
  }, [refresh])

  const ethUsd = balances && prices ? (parseFloat(balances.eth) * prices.eth.usd).toFixed(2) : null
  const btcUsd = balances && prices ? (parseFloat(balances.btc) * prices.btc.usd).toFixed(2) : null
  const totalUsd = ethUsd && btcUsd ? (parseFloat(ethUsd) + parseFloat(btcUsd)).toFixed(2) : null

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Portfolio</h1>
        {isOffline && <span className="text-xs text-yellow-400 bg-yellow-900/30 px-2 py-1 rounded">Hors ligne</span>}
      </div>

      {accounts.length > 1 && (
        <select
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
          value={activeAccountId ?? ''}
          onChange={e => setActiveAccount(e.target.value)}
        >
          {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      )}

      {totalUsd && (
        <div className="bg-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-sm">Valeur totale</p>
          <p className="text-3xl font-bold mt-1">${totalUsd}</p>
          {prices && <p className="text-gray-500 text-xs mt-1">€{((parseFloat(ethUsd ?? '0') * prices.eth.eur / prices.eth.usd) + (parseFloat(btcUsd ?? '0') * prices.btc.eur / prices.btc.usd)).toFixed(2)}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {[
          { symbol: 'ETH', balance: balances?.eth, usd: ethUsd, price: prices?.eth.usd, address: account?.eth.address },
          { symbol: 'BTC', balance: balances?.btc, usd: btcUsd, price: prices?.btc.usd, address: account?.btc.address },
        ].map(coin => (
          <div key={coin.symbol} className="bg-gray-800 rounded-xl p-4 space-y-2">
            <p className="text-gray-400 text-sm">{coin.symbol}</p>
            <p className="text-xl font-semibold">{coin.balance ?? '—'}</p>
            <p className="text-gray-500 text-xs">${coin.usd ?? '—'}</p>
            {coin.price && <p className="text-gray-600 text-xs">1 {coin.symbol} = ${coin.price.toLocaleString()}</p>}
            {coin.address && (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-gray-600 text-xs truncate">{coin.address.slice(0, 8)}…</span>
                <CopyButton text={coin.address} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
