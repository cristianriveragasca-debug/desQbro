"use client";

import { useRef, useState } from "react";

type Item =
  | { t: "player" | "rival" | "cone" | "ball" | "goal"; x: number; y: number; n?: number }
  | { t: "move" | "pass"; x: number; y: number; x2: number; y2: number };

const TOOLS = [
  ["drag", "✋ Mover"],
  ["player", "🟡 Jugador"],
  ["rival", "🔵 Rival"],
  ["cone", "🔺 Cono"],
  ["ball", "⚽ Balón"],
  ["goal", "🥅 Arco"],
  ["move", "➡ Carrera"],
  ["pass", "⇢ Pase"],
  ["erase", "🧽 Borrar"],
] as const;
type Tool = (typeof TOOLS)[number][0];

function parse(json: string | null | undefined): Item[] {
  try {
    const a = JSON.parse(json || "[]");
    return Array.isArray(a) ? a.filter((i) => i && typeof i.t === "string" && Number.isFinite(i.x) && Number.isFinite(i.y)) : [];
  } catch {
    return [];
  }
}

export function DrillBoard({ name, initial }: { name: string; initial?: string | null }) {
  const [items, setItems] = useState<Item[]>(() => parse(initial));
  const [history, setHistory] = useState<Item[][]>([]);
  const [tool, setTool] = useState<Tool>("drag");
  const [draft, setDraft] = useState<Item | null>(null);
  const dragging = useRef<{ i: number; x: number; y: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const point = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const c = (v: number, max: number) => Math.round(Math.max(2, Math.min(max - 2, v)) * 10) / 10;
    return { x: c(((e.clientX - r.left) / r.width) * 200, 200), y: c(((e.clientY - r.top) / r.height) * 130, 130) };
  };
  const commit = (next: Item[]) => {
    setHistory((h) => [...h.slice(-30), items]);
    setItems(next);
  };

  function down(e: React.PointerEvent) {
    const p = point(e);
    const target = (e.target as Element).closest("[data-i]");
    const idx = target ? Number(target.getAttribute("data-i")) : -1;
    if (tool === "erase") {
      if (idx >= 0) commit(items.filter((_, i) => i !== idx));
      return;
    }
    if (tool === "drag") {
      if (idx < 0) return;
      svg.current!.setPointerCapture(e.pointerId);
      setHistory((h) => [...h.slice(-30), items]);
      dragging.current = { i: idx, ...p };
      return;
    }
    if (tool === "move" || tool === "pass") {
      svg.current!.setPointerCapture(e.pointerId);
      setDraft({ t: tool, x: p.x, y: p.y, x2: p.x, y2: p.y });
      return;
    }
    const n = tool === "player" || tool === "rival" ? items.filter((i) => i.t === tool).length + 1 : undefined;
    commit([...items, { t: tool, ...p, n }]);
  }

  function move(e: React.PointerEvent) {
    const p = point(e);
    if (draft && "x2" in draft) setDraft({ ...draft, x2: p.x, y2: p.y });
    const d = dragging.current;
    if (d) {
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      setItems((prev) => prev.map((it, i) => (i !== d.i ? it : "x2" in it ? { ...it, x: it.x + dx, y: it.y + dy, x2: it.x2 + dx, y2: it.y2 + dy } : { ...it, x: it.x + dx, y: it.y + dy })));
      dragging.current = { i: d.i, ...p };
    }
  }

  function up() {
    if (draft && "x2" in draft && Math.hypot(draft.x2 - draft.x, draft.y2 - draft.y) > 5) commit([...items, draft]);
    setDraft(null);
    dragging.current = null;
  }

  const all = draft ? [...items, draft] : items;

  return (
    <div>
      <input type="hidden" name={name} value={items.length ? JSON.stringify(items) : ""} />
      <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
        {TOOLS.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTool(k)} style={{ ...btn, ...(tool === k ? { background: "#5B1542", color: "#fff", borderColor: "#5B1542" } : {}) }}>{label}</button>
        ))}
        <button type="button" style={btn} disabled={!history.length} onClick={() => { setItems(history[history.length - 1]); setHistory(history.slice(0, -1)); }}>↩ Deshacer</button>
        <button type="button" style={btn} disabled={!items.length} onClick={() => commit([])}>🗑 Limpiar</button>
      </div>
      <svg ref={svg} viewBox="0 0 200 130" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{ width: "100%", display: "block", touchAction: "none", userSelect: "none", background: "#3a9449", borderRadius: 8, cursor: tool === "drag" ? "grab" : "crosshair" }}>
        <defs>
          <marker id={`ar-${name}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff" /></marker>
        </defs>
        <g fill="none" stroke="#fff" strokeWidth="0.7" opacity="0.75">
          <rect x="4" y="4" width="192" height="122" />
          <line x1="100" y1="4" x2="100" y2="126" />
          <circle cx="100" cy="65" r="17" />
          <rect x="4" y="33" width="30" height="64" />
          <rect x="166" y="33" width="30" height="64" />
        </g>
        {all.map((it, i) => (
          <g key={i} data-i={i}>
            {"x2" in it ? (
              <>
                <line x1={it.x} y1={it.y} x2={it.x2} y2={it.y2} stroke="#fff" strokeWidth="1.6" strokeDasharray={it.t === "pass" ? "4 3" : undefined} markerEnd={`url(#ar-${name})`} />
                <line x1={it.x} y1={it.y} x2={it.x2} y2={it.y2} stroke="transparent" strokeWidth="8" />
              </>
            ) : it.t === "cone" ? (
              <path d={`M${it.x} ${it.y - 5}L${it.x + 4.5} ${it.y + 3.5}H${it.x - 4.5}z`} fill="#ff7a1a" stroke="#7a3300" strokeWidth="0.6" />
            ) : it.t === "ball" ? (
              <>
                <circle cx={it.x} cy={it.y} r="3.2" fill="#fff" stroke="#111" strokeWidth="0.9" />
                <circle cx={it.x} cy={it.y} r="1.1" fill="#111" />
              </>
            ) : it.t === "goal" ? (
              <rect x={it.x - 3} y={it.y - 10} width="6" height="20" fill="rgba(255,255,255,0.35)" stroke="#111" strokeWidth="1.2" />
            ) : (
              <>
                <circle cx={it.x} cy={it.y} r="6" fill={it.t === "player" ? "#FFCE00" : "#5BBCE8"} stroke="#3d0f30" strokeWidth="1" />
                <text x={it.x} y={it.y + 2.3} textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#3d0f30">{it.n}</text>
              </>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

const btn: React.CSSProperties = { background: "#fff", color: "#3d0f30", border: "1px solid #cbd5e1", borderRadius: 8, padding: "0.3rem 0.55rem", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer" };
