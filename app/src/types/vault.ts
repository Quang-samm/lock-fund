export interface VaultData {
  owner: string
  mint: string
  unlockTime: number
  isSplVault: boolean
  bump: number
}

export interface VaultAccount {
  publicKey: string
  data: VaultData
  lamports: number
  isUnlocked: boolean
  timeUntilUnlock: number
  tokenDecimals?: number // for SPL tokens
  lastLockTx?: string // last lock transaction hash
  lastWithdrawTx?: string // last withdraw transaction hash
}

export interface LockFormData {
  amount: string
  unlockDuration: number // in seconds
  tokenType: 'SOL' | 'SPL'
  tokenMint?: string // for SPL tokens
  tokenDecimals?: number // for SPL tokens
}
