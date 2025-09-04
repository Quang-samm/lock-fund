import React, { useState, useEffect } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useConnection } from '@solana/wallet-adapter-react'
import { Search, Coins, Wallet, RefreshCw } from 'lucide-react'
import { TOKEN_PROGRAM_ID } from '@solana/spl-token'

interface TokenAccount {
  mint: string
  symbol: string
  name: string
  balance: number
  decimals: number
  publicKey: string
}

interface WalletTokenSelectorProps {
  onSelect: (mint: string, symbol: string, balance: number, decimals: number) => void
  selectedMint?: string
}

export const WalletTokenSelector: React.FC<WalletTokenSelectorProps> = ({ onSelect, selectedMint }) => {
  const { publicKey, connected } = useWallet()
  const { connection } = useConnection()
  const [tokens, setTokens] = useState<TokenAccount[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [showCustom, setShowCustom] = useState(false)
  const [customMint, setCustomMint] = useState('')
  const [showZeroBalance, setShowZeroBalance] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch user's SPL token accounts
  const fetchUserTokens = async () => {
    if (!connected || !publicKey) {
      setLoading(false)
      return
    }

    setLoading(true)
    
    // Add timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      console.error('Token fetch timeout')
      setLoading(false)
    }, 10000) // 10 second timeout

    try {
      console.log('Fetching tokens for wallet:', publicKey.toString())
      console.log('Connection endpoint:', connection.rpcEndpoint)
      
      // Test connection first
      try {
        await connection.getSlot()
        console.log('Connection test successful')
        setError(null) // Clear any previous errors
      } catch (connectionError) {
        console.error('Connection test failed:', connectionError)
        throw new Error('Failed to connect to Solana network. Please check your internet connection and try again.')
      }
      
      // Get all token accounts owned by the user (Token Program only)
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(publicKey, { programId: TOKEN_PROGRAM_ID })

      // Use token accounts directly
      const allTokenAccounts = tokenAccounts.value

      clearTimeout(timeoutId)
      console.log('Found token accounts:', allTokenAccounts.length)

      const tokenList: TokenAccount[] = []
      
      for (const account of allTokenAccounts) {
        try {
          const accountInfo = account.account.data.parsed.info
          const mint = accountInfo.mint
          const balance = accountInfo.tokenAmount.uiAmount || 0
          const decimals = accountInfo.tokenAmount.decimals

          console.log('Token account:', {
            mint,
            balance,
            decimals,
            rawAmount: accountInfo.tokenAmount.amount
          })

          // Show tokens based on showZeroBalance setting
          if (balance > 0 || showZeroBalance) {
            // Try to get token metadata (symbol, name)
            let symbol = 'Unknown'
            let name = 'Unknown Token'
            
            try {
              // You could integrate with Jupiter or other token list APIs here
              // For now, we'll use the mint address as fallback
              symbol = mint.slice(0, 4).toUpperCase()
              name = `${symbol} Token`
            } catch (error) {
              console.log('Could not fetch token metadata for:', mint)
            }

            tokenList.push({
              mint,
              symbol,
              name,
              balance,
              decimals,
              publicKey: account.pubkey.toString()
            })
          }
        } catch (accountError) {
          console.error('Error processing token account:', accountError)
          continue
        }
      }

      console.log('Tokens with balance > 0:', tokenList.length)
      console.log('Token list:', tokenList)

      // Sort by balance (highest first)
      tokenList.sort((a, b) => b.balance - a.balance)
      setTokens(tokenList)
    } catch (error) {
      console.error('Error fetching user tokens:', error)
      setError(error instanceof Error ? error.message : String(error) || 'Failed to fetch tokens')
    } finally {
      clearTimeout(timeoutId)
      setLoading(false)
    }
  }

  useEffect(() => {
    console.log('WalletTokenSelector useEffect:', {
      connected,
      publicKey: publicKey?.toString(),
      connection: connection?.rpcEndpoint
    })
    
    if (connected && publicKey) {
      fetchUserTokens()
    } else {
      setLoading(false)
      setError(null)
    }
  }, [connected, publicKey, connection, showZeroBalance])

  const filteredTokens = tokens.filter(token =>
    token.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    token.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    token.mint.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (customMint.trim()) {
      onSelect(customMint.trim(), 'Custom', 0, 0) // Use 0 as default decimals for custom tokens
      setShowCustom(false)
      setCustomMint('')
    }
  }

  const formatBalance = (balance: number, decimals: number) => {
    if (decimals === 0) return balance.toString()
    return balance.toFixed(4)
  }

  if (!connected) {
    return (
      <div className="text-center py-8">
        <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">Connect your wallet to see your tokens</p>
        <div className="text-xs text-gray-400 mt-2">
          Connection: {connection?.rpcEndpoint}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Header with refresh */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">Your Token Holdings</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowZeroBalance(!showZeroBalance)}
            className={`px-2 py-1 text-xs rounded ${
              showZeroBalance 
                ? 'bg-primary-100 text-primary-700' 
                : 'bg-gray-100 text-gray-600'
            }`}
            title="Show/hide zero balance tokens"
          >
            {showZeroBalance ? 'Hide 0' : 'Show 0'}
          </button>
          <button
            onClick={fetchUserTokens}
            disabled={loading}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title="Refresh tokens"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search your tokens..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field pl-10"
        />
      </div>

      {/* Error state */}
      {error && (
        <div className="text-center py-4">
          <div className="text-red-500 text-sm mb-2">{error}</div>
          <div className="text-xs text-gray-500 mb-2">
            Connection: {connection?.rpcEndpoint}<br/>
            Wallet: {publicKey?.toString()?.slice(0, 8)}...{publicKey?.toString()?.slice(-8)}
          </div>
          <button
            onClick={fetchUserTokens}
            className="btn-secondary text-sm"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto"></div>
          <p className="text-sm text-gray-500 mt-2">Loading your tokens...</p>
        </div>
      )}

      {/* User's Tokens */}
      {!loading && !error && (
        <div className="max-h-48 overflow-y-auto space-y-2">
          {filteredTokens.length === 0 ? (
            <div className="text-center py-4 text-gray-500">
              {searchTerm ? 'No tokens found matching your search' : 'No SPL tokens found in your wallet'}
            </div>
          ) : (
            filteredTokens.map((token) => (
              <button
                key={token.mint}
                onClick={() => onSelect(token.mint, token.symbol, token.balance, token.decimals)}
                className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
                  selectedMint === token.mint
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Coins className="w-5 h-5 mr-3 text-gray-500" />
                    <div>
                      <div className="font-medium">{token.symbol}</div>
                      <div className="text-sm text-gray-500">{token.name}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-sm">
                      {formatBalance(token.balance, token.decimals)}
                    </div>
                    <div className="text-xs text-gray-400">
                      {token.mint.slice(0, 4)}...{token.mint.slice(-4)}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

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
