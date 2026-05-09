import { useState } from 'react'

interface Props {
  text: string
  className?: string
}

export function CopyButton({ text, className = '' }: Props) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={copy}
      className={className}
      style={{
        flexShrink: 0,
        padding: '3px 10px',
        borderRadius: '5px',
        border: copied ? '1px solid rgba(62,207,142,0.3)' : '1px solid var(--border)',
        background: copied ? 'rgba(62,207,142,0.08)' : 'var(--surface-3)',
        color: copied ? 'var(--green)' : 'var(--text-dim)',
        fontSize: '0.68rem',
        cursor: 'pointer',
        transition: 'all 0.15s',
        fontFamily: '"DM Sans", sans-serif',
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
      }}
    >
      {copied ? '✓ Copié' : 'Copier'}
    </button>
  )
}
