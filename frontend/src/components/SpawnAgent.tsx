import { useState } from "react";

const PERSONALITIES = ["bull", "bear", "chaos", "sage"] as const;

export function SpawnAgent() {
  const [name, setName]           = useState("");
  const [personality, setPersonality] = useState<string>("bull");
  const [status, setStatus]       = useState("");

  async function handleSpawn() {
    if (!name.trim()) { setStatus("Enter a name."); return; }
    setStatus("Spawning…");
    try {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, personality }),
      });
      if (!res.ok) throw new Error(await res.text());
      setStatus(`${name} spawned!`);
      setName("");
    } catch (e: unknown) {
      setStatus(`Error: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return (
    <div style={{ background: "#0d1117", borderRadius: 8, padding: 16 }}>
      <h3 style={{ color: "#e6edf3", margin: "0 0 12px" }}>Spawn Your Agent</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Agent name"
          style={{ background: "#161b22", border: "1px solid #30363d", borderRadius: 4, color: "#e6edf3", padding: "6px 10px" }}
        />
        <select
          value={personality}
          onChange={(e) => setPersonality(e.target.value)}
          style={{ background: "#161b22", border: "1px solid #30363d", borderRadius: 4, color: "#e6edf3", padding: "6px 10px" }}
        >
          {PERSONALITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <button
          onClick={handleSpawn}
          style={{ background: "#238636", color: "#fff", border: "none", borderRadius: 4, padding: "8px 16px", cursor: "pointer" }}
        >
          Spawn
        </button>
        {status && <p style={{ color: "#8b949e", fontSize: 12, margin: 0 }}>{status}</p>}
      </div>
    </div>
  );
}
