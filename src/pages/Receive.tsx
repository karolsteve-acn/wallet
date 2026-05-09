import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { CopyButton } from '../components/CopyButton'

function QRDisplay({ value, label, badgeClass }: { value: string; label: string; badgeClass: string }) {
  const [dataUrl, setDataUrl] = useState('')

  useEffect(() => {
    if (!value) return
    QRCode.toDataURL(value, { width: 220, margin: 2, color: { dark: '#0d0c0a', light: '#e8e4dc' } }).then(setDataUrl)
  }, [value])

  return (
    <div style={{
      background: 'var(--surface-2)',
      border: '1px solid var(--border)',
      borderRadius: '16px',
      padding: '28px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '20px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '1rem' }}>{label}</span>
        <span className={badgeClass}>{label.includes('ETH') ? 'ETH' : 'BTC'}</span>
      </div>

      {dataUrl ? (
        <div style={{
          padding: '12px',
          background: 'var(--text-primary)',
          borderRadius: '12px',
          display: 'inline-block',
        }}>
          <img src={dataUrl} alt={`QR ${label}`} width={220} height={220} style={{ display: 'block', borderRadius: '4px' }} />
        </div>
      ) : (
        <div style={{
          width: '244px', height: '244px',
          background: 'var(--surface-3)',
          borderRadius: '12px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span className="animate-pulse-slow" style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>Génération…</span>
        </div>
      )}

      <div style={{
        width: '100%',
        background: 'var(--surface-1)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '10px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}>
        <span style={{
          flex: 1,
          fontFamily: '"DM Mono", monospace',
          fontSize: '0.7rem',
          color: 'var(--text-muted)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {value}
        </span>
        <CopyButton text={value} />
      </div>
    </div>
  )
}

export function Receive() {
  const store = useWalletStore()
  const account = getActiveAccount(store)

  if (!account) {
    return (
      <div style={{ color: 'var(--text-muted)', padding: '40px 0', textAlign: 'center' }}>
        Aucun compte actif
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '640px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 6px', color: 'var(--text-primary)' }}>
          Recevoir
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
          Partagez votre adresse pour recevoir des fonds
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {account.eth.address && (
          <QRDisplay value={account.eth.address} label="Ethereum" badgeClass="chain-badge-eth" />
        )}
        {account.btc.address && (
          <QRDisplay value={account.btc.address} label="Bitcoin" badgeClass="chain-badge-btc" />
        )}
      </div>

      <p style={{
        color: 'var(--text-dim)', fontSize: '0.75rem',
        textAlign: 'center', marginTop: '24px',
        padding: '12px 16px',
        background: 'var(--surface-1)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
      }}>
        Vérifiez toujours l'adresse avant de partager. N'envoyez que des fonds compatibles avec le réseau correspondant.
      </p>
    </div>
  )
}
