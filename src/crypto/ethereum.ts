import { ethers, randomBytes, sha256, sha512, computeHmac, pbkdf2 } from 'ethers'
import { sha256 as nobleSha256 } from '@noble/hashes/sha256'
import { sha512 as nobleSha512 } from '@noble/hashes/sha512'
import { hmac } from '@noble/hashes/hmac'
import { pbkdf2 as noblePbkdf2 } from '@noble/hashes/pbkdf2'

// vite-plugin-node-polyfills intercepts Node 'crypto' imports that ethers uses
// internally. The polyfilled Buffer returned by digest() is not a true Uint8Array
// instance, which breaks ethers' internal BytesLike checks. Override all crypto
// primitives in ethers with @noble/hashes implementations (pure-JS, always return
// real Uint8Array) and the native Web Crypto API for random bytes.
randomBytes.register((length: number) =>
  globalThis.crypto.getRandomValues(new Uint8Array(length))
)
sha256.register((data: Uint8Array) => nobleSha256(data))
sha512.register((data: Uint8Array) => nobleSha512(data))
computeHmac.register((algo: 'sha256' | 'sha512', key: Uint8Array, data: Uint8Array) => {
  const hashFn = algo === 'sha256' ? nobleSha256 : nobleSha512
  return hmac(hashFn, key, data)
})
pbkdf2.register((
  password: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  keylen: number,
  algo: 'sha256' | 'sha512'
) => {
  const hashFn = algo === 'sha256' ? nobleSha256 : nobleSha512
  return noblePbkdf2(hashFn, password, salt, { c: iterations, dkLen: keylen })
})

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
