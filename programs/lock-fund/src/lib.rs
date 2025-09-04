use anchor_lang::prelude::*;
use anchor_lang::solana_program::clock::Clock;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("6gkzp8LWmdHVz3G17MooDUSW3juPh9HCuP6RHGq9zoR1");

#[program]
pub mod lock_fund {
    use super::*;

    pub fn lock_sol(ctx: Context<LockSol>, amount: u64, unlock_time: i64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        if vault.unlock_time == 0 {
            vault.owner = ctx.accounts.user.key();
            vault.mint = ctx.accounts.mint.key();
            vault.is_spl_vault = false;
            vault.unlock_time = unlock_time + clock.unix_timestamp;
            vault.bump = ctx.bumps.vault;
        } else {
            require!(!vault.is_spl_vault, VaultError::WrongVaultType);
        }
        let cpi_accounts = anchor_lang::system_program::Transfer {
            from: ctx.accounts.user.to_account_info(),
            to: ctx.accounts.vault.to_account_info(),
        };
        let cpi_ctx = CpiContext::new(ctx.accounts.system_program.to_account_info(), cpi_accounts);
        anchor_lang::system_program::transfer(cpi_ctx, amount)?;
        Ok(())
    }

    pub fn lock_spl(ctx: Context<LockSpl>, amount: u64, unlock_time: i64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let clock = Clock::get()?;
        if vault.unlock_time == 0 {
            vault.owner = ctx.accounts.user.key();
            vault.mint = ctx.accounts.mint.key();
            vault.is_spl_vault = true;
            vault.unlock_time = unlock_time + clock.unix_timestamp;
            vault.bump = ctx.bumps.vault;
        } else {
            require!(vault.is_spl_vault, VaultError::WrongVaultType);
        }
        let cpi_accounts = Transfer {
            from: ctx.accounts.user_token_account.to_account_info(),
            to: ctx.accounts.vault_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
        token::transfer(cpi_ctx, amount)?;
        Ok(())
    }

    pub fn withdraw_sol(ctx: Context<WithdrawSol>) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let owner = &mut ctx.accounts.owner;
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= vault.unlock_time, VaultError::VaultLocked);
        require!(vault.owner == owner.key(), VaultError::Unauthorized);
        require!(!vault.is_spl_vault, VaultError::WrongVaultType);
        require!(vault.to_account_info().lamports() > 0, VaultError::NoFundsLocked);
        let amount = vault.to_account_info().lamports();
        **vault.to_account_info().try_borrow_mut_lamports()? -= amount;
        **owner.to_account_info().try_borrow_mut_lamports()? += amount;
        Ok(())
    }

    pub fn withdraw_spl(ctx: Context<WithdrawSpl>) -> Result<()> {
        let vault = &ctx.accounts.vault;
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= vault.unlock_time, VaultError::VaultLocked);
        require!(vault.owner == ctx.accounts.owner.key(), VaultError::Unauthorized);
        require!(vault.is_spl_vault, VaultError::WrongVaultType);

        let bump = vault.bump;
        let owner_key = vault.owner;
        let mint_key = vault.mint;
        let seeds: &[&[u8]] = &[b"vault", owner_key.as_ref(), mint_key.as_ref(), &[bump]];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_token_account.to_account_info(),
            to: ctx.accounts.owner_token_account.to_account_info(),
            authority: ctx.accounts.vault.to_account_info(),
        };
        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            cpi_accounts,
            signer,
        );
        token::transfer(cpi_ctx, ctx.accounts.vault_token_account.amount)?;
        Ok(())
    }
}

// -- Accounts --

#[derive(Accounts)]
pub struct LockSol<'info> {
    #[account(
        init_if_needed,
        payer = user,
        space = Vault::LEN,
        seeds = [b"vault", user.key().as_ref(), mint.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub user: Signer<'info>,
    /// CHECK: Only used for seed, never read directly.
    pub mint: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct LockSpl<'info> {
    #[account(
        init_if_needed,
        payer = user,
        space = Vault::LEN,
        seeds = [b"vault", user.key().as_ref(), mint.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub user: Signer<'info>,
    /// CHECK: Only used for seed, never read directly.
    pub mint: AccountInfo<'info>,
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = mint,
        associated_token::authority = vault,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct WithdrawSol<'info> {
    #[account(
        mut,
        seeds = [b"vault", owner.key().as_ref(), mint.key().as_ref()],
        bump = vault.bump
    )]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub owner: Signer<'info>,
    /// CHECK: Only used for seed, never read directly.
    pub mint: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct WithdrawSpl<'info> {
    #[account(
        mut,
        seeds = [b"vault", owner.key().as_ref(), mint.key().as_ref()],
        bump = vault.bump
    )]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub owner: Signer<'info>,
    /// CHECK: Only used for seed, never read directly.
    pub mint: AccountInfo<'info>,
    #[account(mut)]
    pub vault_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub owner_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[account]
pub struct Vault {
    pub owner: Pubkey,
    pub mint: Pubkey,
    pub unlock_time: i64,
    pub is_spl_vault: bool,
    pub bump: u8,
}

impl Vault {
    pub const LEN: usize = 8 + 32 + 32 + 8 + 1 + 1;
}

#[error_code]
pub enum VaultError {
    #[msg("Vault is still locked")]
    VaultLocked,
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("No funds locked in vault")]
    NoFundsLocked,
    #[msg("Insufficient balance")]
    InsufficientBalance,
    #[msg("Wrong vault type for this operation")]
    WrongVaultType,
}
