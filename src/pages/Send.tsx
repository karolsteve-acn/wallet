import { useState } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { decryptKey } from '../crypto/keystore'
import { signAndBroadcastEth, estimateEthFee } from '../crypto/ethereum'
import { signAndBroadcastBtc, estimateBtcFee } from '../crypto/bitcoin'
import { fetchBtcUtxos } from '../api/bitcoin'

type Chain = 'eth' | 'btc'
type Step = 'form' | 'confirm' | 'done' | 'error'

export function Send() {
  const store = useWalletStore()
  const account = getActiveAccount(store)

  const [chain, setChain] = useState<Chain>('eth')
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState<Step>('form')
  const [feeEst, setFeeEst] = useState('')
  const [txHash, setTxHash] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const rpcUrl = `https://eth-mainnet.g.alchemy.com/v2/${import.meta.env.VITE_ALCHEMY_API_KEY}`

  async function handleEstimate() {
    if (!to || !amount) { setErrorMsg('Adresse et montant requis'); return }
    setLoading(true); setErrorMsg('')
    try {
      if (chain === 'eth') {
        const { estimatedEth } = await estimateEthFee(rpcUrl)
        setFeeEst(`~${estimatedEth} ETH`)
      } else {
        const { estimatedBtc, satPerVbyte } = await estimateBtcFee()
        setFeeEst(`~${estimatedBtc} BTC (${satPerVbyte} sat/vB)`)
      }
      setStep('confirm')
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleSend() {
    if (!account) return
    setLoading(true); setErrorMsg('')
    try {
      let hash: string
      if (chain === 'eth') {
        const privateKey = await decryptKey(account.eth.encrypted, password)
        hash = await signAndBroadcastEth(privateKey, to, amount, rpcUrl)
      } else {
        const privateKeyWIF = await decryptKey(account.btc.encrypted, password)
        const utxos = await fetchBtcUtxos(account.btc.address)
        const satoshis = Math.round(parseFloat(amount) * 1e8)
        hash = await signAndBroadcastBtc(privateKeyWIF, to, satoshis, utxos)
      }
      setTxHash(hash)
      setStep('done')
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e))
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500'
  const btnClass = 'w-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50'
  const explorerBase = chain === 'eth' ? 'https://etherscan.io/tx/' : 'https://mempool.space/tx/'

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Envoyer</h1>

      {step === 'form' && (
        <>
          <div className="flex gap-2">
            {(['eth', 'btc'] as Chain[]).map(c => (
              <button key={c} onClick={() => setChain(c)} className={`flex-1 py-2 rounded-lg font-semibold text-sm transition-colors ${chain === c ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                {c.toUpperCase()}
              </button>
            ))}
          </div>
          <input className={inputClass} placeholder={chain === 'eth' ? 'Adresse ETH (0x...)' : 'Adresse BTC (bc1q...)'} value={to} onChange={e => setTo(e.target.value)} />
          <input className={inputClass} type="number" placeholder={`Montant en ${chain.toUpperCase()}`} value={amount} onChange={e => setAmount(e.target.value)} />
          {errorMsg && <p className="text-red-400 text-sm">{errorMsg}</p>}
          <button className={btnClass} onClick={handleEstimate} disabled={loading}>
            {loading ? 'Estimation...' : 'Estimer les frais →'}
          </button>
        </>
      )}

      {step === 'confirm' && (
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-400">Réseau</span><span>{chain.toUpperCase()}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Destinataire</span><span className="truncate max-w-[180px]">{to}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Montant</span><span>{amount} {chain.toUpperCase()}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Frais estimés</span><span className="text-yellow-400">{feeEst}</span></div>
          </div>
          <input className={inputClass} type="password" placeholder="Mot de passe pour signer" value={password} onChange={e => setPassword(e.target.value)} />
          {errorMsg && <p className="text-red-400 text-sm">{errorMsg}</p>}
          <button className={btnClass} onClick={handleSend} disabled={loading}>
            {loading ? 'Envoi en cours...' : '✓ Confirmer et envoyer'}
          </button>
          <button className="w-full text-gray-500 text-sm" onClick={() => { setStep('form'); setErrorMsg('') }}>Annuler</button>
        </div>
      )}

      {step === 'done' && (
        <div className="text-center space-y-4 py-8">
          <p className="text-4xl">✅</p>
          <p className="text-green-400 font-semibold">Transaction envoyée !</p>
          <a href={`${explorerBase}${txHash}`} target="_blank" rel="noopener noreferrer" className="text-indigo-400 text-sm underline break-all">{txHash}</a>
          <button className={btnClass} onClick={() => { setStep('form'); setTo(''); setAmount(''); setPassword(''); setTxHash('') }}>Nouvelle transaction</button>
        </div>
      )}

      {step === 'error' && (
        <div className="text-center space-y-4 py-8">
          <p className="text-4xl">❌</p>
          <p className="text-red-400 text-sm">{errorMsg}</p>
          <button className={btnClass} onClick={() => { setStep('form'); setErrorMsg('') }}>Réessayer</button>
        </div>
      )}
    </div>
  )
}
