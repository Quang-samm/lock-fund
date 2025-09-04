import React, { useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { Wallet, Clock, Unlock, Eye, EyeOff } from 'lucide-react'
import { VaultAccount } from '../types/vault'


interface VaultDashboardProps {
  vaults: VaultAccount[]
  onWithdraw: (vaultPublicKey: string) => Promise<void>
  isLoading: boolean
  onRefresh: () => Promise<void>
}

export const VaultDashboard: React.FC<VaultDashboardProps> = ({ 
  vaults, 
  onWithdraw, 
  isLoading, 
  onRefresh 
}) => {
  const { connected } = useWallet()
  const [showDetails, setShowDetails] = useState<{ [key: string]: boolean }>({})

  const formatTime = (seconds: number) => {
    if (seconds <= 0) return 'Unlocked'
    
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const formatAmount = (lamports: number, isSpl: boolean, tokenDecimals?: number) => {
    if (isSpl) {
      if (tokenDecimals !== undefined && tokenDecimals > 0) {
        const humanAmount = lamports / Math.pow(10, tokenDecimals)
        console.log('SPL Token formatting:', {
          rawAmount: lamports,
          decimals: tokenDecimals,
          humanAmount: humanAmount
        })
        return `${humanAmount.toFixed(4)} tokens`
      }
      return `${lamports} tokens (raw)`
    }
    return `${(lamports / 1e9).toFixed(4)} SOL`
  }

  const toggleDetails = (vaultKey: string) => {
    setShowDetails(prev => ({
      ...prev,
      [vaultKey]: !prev[vaultKey]
    }))
  }

  if (!connected) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <Wallet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Connect Wallet to View Vaults</h3>
          <p className="text-gray-500">Connect your wallet to see your locked funds</p>
        </div>
      </div>
    )
  }

  if (vaults.length === 0) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <Wallet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No Vaults Found</h3>
          <p className="text-gray-500 mb-4">You don't have any locked funds yet</p>
          <button
            onClick={onRefresh}
            className="btn-secondary"
          >
            Refresh
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Wallet className="w-6 h-6 text-primary-600 mr-3" />
          <h2 className="text-2xl font-bold text-gray-900">Your Vaults</h2>
        </div>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="btn-secondary flex items-center"
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
          ) : (
            <Clock className="w-4 h-4 mr-2" />
          )}
          Refresh
        </button>
      </div>

      <div className="space-y-4">
        {vaults.map((vault) => (
          <div key={vault.publicKey} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <span className="text-sm font-medium text-gray-600">
                    {vault.data.isSplVault ? 'SPL Token' : 'SOL'} Vault
                  </span>
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                    vault.isUnlocked 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {vault.isUnlocked ? 'Unlocked' : 'Locked'}
                  </span>
                  {vault.data.isSplVault && (
                    <span className="ml-2 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      SPL
                    </span>
                  )}
                </div>
                
                {vault.data.isSplVault && (
                  <div className="text-xs text-gray-500 mb-1">
                    Mint: {vault.data.mint.slice(0, 8)}...{vault.data.mint.slice(-8)}
                  </div>
                )}
                
                <div className="text-lg font-semibold text-gray-900">
                  {formatAmount(vault.lamports, vault.data.isSplVault, vault.tokenDecimals)}
                </div>
                
                <div className="text-sm text-gray-500">
                  {vault.isUnlocked ? (
                    'Ready to withdraw'
                  ) : (
                    `Unlocks in ${formatTime(vault.timeUntilUnlock)}`
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => toggleDetails(vault.publicKey)}
                  className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showDetails[vault.publicKey] ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>

                {vault.isUnlocked && (
                  <button
                    onClick={() => onWithdraw(vault.publicKey)}
                    disabled={isLoading}
                    className="btn-primary flex items-center"
                  >
                    <Unlock className="w-4 h-4 mr-1" />
                    Withdraw
                  </button>
                )}
              </div>
            </div>

            {showDetails[vault.publicKey] && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Vault Address:</span>
                    <div className="font-mono text-xs text-gray-700 break-all">
                      {vault.publicKey}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Owner:</span>
                    <div className="font-mono text-xs text-gray-700 break-all">
                      {vault.data.owner}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Mint Address:</span>
                    <div className="font-mono text-xs text-gray-700 break-all">
                      {vault.data.mint}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Unlock Time:</span>
                    <div className="text-gray-700">
                      {new Date(vault.data.unlockTime * 1000).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Bump:</span>
                    <div className="text-gray-700">{vault.data.bump}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Type:</span>
                    <div className="text-gray-700">
                      {vault.data.isSplVault ? 'SPL Token' : 'SOL'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="text-sm font-medium text-gray-900 mb-2">Vault Information:</h4>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Each vault is a Program Derived Address (PDA)</li>
          <li>• Funds are locked until the specified unlock time</li>
          <li>• Only the vault owner can withdraw funds</li>
          <li>• Vaults can hold either SOL or SPL tokens</li>
        </ul>
      </div>
    </div>
  )
}
