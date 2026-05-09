import { useState } from 'react'
import { useWalletStore } from '../store/walletStore'
import { encryptKey, decryptKey } from '../crypto/keystore'
import { generateEthWallet, getEthAddress } from '../crypto/ethereum'
import { generateBtcWallet, getBtcAddress } from '../crypto/bitcoin'
import type { Account } from '../types'

interface Props {
  onUnlocked: () => void
}

type Mode = 'choice' | 'create' | 'import' | 'unlock'

const ShieldIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--gold)' }}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <path d="m9 12 2 2 4-4"/>
  </svg>
)

export function Unlock({ onUnlocked }: Props) {
  const { accounts, addAccount } = useWalletStore()
  const [mode, setMode] = useState<Mode>(accounts.length > 0 ? 'unlock' : 'choice')
  const [password, setPassword] = useState('')
  const [ethKey, setEthKey] = useState('')
  const [btcKey, setBtcKey] = useState('')
  const [accountName, setAccountName] = useState('Compte 1')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!password || password.length < 8) { setError('Mot de passe minimum 8 caractères'); return }
    setLoading(true); setError('')
    try {
      const eth = generateEthWallet()
      const btc = generateBtcWallet()
      const account: Account = {
        id: crypto.randomUUID(),
        name: accountName,
        eth: { address: eth.address, encrypted: await encryptKey(eth.privateKey, password) },
        btc: { address: btc.address, encrypted: await encryptKey(btc.privateKeyWIF, password) },
      }
      addAccount(account)
      onUnlocked()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleImport() {
    if (!password || password.length < 8) { setError('Mot de passe minimum 8 caractères'); return }
    if (!ethKey && !btcKey) { setError('Fournir au moins une clé privée'); return }
    setLoading(true); setError('')
    try {
      const eth = ethKey
        ? { address: getEthAddress(ethKey), encrypted: await encryptKey(ethKey, password) }
        : { address: '', encrypted: { iv: '', salt: '', ciphertext: '' } }
      const btc = btcKey
        ? { address: getBtcAddress(btcKey), encrypted: await encryptKey(btcKey, password) }
        : { address: '', encrypted: { iv: '', salt: '', ciphertext: '' } }
      const account: Account = { id: crypto.randomUUID(), name: accountName, eth, btc }
      addAccount(account)
      onUnlocked()
    } catch (e: unknown) {
      setError('Clé invalide : ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }

  async function handleUnlock() {
    setLoading(true); setError('')
    try {
      const active = accounts[0]
      if (active.eth.encrypted.ciphertext) {
        await decryptKey(active.eth.encrypted, password)
      }
      onUnlocked()
    } catch {
      setError('Mot de passe incorrect')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      width: '400px',
      padding: '48px 40px',
      background: 'var(--surface-1)',
      border: '1px solid var(--border)',
      borderRadius: '20px',
      position: 'relative',
      zIndex: 1,
    }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '36px' }}>
        <div style={{ display: 'inline-flex', padding: '16px', background: 'var(--gold-glow)', borderRadius: '50%', marginBottom: '16px', border: '1px solid rgba(201,168,76,0.2)' }}>
          <ShieldIcon />
        </div>
        <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 6px', color: 'var(--text-primary)' }}>
          MonWallet
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
          {mode === 'unlock' ? `Bienvenue, ${accounts[0]?.name}` :
           mode === 'create' ? 'Créer un nouveau portefeuille' :
           mode === 'import' ? 'Importer une clé existante' :
           'Portefeuille multi-chaîne sécurisé'}
        </p>
      </div>

      {/* Choice */}
      {mode === 'choice' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button className="btn-primary" style={{ padding: '12px', width: '100%' }} onClick={() => setMode('create')}>
            Créer un nouveau wallet
          </button>
          <button className="btn-ghost" style={{ padding: '12px', width: '100%' }} onClick={() => setMode('import')}>
            Importer une clé existante
          </button>
        </div>
      )}

      {/* Create / Import */}
      {(mode === 'create' || mode === 'import') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            className="input-field"
            placeholder="Nom du compte"
            value={accountName}
            onChange={e => setAccountName(e.target.value)}
          />
          <input
            className="input-field"
            type="password"
            placeholder="Mot de passe (min. 8 caractères)"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          {mode === 'import' && (
            <>
              <input className="input-field" placeholder="Clé privée ETH (0x…)" value={ethKey} onChange={e => setEthKey(e.target.value)} />
              <input className="input-field" placeholder="Clé privée BTC (WIF)" value={btcKey} onChange={e => setBtcKey(e.target.value)} />
            </>
          )}
          {error && (
            <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>
              {error}
            </p>
          )}
          <button
            className="btn-primary"
            style={{ padding: '12px', width: '100%', marginTop: '4px' }}
            onClick={mode === 'create' ? handleCreate : handleImport}
            disabled={loading}
          >
            {loading ? 'Chargement…' : mode === 'create' ? 'Créer le wallet' : 'Importer'}
          </button>
          <button
            style={{ background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '0.8rem', cursor: 'pointer', padding: '4px' }}
            onClick={() => setMode('choice')}
          >
            ← Retour
          </button>
        </div>
      )}

      {/* Unlock */}
      {mode === 'unlock' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            className="input-field"
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUnlock()}
            autoFocus
          />
          {error && (
            <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>
              {error}
            </p>
          )}
          <button
            className="btn-primary"
            style={{ padding: '12px', width: '100%' }}
            onClick={handleUnlock}
            disabled={loading}
          >
            {loading ? 'Vérification…' : 'Déverrouiller'}
          </button>
        </div>
      )}

      {/* Security note */}
      <p style={{ color: 'var(--text-dim)', fontSize: '0.7rem', textAlign: 'center', marginTop: '24px', marginBottom: 0, lineHeight: 1.6 }}>
        Vos clés restent chiffrées localement — elles ne quittent jamais votre appareil.
      </p>
    </div>
  )
}
