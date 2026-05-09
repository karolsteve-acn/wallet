import { useState } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { decryptKey } from '../crypto/keystore'
import { fetchBtcUtxos } from '../api/bitcoin'
import { fetchSwapQuote, createSwapOrder } from '../api/changenow'
import type { SwapQuote, SwapOrder } from '../api/changenow'
import { signAndBroadcastBtcRaw } from '../crypto/bitcoin'

type Step = 'form' | 'quote' | 'sending' | 'done' | 'error'

const ArrowDownIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14M5 12l7 7 7-7"/>
  </svg>
)

export function Swap() {
  const store = useWalletStore()
  const account = getActiveAccount(store)

  const [amountBtc, setAmountBtc] = useState('')
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_CHANGENOW_API_KEY ?? '')
  const [showApiKey, setShowApiKey] = useState(false)
  const [step, setStep] = useState<Step>('form')
  const [quote, setQuote] = useState<SwapQuote | null>(null)
  const [order, setOrder] = useState<SwapOrder | null>(null)
  const [password, setPassword] = useState('')
  const [txHash, setTxHash] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const ethAddress = account?.eth.address ?? ''
  const btcAddress = account?.btc.address ?? ''

  async function handleGetQuote() {
    const amt = parseFloat(amountBtc)
    if (!amt || amt <= 0) { setErrorMsg('Entrez un montant valide'); return }
    if (!ethAddress) { setErrorMsg('Aucune adresse ETH sur ce compte'); return }
    setLoading(true); setErrorMsg('')
    try {
      const q = await fetchSwapQuote(amt)
      if (amt < q.minAmount) {
        setErrorMsg(`Montant minimum : ${q.minAmount} BTC`)
        setLoading(false)
        return
      }
      setQuote(q)
      setStep('quote')
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateOrder() {
    if (!apiKey.trim()) { setErrorMsg('Clé API ChangeNOW requise pour créer l\'échange'); return }
    if (!quote) return
    setLoading(true); setErrorMsg('')
    try {
      const o = await createSwapOrder(parseFloat(amountBtc), ethAddress, apiKey.trim())
      setOrder(o)
      setStep('sending')
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleSend() {
    if (!account || !order) return
    setLoading(true); setErrorMsg('')
    try {
      const privateKeyWIF = await decryptKey(account.btc.encrypted, password)
      const utxos = await fetchBtcUtxos(btcAddress)
      if (utxos.length === 0) throw new Error('Aucun UTXO — solde BTC insuffisant')
      const sats = Math.round(parseFloat(amountBtc) * 1e8)
      const hash = await signAndBroadcastBtcRaw(privateKeyWIF, order.payinAddress, sats, utxos)
      setTxHash(hash)
      setStep('done')
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e))
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const SectionLabel = ({ children }: { children: string }) => (
    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
      {children}
    </div>
  )

  const reset = () => { setStep('form'); setAmountBtc(''); setPassword(''); setTxHash(''); setQuote(null); setOrder(null); setErrorMsg('') }

  return (
    <div style={{ maxWidth: '520px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 6px', color: 'var(--text-primary)' }}>
          Swap BTC → ETH
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
          Via <a href="https://changenow.io" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold)', textDecoration: 'none' }}>ChangeNOW</a> — échange non-custodial
        </p>
      </div>

      {/* Step: Form */}
      {step === 'form' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* From */}
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px 20px' }}>
            <SectionLabel>Tu envoies</SectionLabel>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '72px' }}>
                <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="16" fill="rgba(247,147,26,0.15)"/>
                  <path d="M21.5 14c.3-2-1.2-3-3.3-3.7l.7-2.7-1.6-.4-.7 2.7-1.3-.3.7-2.7-1.6-.4-.7 2.7-2.6-.7-.4 1.7s1.2.3 1.2.3c.6.2.7.6.7 1l-.7 2.9c.1 0 .2 0 .3.1-.1 0-.2-.1-.3-.1l-1 3.9c-.1.2-.3.5-.7.4 0 0-1.2-.3-1.2-.3l-.8 1.8 2.5.6 1.4.3-.7 2.7 1.6.4.7-2.7 1.3.3-.7 2.7 1.6.4.7-2.7c2.7.5 4.7.3 5.5-2.1.7-1.9-.1-3-1.4-3.7 1-.2 1.7-.9 1.9-2.2zm-3.4 4.8c-.5 2-3.9.9-5 .6l.9-3.5c1.1.3 4.7.8 4.1 2.9zm.5-4.9c-.5 1.8-3.3.9-4.2.7l.8-3.2c.9.2 3.9.6 3.4 2.5z" fill="#f7931a"/>
                </svg>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>BTC</span>
              </div>
              <input
                className="input-field"
                type="number"
                placeholder="0.00"
                value={amountBtc}
                onChange={e => setAmountBtc(e.target.value)}
                style={{ flex: 1, background: 'transparent', border: 'none', fontSize: '1.4rem', padding: '4px 0', fontFamily: '"DM Mono", monospace', color: 'var(--text-primary)' }}
              />
            </div>
            {btcAddress && <div style={{ marginTop: '8px', fontSize: '0.68rem', color: 'var(--text-dim)', fontFamily: '"DM Mono", monospace' }}>{btcAddress.slice(0,18)}…</div>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--text-dim)' }}>
            <ArrowDownIcon />
          </div>

          {/* To */}
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px 20px' }}>
            <SectionLabel>Tu reçois (estimé)</SectionLabel>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '72px' }}>
                <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="16" fill="rgba(98,126,234,0.15)"/>
                  <path d="M16 5.5L9 16.5l7 4 7-4L16 5.5z" fill="#627eea" opacity="0.8"/>
                  <path d="M9 16.5L16 26.5l7-10-7 4-7-4z" fill="#627eea"/>
                </svg>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>ETH</span>
              </div>
              <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '1.4rem', color: 'var(--text-dim)', padding: '4px 0' }}>~</span>
            </div>
            {ethAddress && <div style={{ marginTop: '8px', fontSize: '0.68rem', color: 'var(--text-dim)', fontFamily: '"DM Mono", monospace' }}>{ethAddress.slice(0,18)}…</div>}
          </div>

          {/* API key status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: '8px' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: apiKey ? 'var(--green)' : 'var(--red)', flexShrink: 0 }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {apiKey ? 'Clé API ChangeNOW configurée' : 'Clé API manquante'}
            </span>
          </div>

          {errorMsg && <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>{errorMsg}</p>}

          <button className="btn-primary" style={{ padding: '12px', width: '100%' }} onClick={handleGetQuote} disabled={loading}>
            {loading ? 'Chargement du devis…' : 'Obtenir un devis →'}
          </button>
        </div>
      )}

      {/* Step: Quote */}
      {step === 'quote' && quote && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px 24px' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>Devis ChangeNOW</div>
            {[
              { label: 'Tu envoies', value: `${amountBtc} BTC` },
              { label: 'Tu reçois (estimé)', value: `~${quote.estimatedAmount.toFixed(6)} ETH`, highlight: true },
              { label: 'Délai estimé', value: `${quote.transactionSpeedForecast} min` },
              { label: 'Montant minimum', value: `${quote.minAmount} BTC` },
            ].map(row => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{row.label}</span>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: '0.85rem', color: row.highlight ? 'var(--green)' : 'var(--text-primary)' }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {errorMsg && <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>{errorMsg}</p>}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn-ghost" style={{ flex: 1, padding: '12px' }} onClick={reset}>Annuler</button>
            <button className="btn-primary" style={{ flex: 2, padding: '12px' }} onClick={handleCreateOrder} disabled={loading}>
              {loading ? 'Création de l\'ordre…' : 'Créer l\'échange →'}
            </button>
          </div>
        </div>
      )}

      {/* Step: Sending (have order, need to sign BTC tx) */}
      {step === 'sending' && order && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ background: 'var(--surface-2)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '12px', padding: '20px 24px' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>
              Ordre créé — Signature requise
            </div>
            {[
              { label: 'ID échange', value: order.id },
              { label: 'Envoie', value: `${order.fromAmount} BTC` },
              { label: 'Vers vault', value: order.payinAddress },
              { label: 'Reçois (estimé)', value: `~${order.toAmount.toFixed(6)} ETH`, highlight: true },
            ].map(row => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', flexShrink: 0 }}>{row.label}</span>
                <span style={{
                  fontFamily: '"DM Mono", monospace', fontSize: '0.75rem',
                  color: row.highlight ? 'var(--green)' : 'var(--text-primary)',
                  maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right',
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

          {errorMsg && <p style={{ color: 'var(--red)', fontSize: '0.8rem', margin: 0, padding: '8px 12px', background: 'rgba(255,107,107,0.08)', borderRadius: '6px', border: '1px solid rgba(255,107,107,0.15)' }}>{errorMsg}</p>}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn-ghost" style={{ flex: 1, padding: '12px' }} onClick={reset}>Annuler</button>
            <button className="btn-primary" style={{ flex: 2, padding: '12px' }} onClick={handleSend} disabled={loading}>
              {loading ? 'Signature en cours…' : 'Signer et envoyer les BTC'}
            </button>
          </div>
        </div>
      )}

      {/* Step: Done */}
      {step === 'done' && (
        <div style={{ textAlign: 'center', padding: '48px 32px', background: 'var(--surface-2)', border: '1px solid rgba(62,207,142,0.2)', borderRadius: '16px' }}>
          <div style={{ display: 'inline-flex', padding: '20px', background: 'rgba(62,207,142,0.08)', borderRadius: '50%', marginBottom: '20px' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5"/>
            </svg>
          </div>
          <h2 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.5rem', fontWeight: 400, color: 'var(--green)', marginBottom: '8px' }}>Swap en cours</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '16px' }}>
            BTC envoyé au vault ChangeNOW.<br/>
            Tu recevras tes ETH dans ~{quote?.transactionSpeedForecast ?? '10-60'} minutes.
          </p>
          {order && (
            <a
              href={`https://changenow.io/exchange/txs/${order.id}`}
              target="_blank" rel="noopener noreferrer"
              style={{ display: 'block', color: 'var(--gold)', fontSize: '0.78rem', marginBottom: '8px', textDecoration: 'underline' }}
            >
              Suivre l'échange #{order.id.slice(0, 8)}… →
            </a>
          )}
          <a
            href={`https://mempool.space/tx/${txHash}`}
            target="_blank" rel="noopener noreferrer"
            style={{ display: 'block', fontFamily: '"DM Mono", monospace', fontSize: '0.68rem', color: 'var(--text-dim)', wordBreak: 'break-all', marginBottom: '24px' }}
          >
            {txHash}
          </a>
          <button className="btn-ghost" style={{ padding: '10px 24px' }} onClick={reset}>Nouveau swap</button>
        </div>
      )}

      {/* Step: Error */}
      {step === 'error' && (
        <div style={{ textAlign: 'center', padding: '48px 32px', background: 'var(--surface-2)', border: '1px solid rgba(255,107,107,0.2)', borderRadius: '16px' }}>
          <div style={{ display: 'inline-flex', padding: '20px', background: 'rgba(255,107,107,0.1)', borderRadius: '50%', marginBottom: '20px' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>
            </svg>
          </div>
          <h2 style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.5rem', fontWeight: 400, color: 'var(--red)', marginBottom: '12px' }}>Échec</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '24px', wordBreak: 'break-word' }}>{errorMsg}</p>
          <button className="btn-ghost" style={{ padding: '10px 24px' }} onClick={reset}>Réessayer</button>
        </div>
      )}
    </div>
  )
}
