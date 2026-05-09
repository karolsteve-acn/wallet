# Crypto Wallet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a multi-chain (ETH + BTC) crypto wallet web app with local encrypted key storage, portfolio view, send/receive, transaction history, and real-time prices.

**Architecture:** Vite + React + TypeScript frontend with three isolated layers: `src/crypto/` (key generation & signing, never leaves this layer), `src/api/` (external RPC/price calls, public addresses only), `src/store/` (Zustand global state, public data only). UI pages consume the store only.

**Tech Stack:** Vite, React 18, TypeScript, TailwindCSS, ethers.js v6, bitcoinjs-lib + tiny-secp256k1, Zustand, qrcode, CoinGecko API, Alchemy RPC, Mempool.space API.

---

## File Map

| File | Responsibility |
|---|---|
| `src/crypto/keystore.ts` | AES-256-GCM encrypt/decrypt with PBKDF2 key derivation |
| `src/crypto/ethereum.ts` | ETH key generation, address derivation, tx signing & broadcast |
| `src/crypto/bitcoin.ts` | BTC key generation, address derivation, tx signing & broadcast |
| `src/api/prices.ts` | CoinGecko — fetch ETH/BTC prices in USD/EUR |
| `src/api/ethereum.ts` | Alchemy — fetch ETH balance, transaction history |
| `src/api/bitcoin.ts` | Mempool.space — fetch BTC balance, transaction history |
| `src/store/walletStore.ts` | Zustand store: accounts list, active account, balances, prices |
| `src/types.ts` | Shared TypeScript types (Account, Transaction, Prices, etc.) |
| `src/components/TabBar.tsx` | Bottom tab navigation component |
| `src/components/CopyButton.tsx` | Copy-to-clipboard button |
| `src/pages/Unlock.tsx` | Create wallet / import / unlock with password |
| `src/pages/Portfolio.tsx` | Balance overview + total value in USD/EUR |
| `src/pages/Send.tsx` | Send ETH or BTC form with fee estimation |
| `src/pages/Receive.tsx` | Show addresses + QR codes |
| `src/pages/History.tsx` | Transaction history list |
| `src/pages/Accounts.tsx` | Account management (create, rename, delete) |
| `src/App.tsx` | Router: Unlock gate → tab layout |
| `src/main.tsx` | Entry point |
| `index.html` | Vite HTML entry |
| `vite.config.ts` | Vite config with Node polyfills |
| `.env.example` | Template for VITE_ALCHEMY_API_KEY |
| `src/test/setup.ts` | Vitest setup (TextEncoder, crypto polyfills) |

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `tailwind.config.js`, `postcss.config.js`, `.env.example`, `src/test/setup.ts`

- [ ] **Step 1: Initialize project**

```bash
cd C:/Users/TCHATCS/wallet
npm create vite@latest . -- --template react-ts
npm install
```

Expected: `node_modules/` created, `src/App.tsx` exists.

- [ ] **Step 2: Install all dependencies**

```bash
npm install ethers bitcoinjs-lib tiny-secp256k1 zustand qrcode
npm install -D tailwindcss postcss autoprefixer @types/qrcode vitest @vitejs/plugin-react jsdom vite-plugin-node-polyfills
npx tailwindcss init -p
```

- [ ] **Step 3: Configure Tailwind**

Replace `tailwind.config.js` with:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

Add to `src/index.css` (create if absent, replace content):

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 4: Configure Vite with Node polyfills**

Replace `vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  plugins: [react(), nodePolyfills()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
```

- [ ] **Step 5: Create test setup**

Create `src/test/setup.ts`:

```ts
import { TextEncoder, TextDecoder } from 'util'
global.TextEncoder = TextEncoder
global.TextDecoder = TextDecoder as typeof global.TextDecoder

// Web Crypto polyfill for Node test environment
import { webcrypto } from 'crypto'
Object.defineProperty(globalThis, 'crypto', { value: webcrypto })
```

- [ ] **Step 6: Create .env.example**

Create `.env.example`:

```
VITE_ALCHEMY_API_KEY=your_alchemy_api_key_here
VITE_ALCHEMY_NETWORK=eth-mainnet
```

Create `.env` (not committed):

```
VITE_ALCHEMY_API_KEY=
VITE_ALCHEMY_NETWORK=eth-mainnet
```

- [ ] **Step 7: Add vitest script to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 8: Verify scaffold builds**

```bash
npm run build
```

Expected: `dist/` created with no errors.

- [ ] **Step 9: Commit**

```bash
git init
echo "node_modules/\ndist/\n.env\n.superpowers/" > .gitignore
git add -A
git commit -m "feat: scaffold Vite + React + TS + Tailwind project"
```

---

## Task 2: Shared Types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Create types**

Create `src/types.ts`:

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared TypeScript types"
```

---

## Task 3: Keystore (Encrypt / Decrypt)

**Files:**
- Create: `src/crypto/keystore.ts`
- Test: `src/crypto/keystore.test.ts`

- [ ] **Step 1: Write failing test**

Create `src/crypto/keystore.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { encryptKey, decryptKey } from './keystore'

describe('keystore', () => {
  it('encrypts and decrypts a private key round-trip', async () => {
    const privateKey = '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef'
    const password = 'test-password-123'

    const encrypted = await encryptKey(privateKey, password)

    expect(encrypted.iv).toBeTruthy()
    expect(encrypted.salt).toBeTruthy()
    expect(encrypted.ciphertext).toBeTruthy()
    expect(encrypted.ciphertext).not.toContain('deadbeef')

    const decrypted = await decryptKey(encrypted, password)
    expect(decrypted).toBe(privateKey)
  })

  it('throws on wrong password', async () => {
    const encrypted = await encryptKey('0xabc123', 'correct-password')
    await expect(decryptKey(encrypted, 'wrong-password')).rejects.toThrow()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/crypto/keystore.test.ts
```

Expected: FAIL — "Cannot find module './keystore'"

- [ ] **Step 3: Implement keystore**

Create `src/crypto/keystore.ts`:

```ts
import type { EncryptedKey } from '../types'

const PBKDF2_ITERATIONS = 100_000

function b64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

function unb64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), c => c.charCodeAt(0))
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function encryptKey(privateKey: string, password: string): Promise<EncryptedKey> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const enc = new TextEncoder()
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(privateKey))
  return { iv: b64(iv), salt: b64(salt), ciphertext: b64(ciphertext) }
}

