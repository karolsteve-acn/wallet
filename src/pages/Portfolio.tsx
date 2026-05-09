import { useEffect, useCallback } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { fetchEthBalance } from '../api/ethereum'
import { fetchBtcBalance } from '../api/bitcoin'
import { fetchPrices } from '../api/prices'
import { CopyButton } from '../components/CopyButton'

const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>
  </svg>
)

const EthLogo = () => (
  <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="16" fill="rgba(98,126,234,0.15)"/>
    <path d="M16 5.5L9 16.5l7 4 7-4L16 5.5z" fill="#627eea" opacity="0.8"/>
    <path d="M9 16.5L16 26.5l7-10-7 4-7-4z" fill="#627eea"/>
  </svg>
)

const BtcLogo = () => (
  <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="16" fill="rgba(247,147,26,0.15)"/>
    <path d="M21.5 14c.3-2-1.2-3-3.3-3.7l.7-2.7-1.6-.4-.7 2.7-1.3-.3.7-2.7-1.6-.4-.7 2.7-2.6-.7-.4 1.7s1.2.3 1.2.3c.6.2.7.6.7 1l-.7 2.9c.1 0 .2 0 .3.1-.1 0-.2-.1-.3-.1l-1 3.9c-.1.2-.3.5-.7.4 0 0-1.2-.3-1.2-.3l-.8 1.8 2.5.6 1.4.3-.7 2.7 1.6.4.7-2.7 1.3.3-.7 2.7 1.6.4.7-2.7c2.7.5 4.7.3 5.5-2.1.7-1.9-.1-3-1.4-3.7 1-.2 1.7-.9 1.9-2.2zm-3.4 4.8c-.5 2-3.9.9-5 .6l.9-3.5c1.1.3 4.7.8 4.1 2.9zm.5-4.9c-.5 1.8-3.3.9-4.2.7l.8-3.2c.9.2 3.9.6 3.4 2.5z" fill="#f7931a"/>
  </svg>
)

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
  const totalEur = prices && ethUsd && btcUsd
    ? ((parseFloat(ethUsd) * prices.eth.eur / prices.eth.usd) + (parseFloat(btcUsd) * prices.btc.eur / prices.btc.usd)).toFixed(2)
    : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, color: 'var(--text-primary)', margin: 0, lineHeight: 1.2 }}>
            Portfolio
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
            {isOffline
              ? <span style={{ color: '#f0a050' }}>⚠ Hors ligne — données non actualisées</span>
              : 'Mis à jour automatiquement toutes les 60s'
            }
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {accounts.length > 1 && (
            <select
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '7px 12px',
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                outline: 'none',
                cursor: 'pointer',
              }}
              value={activeAccountId ?? ''}
              onChange={e => setActiveAccount(e.target.value)}
            >
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          <button
            onClick={refresh}
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '7px 10px',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
            title="Actualiser"
          >
            <RefreshIcon />
          </button>
        </div>
      </div>

      {/* Total value hero */}
      <div style={{
        background: 'linear-gradient(135deg, var(--surface-2) 0%, var(--surface-3) 100%)',
        border: '1px solid var(--border)',
        borderRadius: '16px',
        padding: '32px 36px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: 0, right: 0,
          width: '300px', height: '300px',
          background: 'radial-gradient(ellipse at 80% 20%, rgba(201,168,76,0.07) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', margin: '0 0 10px' }}>
          Valeur totale du portefeuille
        </p>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
          <span style={{ fontFamily: '"DM Serif Display", serif', fontSize: '3rem', color: 'var(--text-primary)', lineHeight: 1 }}>
            {totalUsd ? `$${parseFloat(totalUsd).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}` : '—'}
          </span>
          {totalEur && (
            <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
              €{parseFloat(totalEur).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
            </span>
          )}
        </div>
        {!totalUsd && (
          <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginTop: '8px' }}>
            Chargement des données de marché…
          </p>
        )}
      </div>

      {/* Asset cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        {[
          {
            symbol: 'ETH',
            name: 'Ethereum',
            balance: balances?.eth,
            usd: ethUsd,
            price: prices?.eth.usd,
            address: account?.eth.address,
            Logo: EthLogo,
            accent: '#627eea',
            badgeClass: 'chain-badge-eth',
          },
          {
            symbol: 'BTC',
            name: 'Bitcoin',
            balance: balances?.btc,
            usd: btcUsd,
            price: prices?.btc.usd,
            address: account?.btc.address,
            Logo: BtcLogo,
            accent: '#f7931a',
            badgeClass: 'chain-badge-btc',
          },
        ].map(coin => (
          <div
            key={coin.symbol}
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <coin.Logo />
                <div>
                  <div style={{ fontWeight: 500, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{coin.name}</div>
                  <span className={coin.badgeClass}>{coin.symbol}</span>
                </div>
              </div>
              {coin.price && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.05em' }}>Prix</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontFamily: '"DM Mono", monospace' }}>
                    ${coin.price.toLocaleString('en-US')}
                  </div>
                </div>
              )}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '4px' }}>Balance</div>
              <div style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.6rem', color: 'var(--text-primary)', lineHeight: 1 }}>
                {coin.balance ?? <span className="animate-pulse-slow" style={{ color: 'var(--text-dim)' }}>—</span>}
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginLeft: '6px', fontFamily: '"DM Sans", sans-serif', fontWeight: 400 }}>{coin.symbol}</span>
              </div>
              {coin.usd && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                  ≈ ${parseFloat(coin.usd).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              )}
            </div>

            {coin.address && (
              <div style={{
                background: 'var(--surface-1)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '0.7rem', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {coin.address}
                </span>
                <CopyButton text={coin.address} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
