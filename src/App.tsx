import { useState } from 'react'
import type { ReactElement } from 'react'
import { useWalletStore } from './store/walletStore'
import { TabBar } from './components/TabBar'
import { Unlock } from './pages/Unlock'
import { Portfolio } from './pages/Portfolio'
import { Send } from './pages/Send'
import { Receive } from './pages/Receive'
import { History } from './pages/History'
import { Accounts } from './pages/Accounts'

type Tab = 'portfolio' | 'send' | 'receive' | 'history' | 'accounts'

export default function App() {
  const accounts = useWalletStore(s => s.accounts)
  const [tab, setTab] = useState<Tab>('portfolio')
  const [unlocked, setUnlocked] = useState(false)

  if (accounts.length === 0 || !unlocked) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <Unlock onUnlocked={() => setUnlocked(true)} />
      </div>
    )
  }

  const pages: Record<Tab, ReactElement> = {
    portfolio: <Portfolio />,
    send: <Send />,
    receive: <Receive />,
    history: <History />,
    accounts: <Accounts />,
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-16 max-w-md mx-auto">
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <span className="font-bold text-lg">🔐 MonWallet</span>
        <button onClick={() => setUnlocked(false)} className="text-gray-500 hover:text-gray-300 text-sm">Verrouiller</button>
      </header>
      {pages[tab]}
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}
