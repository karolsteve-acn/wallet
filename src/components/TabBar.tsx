type Tab = 'portfolio' | 'send' | 'receive' | 'history' | 'accounts'

interface Props {
  active: Tab
  onChange: (tab: Tab) => void
}

const tabs: { id: Tab; label: string; icon: string }[] = [
  { id: 'portfolio', label: 'Portfolio', icon: '📊' },
  { id: 'send', label: 'Envoyer', icon: '📤' },
  { id: 'receive', label: 'Recevoir', icon: '📥' },
  { id: 'history', label: 'Historique', icon: '📋' },
  { id: 'accounts', label: 'Comptes', icon: '👤' },
]

export function TabBar({ active, onChange }: Props) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-700 flex">
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`flex-1 flex flex-col items-center py-2 text-xs gap-1 transition-colors ${
            active === tab.id ? 'text-indigo-400' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          <span className="text-lg">{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
