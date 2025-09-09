# Lock Fund on Solana

A Solana smart contract program that allows users to lock SOL or SPL tokens into a vault for a specified time period. Funds can only be withdrawn after the unlock time, enabling secure escrow, vesting, or time-locked fund management.

## 🚀 Live Demo

Try the deployed frontend here: **[https://lock-fund.vercel.app/](https://lock-fund.vercel.app/)**

## 📹 Working Video

Watch how the Lock Fund program works on YouTube: **[https://www.youtube.com/watch?v=TZsJaz71l6Q](https://www.youtube.com/watch?v=TZsJaz71l6Q)**

## 🌐 Program Deployment

- **Program ID (Devnet):** `6gkzp8LWmdHVz3G17MooDUSW3juPh9HCuP6RHGq9zoR1`
- **Network:** Solana Devnet

## 📋 Project Overview

This project implements a secure time-locked fund management system with the following features:

- ✅ Lock SOL or SPL tokens into a program-controlled vault with custom unlock time
- 🔒 Funds are held by PDA (Program Derived Address) vault and cannot be withdrawn before unlock time
- 🔓 Secure withdrawal of locked tokens after unlock time expires
- 🪙 Support for both native SOL and SPL token locking
- ⚙️ Built using the Anchor framework for enhanced security and developer experience

## 🛠️ Setup and Build Instructions

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)
- [Rust](https://rustup.rs/)
- [Solana CLI](https://docs.solana.com/cli/install-solana-cli-tools)
- [Anchor CLI](https://www.anchor-lang.com/docs/installation)

### Installation

1. **Install dependencies**
   ```bash
   yarn install
   ```

2. **Build the Anchor program**
   ```bash
   anchor build
   ```

3. **Run tests**
   ```bash
   anchor test
   ```

4. **Deploy program** (optional)
   ```bash
   anchor deploy
   ```

### Running the Frontend

1. **Start the development server**
   ```bash
   cd app
   ```
   ```
   yarn dev
   ```

2. **Open your browser**
   Navigate to [http://localhost:5173](http://localhost:5173)

## 🔧 Technologies Used

- **Blockchain:** Solana (Devnet)
- **Smart Contract Framework:** Anchor (Rust)
- **Frontend:** React.js
- **Token Integration:** SPL Token Program

## 🏗️ Program Logic

1. **Lock Phase:** Users deposit SOL or SPL tokens into a PDA-controlled vault with a specified unlock timestamp
2. **Lock Period:** Funds remain inaccessible and secure in the vault until the unlock time
3. **Unlock Phase:** After the time period expires, users can withdraw their tokens safely

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is open source. Feel free to use, modify, and distribute according to the license terms.

## 🐛 Issues and Support

- Found a bug? [Open an issue](../../issues)
- Have a feature request? [Start a discussion](../../discussions)
- Need help? Check out the [documentation](../../wiki) or [contact us](../../discussions)

---

**⭐ If you find this project helpful, please consider giving it a star!**
