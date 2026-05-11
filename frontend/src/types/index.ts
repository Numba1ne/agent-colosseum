export type Personality = "bull" | "bear" | "chaos" | "sage";
export type TradeAction  = "buy" | "sell" | "hold";

export interface TradeEvent {
  type:        "trade";
  agentId:     number;
  name:        string;
  personality: Personality;
  action:      TradeAction;
  thought:     string;
  txHash:      string | null;
  price:       number;
  pnl:         number;
  tradeCount:  number;
}

export interface PriceEvent {
  type:  "price";
  price: number;
  ts:    number;
}

export type ArenaEvent = TradeEvent | PriceEvent;

export interface PricePoint {
  ts:    number;
  price: number;
}

export interface AgentScore {
  agentId:    number;
  pnl:        number;
  tradeCount: number;
  updatedAt:  number;
}
