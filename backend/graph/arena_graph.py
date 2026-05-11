"""
LangGraph agent loop — one graph instance per agent.
Each tick: observe market state → LLM decides action → execute on-chain → update state.
"""
import json
import logging
from typing import Any

from groq import Groq
from langgraph.graph import StateGraph, END

from backend.agents.base_agent import AgentState, TradeAction
from backend.agents.personalities import SYSTEM_PROMPTS
from backend.onchain.client import ArenaClient

logger = logging.getLogger(__name__)

groq_client = Groq()  # reads GROQ_API_KEY from env


# ── Node functions ────────────────────────────────────────────────────────────

def observe(state: dict, arena_client: ArenaClient) -> dict:
    """Fetch current price and vault balances from chain."""
    price          = arena_client.get_price()
    token_balance  = arena_client.get_token_balance(state["vault_address"])
    native_balance = arena_client.get_native_balance(state["vault_address"])
    return {
        **state,
        "market_price":   price,
        "token_balance":  token_balance,
        "native_balance": native_balance,
    }


def decide(state: dict) -> dict:
    """Ask the LLM for a trading decision."""
    personality   = state["personality"]
    system_prompt = SYSTEM_PROMPTS[personality]

    user_msg = (
        f"Current price: {state['market_price']:.8f} STT per ARENA\n"
        f"Your token balance: {state['token_balance']:.4f} ARENA\n"
        f"Your native balance: {state['native_balance']:.6f} STT\n"
        f"Your PnL: {state.get('pnl', 0):.6f} STT\n"
        f"Total trades: {state.get('trade_count', 0)}\n"
        "What do you do?"
    )

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system",  "content": system_prompt},
            {"role": "user",    "content": user_msg},
        ],
        temperature=0.9,
        max_tokens=150,
        response_format={"type": "json_object"},
    )

    raw = response.choices[0].message.content
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        parsed = {"action": "hold", "size_pct": 0, "thought": raw[:200]}

    return {
        **state,
        "last_action":    parsed.get("action", "hold"),
        "last_size_pct":  int(parsed.get("size_pct", 0)),
        "last_thought":   parsed.get("thought", ""),
    }


def execute(state: dict, arena_client: ArenaClient) -> dict:
    """Execute the decided trade on-chain."""
    action   = state["last_action"]
    size_pct = state["last_size_pct"]
    tx_hash  = None

    try:
        if action == "buy" and size_pct > 0:
            amount_native = state["native_balance"] * (size_pct / 100)
            if amount_native > 0.0001:  # min trade ~0.1 mSTT
                tx_hash = arena_client.execute_buy(
                    state["vault_address"], state["private_key"], amount_native
                )
        elif action == "sell" and size_pct > 0:
            amount_token = state["token_balance"] * (size_pct / 100)
            if amount_token > 0.01:
                tx_hash = arena_client.execute_sell(
                    state["vault_address"], state["private_key"], amount_token
                )
    except Exception as e:
        logger.warning("Trade failed for agent %s: %s", state["name"], e)
        action = "hold"

    return {
        **state,
        "last_action": action,
        "last_tx":     tx_hash,
        "trade_count": state.get("trade_count", 0) + (1 if tx_hash else 0),
    }


# ── Graph builder ─────────────────────────────────────────────────────────────

def build_agent_graph(arena_client: ArenaClient):
    graph = StateGraph(dict)

    graph.add_node("observe", lambda s: observe(s, arena_client))
    graph.add_node("decide",  decide)
    graph.add_node("execute", lambda s: execute(s, arena_client))

    graph.set_entry_point("observe")
    graph.add_edge("observe", "decide")
    graph.add_edge("decide",  "execute")
    graph.add_edge("execute", END)

    return graph.compile()
