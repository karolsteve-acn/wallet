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
