import type { TradeEvent } from "../types";

const PERSONALITY_COLORS: Record<string, string> = {
  bull:  "#3fb950",
  bear:  "#f85149",
  chaos: "#d29922",
  sage:  "#58a6ff",
};

const ACTION_ICONS: Record<string, string> = { buy: "▲", sell: "▼", hold: "—" };

interface Props { trades: TradeEvent[] }

export function AgentThoughts({ trades }: Props) {
  return (
    <div style={{ background: "#0d1117", borderRadius: 8, padding: 16 }}>
      <h3 style={{ color: "#e6edf3", margin: "0 0 12px" }}>Agent Thoughts</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 260, overflowY: "auto" }}>
        {trades.slice(0, 20).map((t, i) => (
          <div key={i} style={{
            background: "#161b22",
            borderLeft: `3px solid ${PERSONALITY_COLORS[t.personality]}`,
            borderRadius: 4,
            padding: "6px 10px",
          }}>
            <span style={{ color: PERSONALITY_COLORS[t.personality], fontWeight: 700, fontSize: 12 }}>
              {ACTION_ICONS[t.action]} {t.name}
            </span>
            <p style={{ color: "#8b949e", margin: "2px 0 0", fontSize: 12 }}>{t.thought}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
