from dataclasses import dataclass, field
from typing import Literal

AgentPersonality = Literal["momentum", "contrarian", "arb", "coalition"]
TradeAction      = Literal["buy", "sell", "hold"]


@dataclass
class AgentState:
    agent_id:    int
    name:        str
    personality: AgentPersonality
    vault_address: str
    private_key:   str

    # Runtime state updated each tick
    token_balance:   float = 0.0
    native_balance:  float = 0.0
    last_price:      float = 0.0   # previous tick price for trend detection
    pnl:             float = 0.0
    trade_count:     int   = 0
    last_thought:    str   = ""
    last_action:     TradeAction = "hold"
    last_trade_size: float = 0.0

    trade_history: list = field(default_factory=list)
