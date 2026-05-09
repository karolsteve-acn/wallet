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

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 text-sm'

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Comptes</h1>
        <button onClick={() => setShowCreate(!showCreate)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-semibold">+ Nouveau</button>
      </div>

      {showCreate && (
        <div className="bg-gray-800 rounded-xl p-4 space-y-3">
          <input className={inputClass} placeholder="Nom du compte" value={newName} onChange={e => setNewName(e.target.value)} />
          <input className={inputClass} type="password" placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)} />
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button onClick={handleCreate} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
            {loading ? 'Création...' : 'Créer'}
          </button>
        </div>
      )}

      <div className="space-y-2">
        {accounts.map(acc => (
          <div key={acc.id} className={`bg-gray-800 rounded-xl p-4 space-y-2 border-2 transition-colors ${acc.id === activeAccountId ? 'border-indigo-500' : 'border-transparent'}`}>
            {editingId === acc.id ? (
              <div className="flex gap-2">
                <input className="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm" value={editName} onChange={e => setEditName(e.target.value)} />
                <button onClick={() => { renameAccount(acc.id, editName); setEditingId(null) }} className="bg-green-700 text-white px-2 py-1 rounded text-xs">OK</button>
                <button onClick={() => setEditingId(null)} className="bg-gray-700 text-white px-2 py-1 rounded text-xs">✕</button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="font-semibold">{acc.name}</span>
                <div className="flex gap-2">
                  <button onClick={() => setActiveAccount(acc.id)} className={`text-xs px-2 py-1 rounded ${acc.id === activeAccountId ? 'bg-indigo-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                    {acc.id === activeAccountId ? '✓ Actif' : 'Activer'}
                  </button>
                  <button onClick={() => { setEditingId(acc.id); setEditName(acc.name) }} className="text-xs px-2 py-1 rounded bg-gray-700 text-gray-300 hover:bg-gray-600">✏️</button>
                  {accounts.length > 1 && (
                    <button onClick={() => setConfirmDeleteId(acc.id)} className="text-xs px-2 py-1 rounded bg-red-900/40 text-red-400 hover:bg-red-900/70">🗑</button>
                  )}
                </div>
              </div>
            )}
            <p className="text-gray-500 text-xs">ETH: {acc.eth.address ? acc.eth.address.slice(0, 12) + '…' : '—'}</p>
            <p className="text-gray-500 text-xs">BTC: {acc.btc.address ? acc.btc.address.slice(0, 12) + '…' : '—'}</p>

            {confirmDeleteId === acc.id && (
              <div className="bg-red-900/20 border border-red-800 rounded-lg p-3 space-y-2">
                <p className="text-red-400 text-sm">Supprimer "{acc.name}" ? Cette action est irréversible.</p>
                <div className="flex gap-2">
                  <button onClick={() => { removeAccount(acc.id); setConfirmDeleteId(null) }} className="flex-1 bg-red-700 hover:bg-red-600 text-white py-1 rounded text-sm">Supprimer</button>
                  <button onClick={() => setConfirmDeleteId(null)} className="flex-1 bg-gray-700 text-white py-1 rounded text-sm">Annuler</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
