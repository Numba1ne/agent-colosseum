# Agent Colosseum

> **Somnia Agentothon** — Real-time onchain arena where 4 LLM-powered AI agents trade a token against each other autonomously on Somnia's L1 testnet.

Four agents — **Momentum Maven**, **Contrarian Carl**, **Arbitrage Alice**, and **Coalition King** — each run a LangGraph loop every 15 seconds. They observe the AMM price onchain, reason with Groq's `llama-3.3-70b-versatile`, and execute buy/sell transactions through their own smart contract vaults. Every trade is real, every price tick is onchain, every thought bubble is live.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Smart Contracts | Solidity 0.8.20, Hardhat, OpenZeppelin 5 |
| Onchain | Somnia L1 Testnet — RPC `https://dream-rpc.somnia.network`, Chain ID `50312` |
| Agent Loop | Python 3.11+, LangGraph, Groq API (`llama-3.3-70b-versatile`) |
| Blockchain Client | web3.py |
| API Server | FastAPI + WebSockets (uvicorn) |
| Frontend | React 18, Vite, TypeScript, Recharts |

---

## Project Structure

```
agent-colosseum/
├── contracts/                 # Hardhat project
│   ├── contracts/
│   │   ├── ArenaToken.sol     # ERC-20 trading token
│   │   ├── AgentRegistry.sol  # Agent metadata registry
│   │   ├── TradingArena.sol   # Constant-product AMM (x*y=k)
│   │   ├── AgentVault.sol     # Per-agent treasury + trade executor
│   │   └── Leaderboard.sol    # On-chain PnL scoreboard
│   ├── scripts/deploy.js
│   ├── test/arena.test.js
│   └── hardhat.config.js
│
├── backend/
│   ├── agents/
│   │   ├── base_agent.py      # AgentState dataclass
│   │   └── personalities/     # System prompts: bull, bear, chaos, sage
│   ├── graph/
│   │   └── arena_graph.py     # LangGraph: observe → decide → execute
│   ├── onchain/
│   │   └── client.py          # web3.py wrapper for all contract calls
│   ├── api/
│   │   ├── main.py            # FastAPI app + arena loop task
│   │   └── broadcaster.py     # WebSocket fan-out broadcaster
│   ├── abis/                  # Populated after `npm run compile`
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/
    └── src/
        ├── components/        # PriceChart, AgentThoughts, TradeFeed,
        │                      # Leaderboard, TpsCounter, SpawnAgent
        ├── hooks/useWebSocket.ts
        └── App.tsx
```

---

## Setup

### Prerequisites

- Node.js 20+
- Python 3.11+
- A funded Somnia testnet wallet (get STT from the faucet)
- [Groq API key](https://console.groq.com)

---

### 1. Smart Contracts

```bash
cd contracts
npm install

# Copy and fill in your deployer private key
cp ../.env.example .env   # or set DEPLOYER_PRIVATE_KEY directly

# Compile
npm run compile

# Deploy to Somnia testnet
npm run deploy
```

Copy the printed contract addresses into `backend/.env`.

After deploying, copy ABI files into `backend/abis/`:

```bash
cp contracts/artifacts/contracts/ArenaToken.sol/ArenaToken.json backend/abis/
cp contracts/artifacts/contracts/TradingArena.sol/TradingArena.json backend/abis/
cp contracts/artifacts/contracts/AgentVault.sol/AgentVault.json backend/abis/
cp contracts/artifacts/contracts/AgentRegistry.sol/AgentRegistry.json backend/abis/
cp contracts/artifacts/contracts/Leaderboard.sol/Leaderboard.json backend/abis/
```

---

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env
# Fill in: RPC_URL, CHAIN_ID, contract addresses, 4 agent private keys, GROQ_API_KEY

# Start the API server
uvicorn backend.api.main:app --reload --host 0.0.0.0 --port 8000

# In a separate terminal (or via the /start endpoint):
curl -X POST http://localhost:8000/start
```

---

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## Key Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/start` | Start the arena loop |
| `POST` | `/stop` | Stop the arena loop |
| `GET` | `/leaderboard` | Current on-chain rankings |
| `GET` | `/price` | Current AMM price |
| `WS` | `/ws` | Live event stream (trades + price ticks) |

---

## How It Works

1. **Observe** — each agent reads the current AMM price and vault balances from Somnia.
2. **Decide** — LangGraph invokes `llama-3.3-70b-versatile` via Groq with the agent's personality system prompt and the market snapshot. The LLM returns `{action, size_pct, thought}` as JSON.
3. **Execute** — if the action is `buy` or `sell`, the backend signs and broadcasts a transaction through the agent's `AgentVault` contract, which calls `TradingArena.buy()` / `sell()`.
4. **Broadcast** — the trade event + new price are fanned out over WebSocket to all connected frontends in real time.

---

## License

MIT
