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

  const explorerBase = chain === 'eth' ? 'https://etherscan.io/tx/' : 'https://mempool.space/tx/'

  const SectionLabel = ({ children }: { children: string }) => (
    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
      {children}
    </div>
  )

  return (
    <div style={{ maxWidth: '560px' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 6px', color: 'var(--text-primary)' }}>
          Envoyer
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
          Signer et diffuser une transaction
        </p>
      </div>

      {step === 'form' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Chain selector */}
          <div>
            <SectionLabel>Réseau</SectionLabel>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['eth', 'btc'] as Chain[]).map(c => (
                <button
                  key={c}
                  onClick={() => setChain(c)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    borderRadius: '8px',
                    border: chain === c ? '1px solid var(--border-active)' : '1px solid var(--border)',
                    background: chain === c ? 'var(--gold-glow)' : 'var(--surface-2)',
                    color: chain === c ? 'var(--gold)' : 'var(--text-muted)',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    letterSpacing: '0.05em',
                    transition: 'all 0.15s',
                  }}
                >
                  {c === 'eth' ? 'Ethereum (ETH)' : 'Bitcoin (BTC)'}
                </button>
              ))}
            </div>
          </div>

          {/* To address */}
          <div>
            <SectionLabel>Adresse destinataire</SectionLabel>
            <input
              className="input-field"
              placeholder={chain === 'eth' ? '0x…' : 'bc1q…'}
              value={to}
              onChange={e => setTo(e.target.value)}
            />
          </div>

          {/* Amount */}
          <div>
            <SectionLabel>Montant</SectionLabel>
            <div style={{ position: 'relative' }}>
              <input
                className="input-field"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                style={{ paddingRight: '52px' }}
              />
              <span style={{
                position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-dim)', letterSpacing: '0.05em',
              }}>
                {chain.toUpperCase()}
              </span>
            </div>
          </div>

          {errorMsg && (
            <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>
              {errorMsg}
            </p>
          )}

          <button className="btn-primary" style={{ padding: '12px', width: '100%' }} onClick={handleEstimate} disabled={loading}>
            {loading ? 'Estimation des frais…' : 'Estimer les frais →'}
          </button>
        </div>
      )}

      {step === 'confirm' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Summary card */}
          <div style={{
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '20px 24px',
          }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>
              Récapitulatif
            </div>
            {[
              { label: 'Réseau', value: chain.toUpperCase() },
              { label: 'Destinataire', value: to },
              { label: 'Montant', value: `${amount} ${chain.toUpperCase()}` },
              { label: 'Frais estimés', value: feeEst, highlight: true },
            ].map(row => (
              <div key={row.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0',
                borderBottom: '1px solid var(--border)',
              }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{row.label}</span>
                <span style={{
                  fontFamily: '"DM Mono", monospace',
                  fontSize: '0.8rem',
                  color: row.highlight ? '#f0a050' : 'var(--text-primary)',
                  maxWidth: '260px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  textAlign: 'right',
                }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          <div>
            <SectionLabel>Mot de passe pour signer</SectionLabel>
            <input
              className="input-field"
              type="password"
              placeholder="Entrez votre mot de passe"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoFocus
            />
          </div>

          {errorMsg && (
            <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>
              {errorMsg}
            </p>
          )}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn-ghost" style={{ flex: 1, padding: '12px' }} onClick={() => { setStep('form'); setErrorMsg('') }}>
              Annuler
            </button>
            <button className="btn-primary" style={{ flex: 2, padding: '12px' }} onClick={handleSend} disabled={loading}>
              {loading ? 'Envoi en cours…' : 'Confirmer et envoyer'}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div style={{
          textAlign: 'center',
          padding: '48px 32px',
          background: 'var(--surface-2)',
          border: '1px solid rgba(62, 207, 142, 0.2)',
          borderRadius: '16px',
        }}>
          <div style={{
            display: 'inline-flex', padding: '20px',
            background: 'rgba(62, 207, 142, 0.1)',
            borderRadius: '50%',
            marginBottom: '20px',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5"/>
            </svg>
          </div>
          <h2 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.5rem', fontWeight: 400, color: 'var(--green)', marginBottom: '8px' }}>Transaction envoyée</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '20px' }}>Votre transaction a été diffusée sur le réseau.</p>
          <a
            href={`${explorerBase}${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'block',
              fontFamily: '"DM Mono", monospace',
              fontSize: '0.7rem',
              color: 'var(--gold)',
              wordBreak: 'break-all',
              marginBottom: '24px',
              textDecoration: 'underline',
              textDecorationColor: 'var(--gold-dim)',
            }}
          >
            {txHash}
          </a>
          <button className="btn-ghost" style={{ padding: '10px 24px' }} onClick={() => { setStep('form'); setTo(''); setAmount(''); setPassword(''); setTxHash('') }}>
            Nouvelle transaction
          </button>
        </div>
      )}

      {step === 'error' && (
        <div style={{
          textAlign: 'center',
          padding: '48px 32px',
          background: 'var(--surface-2)',
          border: '1px solid rgba(255, 107, 107, 0.2)',
          borderRadius: '16px',
        }}>
          <div style={{
            display: 'inline-flex', padding: '20px',
            background: 'rgba(255, 107, 107, 0.1)',
            borderRadius: '50%',
            marginBottom: '20px',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>
            </svg>
          </div>
          <h2 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.5rem', fontWeight: 400, color: 'var(--red)', marginBottom: '12px' }}>Échec</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '24px', wordBreak: 'break-word' }}>{errorMsg}</p>
          <button className="btn-ghost" style={{ padding: '10px 24px' }} onClick={() => { setStep('form'); setErrorMsg('') }}>
            Réessayer
          </button>
        </div>
      )}
    </div>
  )
}
