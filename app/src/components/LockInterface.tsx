import { useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { Lock, Clock, Coins } from 'lucide-react'
import { LockFormData } from '../types/vault'
import toast from 'react-hot-toast'
import { WalletTokenSelector } from './WalletTokenSelector'

interface LockInterfaceProps {
  onLock: (data: LockFormData) => Promise<void>
  isLoading: boolean
}

export const LockInterface: React.FC<LockInterfaceProps> = ({ onLock, isLoading }) => {
  const { publicKey, connected } = useWallet()
  const [formData, setFormData] = useState<LockFormData>({
    amount: '',
    unlockDuration: 3600, // 1 hour default
    tokenType: 'SOL',
    tokenMint: undefined,
    tokenDecimals: undefined
  })

      const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      
      if (!connected || !publicKey) {
        toast.error('Please connect your wallet first')
        return
      }

      if (!formData.amount || parseFloat(formData.amount) <= 0) {
        toast.error('Please enter a valid amount')
        return
      }

      if (formData.tokenType === 'SPL' && !formData.tokenMint) {
        toast.error('Please select an SPL token from your wallet')
        return
      }

      if (formData.tokenType === 'SPL' && formData.tokenDecimals === undefined) {
        toast.error('Token decimals information is missing. Please reselect the token.')
        return
      }

      if (customDuration.enabled && (!customDuration.value || parseInt(customDuration.value) <= 0)) {
        toast.error('Please enter a valid custom duration')
        return
      }

      try {
        const finalData = {
          ...formData,
          unlockDuration: calculateCustomDuration()
        }
        await onLock(finalData)
        setFormData({
          amount: '',
          unlockDuration: 3600,
          tokenType: 'SOL',
          tokenMint: undefined,
          tokenDecimals: undefined
        })
        setCustomDuration({ enabled: false, value: '', unit: 'minutes' })
      } catch (error) {
        console.error('Lock failed:', error)
      }
    }

  const [customDuration, setCustomDuration] = useState({ enabled: false, value: '', unit: 'minutes' })
  
  const durationOptions = [
    { value: 300, label: '5 Minutes' },
    { value: 900, label: '15 Minutes' },
    { value: 1800, label: '30 Minutes' },
    { value: 3600, label: '1 Hour' },
    { value: 86400, label: '1 Day' },
    { value: 604800, label: '1 Week' },
    { value: 2592000, label: '1 Month' },
    { value: 31536000, label: '1 Year' }
  ]

  const calculateCustomDuration = () => {
    if (!customDuration.enabled || !customDuration.value) return formData.unlockDuration
    
    const value = parseInt(customDuration.value)
    switch (customDuration.unit) {
      case 'minutes': return value * 60
      case 'hours': return value * 3600
      case 'days': return value * 86400
      case 'months': return value * 2592000
      case 'years': return value * 31536000
      default: return formData.unlockDuration
    }
  }

  if (!connected) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <Lock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Connect Wallet to Lock Funds</h3>
          <p className="text-gray-500">Please connect your Phantom wallet to start locking tokens</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center mb-6">
        <Lock className="w-6 h-6 text-primary-600 mr-3" />
        <h2 className="text-2xl font-bold text-gray-900">Lock Funds</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Amount Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount to Lock
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.000000001"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="input-field pr-12"
              placeholder="0.0"
              required
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <span className="text-gray-500 text-sm font-medium">
                {formData.tokenType}
              </span>
            </div>
          </div>
          {formData.tokenType === 'SPL' && formData.tokenMint && (
            <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
              <span>Available: {formData.tokenMint ? 'Loading...' : '0'}</span>
              <button
                type="button"
                onClick={() => {
                  // TODO: Set to max available balance
                  console.log('Set to max balance')
                }}
                className="text-primary-600 hover:text-primary-800 font-medium"
              >
                Use Max
              </button>
            </div>
          )}
        </div>

        {/* Token Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Token Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tokenType: 'SOL' })}
              className={`p-3 rounded-lg border-2 transition-colors ${
                formData.tokenType === 'SOL'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Coins className="w-5 h-5 mx-auto mb-1" />
              <span className="text-sm font-medium">SOL</span>
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, tokenType: 'SPL' })}
              className={`p-3 rounded-lg border-2 transition-colors ${
                formData.tokenType === 'SPL'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Coins className="w-5 h-5 mx-auto mb-1" />
              <span className="text-sm font-medium">SPL Token</span>
            </button>
          </div>
        </div>

        {/* SPL Token Selection */}
        {formData.tokenType === 'SPL' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select SPL Token from Wallet
            </label>
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <WalletTokenSelector
                onSelect={(mint, _symbol, _balance, decimals) => setFormData({ ...formData, tokenMint: mint, tokenDecimals: Number(decimals) })}
                selectedMint={formData.tokenMint}
              />
            </div>
            {formData.tokenMint && (
              <div className="mt-3 p-3 bg-primary-50 rounded-lg border border-primary-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-primary-800">
                      Token Selected
                    </p>
                    <p className="text-xs text-primary-600 font-mono">
                      {formData.tokenMint.slice(0, 8)}...{formData.tokenMint.slice(-8)}
                    </p>
                    <p className="text-xs text-primary-600">
                      Decimals: {formData.tokenDecimals}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, tokenMint: undefined, tokenDecimals: undefined })}
                    className="text-primary-500 hover:text-primary-700 text-sm"
                  >
                    Change
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Unlock Duration */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Clock className="w-4 h-4 inline mr-1" />
            Lock Duration
          </label>
          
          {/* Preset Durations */}
          <select
            value={customDuration.enabled ? 'custom' : formData.unlockDuration}
            onChange={(e) => {
              if (e.target.value === 'custom') {
                setCustomDuration({ enabled: true, value: '', unit: 'minutes' })
              } else {
                setCustomDuration({ enabled: false, value: '', unit: 'minutes' })
                setFormData({ ...formData, unlockDuration: parseInt(e.target.value) })
              }
            }}
            className="input-field mb-3"
          >
            {durationOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
            <option value="custom">Custom Duration</option>
          </select>

          {/* Custom Duration Input */}
          {customDuration.enabled && (
            <div className="flex gap-3">
              <input
                type="number"
                min="1"
                value={customDuration.value}
                onChange={(e) => setCustomDuration({ ...customDuration, value: e.target.value })}
                className="input-field flex-1"
                placeholder="Enter value"
                required
              />
              <select
                value={customDuration.unit}
                onChange={(e) => setCustomDuration({ ...customDuration, unit: e.target.value })}
                className="input-field w-32"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !formData.amount}
          className="w-full btn-primary flex items-center justify-center"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Locking...
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 mr-2" />
              Lock Funds
            </>
          )}
        </button>
      </form>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="text-sm font-medium text-blue-900 mb-2">How it works:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Enter the amount you want to lock</li>
          <li>• Choose SOL or SPL token</li>
          <li>• Select lock duration</li>
          <li>• Confirm transaction in Phantom</li>
          <li>• Funds will be locked until unlock time</li>
        </ul>
      </div>
    </div>
  )
}