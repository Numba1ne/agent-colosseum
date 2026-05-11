import { useEffect, useRef, useState } from "react";
import type { PriceEvent } from "../types";

interface Props { priceEvents: PriceEvent[] }

export function TpsCounter({ priceEvents }: Props) {
  const [tps, setTps] = useState(0);
  const prevLen = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const delta = priceEvents.length - prevLen.current;
      setTps(Math.max(0, delta));
      prevLen.current = priceEvents.length;
    }, 1000);
    return () => clearInterval(interval);
  }, [priceEvents]);

  return (
    <div style={{
      background: "#161b22", borderRadius: 8, padding: "8px 16px",
      display: "inline-flex", alignItems: "center", gap: 8,
    }}>
      <span style={{ color: "#58a6ff", fontSize: 22, fontWeight: 700 }}>{tps}</span>
      <span style={{ color: "#8b949e", fontSize: 12 }}>TPS (Somnia)</span>
    </div>
  );
}
