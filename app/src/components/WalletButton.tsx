import React from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'

export const WalletButton: React.FC = () => {
  const { connected, publicKey } = useWallet()

  return (
    <div className="flex items-center space-x-4">
      {connected && publicKey && (
        <div className="text-sm text-gray-600">
          <span className="font-medium">Connected:</span>
          <span className="ml-1 font-mono text-xs">
            {publicKey.toString().slice(0, 4)}...{publicKey.toString().slice(-4)}
          </span>
        </div>
      )}
      <WalletMultiButton className="!bg-primary-600 hover:!bg-primary-700 !rounded-lg !font-medium" />
    </div>
  )
}
