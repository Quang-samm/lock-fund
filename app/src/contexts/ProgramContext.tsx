import React, { createContext, useContext, useMemo } from 'react'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { Program, AnchorProvider, web3 } from '@coral-xyz/anchor'
import idl from '../lock_fund.json'

interface ProgramContextType {
  program: Program<any> | null
  provider: AnchorProvider | null
  connection: web3.Connection
}

const ProgramContext = createContext<ProgramContextType>({
  program: null,
  provider: null,
  connection: new web3.Connection(web3.clusterApiUrl('devnet'))
})

export const useProgram = () => useContext(ProgramContext)

export const ProgramContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { connection } = useConnection()
  const wallet = useWallet()

  const provider = useMemo(() => {
    if (wallet.wallet && wallet.publicKey) {
      return new AnchorProvider(connection, wallet as any, {
        preflightCommitment: 'processed',
      })
    }
    return null
  }, [connection, wallet])

  const program = useMemo(() => {
    if (provider) {
      console.log('Creating program with IDL:', idl)
      console.log('Provider endpoint:', provider.connection.rpcEndpoint)
      return new Program(idl as any, provider)
    }
    return null
  }, [provider])

  return (
    <ProgramContext.Provider value={{ program, provider, connection }}>
      {children}
    </ProgramContext.Provider>
  )
}