export async function decryptKey(encrypted: EncryptedKey, password: string): Promise<string> {
  const salt = unb64(encrypted.salt)
  const iv = unb64(encrypted.iv)
  const ciphertext = unb64(encrypted.ciphertext)
  const key = await deriveKey(password, salt)
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return new TextDecoder().decode(plaintext)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/crypto/keystore.test.ts
```

Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/crypto/keystore.ts src/crypto/keystore.test.ts
git commit -m "feat: add AES-256-GCM keystore with PBKDF2 key derivation"
```

---

## Task 4: Ethereum Crypto

**Files:**
- Create: `src/crypto/ethereum.ts`
- Test: `src/crypto/ethereum.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/crypto/ethereum.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { generateEthWallet, getEthAddress, signAndBroadcastEth } from './ethereum'

describe('ethereum crypto', () => {
  it('generates a wallet with address and private key', () => {
    const { privateKey, address } = generateEthWallet()
    expect(privateKey).toMatch(/^0x[0-9a-f]{64}$/)
    expect(address).toMatch(/^0x[0-9a-fA-F]{40}$/)
  })

  it('derives address from private key', () => {
    const { privateKey, address } = generateEthWallet()
    expect(getEthAddress(privateKey)).toBe(address)
  })

  it('getEthAddress throws on invalid key', () => {
    expect(() => getEthAddress('not-a-key')).toThrow()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/crypto/ethereum.test.ts
```

Expected: FAIL — "Cannot find module './ethereum'"

- [ ] **Step 3: Implement ethereum crypto**

Create `src/crypto/ethereum.ts`:

```ts
import { ethers } from 'ethers'

export interface EthWallet {
  privateKey: string
  address: string
}

export function generateEthWallet(): EthWallet {
  const wallet = ethers.Wallet.createRandom()
  return { privateKey: wallet.privateKey, address: wallet.address }
}

export function getEthAddress(privateKey: string): string {
  return new ethers.Wallet(privateKey).address
}

export async function signAndBroadcastEth(
  privateKey: string,
  to: string,
  amountEth: string,
  rpcUrl: string
): Promise<string> {
  const provider = new ethers.JsonRpcProvider(rpcUrl)
  const wallet = new ethers.Wallet(privateKey, provider)
  const tx = await wallet.sendTransaction({
    to,
    value: ethers.parseEther(amountEth),
  })
  return tx.hash
}

export async function estimateEthFee(rpcUrl: string): Promise<{ maxFeePerGas: bigint; maxPriorityFeePerGas: bigint; estimatedEth: string }> {
  const provider = new ethers.JsonRpcProvider(rpcUrl)
  const feeData = await provider.getFeeData()
  const maxFeePerGas = feeData.maxFeePerGas ?? 0n
  const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas ?? 0n
  const gasLimit = 21000n
  const estimatedEth = ethers.formatEther(maxFeePerGas * gasLimit)
  return { maxFeePerGas, maxPriorityFeePerGas, estimatedEth }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/crypto/ethereum.test.ts
```

Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/crypto/ethereum.ts src/crypto/ethereum.test.ts
git commit -m "feat: add ETH key generation, address derivation, and tx broadcast"
```

---

## Task 5: Bitcoin Crypto

**Files:**
- Create: `src/crypto/bitcoin.ts`
- Test: `src/crypto/bitcoin.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/crypto/bitcoin.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { generateBtcWallet, getBtcAddress } from './bitcoin'

describe('bitcoin crypto', () => {
  it('generates a wallet with WIF private key and bech32 address', () => {
    const { privateKeyWIF, address } = generateBtcWallet()
    expect(privateKeyWIF).toBeTruthy()
    expect(address).toMatch(/^bc1q/)
  })

  it('derives address from WIF private key', () => {
    const { privateKeyWIF, address } = generateBtcWallet()
    expect(getBtcAddress(privateKeyWIF)).toBe(address)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/crypto/bitcoin.test.ts
```

Expected: FAIL — "Cannot find module './bitcoin'"

- [ ] **Step 3: Implement bitcoin crypto**

Create `src/crypto/bitcoin.ts`:

```ts
import * as bitcoin from 'bitcoinjs-lib'
import * as ecc from 'tiny-secp256k1'
import { ECPairFactory } from 'ecpair'

const ECPair = ECPairFactory(ecc)

export interface BtcWallet {
  privateKeyWIF: string
  address: string
}

function wifToP2wpkhAddress(wif: string): string {
  const keyPair = ECPair.fromWIF(wif)
  const { address } = bitcoin.payments.p2wpkh({ pubkey: Buffer.from(keyPair.publicKey) })
  if (!address) throw new Error('Failed to derive BTC address')
  return address
}

export function generateBtcWallet(): BtcWallet {
  const keyPair = ECPair.makeRandom()
  const privateKeyWIF = keyPair.toWIF()
  const address = wifToP2wpkhAddress(privateKeyWIF)
  return { privateKeyWIF, address }
}

export function getBtcAddress(privateKeyWIF: string): string {
  return wifToP2wpkhAddress(privateKeyWIF)
}

export async function signAndBroadcastBtc(
  privateKeyWIF: string,
  toAddress: string,
  amountSatoshis: number,
  utxos: Array<{ txid: string; vout: number; value: number; hex: string }>
): Promise<string> {
  const keyPair = ECPair.fromWIF(privateKeyWIF)
  const { address: fromAddress } = bitcoin.payments.p2wpkh({ pubkey: Buffer.from(keyPair.publicKey) })
  const psbt = new bitcoin.Psbt()

  for (const utxo of utxos) {
    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      witnessUtxo: {
        script: bitcoin.payments.p2wpkh({ pubkey: Buffer.from(keyPair.publicKey) }).output!,
        value: utxo.value,
      },
    })
  }

  psbt.addOutput({ address: toAddress, value: amountSatoshis })

  const totalInput = utxos.reduce((sum, u) => sum + u.value, 0)
  const fee = 1000 // satoshis — estimated fee
  const change = totalInput - amountSatoshis - fee
  if (change > 546 && fromAddress) {
    psbt.addOutput({ address: fromAddress, value: change })
  }

  psbt.signAllInputs(keyPair)
  psbt.finalizeAllInputs()

  const txHex = psbt.extractTransaction().toHex()

  const response = await fetch('https://mempool.space/api/tx', {
    method: 'POST',
    body: txHex,
  })
  if (!response.ok) throw new Error(await response.text())
  return response.text()
}

export async function estimateBtcFee(): Promise<{ satPerVbyte: number; estimatedBtc: string }> {
  const response = await fetch('https://mempool.space/api/v1/fees/recommended')
  const data = await response.json()
  const satPerVbyte: number = data.halfHourFee
  const estimatedSat = satPerVbyte * 140 // typical p2wpkh tx size
  const estimatedBtc = (estimatedSat / 1e8).toFixed(8)
  return { satPerVbyte, estimatedBtc }
}
```

- [ ] **Step 4: Install ecpair**

```bash
npm install ecpair
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
npm test -- src/crypto/bitcoin.test.ts
```

Expected: PASS (2 tests)

- [ ] **Step 6: Commit**

```bash
git add src/crypto/bitcoin.ts src/crypto/bitcoin.test.ts
git commit -m "feat: add BTC key generation, address derivation, and tx broadcast"
```

---

## Task 6: API — Prices

**Files:**
- Create: `src/api/prices.ts`
- Test: `src/api/prices.test.ts`

- [ ] **Step 1: Write failing test**

Create `src/api/prices.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { fetchPrices } from './prices'
import type { Prices } from '../types'

describe('fetchPrices', () => {
  it('returns ETH and BTC prices in USD and EUR', async () => {
    const mockData = {
      ethereum: { usd: 2500, eur: 2300 },
      bitcoin: { usd: 65000, eur: 60000 },
    }
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockData,
    } as Response)

    const prices: Prices = await fetchPrices()
    expect(prices.eth.usd).toBe(2500)
    expect(prices.eth.eur).toBe(2300)
    expect(prices.btc.usd).toBe(65000)
    expect(prices.btc.eur).toBe(60000)
  })

  it('throws when fetch fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, statusText: 'Too Many Requests' } as Response)
    await expect(fetchPrices()).rejects.toThrow('Too Many Requests')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/api/prices.test.ts
```

Expected: FAIL — "Cannot find module './prices'"

- [ ] **Step 3: Implement prices API**

Create `src/api/prices.ts`:

```ts
import type { Prices } from '../types'

export async function fetchPrices(): Promise<Prices> {
  const url = 'https://api.coingecko.com/api/v3/simple/price?ids=ethereum,bitcoin&vs_currencies=usd,eur'
  const res = await fetch(url)
  if (!res.ok) throw new Error(res.statusText)
  const data = await res.json()
  return {
    eth: { usd: data.ethereum.usd, eur: data.ethereum.eur },
    btc: { usd: data.bitcoin.usd, eur: data.bitcoin.eur },
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/api/prices.test.ts
```

Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/prices.ts src/api/prices.test.ts
git commit -m "feat: add CoinGecko price fetching"
```

---

## Task 7: API — Ethereum (balances & history)

**Files:**
- Create: `src/api/ethereum.ts`
- Test: `src/api/ethereum.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/api/ethereum.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { fetchEthBalance, fetchEthHistory } from './ethereum'

describe('fetchEthBalance', () => {
  it('returns human-readable ETH balance', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: '0x1BC16D674EC80000' }), // 2 ETH in wei hex
    } as Response)

    const balance = await fetchEthBalance('0xABC', 'https://eth-mainnet.g.alchemy.com/v2/test')
    expect(balance).toBe('2.0')
  })
})

describe('fetchEthHistory', () => {
  it('returns up to 20 transactions', async () => {
    const mockTxs = Array.from({ length: 5 }, (_, i) => ({
      hash: `0xhash${i}`,
      from: '0xABC',
      to: '0xDEF',
      value: '1000000000000000000',
      timeStamp: String(1700000000 + i),
      confirmations: '10',
    }))
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: '1', result: mockTxs }),
    } as Response)

    const txs = await fetchEthHistory('0xABC')
    expect(txs).toHaveLength(5)
    expect(txs[0].chain).toBe('eth')
    expect(txs[0].symbol).toBe('ETH')
    expect(txs[0].explorerUrl).toContain('etherscan.io')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/api/ethereum.test.ts
```

Expected: FAIL — "Cannot find module './ethereum'"

- [ ] **Step 3: Implement Ethereum API**

Create `src/api/ethereum.ts`:

```ts
import { ethers } from 'ethers'
import type { Transaction } from '../types'

export async function fetchEthBalance(address: string, rpcUrl: string): Promise<string> {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getBalance', params: [address, 'latest'] }),
  })
  if (!res.ok) throw new Error(res.statusText)
  const { result } = await res.json()
  return ethers.formatEther(BigInt(result))
}

export async function fetchEthHistory(address: string): Promise<Transaction[]> {
  const url = `https://api.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=20&sort=desc`
  const res = await fetch(url)
  if (!res.ok) throw new Error(res.statusText)
  const { result } = await res.json()
  if (!Array.isArray(result)) return []

  return result.map((tx: any): Transaction => ({
    hash: tx.hash,
    chain: 'eth',
    direction: tx.from.toLowerCase() === address.toLowerCase() ? 'sent' : 'received',
    amount: ethers.formatEther(BigInt(tx.value)),
    symbol: 'ETH',
    timestamp: Number(tx.timeStamp),
    status: Number(tx.confirmations) > 0 ? 'confirmed' : 'pending',
    explorerUrl: `https://etherscan.io/tx/${tx.hash}`,
  }))
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/api/ethereum.test.ts
```

Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/ethereum.ts src/api/ethereum.test.ts
git commit -m "feat: add Ethereum balance and transaction history fetching"
```

---

## Task 8: API — Bitcoin (balances & history)

**Files:**
- Create: `src/api/bitcoin.ts`
- Test: `src/api/bitcoin.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/api/bitcoin.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { fetchBtcBalance, fetchBtcHistory } from './bitcoin'

describe('fetchBtcBalance', () => {
  it('returns human-readable BTC balance from sat sum', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        chain_stats: { funded_txo_sum: 500000, spent_txo_sum: 100000 },
        mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 },
      }),
    } as Response)

    const balance = await fetchBtcBalance('bc1qtest')
    expect(balance).toBe('0.00400000')
  })
})

describe('fetchBtcHistory', () => {
  it('returns up to 20 transactions', async () => {
    const mockTxs = Array.from({ length: 3 }, (_, i) => ({
      txid: `txid${i}`,
      status: { confirmed: true, block_time: 1700000000 + i },
      vin: [{ prevout: { scriptpubkey_address: 'bc1qsender' } }],
      vout: [{ scriptpubkey_address: 'bc1qtest', value: 400000 }],
    }))
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockTxs,
    } as Response)

    const txs = await fetchBtcHistory('bc1qtest')
    expect(txs).toHaveLength(3)
    expect(txs[0].chain).toBe('btc')
    expect(txs[0].symbol).toBe('BTC')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/api/bitcoin.test.ts
```

Expected: FAIL — "Cannot find module './bitcoin'"

- [ ] **Step 3: Implement Bitcoin API**

Create `src/api/bitcoin.ts`:

```ts
import type { Transaction } from '../types'

export async function fetchBtcBalance(address: string): Promise<string> {
  const res = await fetch(`https://mempool.space/api/address/${address}`)
  if (!res.ok) throw new Error(res.statusText)
  const data = await res.json()
  const confirmedSat = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum
  const mempoolSat = data.mempool_stats.funded_txo_sum - data.mempool_stats.spent_txo_sum
  const totalSat = confirmedSat + mempoolSat
  return (totalSat / 1e8).toFixed(8)
}

export async function fetchBtcHistory(address: string): Promise<Transaction[]> {
  const res = await fetch(`https://mempool.space/api/address/${address}/txs`)
  if (!res.ok) throw new Error(res.statusText)
  const txs: any[] = await res.json()

  return txs.slice(0, 20).map((tx): Transaction => {
    const isSender = tx.vin.some((input: any) => input.prevout?.scriptpubkey_address === address)
    const receivedSat = tx.vout
      .filter((o: any) => o.scriptpubkey_address === address)
      .reduce((sum: number, o: any) => sum + o.value, 0)
    const sentSat = tx.vin
      .filter((i: any) => i.prevout?.scriptpubkey_address === address)
      .reduce((sum: number, i: any) => sum + i.prevout.value, 0)
    const netSat = isSender ? sentSat - receivedSat : receivedSat

    return {
      hash: tx.txid,
      chain: 'btc',
      direction: isSender ? 'sent' : 'received',
      amount: (netSat / 1e8).toFixed(8),
      symbol: 'BTC',
      timestamp: tx.status.block_time ?? Math.floor(Date.now() / 1000),
      status: tx.status.confirmed ? 'confirmed' : 'pending',
      explorerUrl: `https://mempool.space/tx/${tx.txid}`,
    }
  })
}

export async function fetchBtcUtxos(address: string): Promise<Array<{ txid: string; vout: number; value: number; hex: string }>> {
  const res = await fetch(`https://mempool.space/api/address/${address}/utxo`)
  if (!res.ok) throw new Error(res.statusText)
  const utxos: any[] = await res.json()
  return utxos.map(u => ({ txid: u.txid, vout: u.vout, value: u.value, hex: '' }))
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/api/bitcoin.test.ts
```

Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/api/bitcoin.ts src/api/bitcoin.test.ts
git commit -m "feat: add Bitcoin balance, transaction history, and UTXO fetching"
```

---

## Task 9: Zustand Store

**Files:**
- Create: `src/store/walletStore.ts`
- Test: `src/store/walletStore.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/store/walletStore.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useWalletStore } from './walletStore'
import type { Account } from '../types'

const mockAccount: Account = {
  id: 'test-id',
  name: 'Test Account',
  eth: { address: '0xABC', encrypted: { iv: '', salt: '', ciphertext: '' } },
  btc: { address: 'bc1qtest', encrypted: { iv: '', salt: '', ciphertext: '' } },
}

describe('walletStore', () => {
  beforeEach(() => {
    useWalletStore.setState({ accounts: [], activeAccountId: null, balances: null, prices: null, isOffline: false })
    localStorage.clear()
  })

  it('adds an account and sets it as active', () => {
    useWalletStore.getState().addAccount(mockAccount)
    const state = useWalletStore.getState()
    expect(state.accounts).toHaveLength(1)
    expect(state.activeAccountId).toBe('test-id')
  })

  it('removes an account', () => {
    useWalletStore.getState().addAccount(mockAccount)
    useWalletStore.getState().removeAccount('test-id')
    expect(useWalletStore.getState().accounts).toHaveLength(0)
  })

  it('renames an account', () => {
    useWalletStore.getState().addAccount(mockAccount)
    useWalletStore.getState().renameAccount('test-id', 'New Name')
    expect(useWalletStore.getState().accounts[0].name).toBe('New Name')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- src/store/walletStore.test.ts
```

Expected: FAIL — "Cannot find module './walletStore'"

- [ ] **Step 3: Implement the store**

Create `src/store/walletStore.ts`:

```ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Account, Balances, Prices, Transaction } from '../types'

interface WalletState {
  accounts: Account[]
  activeAccountId: string | null
  balances: Balances | null
  prices: Prices | null
  history: Transaction[]
  isOffline: boolean

  addAccount: (account: Account) => void
  removeAccount: (id: string) => void
  renameAccount: (id: string, name: string) => void
  setActiveAccount: (id: string) => void
  setBalances: (balances: Balances) => void
  setPrices: (prices: Prices) => void
  setHistory: (history: Transaction[]) => void
  setOffline: (offline: boolean) => void
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      accounts: [],
      activeAccountId: null,
      balances: null,
      prices: null,
      history: [],
      isOffline: false,

      addAccount: (account) => set(s => ({
        accounts: [...s.accounts, account],
        activeAccountId: s.activeAccountId ?? account.id,
      })),

      removeAccount: (id) => set(s => {
        const accounts = s.accounts.filter(a => a.id !== id)
        const activeAccountId = s.activeAccountId === id
          ? (accounts[0]?.id ?? null)
          : s.activeAccountId
        return { accounts, activeAccountId }
      }),

      renameAccount: (id, name) => set(s => ({
        accounts: s.accounts.map(a => a.id === id ? { ...a, name } : a),
      })),

      setActiveAccount: (id) => set({ activeAccountId: id }),
      setBalances: (balances) => set({ balances }),
      setPrices: (prices) => set({ prices }),
      setHistory: (history) => set({ history }),
      setOffline: (isOffline) => set({ isOffline }),
    }),
    { name: 'wallet-storage' }
  )
)

export function getActiveAccount(state: WalletState): Account | undefined {
  return state.accounts.find(a => a.id === state.activeAccountId)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/store/walletStore.test.ts
```

Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/store/walletStore.ts src/store/walletStore.test.ts
git commit -m "feat: add Zustand wallet store with account management"
```

---

## Task 10: App Shell & Router

**Files:**
- Modify: `src/App.tsx`, `src/main.tsx`, `index.html`
- Create: `src/components/TabBar.tsx`

- [ ] **Step 1: Create TabBar component**

Create `src/components/TabBar.tsx`:

```tsx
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
```

- [ ] **Step 2: Create placeholder pages**

Create `src/pages/Portfolio.tsx`:
```tsx
export function Portfolio() {
  return <div className="p-4"><h2 className="text-xl font-bold">Portfolio</h2></div>
}
```

Create `src/pages/Send.tsx`:
```tsx
export function Send() {
  return <div className="p-4"><h2 className="text-xl font-bold">Envoyer</h2></div>
}
```

Create `src/pages/Receive.tsx`:
```tsx
export function Receive() {
  return <div className="p-4"><h2 className="text-xl font-bold">Recevoir</h2></div>
}
```

Create `src/pages/History.tsx`:
```tsx
export function History() {
  return <div className="p-4"><h2 className="text-xl font-bold">Historique</h2></div>
}
```

Create `src/pages/Accounts.tsx`:
```tsx
export function Accounts() {
  return <div className="p-4"><h2 className="text-xl font-bold">Comptes</h2></div>
}
```

Create `src/pages/Unlock.tsx`:
```tsx
export function Unlock() {
  return <div className="p-4"><h2 className="text-xl font-bold">Unlock</h2></div>
}
```

- [ ] **Step 3: Wire up App.tsx**

Replace `src/App.tsx`:

```tsx
import { useState } from 'react'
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
  const activeAccountId = useWalletStore(s => s.activeAccountId)
  const [tab, setTab] = useState<Tab>('portfolio')
  const [unlocked, setUnlocked] = useState(false)

  if (accounts.length === 0 || !unlocked) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <Unlock onUnlocked={() => setUnlocked(true)} />
      </div>
    )
  }

  const pages: Record<Tab, JSX.Element> = {
    portfolio: <Portfolio />,
    send: <Send />,
    receive: <Receive />,
    history: <History />,
    accounts: <Accounts />,
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-16">
      {pages[tab]}
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}
```

- [ ] **Step 4: Update main.tsx**

Replace `src/main.tsx`:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 5: Update Unlock.tsx signature**

Replace `src/pages/Unlock.tsx` with the correct props type (will be fully implemented in Task 11):

```tsx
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
```

- [ ] **Step 6: Verify dev server starts**

```bash
npm run dev
```

Expected: server at http://localhost:5173, app loads with "Continuer" button.

- [ ] **Step 7: Commit**

```bash
git add src/App.tsx src/main.tsx src/components/TabBar.tsx src/pages/
git commit -m "feat: add app shell with tab navigation and placeholder pages"
```

---

## Task 11: Unlock Page (Create / Import / Unlock)

**Files:**
- Modify: `src/pages/Unlock.tsx`

- [ ] **Step 1: Implement Unlock page**

Replace `src/pages/Unlock.tsx`:

```tsx
import { useState } from 'react'
import { useWalletStore } from '../store/walletStore'
import { encryptKey } from '../crypto/keystore'
import { generateEthWallet } from '../crypto/ethereum'
import { generateBtcWallet } from '../crypto/bitcoin'
import { decryptKey } from '../crypto/keystore'
import { getEthAddress } from '../crypto/ethereum'
import { getBtcAddress } from '../crypto/bitcoin'
import type { Account } from '../types'

interface Props {
  onUnlocked: () => void
}

type Mode = 'choice' | 'create' | 'import' | 'unlock'

export function Unlock({ onUnlocked }: Props) {
  const { accounts, addAccount } = useWalletStore()
  const [mode, setMode] = useState<Mode>(accounts.length > 0 ? 'unlock' : 'choice')
  const [password, setPassword] = useState('')
  const [ethKey, setEthKey] = useState('')
  const [btcKey, setBtcKey] = useState('')
  const [accountName, setAccountName] = useState('Compte 1')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!password || password.length < 8) { setError('Mot de passe min. 8 caractères'); return }
    setLoading(true); setError('')
    try {
      const eth = generateEthWallet()
      const btc = generateBtcWallet()
      const account: Account = {
        id: crypto.randomUUID(),
        name: accountName,
        eth: { address: eth.address, encrypted: await encryptKey(eth.privateKey, password) },
        btc: { address: btc.address, encrypted: await encryptKey(btc.privateKeyWIF, password) },
      }
      addAccount(account)
      onUnlocked()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleImport() {
    if (!password || password.length < 8) { setError('Mot de passe min. 8 caractères'); return }
    if (!ethKey && !btcKey) { setError('Fournir au moins une clé privée'); return }
    setLoading(true); setError('')
    try {
      const eth = ethKey
        ? { address: getEthAddress(ethKey), encrypted: await encryptKey(ethKey, password) }
        : { address: '', encrypted: { iv: '', salt: '', ciphertext: '' } }
      const btc = btcKey
        ? { address: getBtcAddress(btcKey), encrypted: await encryptKey(btcKey, password) }
        : { address: '', encrypted: { iv: '', salt: '', ciphertext: '' } }
      const account: Account = { id: crypto.randomUUID(), name: accountName, eth, btc }
      addAccount(account)
      onUnlocked()
    } catch (e: any) {
      setError('Clé invalide : ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleUnlock() {
    setLoading(true); setError('')
    try {
      const active = accounts[0]
      if (active.eth.encrypted.ciphertext) {
        await decryptKey(active.eth.encrypted, password)
      }
      onUnlocked()
    } catch {
      setError('Mot de passe incorrect')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500'
  const btnClass = 'w-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50'

  return (
    <div className="w-full max-w-sm px-4">
      <h1 className="text-3xl font-bold text-center mb-8">🔐 Mon Wallet</h1>

      {mode === 'choice' && (
        <div className="space-y-3">
          <button className={btnClass} onClick={() => setMode('create')}>Créer un nouveau wallet</button>
          <button className="w-full border border-gray-700 hover:border-gray-500 text-gray-300 px-6 py-3 rounded-lg font-semibold transition-colors" onClick={() => setMode('import')}>Importer une clé existante</button>
        </div>
      )}

      {(mode === 'create' || mode === 'import') && (
        <div className="space-y-4">
          <input className={inputClass} placeholder="Nom du compte" value={accountName} onChange={e => setAccountName(e.target.value)} />
          <input className={inputClass} type="password" placeholder="Mot de passe (min. 8 caractères)" value={password} onChange={e => setPassword(e.target.value)} />
          {mode === 'import' && <>
            <input className={inputClass} placeholder="Clé privée ETH (0x...)" value={ethKey} onChange={e => setEthKey(e.target.value)} />
            <input className={inputClass} placeholder="Clé privée BTC (WIF)" value={btcKey} onChange={e => setBtcKey(e.target.value)} />
          </>}
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button className={btnClass} onClick={mode === 'create' ? handleCreate : handleImport} disabled={loading}>
            {loading ? 'Chargement...' : mode === 'create' ? 'Créer le wallet' : 'Importer'}
          </button>
          <button className="w-full text-gray-500 text-sm" onClick={() => setMode('choice')}>Retour</button>
        </div>
      )}

      {mode === 'unlock' && (
        <div className="space-y-4">
          <p className="text-gray-400 text-center text-sm">Bienvenue, {accounts[0]?.name}</p>
          <input className={inputClass} type="password" placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleUnlock()} />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button className={btnClass} onClick={handleUnlock} disabled={loading}>
            {loading ? 'Vérification...' : 'Déverrouiller'}
          </button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Test manually in browser**

```bash
npm run dev
```

- Open http://localhost:5173
- Create a new wallet with a test password
- Verify you land on the Portfolio tab
- Refresh the page — should ask for password again

- [ ] **Step 3: Commit**

```bash
git add src/pages/Unlock.tsx
git commit -m "feat: implement wallet creation, import, and unlock page"
```

---

## Task 12: Portfolio Page

**Files:**
- Modify: `src/pages/Portfolio.tsx`
- Create: `src/components/CopyButton.tsx`

- [ ] **Step 1: Create CopyButton component**

Create `src/components/CopyButton.tsx`:

```tsx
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
    <button onClick={copy} className={`text-xs px-2 py-1 rounded transition-colors ${copied ? 'bg-green-700 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'} ${className}`}>
      {copied ? '✓ Copié' : 'Copier'}
    </button>
  )
}
```

- [ ] **Step 2: Implement Portfolio page**

Replace `src/pages/Portfolio.tsx`:

```tsx
import { useEffect, useCallback } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { fetchEthBalance } from '../api/ethereum'
import { fetchBtcBalance } from '../api/bitcoin'
import { fetchPrices } from '../api/prices'
import { CopyButton } from '../components/CopyButton'

export function Portfolio() {
  const store = useWalletStore()
  const account = getActiveAccount(store)
  const { balances, prices, isOffline, setBalances, setPrices, setOffline, accounts, activeAccountId, setActiveAccount } = store

  const refresh = useCallback(async () => {
    if (!account) return
    try {
      const rpcUrl = `https://eth-mainnet.g.alchemy.com/v2/${import.meta.env.VITE_ALCHEMY_API_KEY}`
      const [ethBal, btcBal, p] = await Promise.all([
        fetchEthBalance(account.eth.address, rpcUrl),
        fetchBtcBalance(account.btc.address),
        fetchPrices(),
      ])
      setBalances({ eth: ethBal, btc: btcBal })
      setPrices(p)
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [account, setBalances, setPrices, setOffline])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 60_000)
    return () => clearInterval(id)
  }, [refresh])

  const ethUsd = balances && prices ? (parseFloat(balances.eth) * prices.eth.usd).toFixed(2) : null
  const btcUsd = balances && prices ? (parseFloat(balances.btc) * prices.btc.usd).toFixed(2) : null
  const totalUsd = ethUsd && btcUsd ? (parseFloat(ethUsd) + parseFloat(btcUsd)).toFixed(2) : null

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Portfolio</h1>
        {isOffline && <span className="text-xs text-yellow-400 bg-yellow-900/30 px-2 py-1 rounded">Hors ligne</span>}
      </div>

      {accounts.length > 1 && (
        <select
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
          value={activeAccountId ?? ''}
          onChange={e => setActiveAccount(e.target.value)}
        >
          {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      )}

      {totalUsd && (
        <div className="bg-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-sm">Valeur totale</p>
          <p className="text-3xl font-bold mt-1">${totalUsd}</p>
          {prices && <p className="text-gray-500 text-xs mt-1">€{((parseFloat(ethUsd ?? '0') * prices.eth.eur / prices.eth.usd) + (parseFloat(btcUsd ?? '0') * prices.btc.eur / prices.btc.usd)).toFixed(2)}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {[
          { symbol: 'ETH', balance: balances?.eth, usd: ethUsd, price: prices?.eth.usd, address: account?.eth.address },
          { symbol: 'BTC', balance: balances?.btc, usd: btcUsd, price: prices?.btc.usd, address: account?.btc.address },
        ].map(coin => (
          <div key={coin.symbol} className="bg-gray-800 rounded-xl p-4 space-y-2">
            <p className="text-gray-400 text-sm">{coin.symbol}</p>
            <p className="text-xl font-semibold">{coin.balance ?? '—'}</p>
            <p className="text-gray-500 text-xs">${coin.usd ?? '—'}</p>
            {coin.price && <p className="text-gray-600 text-xs">1 {coin.symbol} = ${coin.price.toLocaleString()}</p>}
            {coin.address && (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-gray-600 text-xs truncate">{coin.address.slice(0, 8)}…</span>
                <CopyButton text={coin.address} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Test manually**

```bash
npm run dev
```

- Create a wallet, reach Portfolio tab
- Verify ETH and BTC cards render (balances may be 0.0 for new addresses — that's correct)
- Verify prices update after ~5s if Alchemy key is set in `.env`

- [ ] **Step 4: Commit**

```bash
git add src/pages/Portfolio.tsx src/components/CopyButton.tsx
git commit -m "feat: implement Portfolio page with real-time balances and prices"
```

---

## Task 13: Receive Page

**Files:**
- Modify: `src/pages/Receive.tsx`

- [ ] **Step 1: Implement Receive page**

Replace `src/pages/Receive.tsx`:

```tsx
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
```

- [ ] **Step 2: Test manually**

```bash
npm run dev
```

- Navigate to Recevoir tab
- Verify QR codes render for both ETH and BTC addresses
- Verify copy buttons work

- [ ] **Step 3: Commit**

```bash
git add src/pages/Receive.tsx
git commit -m "feat: implement Receive page with QR codes"
```

---

## Task 14: History Page

**Files:**
- Modify: `src/pages/History.tsx`

- [ ] **Step 1: Implement History page**

Replace `src/pages/History.tsx`:

```tsx
import { useEffect } from 'react'
import { useWalletStore, getActiveAccount } from '../store/walletStore'
import { fetchEthHistory } from '../api/ethereum'
import { fetchBtcHistory } from '../api/bitcoin'
import type { Transaction } from '../types'

function TxRow({ tx }: { tx: Transaction }) {
  const date = new Date(tx.timestamp * 1000).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  const isReceived = tx.direction === 'received'

  return (
    <a href={tx.explorerUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 bg-gray-800 hover:bg-gray-750 rounded-xl p-3 transition-colors">
      <span className="text-xl">{isReceived ? '📥' : '📤'}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{tx.chain.toUpperCase()}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded ${tx.status === 'confirmed' ? 'bg-green-900/40 text-green-400' : 'bg-yellow-900/40 text-yellow-400'}`}>{tx.status}</span>
        </div>
        <p className="text-gray-500 text-xs truncate">{date}</p>
      </div>
      <span className={`text-sm font-semibold ${isReceived ? 'text-green-400' : 'text-red-400'}`}>
        {isReceived ? '+' : '-'}{tx.amount} {tx.symbol}
      </span>
    </a>
  )
}

export function History() {
  const store = useWalletStore()
  const account = getActiveAccount(store)
  const { history, setHistory, setOffline } = store

  useEffect(() => {
    if (!account) return
    const load = async () => {
      try {
        const [eth, btc] = await Promise.all([
          fetchEthHistory(account.eth.address),
          fetchBtcHistory(account.btc.address),
        ])
        const merged = [...eth, ...btc].sort((a, b) => b.timestamp - a.timestamp).slice(0, 20)
        setHistory(merged)
        setOffline(false)
      } catch {
        setOffline(true)
      }
    }
    load()
  }, [account, setHistory, setOffline])

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-2xl font-bold">Historique</h1>
      {history.length === 0
        ? <p className="text-gray-500 text-sm text-center py-8">Aucune transaction trouvée</p>
        : history.map(tx => <TxRow key={`${tx.chain}-${tx.hash}`} tx={tx} />)
      }
    </div>
  )
}
```

- [ ] **Step 2: Test manually**

```bash
npm run dev
```

- Navigate to Historique tab
- For a new address, expect "Aucune transaction trouvée"
- Verify no console errors

- [ ] **Step 3: Commit**

```bash
git add src/pages/History.tsx
git commit -m "feat: implement transaction history page"
```

---

## Task 15: Send Page

**Files:**
- Modify: `src/pages/Send.tsx`

- [ ] **Step 1: Implement Send page**

Replace `src/pages/Send.tsx`:

```tsx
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
    } catch (e: any) {
      setErrorMsg(e.message)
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
    } catch (e: any) {
      setErrorMsg(e.message)
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500'
  const btnClass = 'w-full bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50'
  const explorerBase = chain === 'eth' ? 'https://etherscan.io/tx/' : 'https://mempool.space/tx/'

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Envoyer</h1>

      {step === 'form' && (
        <>
          <div className="flex gap-2">
            {(['eth', 'btc'] as Chain[]).map(c => (
              <button key={c} onClick={() => setChain(c)} className={`flex-1 py-2 rounded-lg font-semibold text-sm transition-colors ${chain === c ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                {c.toUpperCase()}
              </button>
            ))}
          </div>
          <input className={inputClass} placeholder={chain === 'eth' ? 'Adresse ETH (0x...)' : 'Adresse BTC (bc1q...)'} value={to} onChange={e => setTo(e.target.value)} />
          <input className={inputClass} type="number" placeholder={`Montant en ${chain.toUpperCase()}`} value={amount} onChange={e => setAmount(e.target.value)} />
          {errorMsg && <p className="text-red-400 text-sm">{errorMsg}</p>}
          <button className={btnClass} onClick={handleEstimate} disabled={loading}>
            {loading ? 'Estimation...' : 'Estimer les frais →'}
          </button>
        </>
      )}

      {step === 'confirm' && (
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-400">Réseau</span><span>{chain.toUpperCase()}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Destinataire</span><span className="truncate max-w-[180px]">{to}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Montant</span><span>{amount} {chain.toUpperCase()}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Frais estimés</span><span className="text-yellow-400">{feeEst}</span></div>
          </div>
          <input className={inputClass} type="password" placeholder="Mot de passe pour signer" value={password} onChange={e => setPassword(e.target.value)} />
          {errorMsg && <p className="text-red-400 text-sm">{errorMsg}</p>}
          <button className={btnClass} onClick={handleSend} disabled={loading}>
            {loading ? 'Envoi en cours...' : '✓ Confirmer et envoyer'}
          </button>
          <button className="w-full text-gray-500 text-sm" onClick={() => { setStep('form'); setErrorMsg('') }}>Annuler</button>
        </div>
      )}

      {step === 'done' && (
        <div className="text-center space-y-4 py-8">
          <p className="text-4xl">✅</p>
          <p className="text-green-400 font-semibold">Transaction envoyée !</p>
          <a href={`${explorerBase}${txHash}`} target="_blank" rel="noopener noreferrer" className="text-indigo-400 text-sm underline break-all">{txHash}</a>
          <button className={btnClass} onClick={() => { setStep('form'); setTo(''); setAmount(''); setPassword(''); setTxHash('') }}>Nouvelle transaction</button>
        </div>
      )}

      {step === 'error' && (
        <div className="text-center space-y-4 py-8">
          <p className="text-4xl">❌</p>
          <p className="text-red-400 text-sm">{errorMsg}</p>
          <button className={btnClass} onClick={() => { setStep('form'); setErrorMsg('') }}>Réessayer</button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Test manually**

```bash
npm run dev
```

- Navigate to Envoyer tab
- Select ETH, enter a test address and amount
- Click "Estimer les frais" (needs Alchemy key in `.env`)
- Verify the confirmation screen shows destination, amount, and fee
- Do NOT send a real transaction unless you have test funds

- [ ] **Step 3: Commit**

```bash
git add src/pages/Send.tsx
git commit -m "feat: implement Send page with fee estimation and confirmation step"
```

---

## Task 16: Accounts Page

**Files:**
- Modify: `src/pages/Accounts.tsx`

- [ ] **Step 1: Implement Accounts page**

Replace `src/pages/Accounts.tsx`:

```tsx
import { useState } from 'react'
import { useWalletStore } from '../store/walletStore'
import { encryptKey } from '../crypto/keystore'
import { generateEthWallet } from '../crypto/ethereum'
import { generateBtcWallet } from '../crypto/bitcoin'
import type { Account } from '../types'

export function Accounts() {
  const { accounts, activeAccountId, addAccount, removeAccount, renameAccount, setActiveAccount } = useWalletStore()
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [password, setPassword] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!newName.trim()) { setError('Nom requis'); return }
    if (!password || password.length < 8) { setError('Mot de passe min. 8 caractères'); return }
    setLoading(true); setError('')
    try {
      const eth = generateEthWallet()
      const btc = generateBtcWallet()
      const account: Account = {
        id: crypto.randomUUID(),
        name: newName.trim(),
        eth: { address: eth.address, encrypted: await encryptKey(eth.privateKey, password) },
        btc: { address: btc.address, encrypted: await encryptKey(btc.privateKeyWIF, password) },
      }
      addAccount(account)
      setShowCreate(false); setNewName(''); setPassword('')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 text-sm'

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Comptes</h1>
        <button onClick={() => setShowCreate(!showCreate)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-semibold">+ Nouveau</button>
      </div>

      {showCreate && (
        <div className="bg-gray-800 rounded-xl p-4 space-y-3">
          <input className={inputClass} placeholder="Nom du compte" value={newName} onChange={e => setNewName(e.target.value)} />
          <input className={inputClass} type="password" placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)} />
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button onClick={handleCreate} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
            {loading ? 'Création...' : 'Créer'}
          </button>
        </div>
      )}

      <div className="space-y-2">
        {accounts.map(acc => (
          <div key={acc.id} className={`bg-gray-800 rounded-xl p-4 space-y-2 border-2 transition-colors ${acc.id === activeAccountId ? 'border-indigo-500' : 'border-transparent'}`}>
            {editingId === acc.id ? (
              <div className="flex gap-2">
                <input className="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm" value={editName} onChange={e => setEditName(e.target.value)} />
                <button onClick={() => { renameAccount(acc.id, editName); setEditingId(null) }} className="bg-green-700 text-white px-2 py-1 rounded text-xs">OK</button>
                <button onClick={() => setEditingId(null)} className="bg-gray-700 text-white px-2 py-1 rounded text-xs">✕</button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="font-semibold">{acc.name}</span>
                <div className="flex gap-2">
                  <button onClick={() => setActiveAccount(acc.id)} className={`text-xs px-2 py-1 rounded ${acc.id === activeAccountId ? 'bg-indigo-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                    {acc.id === activeAccountId ? '✓ Actif' : 'Activer'}
                  </button>
                  <button onClick={() => { setEditingId(acc.id); setEditName(acc.name) }} className="text-xs px-2 py-1 rounded bg-gray-700 text-gray-300 hover:bg-gray-600">✏️</button>
                  {accounts.length > 1 && (
                    <button onClick={() => setConfirmDeleteId(acc.id)} className="text-xs px-2 py-1 rounded bg-red-900/40 text-red-400 hover:bg-red-900/70">🗑</button>
                  )}
                </div>
              </div>
            )}
            <p className="text-gray-500 text-xs">ETH: {acc.eth.address ? acc.eth.address.slice(0, 12) + '…' : '—'}</p>
            <p className="text-gray-500 text-xs">BTC: {acc.btc.address ? acc.btc.address.slice(0, 12) + '…' : '—'}</p>

            {confirmDeleteId === acc.id && (
              <div className="bg-red-900/20 border border-red-800 rounded-lg p-3 space-y-2">
                <p className="text-red-400 text-sm">Supprimer "{acc.name}" ? Cette action est irréversible.</p>
                <div className="flex gap-2">
                  <button onClick={() => { removeAccount(acc.id); setConfirmDeleteId(null) }} className="flex-1 bg-red-700 hover:bg-red-600 text-white py-1 rounded text-sm">Supprimer</button>
                  <button onClick={() => setConfirmDeleteId(null)} className="flex-1 bg-gray-700 text-white py-1 rounded text-sm">Annuler</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Test manually**

```bash
npm run dev
```

- Create a second account via the Comptes tab
- Switch between accounts
- Rename an account
- Delete the second account (verify first account can't be deleted alone)

- [ ] **Step 3: Commit**

```bash
git add src/pages/Accounts.tsx
git commit -m "feat: implement Accounts page with create, rename, delete, and switch"
```

---

## Task 17: Final Wiring & Polish

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add lock button to header**

Replace `src/App.tsx`:

```tsx
import { useState } from 'react'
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

  const pages: Record<Tab, JSX.Element> = {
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
```

- [ ] **Step 2: Run full test suite**

```bash
npm test
```

Expected: All tests pass (keystore, ethereum, bitcoin, prices, ethereum API, bitcoin API, store — 17 tests minimum)

- [ ] **Step 3: Build for production**

```bash
npm run build
```

Expected: `dist/` created with no errors or TypeScript errors.

- [ ] **Step 4: Final manual test**

```bash
npm run dev
```

Walk through the complete flow:
1. Create a wallet with password
2. View Portfolio (balances load, prices show)
3. View Receive (QR codes display, copy works)
4. View History (empty for new address — OK)
5. View Comptes (create 2nd account, switch, rename, delete)
6. Click Verrouiller — password screen appears
7. Re-enter password — wallet unlocks

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete crypto wallet v1 — multi-chain ETH/BTC with encrypted local keys"
```

---

## Summary

| Task | Output |
|---|---|
| 1 | Vite + React + TS + Tailwind scaffold |
| 2 | Shared TypeScript types |
| 3 | AES-256-GCM keystore (tested) |
| 4 | Ethereum key generation & tx signing (tested) |
| 5 | Bitcoin key generation & tx signing (tested) |
| 6 | CoinGecko price API (tested) |
| 7 | Alchemy ETH balance & history (tested) |
| 8 | Mempool.space BTC balance & history (tested) |
| 9 | Zustand store with account management (tested) |
| 10 | App shell + TabBar + placeholder pages |
| 11 | Unlock page (create / import / unlock) |
| 12 | Portfolio page with real-time data |
| 13 | Receive page with QR codes |
| 14 | History page |
| 15 | Send page with fee estimation |
| 16 | Accounts management page |
| 17 | Final wiring, lock button, production build |
