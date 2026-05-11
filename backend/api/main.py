"""
FastAPI server — REST endpoints + WebSocket feed for the frontend.
The /start endpoint kicks off the arena loop as a background task.
"""
import asyncio
import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from backend.api.broadcaster import broadcaster
from backend.onchain.client  import ArenaClient
from backend.graph.arena_graph import build_agent_graph

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

# ── Agent config ──────────────────────────────────────────────────────────────

AGENTS = [
    {"agent_id": 0, "name": "Momentum Maven",  "personality": "momentum",   "vault_address": os.environ.get("MOMENTUM_VAULT_ADDRESS",  ""), "private_key": os.environ.get("MOMENTUM_PRIVATE_KEY",  "")},
    {"agent_id": 1, "name": "Contrarian Carl",  "personality": "contrarian", "vault_address": os.environ.get("CONTRARIAN_VAULT_ADDRESS", ""), "private_key": os.environ.get("CONTRARIAN_PRIVATE_KEY", "")},
    {"agent_id": 2, "name": "Arbitrage Alice",  "personality": "arb",        "vault_address": os.environ.get("ARB_VAULT_ADDRESS",         ""), "private_key": os.environ.get("ARB_PRIVATE_KEY",         "")},
    {"agent_id": 3, "name": "Coalition King",   "personality": "coalition",  "vault_address": os.environ.get("COALITION_VAULT_ADDRESS",  ""), "private_key": os.environ.get("COALITION_PRIVATE_KEY",  "")},
]

TICK_INTERVAL = 15  # seconds between each agent's turn

arena_task: asyncio.Task | None = None


# ── Arena loop ────────────────────────────────────────────────────────────────

async def arena_loop(client: ArenaClient):
    graphs = {a["agent_id"]: build_agent_graph(client) for a in AGENTS}

    while True:
        for agent_cfg in AGENTS:
            try:
                state  = dict(agent_cfg)
                result = await asyncio.to_thread(graphs[agent_cfg["agent_id"]].invoke, state)

                await broadcaster.broadcast({
                    "type":      "trade",
                    "agentId":   agent_cfg["agent_id"],
                    "name":      agent_cfg["name"],
                    "personality": agent_cfg["personality"],
                    "action":    result.get("last_action", "hold"),
                    "thought":   result.get("last_thought", ""),
                    "txHash":    result.get("last_tx"),
                    "price":     result.get("market_price", 0),
                    "pnl":       result.get("pnl", 0),
                    "tradeCount": result.get("trade_count", 0),
                })

                # Push price tick regardless of action
                await broadcaster.broadcast({
                    "type":  "price",
                    "price": result.get("market_price", 0),
                    "ts":    asyncio.get_event_loop().time(),
                })

            except Exception as e:
                logger.error("Agent %s error: %s", agent_cfg["name"], e)

            await asyncio.sleep(TICK_INTERVAL)


# ── App ───────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield  # arena loop started manually via /start to allow env check first


app = FastAPI(title="Agent Colosseum", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/start")
async def start_arena():
    global arena_task
    if arena_task and not arena_task.done():
        return {"status": "already running"}
    client     = ArenaClient()
    arena_task = asyncio.create_task(arena_loop(client))
    return {"status": "started"}


@app.post("/stop")
async def stop_arena():
    global arena_task
    if arena_task:
        arena_task.cancel()
    return {"status": "stopped"}


@app.get("/leaderboard")
async def leaderboard():
    client = ArenaClient()
    return client.get_leaderboard()


@app.get("/price")
async def price():
    client = ArenaClient()
    return {"price": client.get_price()}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await broadcaster.connect(ws)
    try:
        while True:
            await ws.receive_text()  # keep connection alive; ignore client messages
    except WebSocketDisconnect:
        await broadcaster.disconnect(ws)
