// Node 22+ provides TextEncoder, TextDecoder, and crypto.subtle natively.
// No polyfills needed for this test environment.
// Note: vite-plugin-node-polyfills intercepts 'crypto'/'util' module imports
// (replacing them with browser polyfills), so do NOT import from those modules here.
// The keystore uses globalThis.crypto to access the native Web Crypto API.
