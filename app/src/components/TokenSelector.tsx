import React, { useState } from 'react'
import { Search, Coins } from 'lucide-react'

interface TokenSelectorProps {
  onSelect: (mint: string, symbol: string) => void
  selectedMint?: string
}

// Common SPL tokens on Solana
const commonTokens = [
  { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin' },
  { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT', name: 'Tether USD' },
  { mint: 'So11111111111111111111111111111111111111112', symbol: 'wSOL', name: 'Wrapped SOL' },
  { mint: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade SOL' },
  { mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk' },
]

export const TokenSelector: React.FC<TokenSelectorProps> = ({ onSelect, selectedMint }) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [showCustom, setShowCustom] = useState(false)
  const [customMint, setCustomMint] = useState('')

  const filteredTokens = commonTokens.filter(token =>
    token.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    token.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (customMint.trim()) {
      onSelect(customMint.trim(), 'Custom')
      setShowCustom(false)
      setCustomMint('')
    }
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search tokens..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field pl-10"
        />
      </div>

      {/* Common Tokens */}
      <div className="max-h-48 overflow-y-auto space-y-2">
        {filteredTokens.map((token) => (
          <button
            key={token.mint}
            onClick={() => onSelect(token.mint, token.symbol)}
            className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
              selectedMint === token.mint
                ? 'border-primary-500 bg-primary-50 text-primary-700'
                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center">
              <Coins className="w-5 h-5 mr-3 text-gray-500" />
              <div>
                <div className="font-medium">{token.symbol}</div>
                <div className="text-sm text-gray-500">{token.name}</div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Custom Token Input */}
      {!showCustom ? (
        <button
          onClick={() => setShowCustom(true)}
          className="w-full p-3 text-center border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors"
        >
          + Add Custom Token
        </button>
      ) : (
        <form onSubmit={handleCustomSubmit} className="space-y-3">
          <input
            type="text"
            value={customMint}
            onChange={(e) => setCustomMint(e.target.value)}
            placeholder="Enter token mint address..."
            className="input-field font-mono text-sm"
            required
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="btn-primary flex-1"
            >
              Add Token
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCustom(false)
                setCustomMint('')
              }}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
