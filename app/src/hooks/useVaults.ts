import { useState, useEffect, useCallback } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useProgram } from '../contexts/ProgramContext'
import { VaultAccount, LockFormData } from '../types/vault'
import { PublicKey } from '@solana/web3.js'
import { getAssociatedTokenAddress, getMint, getAccount } from '@solana/spl-token'
import toast from 'react-hot-toast'
import { BN } from '@coral-xyz/anchor'
import { showTransactionToast } from '../components/TransactionToast'

// Helper function to show success toast
const showSuccess = (message: string) => {
  toast.success(message, {
    duration: 5000,
  })
}

export const useVaults = () => {
  const { publicKey, connected } = useWallet()
  const { program, connection } = useProgram()
  const [vaults, setVaults] = useState<VaultAccount[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [transactionHashes, setTransactionHashes] = useState<{ [vaultKey: string]: { lockTx?: string, withdrawTx?: string } }>({})

  const fetchVaults = useCallback(async () => {
    if (!connected || !publicKey || !program) {
      setVaults([])
      return
    }

    setIsLoading(true)
    try {
      // Get all accounts owned by the program
      const accounts = await connection.getProgramAccounts(program.programId)
      
      const userVaults: VaultAccount[] = []
      
      for (const account of accounts) {
        try {
          // Try to deserialize as vault account
          const vaultData = await (program as any).account.vault.fetch(account.pubkey)
          
          // Check if this vault belongs to the current user
          if (vaultData.owner.toString() === publicKey.toString()) {
            const currentTime = Math.floor(Date.now() / 1000)
            const isUnlocked = currentTime >= vaultData.unlockTime.toNumber()
            const timeUntilUnlock = Math.max(0, vaultData.unlockTime.toNumber() - currentTime)
            
            // Get token decimals and balance for SPL vaults
            let tokenDecimals: number | undefined
            let tokenBalance: number = 0
            
            if (vaultData.isSplVault) {
              try {
                const mintInfo = await getMint(connection, new PublicKey(vaultData.mint))
                tokenDecimals = mintInfo.decimals
                
                // Get the vault's associated token account balance
                const vaultTokenAccount = await getAssociatedTokenAddress(
                  new PublicKey(vaultData.mint),
                  account.pubkey,
                  true
                )
                
                try {
                  const tokenAccountInfo = await getAccount(connection, vaultTokenAccount)
                  tokenBalance = Number(tokenAccountInfo.amount)
                  console.log('SPL vault token balance:', {
                    mint: vaultData.mint,
                    vaultTokenAccount: vaultTokenAccount.toString(),
                    rawAmount: tokenAccountInfo.amount,
                    decimals: tokenDecimals,
                    humanAmount: tokenBalance / Math.pow(10, tokenDecimals)
                  })
                } catch (tokenAccountError) {
                  console.log('Vault token account not found or empty:', tokenAccountError)
                  tokenBalance = 0
                }
              } catch (error) {
                console.error('Failed to get mint info for:', vaultData.mint, error)
                tokenDecimals = 0 // fallback
              }
            }
            
            const vaultKey = account.pubkey.toString()
            userVaults.push({
              publicKey: vaultKey,
              data: {
                owner: vaultData.owner.toString(),
                mint: vaultData.mint.toString(),
                unlockTime: vaultData.unlockTime.toNumber(),
                isSplVault: vaultData.isSplVault,
                bump: vaultData.bump
              },
              lamports: vaultData.isSplVault ? tokenBalance : account.account.lamports,
              isUnlocked,
              timeUntilUnlock,
              tokenDecimals,
              lastLockTx: transactionHashes[vaultKey]?.lockTx,
              lastWithdrawTx: transactionHashes[vaultKey]?.withdrawTx
            })
          }
        } catch (error) {
          // Skip accounts that aren't vault accounts
          continue
        }
      }
      
      setVaults(userVaults)
    } catch (error) {
      console.error('Error fetching vaults:', error)
      toast.error('Failed to fetch vaults')
    } finally {
      setIsLoading(false)
    }
  }, [connected, publicKey, program, connection])

  const lockFunds = useCallback(async (formData: LockFormData): Promise<void> => {
    const { amount, unlockDuration, tokenType, tokenMint, tokenDecimals } = formData
    if (!connected || !publicKey || !program) {
      throw new Error('Wallet not connected or program not available')
    }

    console.log('Lock funds called with:', {
      amount,
      unlockDuration,
      tokenType,
      program: !!program,
      programId: program?.programId?.toString(),
      publicKey: publicKey.toString()
    })

    try {
      // Pass the duration to the smart contract (not the total unlock time)
      // The smart contract will add the current timestamp to this duration
      const unlockTime = new BN(unlockDuration)

      // For SOL, use PublicKey.default as shown in the test file
      // For SPL tokens, use the provided token mint
      const mintAddress = tokenType === 'SOL' 
        ? PublicKey.default // Use PublicKey.default for SOL as per test file
        : new PublicKey(tokenMint!)

      const amountLamports = tokenType === 'SOL' 
        ? new BN(Math.floor(parseFloat(amount) * 1e9))
        : new BN(Math.floor(parseFloat(amount) * Math.pow(10, tokenDecimals || 0)))

      if (tokenType === 'SOL') {
        console.log('Attempting to lock SOL:', {
          amountLamports: amountLamports.toString(),
          unlockDuration: unlockTime.toString(),
          expectedUnlockTime: new Date((Math.floor(Date.now() / 1000) + unlockDuration) * 1000).toISOString(),
          mintAddress: mintAddress.toString()
        })

        // Lock SOL - vault will be automatically initialized if it doesn't exist
        const tx = await (program as any).methods
          .lockSol(amountLamports, unlockTime)
          .accounts({
            user: publicKey,
            mint: mintAddress,
            systemProgram: '11111111111111111111111111111111'
          })
          .rpc()
        
        showSuccess('SOL locked successfully!')
        
        // Show transaction toast with explorer link
        showTransactionToast({
          txHash: tx,
          message: 'SOL locked successfully!'
        })
        
        // Store transaction hash for this vault
        const vaultKey = (await PublicKey.findProgramAddressSync(
          [Buffer.from('vault'), publicKey.toBuffer(), mintAddress.toBuffer()],
          program.programId
        ))[0].toString()
        
        setTransactionHashes(prev => ({
          ...prev,
          [vaultKey]: { ...prev[vaultKey], lockTx: tx }
        }))
        
        return
      } else {
        // Handle SPL token locking
        if (!tokenMint) {
          throw new Error('SPL token mint address is required')
        }
        
        if (tokenDecimals === undefined) {
          throw new Error('Token decimals information is required for SPL tokens')
        }

        console.log('Attempting to lock SPL tokens:', {
          amountLamports: amountLamports.toString(),
          unlockDuration: unlockTime.toString(),
          expectedUnlockTime: new Date((Math.floor(Date.now() / 1000) + unlockDuration) * 1000).toISOString(),
          tokenMint: tokenMint,
          tokenDecimals: tokenDecimals,
          humanAmount: amount
        })

        // Derive vault PDA first
        const [vaultPda] = PublicKey.findProgramAddressSync(
          [Buffer.from('vault'), publicKey.toBuffer(), mintAddress.toBuffer()],
          program.programId
        )
        
        // Derive associated token accounts
        const userTokenAccount = await getAssociatedTokenAddress(mintAddress, publicKey)
        const vaultTokenAccount = await getAssociatedTokenAddress(mintAddress, vaultPda, true)

        console.log('Derived token accounts:', {
          userTokenAccount: userTokenAccount.toString(),
          vaultTokenAccount: vaultTokenAccount.toString(),
          mint: mintAddress.toString()
        })

        // Lock SPL tokens - vault will be automatically initialized if it doesn't exist
        const tx = await (program as any).methods
          .lockSpl(amountLamports, unlockTime)
          .accounts({
            user: publicKey,
            mint: mintAddress,
            userTokenAccount: userTokenAccount,
            vaultTokenAccount: vaultTokenAccount,
            tokenProgram: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
            systemProgram: '11111111111111111111111111111111',
            associatedTokenProgram: 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
            rent: 'SysvarRent111111111111111111111111111111111'
          })
          .rpc()
        
        showSuccess('SPL tokens locked successfully!')
        
        // Show transaction toast with explorer link
        showTransactionToast({
          txHash: tx,
          message: 'SPL tokens locked successfully!'
        })
        
        // Store transaction hash for this vault
        setTransactionHashes(prev => ({
          ...prev,
          [vaultPda.toString()]: { ...prev[vaultPda.toString()], lockTx: tx }
        }))
        
        return
      }
    } catch (error: any) {
      console.error('Error locking funds:', error)
      console.error('Error details:', {
        message: error?.message,
        stack: error?.stack,
        cause: error?.cause,
        name: error?.name
      })
      
      // Extract the actual error message
      let errorMessage = 'Failed to lock funds'
      if (error?.message) {
        errorMessage = error.message
      } else if (error?.cause?.message) {
        errorMessage = error.cause.message
      }
      
      toast.error(errorMessage)
      throw error
    }
  }, [connected, publicKey, program])

  const withdrawFunds = useCallback(async (vaultPublicKey: string) => {
    if (!connected || !publicKey || !program) {
      throw new Error('Wallet not connected or program not available')
    }

    try {
      const vaultKey = new PublicKey(vaultPublicKey)
      
      // Fetch vault to check if it's unlocked
      const vaultData = await (program as any).account.vault.fetch(vaultKey)
      const currentTime = Math.floor(Date.now() / 1000)
      
      if (currentTime < vaultData.unlockTime.toNumber()) {
        throw new Error('Vault is still locked')
      }

      if (vaultData.isSplVault) {
        // For SPL vaults, we can now get the mint directly from vault data
        try {
          const mintAddress = vaultData.mint
          
          // Derive associated token accounts
          const userTokenAccount = await getAssociatedTokenAddress(mintAddress, publicKey)
          const vaultTokenAccount = await getAssociatedTokenAddress(mintAddress, vaultKey, true)

          console.log('Withdrawing SPL tokens:', {
            mint: mintAddress.toString(),
            vaultTokenAccount: vaultTokenAccount.toString(),
            userTokenAccount: userTokenAccount.toString()
          })

          // Withdraw SPL tokens
          const tx = await (program as any).methods
            .withdrawSpl()
            .accounts({
              vault: vaultKey,
              owner: publicKey,
              mint: mintAddress,
              vaultTokenAccount: vaultTokenAccount,
              ownerTokenAccount: userTokenAccount,
              tokenProgram: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
            })
            .rpc()

          showSuccess('SPL tokens withdrawn successfully!')
          
          // Show transaction toast with explorer link
          showTransactionToast({
            txHash: tx,
            message: 'SPL tokens withdrawn successfully!'
          })
          
          // Store withdraw transaction hash for this vault
          setTransactionHashes(prev => ({
            ...prev,
            [vaultPublicKey]: { ...prev[vaultPublicKey], withdrawTx: tx }
          }))
          
          return tx
        } catch (error: any) {
          console.error('Error withdrawing SPL tokens:', error)
          throw new Error(`Failed to withdraw SPL tokens: ${error.message}`)
        }
      } else {
        // Withdraw SOL - use PublicKey.default for SOL as per test file
        const tx = await (program as any).methods
          .withdrawSol()
          .accounts({
            vault: vaultKey,
            owner: publicKey,
            mint: PublicKey.default,
            systemProgram: '11111111111111111111111111111111'
          })
          .rpc()

        showSuccess('SOL withdrawn successfully!')
        
        // Show transaction toast with explorer link
        showTransactionToast({
          txHash: tx,
          message: 'SOL withdrawn successfully!'
        })
        
        // Store withdraw transaction hash for this vault
        setTransactionHashes(prev => ({
          ...prev,
          [vaultPublicKey]: { ...prev[vaultPublicKey], withdrawTx: tx }
        }))
        
        return tx
      }
    } catch (error: any) {
      console.error('Error withdrawing funds:', error)
      let errorMessage = 'Failed to withdraw funds'
      if (error?.message) {
        errorMessage = error.message
      } else if (error?.cause?.message) {
        errorMessage = error.cause.message
      }
      toast.error(errorMessage)
      throw error
    }
  }, [connected, publicKey, program])

  useEffect(() => {
    fetchVaults()
  }, [fetchVaults])

  return {
    vaults,
    isLoading,
    lockFunds,
    withdrawFunds,
    refreshVaults: fetchVaults
  }
}
