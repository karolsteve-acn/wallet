import { TextEncoder, TextDecoder } from 'util'
global.TextEncoder = TextEncoder
global.TextDecoder = TextDecoder as typeof global.TextDecoder

// Web Crypto polyfill for Node test environment
import { webcrypto } from 'crypto'
Object.defineProperty(globalThis, 'crypto', { value: webcrypto })
