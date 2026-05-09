interface Props {
  onUnlocked: () => void
}

export function Unlock({ onUnlocked }: Props) {
  return (
    <div className="p-4 text-center">
      <h1 className="text-2xl font-bold mb-4">Mon Wallet</h1>
      <button
        onClick={onUnlocked}
        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg"
      >
        Continuer (temporaire)
      </button>
    </div>
  )
}
