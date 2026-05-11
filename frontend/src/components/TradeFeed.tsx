import type { TradeEvent } from "../types";

interface Props { trades: TradeEvent[] }

export function TradeFeed({ trades }: Props) {
  return (
    <div style={{ background: "#0d1117", borderRadius: 8, padding: 16 }}>
      <h3 style={{ color: "#e6edf3", margin: "0 0 12px" }}>Trade Feed</h3>
      <div style={{ maxHeight: 300, overflowY: "auto", fontFamily: "monospace", fontSize: 12 }}>
        {trades.slice(0, 50).map((t, i) => (
          <div key={i} style={{
            color: t.action === "buy" ? "#3fb950" : t.action === "sell" ? "#f85149" : "#8b949e",
            padding: "2px 0",
            borderBottom: "1px solid #21262d",
          }}>
            {t.action.toUpperCase().padEnd(4)} {t.name.padEnd(10)}
            {t.txHash ? ` tx:${t.txHash.slice(0, 10)}…` : " (hold)"}
          </div>
        ))}
      </div>
    </div>
  );
}
