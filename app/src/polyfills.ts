// Polyfills for Solana and Web3 compatibility
import { Buffer } from 'buffer'
import process from 'process'

// Set global Buffer immediately
if (typeof window !== 'undefined') {
  // Set Buffer globally
  (window as any).Buffer = Buffer
  ;(window as any).process = process

  // Ensure crypto is available
  if (!(window as any).crypto) {
    (window as any).crypto = (window as any).crypto || {}
  }
}

// Also set on globalThis for broader compatibility
if (typeof globalThis !== 'undefined') {
  (globalThis as any).Buffer = Buffer
  ;(globalThis as any).process = process
}

// Export for use in other files
export { Buffer }
export { process }
