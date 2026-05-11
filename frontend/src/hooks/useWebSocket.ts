import { useEffect, useRef, useState } from "react";
import type { ArenaEvent } from "../types";

export function useWebSocket(url: string) {
  const [events, setEvents]     = useState<ArenaEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen  = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data) as ArenaEvent;
        setEvents((prev) => [event, ...prev].slice(0, 500));
      } catch { /* ignore malformed */ }
    };

    return () => ws.close();
  }, [url]);

  return { events, connected };
}
