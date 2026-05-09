import { useTheme } from '../context/ThemeContext'

type Tab = 'portfolio' | 'send' | 'receive' | 'swap' | 'history' | 'accounts'

interface Props {
  active: Tab
  onChange: (tab: Tab) => void
  onLock: () => void
}

const PortfolioIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
  </svg>
)
const SendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>
  </svg>
)
const ReceiveIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2v14M5 9l7 7 7-7"/><path d="M5 20h14"/>
  </svg>
)
const SwapIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 16V4m0 0L3 8m4-4 4 4"/><path d="M17 8v12m0 0 4-4m-4 4-4-4"/>
  </svg>
)
const HistoryIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>
  </svg>
)
const AccountsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
)
const LockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
)
const SunIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
  </svg>
)
const MoonIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
  </svg>
)

const tabs: { id: Tab; label: string; Icon: () => JSX.Element }[] = [
  { id: 'portfolio', label: 'Portfolio', Icon: PortfolioIcon },
  { id: 'send', label: 'Envoyer', Icon: SendIcon },
  { id: 'receive', label: 'Recevoir', Icon: ReceiveIcon },
  { id: 'swap', label: 'Swap BTC→ETH', Icon: SwapIcon },
  { id: 'history', label: 'Historique', Icon: HistoryIcon },
  { id: 'accounts', label: 'Comptes', Icon: AccountsIcon },
]

export function Sidebar({ active, onChange, onLock }: Props) {
  const { theme, toggle } = useTheme()

  return (
    <aside style={{
      width: '220px',
      minWidth: '220px',
      background: 'var(--surface-1)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 16px',
      gap: '4px',
    }}>
      {/* Logo */}
      <div style={{ padding: '0 6px 28px' }}>
        <div style={{ fontFamily: '"DM Serif Display", serif', fontSize: '1.25rem', color: 'var(--gold)', letterSpacing: '-0.01em' }}>
          MonWallet
        </div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: '2px' }}>
          Crypto · ETH · BTC
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => onChange(id)} className={`nav-item${active === id ? ' active' : ''}`}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Bottom actions */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px', marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {/* Theme toggle */}
        <button
          onClick={toggle}
          className="nav-item"
          style={{ justifyContent: 'space-between' }}
          title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            <span>{theme === 'dark' ? 'Mode clair' : 'Mode sombre'}</span>
          </div>
          {/* Toggle pill */}
          <div style={{
            width: '32px', height: '18px',
            borderRadius: '9px',
            background: theme === 'dark' ? 'var(--surface-3)' : 'var(--gold)',
            border: '1px solid var(--border)',
            position: 'relative',
            transition: 'background 0.25s',
            flexShrink: 0,
          }}>
            <div style={{
              position: 'absolute',
              top: '2px',
              left: theme === 'dark' ? '2px' : '14px',
              width: '12px', height: '12px',
              borderRadius: '50%',
              background: theme === 'dark' ? 'var(--text-dim)' : '#fff',
              transition: 'left 0.25s',
            }} />
          </div>
        </button>

        {/* Lock */}
        <button className="nav-item" onClick={onLock} style={{ color: 'var(--text-dim)' }}>
          <LockIcon />
          <span>Verrouiller</span>
        </button>
      </div>
    </aside>
  )
}
