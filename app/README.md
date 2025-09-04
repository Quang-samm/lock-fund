# Lock Fund Frontend

A modern React frontend for the Lock Fund Solana program, built with Vite, TypeScript, and Tailwind CSS.

## Features

- 🔐 **Phantom Wallet Integration** - Connect with Phantom wallet
- 💰 **Token Locking** - Lock SOL or SPL tokens for specified durations
- 📊 **Vault Dashboard** - View and manage your locked funds
- ⏰ **Time-based Unlocking** - Automatic unlock after specified time
- 🎨 **Modern UI** - Clean, responsive design with Tailwind CSS
- 🔒 **Secure** - Built on Solana's Program Derived Addresses (PDAs)

## Getting Started

### Prerequisites

- Node.js 16+ 
- Yarn or npm
- Phantom wallet browser extension

### Installation

1. Install dependencies:
```bash
cd app
yarn install
```

2. Start the development server:
```bash
yarn dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Building for Production

```bash
yarn build
```

## Usage

1. **Connect Wallet**: Click "Select Wallet" and connect your Phantom wallet
2. **Lock Funds**: 
   - Enter the amount you want to lock
   - Choose between SOL or SPL tokens
   - Select lock duration (1 hour to 1 year)
   - Click "Lock Funds" and confirm in Phantom
3. **View Vaults**: See all your locked funds in the dashboard
4. **Withdraw**: Once unlocked, click "Withdraw" to retrieve your funds

## Project Structure

```
src/
├── components/          # React components
│   ├── LockInterface.tsx    # Main locking interface
│   ├── VaultDashboard.tsx   # Vault management dashboard
│   └── WalletButton.tsx     # Wallet connection button
├── contexts/            # React contexts
│   ├── WalletContext.tsx    # Wallet provider setup
│   └── ProgramContext.tsx   # Anchor program context
├── hooks/               # Custom React hooks
│   └── useVaults.ts         # Vault management logic
├── types/               # TypeScript type definitions
│   └── vault.ts             # Vault-related types
└── App.tsx              # Main application component
```

## Technologies Used

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **Anchor** - Solana program interaction
- **@solana/wallet-adapter** - Wallet integration
- **Phantom Wallet** - Solana wallet
- **React Hot Toast** - Notifications

## Configuration

The app is configured to work with:
- **Network**: Solana Devnet
- **Program ID**: `BLT7W4LTguLqqefPgUZUMjqnsaWCbBcDQdN19fC84r7L`

To change the network, update the `network` variable in `src/contexts/WalletContext.tsx`.

## Security Notes

- Always verify transactions in your wallet before confirming
- Never share your private keys or seed phrases
- This is a demo application - use at your own risk
- Test with small amounts first

## Troubleshooting

### Common Issues

1. **Wallet not connecting**: Make sure Phantom is installed and unlocked
2. **Transaction fails**: Check you have enough SOL for transaction fees
3. **Vault not found**: Ensure you're on the correct network (Devnet)
4. **Build errors**: Make sure all dependencies are installed with `yarn install`

### Getting Help

- Check the browser console for error messages
- Ensure your Solana program is deployed and accessible
- Verify the program ID matches your deployed program
