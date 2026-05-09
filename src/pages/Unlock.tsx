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
    if (!password || password.length < 8) { setError('Mot de passe min. 8 caractères'); return }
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
    if (!password || password.length < 8) { setError('Mot de passe min. 8 caractères'); return }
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

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500'
  const btnClass = 'w-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50'

  return (
    <div className="w-full max-w-sm px-4">
      <h1 className="text-3xl font-bold text-center mb-8">🔐 Mon Wallet</h1>

      {mode === 'choice' && (
        <div className="space-y-3">
          <button className={btnClass} onClick={() => setMode('create')}>Créer un nouveau wallet</button>
          <button className="w-full border border-gray-700 hover:border-gray-500 text-gray-300 px-6 py-3 rounded-lg font-semibold transition-colors" onClick={() => setMode('import')}>Importer une clé existante</button>
        </div>
      )}

      {(mode === 'create' || mode === 'import') && (
        <div className="space-y-4">
          <input className={inputClass} placeholder="Nom du compte" value={accountName} onChange={e => setAccountName(e.target.value)} />
          <input className={inputClass} type="password" placeholder="Mot de passe (min. 8 caractères)" value={password} onChange={e => setPassword(e.target.value)} />
          {mode === 'import' && <>
            <input className={inputClass} placeholder="Clé privée ETH (0x...)" value={ethKey} onChange={e => setEthKey(e.target.value)} />
            <input className={inputClass} placeholder="Clé privée BTC (WIF)" value={btcKey} onChange={e => setBtcKey(e.target.value)} />
          </>}
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button className={btnClass} onClick={mode === 'create' ? handleCreate : handleImport} disabled={loading}>
            {loading ? 'Chargement...' : mode === 'create' ? 'Créer le wallet' : 'Importer'}
          </button>
          <button className="w-full text-gray-500 text-sm" onClick={() => setMode('choice')}>Retour</button>
        </div>
      )}

      {mode === 'unlock' && (
        <div className="space-y-4">
          <p className="text-gray-400 text-center text-sm">Bienvenue, {accounts[0]?.name}</p>
          <input className={inputClass} type="password" placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleUnlock()} />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button className={btnClass} onClick={handleUnlock} disabled={loading}>
            {loading ? 'Vérification...' : 'Déverrouiller'}
          </button>
        </div>
      )}
    </div>
  )
}
