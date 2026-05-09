export interface EncryptedKey {
  iv: string        // base64
  salt: string      // base64
  ciphertext: string // base64
}

export interface Account {
  id: string
  name: string
  eth: { address: string; encrypted: EncryptedKey }
  btc: { address: string; encrypted: EncryptedKey }
}

export interface Transaction {
  hash: string
  chain: 'eth' | 'btc'
  direction: 'sent' | 'received'
  amount: string      // human-readable, e.g. "0.05"
  symbol: 'ETH' | 'BTC'
  timestamp: number   // unix seconds
  status: 'confirmed' | 'pending'
  explorerUrl: string
}

export interface Prices {
  eth: { usd: number; eur: number }
  btc: { usd: number; eur: number }
}

export interface Balances {
  eth: string  // human-readable ETH, e.g. "1.24"
  btc: string  // human-readable BTC, e.g. "0.004"
}
