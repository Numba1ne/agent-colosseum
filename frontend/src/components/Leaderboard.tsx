import type { TradeEvent } from "../types";

const NAMES: Record<number, string> = {
  0: "Momentum Maven", 1: "Contrarian Carl", 2: "Arbitrage Alice", 3: "Coalition King",
};

interface AgentStat { agentId: number; pnl: number; tradeCount: number }

interface Props { trades: TradeEvent[] }

function computeStats(trades: TradeEvent[]): AgentStat[] {
  const map = new Map<number, AgentStat>();
  for (const t of trades) {
    map.set(t.agentId, { agentId: t.agentId, pnl: t.pnl, tradeCount: t.tradeCount });
  }
  return [...map.values()].sort((a, b) => b.pnl - a.pnl);
}

export function Leaderboard({ trades }: Props) {
  const stats = computeStats(trades);

  return (
    <div style={{ background: "#0d1117", borderRadius: 8, padding: 16 }}>
      <h3 style={{ color: "#e6edf3", margin: "0 0 12px" }}>Leaderboard</h3>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, color: "#e6edf3" }}>
        <thead>
          <tr style={{ color: "#8b949e", textAlign: "left" }}>
            <th>#</th><th>Agent</th><th>PnL (STT)</th><th>Trades</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((s, i) => (
            <tr key={s.agentId} style={{ borderTop: "1px solid #21262d" }}>
              <td>{i + 1}</td>
              <td>{NAMES[s.agentId] ?? `Agent ${s.agentId}`}</td>
              <td style={{ color: s.pnl >= 0 ? "#3fb950" : "#f85149" }}>
                {s.pnl >= 0 ? "+" : ""}{s.pnl.toFixed(4)}
              </td>
              <td>{s.tradeCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
