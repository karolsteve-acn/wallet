import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { CopyButton } from '../components/CopyButton'

function QRDisplay({ value, label }: { value: string; label: string }) {
  const [dataUrl, setDataUrl] = useState('')

  useEffect(() => {
    if (!value) return
    QRCode.toDataURL(value, { width: 200, margin: 2 }).then(setDataUrl)
  }, [value])

  return (
    <div className="bg-gray-800 rounded-xl p-4 space-y-3">
      <h3 className="font-semibold text-lg">{label}</h3>
      {dataUrl && <img src={dataUrl} alt={`QR ${label}`} className="rounded-lg mx-auto bg-white p-2" width={200} height={200} />}
      <div className="flex items-center gap-2">
        <span className="text-gray-400 text-xs break-all flex-1">{value}</span>
        <CopyButton text={value} />
      </div>
    </div>
  )
}

export function Receive() {
  const store = useWalletStore()
  const account = getActiveAccount(store)

  if (!account) return <div className="p-4 text-gray-400">Aucun compte actif</div>

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Recevoir</h1>
      {account.eth.address && <QRDisplay value={account.eth.address} label="Ethereum (ETH)" />}
      {account.btc.address && <QRDisplay value={account.btc.address} label="Bitcoin (BTC)" />}
    </div>
  )
}
