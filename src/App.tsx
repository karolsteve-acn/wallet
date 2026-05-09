import { useState } from 'react'
import type { ReactElement } from 'react'
import { useWalletStore } from './store/walletStore'
import { Sidebar } from './components/Sidebar'
import { Unlock } from './pages/Unlock'
import { Portfolio } from './pages/Portfolio'
import { Send } from './pages/Send'
import { Receive } from './pages/Receive'
import { History } from './pages/History'
import { Accounts } from './pages/Accounts'
import { Swap } from './pages/Swap'

type Tab = 'portfolio' | 'send' | 'receive' | 'swap' | 'history' | 'accounts'

export default function App() {
  const accounts = useWalletStore(s => s.accounts)
  const [tab, setTab] = useState<Tab>('portfolio')
  const [unlocked, setUnlocked] = useState(false)

  if (accounts.length === 0 || !unlocked) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--surface-0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Background decoration */}
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(ellipse at center, rgba(201,168,76,0.04) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <Unlock onUnlocked={() => setUnlocked(true)} />
      </div>
    )
  }

  const pages: Record<Tab, ReactElement> = {
    portfolio: <Portfolio />,
    send: <Send />,
    receive: <Receive />,
    swap: <Swap />,
    history: <History />,
    accounts: <Accounts />,
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--surface-0)' }}>
      <Sidebar active={tab} onChange={setTab} onLock={() => setUnlocked(false)} />
      <main style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div className="fade-in" key={tab} style={{ flex: 1, padding: '36px 40px', maxWidth: '960px' }}>
          {pages[tab]}
        </div>
      </main>
    </div>
  )
}
