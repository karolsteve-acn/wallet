import type { EncryptedKey } from '../types'

const PBKDF2_ITERATIONS = 100_000

// Use globalThis explicitly to access Web Crypto API unambiguously
// across browser, Node 22+, and jsdom test environments.
// This avoids vite-plugin-node-polyfills intercepting bare 'crypto' identifiers.
const webCrypto = globalThis.crypto

function b64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

function unb64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), c => c.charCodeAt(0))
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new globalThis.TextEncoder()
  const baseKey = await webCrypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return webCrypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function encryptKey(privateKey: string, password: string): Promise<EncryptedKey> {
  const salt = webCrypto.getRandomValues(new Uint8Array(16))
  const iv = webCrypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const enc = new globalThis.TextEncoder()
  const ciphertext = await webCrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(privateKey))
  return { iv: b64(iv), salt: b64(salt), ciphertext: b64(ciphertext) }
}

export async function decryptKey(encrypted: EncryptedKey, password: string): Promise<string> {
  const salt = unb64(encrypted.salt)
  const iv = unb64(encrypted.iv)
  const ciphertext = unb64(encrypted.ciphertext)
  const key = await deriveKey(password, salt)
  const plaintext = await webCrypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return new globalThis.TextDecoder().decode(plaintext)
}
