import { useState } from 'react'
import { useWalletStore } from '../store/walletStore'
import { encryptKey } from '../crypto/keystore'
import { generateEthWallet } from '../crypto/ethereum'
import { generateBtcWallet } from '../crypto/bitcoin'
import type { Account } from '../types'

export function Accounts() {
  const { accounts, activeAccountId, addAccount, removeAccount, renameAccount, setActiveAccount } = useWalletStore()
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [password, setPassword] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!newName.trim()) { setError('Nom requis'); return }
    if (!password || password.length < 8) { setError('Mot de passe min. 8 caractères'); return }
    setLoading(true); setError('')
    try {
      const eth = generateEthWallet()
      const btc = generateBtcWallet()
      const account: Account = {
        id: crypto.randomUUID(),
        name: newName.trim(),
        eth: { address: eth.address, encrypted: await encryptKey(eth.privateKey, password) },
        btc: { address: btc.address, encrypted: await encryptKey(btc.privateKeyWIF, password) },
      }
      addAccount(account)
      setShowCreate(false); setNewName(''); setPassword('')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const SectionLabel = ({ children }: { children: string }) => (
    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
      {children}
    </div>
  )

  return (
    <div style={{ maxWidth: '680px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 6px', color: 'var(--text-primary)' }}>
            Comptes
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
            {accounts.length} compte{accounts.length > 1 ? 's' : ''}
          </p>
        </div>
        <button
          className="btn-primary"
          style={{ padding: '9px 18px' }}
          onClick={() => { setShowCreate(!showCreate); setError('') }}
        >
          {showCreate ? '× Annuler' : '+ Nouveau compte'}
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div style={{
          background: 'var(--surface-2)',
          border: '1px solid var(--border-active)',
          borderRadius: '12px',
          padding: '20px 24px',
          marginBottom: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--gold)', marginBottom: '4px' }}>
            Nouveau compte
          </div>
          <div>
            <SectionLabel>Nom du compte</SectionLabel>
            <input className="input-field" placeholder="ex. Compte principal" value={newName} onChange={e => setNewName(e.target.value)} />
          </div>
          <div>
            <SectionLabel>Mot de passe</SectionLabel>
            <input className="input-field" type="password" placeholder="Min. 8 caractères" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && (
            <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>
              {error}
            </p>
          )}
          <button className="btn-primary" style={{ padding: '10px', width: '100%', marginTop: '4px' }} onClick={handleCreate} disabled={loading}>
            {loading ? 'Création…' : 'Créer le compte'}
          </button>
        </div>
      )}

      {/* Account list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {accounts.map(acc => (
          <div
            key={acc.id}
            style={{
              background: 'var(--surface-1)',
              border: acc.id === activeAccountId ? '1px solid var(--border-active)' : '1px solid var(--border)',
              borderRadius: '12px',
              padding: '18px 20px',
              transition: 'border-color 0.2s',
            }}
          >
            {editingId === acc.id ? (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  style={{
                    flex: 1,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    padding: '7px 10px',
                    color: 'var(--text-primary)',
                    fontSize: '0.875rem',
                    outline: 'none',
                  }}
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { renameAccount(acc.id, editName); setEditingId(null) } }}
                  autoFocus
                />
                <button
                  onClick={() => { renameAccount(acc.id, editName); setEditingId(null) }}
                  className="btn-primary"
                  style={{ padding: '7px 14px' }}
                >
                  OK
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="btn-ghost"
                  style={{ padding: '7px 14px' }}
                >
                  ✕
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '32px', height: '32px',
                      borderRadius: '50%',
                      background: acc.id === activeAccountId ? 'var(--gold-glow)' : 'var(--surface-3)',
                      border: acc.id === activeAccountId ? '1px solid var(--border-active)' : '1px solid var(--border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: acc.id === activeAccountId ? 'var(--gold)' : 'var(--text-dim)',
                    }}>
                      {acc.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{acc.name}</div>
                      {acc.id === activeAccountId && (
                        <div style={{ fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                          Actif
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {acc.id !== activeAccountId && (
                      <button
                        onClick={() => setActiveAccount(acc.id)}
                        className="btn-ghost"
                        style={{ padding: '5px 12px', fontSize: '0.75rem' }}
                      >
                        Activer
                      </button>
                    )}
                    <button
                      onClick={() => { setEditingId(acc.id); setEditName(acc.name) }}
                      style={{
                        background: 'var(--surface-3)', border: '1px solid var(--border)',
                        borderRadius: '6px', padding: '5px 10px', cursor: 'pointer',
                        color: 'var(--text-muted)', fontSize: '0.75rem', transition: 'background 0.15s',
                      }}
                    >
                      Renommer
                    </button>
                    {accounts.length > 1 && (
                      <button
                        onClick={() => setConfirmDeleteId(acc.id)}
                        style={{
                          background: 'rgba(255,107,107,0.06)', border: '1px solid rgba(255,107,107,0.15)',
                          borderRadius: '6px', padding: '5px 10px', cursor: 'pointer',
                          color: 'var(--red)', fontSize: '0.75rem',
                        }}
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>

                {/* Addresses */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {acc.eth.address && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="chain-badge-eth">ETH</span>
                      <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                        {acc.eth.address.slice(0, 14)}…{acc.eth.address.slice(-6)}
                      </span>
                    </div>
                  )}
                  {acc.btc.address && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="chain-badge-btc">BTC</span>
                      <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                        {acc.btc.address.slice(0, 14)}…{acc.btc.address.slice(-6)}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}

            {confirmDeleteId === acc.id && (
              <div style={{
                marginTop: '14px',
                padding: '14px 16px',
                background: 'rgba(255,107,107,0.06)',
                border: '1px solid rgba(255,107,107,0.2)',
                borderRadius: '8px',
              }}>
                <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: '0 0 10px' }}>
                  Supprimer <strong>"{acc.name}"</strong> ? Cette action est irréversible.
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => { removeAccount(acc.id); setConfirmDeleteId(null) }}
                    style={{
                      flex: 1, background: 'rgba(255,107,107,0.15)', border: '1px solid rgba(255,107,107,0.3)',
                      borderRadius: '6px', padding: '7px', cursor: 'pointer', color: 'var(--red)', fontSize: '0.8rem',
                    }}
                  >
                    Confirmer la suppression
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(null)}
                    className="btn-ghost"
                    style={{ flex: 1, padding: '7px', fontSize: '0.8rem' }}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
