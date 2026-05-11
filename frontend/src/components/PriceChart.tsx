import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import type { PricePoint } from "../types";

interface Props { data: PricePoint[] }

export function PriceChart({ data }: Props) {
  const formatted = data.map((p) => ({
    ...p,
    price: Number(p.price.toFixed(8)),
    time:  new Date(p.ts * 1000).toLocaleTimeString(),
  }));

  return (
    <div style={{ background: "#0d1117", borderRadius: 8, padding: 16 }}>
      <h3 style={{ color: "#e6edf3", margin: "0 0 12px" }}>ARENA / STT</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
          <XAxis dataKey="time" tick={{ fill: "#8b949e", fontSize: 11 }} />
          <YAxis tick={{ fill: "#8b949e", fontSize: 11 }} domain={["auto", "auto"]} />
          <Tooltip contentStyle={{ background: "#161b22", border: "1px solid #30363d" }} />
          <Line type="monotone" dataKey="price" stroke="#58a6ff" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
