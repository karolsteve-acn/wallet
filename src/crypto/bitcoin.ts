import * as bitcoin from 'bitcoinjs-lib'
import * as ecc from 'tiny-secp256k1'
import { ECPairFactory } from 'ecpair'

bitcoin.initEccLib(ecc)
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

export { signAndBroadcastBtc as signAndBroadcastBtcRaw }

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
        value: BigInt(utxo.value),
      },
    })
  }

  psbt.addOutput({ address: toAddress, value: BigInt(amountSatoshis) })

  const totalInput = utxos.reduce((sum, u) => sum + u.value, 0)
  const fee = 1000 // satoshis — estimated fee
  const change = totalInput - amountSatoshis - fee
  if (change > 546 && fromAddress) {
    psbt.addOutput({ address: fromAddress, value: BigInt(change) })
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
