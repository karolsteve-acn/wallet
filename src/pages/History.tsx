import { useEffect } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { fetchEthHistory } from '../api/ethereum'
import { fetchBtcHistory } from '../api/bitcoin'
import type { Transaction } from '../types'

function TxRow({ tx }: { tx: Transaction }) {
  const date = new Date(tx.timestamp * 1000).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  const time = new Date(tx.timestamp * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const isReceived = tx.direction === 'received'

  return (
    <a
      href={tx.explorerUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{ textDecoration: 'none' }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '14px 20px',
        borderBottom: '1px solid var(--border)',
        transition: 'background 0.15s',
        cursor: 'pointer',
      }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-2)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        {/* Direction icon */}
        <div style={{
          width: '36px', height: '36px',
          borderRadius: '50%',
          background: isReceived ? 'rgba(62, 207, 142, 0.1)' : 'rgba(255, 107, 107, 0.1)',
          border: `1px solid ${isReceived ? 'rgba(62, 207, 142, 0.2)' : 'rgba(255, 107, 107, 0.2)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isReceived ? 'var(--green)' : 'var(--red)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isReceived
              ? <><path d="M12 2v14M5 9l7 7 7-7"/><path d="M5 20h14"/></>
              : <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>
            }
          </svg>
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>
              {isReceived ? 'Reçu' : 'Envoyé'}
            </span>
            <span className={tx.chain === 'eth' ? 'chain-badge-eth' : 'chain-badge-btc'}>
              {tx.chain.toUpperCase()}
            </span>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 500,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '1px 7px',
              borderRadius: '10px',
              background: tx.status === 'confirmed' ? 'rgba(62, 207, 142, 0.08)' : 'rgba(240, 160, 80, 0.1)',
              color: tx.status === 'confirmed' ? 'var(--green)' : '#f0a050',
              border: `1px solid ${tx.status === 'confirmed' ? 'rgba(62,207,142,0.15)' : 'rgba(240,160,80,0.2)'}`,
            }}>
              {tx.status === 'confirmed' ? 'Confirmé' : 'En attente'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '0.68rem', color: 'var(--text-dim)' }}>
              {tx.hash.slice(0, 12)}…{tx.hash.slice(-8)}
            </span>
          </div>
        </div>

        {/* Date */}
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{date}</div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', opacity: 0.7 }}>{time}</div>
        </div>

        {/* Amount */}
        <div style={{
          textAlign: 'right',
          flexShrink: 0,
          minWidth: '100px',
          fontFamily: '"DM Mono", monospace',
          fontSize: '0.9rem',
          fontWeight: 500,
          color: isReceived ? 'var(--green)' : 'var(--red)',
        }}>
          {isReceived ? '+' : '−'}{tx.amount} {tx.symbol}
        </div>
      </div>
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
    <div style={{ maxWidth: '800px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 6px', color: 'var(--text-primary)' }}>
          Historique
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
          {history.length > 0 ? `${history.length} transaction${history.length > 1 ? 's' : ''}` : 'Transactions récentes'}
        </p>
      </div>

      <div style={{
        background: 'var(--surface-1)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        overflow: 'hidden',
      }}>
        {/* Table header */}
        {history.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            padding: '10px 20px',
            borderBottom: '1px solid var(--border)',
            background: 'var(--surface-2)',
          }}>
            <div style={{ width: '36px', flexShrink: 0 }} />
            <div style={{ flex: 1, fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-dim)' }}>Transaction</div>
            <div style={{ textAlign: 'right', flexShrink: 0, fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-dim)' }}>Date</div>
            <div style={{ textAlign: 'right', flexShrink: 0, minWidth: '100px', fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-dim)' }}>Montant</div>
          </div>
        )}

        {history.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '12px', opacity: 0.3 }}>⏳</div>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.875rem', margin: 0 }}>Aucune transaction trouvée</p>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginTop: '4px', opacity: 0.7 }}>Les transactions apparaîtront ici</p>
          </div>
        ) : (
          history.map(tx => <TxRow key={`${tx.chain}-${tx.hash}`} tx={tx} />)
        )}
      </div>
    </div>
  )
}
