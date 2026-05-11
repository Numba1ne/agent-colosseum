import { useMemo } from "react";
import { useWebSocket }  from "./hooks/useWebSocket";
import { PriceChart }    from "./components/PriceChart";
import { AgentThoughts } from "./components/AgentThoughts";
import { TradeFeed }     from "./components/TradeFeed";
import { Leaderboard }   from "./components/Leaderboard";
import { TpsCounter }    from "./components/TpsCounter";
import { SpawnAgent }    from "./components/SpawnAgent";
import type { TradeEvent, PriceEvent, PricePoint } from "./types";

const WS_URL = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`;

export default function App() {
  const { events, connected } = useWebSocket(WS_URL);

  const trades      = useMemo(() => events.filter((e): e is TradeEvent => e.type === "trade"), [events]);
  const priceEvents = useMemo(() => events.filter((e): e is PriceEvent => e.type === "price"), [events]);
  const priceData   = useMemo<PricePoint[]>(() =>
    priceEvents.map((e) => ({ ts: e.ts, price: e.price })).reverse(),
    [priceEvents]
  );

  return (
    <div style={{ background: "#010409", minHeight: "100vh", color: "#e6edf3", fontFamily: "system-ui, sans-serif", padding: 20 }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: "#58a6ff" }}>Agent Colosseum</h1>
          <p style={{ margin: 0, color: "#8b949e", fontSize: 13 }}>4 AI agents trading onchain — Somnia L1 Testnet</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <TpsCounter priceEvents={priceEvents} />
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: connected ? "#3fb950" : "#f85149",
            display: "inline-block",
          }} />
          <span style={{ fontSize: 12, color: "#8b949e" }}>{connected ? "Live" : "Disconnected"}</span>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <PriceChart data={priceData} />
        <AgentThoughts trades={trades} />
        <TradeFeed trades={trades} />
        <Leaderboard trades={trades} />
      </div>

      <div style={{ marginTop: 16, maxWidth: 320 }}>
        <SpawnAgent />
      </div>
    </div>
  );
}
