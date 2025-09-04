import { Toaster } from 'react-hot-toast'
import { WalletContextProvider } from './contexts/WalletContext'
import { ProgramContextProvider } from './contexts/ProgramContext'
import { LockInterface } from './components/LockInterface'
import { VaultDashboard } from './components/VaultDashboard'
import { WalletButton } from './components/WalletButton'
import { useVaults } from './hooks/useVaults'
import { LockFormData } from './types/vault'
import { Shield, Lock } from 'lucide-react'

function AppContent() {
  const { vaults, isLoading, lockFunds, withdrawFunds, refreshVaults } = useVaults()

  const handleLock = async (data: LockFormData) => {
    await lockFunds(data)
    await refreshVaults()
  }

  const handleWithdraw = async (vaultPublicKey: string) => {
    await withdrawFunds(vaultPublicKey)
    await refreshVaults()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Shield className="w-8 h-8 text-primary-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">Lock Fund</h1>
              <span className="ml-3 px-2 py-1 bg-primary-100 text-primary-800 text-xs font-medium rounded-full">
                Secure Token Locking
              </span>
            </div>
            <WalletButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Secure Your Tokens</h2>
          <p className="text-lg text-gray-600 max-w-3xl">
            Lock your SOL or SPL tokens for a specified duration. Your funds are secured in a 
            Program Derived Address (PDA) and can only be withdrawn after the unlock time.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Lock Interface */}
          <div>
            <LockInterface 
              onLock={handleLock}
              isLoading={isLoading}
            />
          </div>

          {/* Vault Dashboard */}
          <div>
            <VaultDashboard 
              vaults={vaults}
              onWithdraw={handleWithdraw}
              isLoading={isLoading}
              onRefresh={refreshVaults}
            />
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">Why Choose Lock Fund?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-primary-600" />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">Secure</h4>
              <p className="text-gray-600">
                Funds are locked in Program Derived Addresses (PDAs) that only you can control.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-primary-600" />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">Time-Locked</h4>
              <p className="text-gray-600">
                Set custom lock durations from hours to years. Funds unlock automatically.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-primary-600" />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">Transparent</h4>
              <p className="text-gray-600">
                All transactions are on-chain and verifiable. No hidden fees or conditions.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600">
            <p>&copy; 2024 Lock Fund. Built on Solana with Anchor.</p>
            <p className="mt-2 text-sm">
              Always verify transactions and never share your private keys.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function App() {
  return (
    <WalletContextProvider>
      <ProgramContextProvider>
        <AppContent />
      </ProgramContextProvider>
    </WalletContextProvider>
  )
}

export default App
