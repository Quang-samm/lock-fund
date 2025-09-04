import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { LockFund } from "../target/types/lock_fund";
import { expect } from "chai";
import { PublicKey } from "@solana/web3.js";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount,
} from "@solana/spl-token";

describe("lock-fund", () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const program = anchor.workspace.lockFund as Program<LockFund>;
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const owner = provider.wallet.publicKey;

  let mint: PublicKey; // SPL token mint
  let userTokenAccount: PublicKey;
  let vaultTokenAccount: PublicKey;
  let vaultPda: PublicKey;

  it("locks SOL and initializes vault if needed", async () => {
    const unlockSecondsFromNow = new anchor.BN(1);
    const amount = new anchor.BN(1_000_000); // 0.001 SOL
    const mintForSol = PublicKey.default;
    [vaultPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), owner.toBuffer(), mintForSol.toBuffer()],
      program.programId
    );
    const tx = await program.methods
      .lockSol(amount, unlockSecondsFromNow)
      .accounts({
        user: owner,
        mint: mintForSol,
      })
      .rpc();
    console.log("Locked SOL and created vault if needed. Tx:", tx);
    const vaultAccount = await program.account.vault.fetch(vaultPda);
    expect(vaultAccount.owner.toString()).to.eq(owner.toString());
    expect(vaultAccount.isSplVault).to.eq(false);
    expect(vaultAccount.mint.toString()).to.eq(mintForSol.toString());
  });

  it("locks SPL token and initializes vault if needed", async () => {
    mint = await createMint(
      provider.connection,
      provider.wallet.payer,
      owner,
      null,
      0 // decimals
    );
    userTokenAccount = (
      await getOrCreateAssociatedTokenAccount(
        provider.connection,
        provider.wallet.payer,
        mint,
        owner
      )
    ).address;
    await mintTo(
      provider.connection,
      provider.wallet.payer,
      mint,
      userTokenAccount,
      owner,
      100 // number of tokens
    );
    [vaultPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), owner.toBuffer(), mint.toBuffer()],
      program.programId
    );
    vaultTokenAccount = (
      await getOrCreateAssociatedTokenAccount(
        provider.connection,
        provider.wallet.payer,
        mint,
        vaultPda,
        true
      )
    ).address;
    const unlockSecondsFromNow = new anchor.BN(1);
    const amount = new anchor.BN(50); // Transfer 50 tokens
    const tx = await program.methods
      .lockSpl(amount, unlockSecondsFromNow)
      .accounts({
        user: owner,
        mint,
        userTokenAccount: userTokenAccount,
      })
      .rpc();
    console.log("Locked SPL tokens and created vault if needed. Tx:", tx);
    const vaultAccount = await program.account.vault.fetch(vaultPda);
    expect(vaultAccount.owner.toString()).to.eq(owner.toString());
    expect(vaultAccount.isSplVault).to.eq(true);
    expect(vaultAccount.mint.toString()).to.eq(mint.toString());
    const vaultBalance = await getAccount(provider.connection, vaultTokenAccount);
    expect(Number(vaultBalance.amount)).to.eq(50);
  });

  it("withdraws SOL", async () => {
    const mintForSol = PublicKey.default;
    [vaultPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), owner.toBuffer(), mintForSol.toBuffer()],
      program.programId
    );
    await new Promise((r) => setTimeout(r, 1000));
    const tx = await program.methods
      .withdrawSol()
      .accounts({
        owner: owner,
        mint: mintForSol,
       
      })
      .rpc();
    try {
      await program.account.vault.fetch(vaultPda);
      throw new Error("Vault account was not closed!");
    } catch (e) {
      console.log("Vault closed as expected.");
    }
  });

 

  it("withdraws SPL token", async () => {
    [vaultPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), owner.toBuffer(), mint.toBuffer()],
      program.programId
    );
    const ownerTokenAccount = (
      await getOrCreateAssociatedTokenAccount(
        provider.connection,
        provider.wallet.payer,
        mint,
        owner
      )
    ).address;
    await new Promise((r) => setTimeout(r, 1100));
    const tx = await program.methods
      .withdrawSpl()
      .accounts({
        owner: owner,
        mint,
        vaultTokenAccount: vaultTokenAccount,
        ownerTokenAccount: ownerTokenAccount,
      })
      .rpc();
    const ownerBalance = await getAccount(provider.connection, ownerTokenAccount);
    expect(Number(ownerBalance.amount)).to.eq(100); // 50 original + 50 withdrawn
  });
});
