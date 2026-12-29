"use client";

import { useRef, useState } from "react";

// Elementos de la gráfica. Los de dos puntos (flechas y zonas) usan x2/y2.
type Item = { t: string; x: number; y: number; x2?: number; y2?: number; n?: number; r?: number; s?: string };

const GROUPS: { title: string; tools: [string, string][] }[] = [
  { title: "Editar", tools: [["drag", "✋ Mover"], ["rotate", "🔄 Girar"], ["copy", "⧉ Duplicar"], ["erase", "🧽 Borrar"]] },
  { title: "Personas", tools: [["player", "🟡 Jugador"], ["rival", "🔵 Rival"], ["joker", "🟢 Comodín"], ["keeper", "🧤 Arquero"], ["coach", "🧢 Formador"]] },
  { title: "Material", tools: [["ball", "⚽ Balón"], ["cone", "🔺 Cono"], ["disc", "⏺ Platillo"], ["pole", "📍 Estaca"], ["hoop", "⭕ Aro"], ["ladder", "🪜 Escalera"], ["hurdle", "🚧 Valla"], ["goal", "🥅 Arco"], ["minigoal", "⊓ Mini arco"]] },
  { title: "Trazos", tools: [["move", "➡ Carrera"], ["pass", "⇢ Pase"], ["dribble", "〰 Conducción"], ["shot", "🎯 Tiro"], ["curve", "↷ Curva"], ["line", "／ Línea"]] },
  { title: "Zonas y notas", tools: [["rect", "▭ Zona"], ["circle", "◯ Círculo"], ["text", "🔤 Texto"]] },
];
const DRAWN = ["move", "pass", "dribble", "shot", "curve", "line", "rect", "circle"];
const PEOPLE: Record<string, [string, string]> = { player: ["#FFCE00", "#3d0f30"], rival: ["#5BBCE8", "#3d0f30"], joker: ["#C1F600", "#3d0f30"], keeper: ["#7D1F83", "#fff"], coach: ["#111", "#fff"] };
const FIELDS: [string, string][] = [["full", "Cancha completa"], ["half", "Media cancha"], ["area", "Área"], ["blank", "Sin líneas"]];

function parse(json: string | null | undefined): Item[] {
  try {
    const a = JSON.parse(json || "[]");
    return Array.isArray(a) ? a.filter((i) => i && typeof i.t === "string" && Number.isFinite(i.x) && Number.isFinite(i.y)) : [];
  } catch {
    return [];
  }
}

const shift = (it: Item, dx: number, dy: number): Item => ({ ...it, x: it.x + dx, y: it.y + dy, ...(it.x2 != null && it.y2 != null ? { x2: it.x2 + dx, y2: it.y2 + dy } : {}) });

// Línea ondulada para la conducción de balón
function wave(x: number, y: number, x2: number, y2: number) {
  const len = Math.hypot(x2 - x, y2 - y);
  const ux = (x2 - x) / len, uy = (y2 - y) / len;
  const steps = Math.max(2, Math.floor((len - 5) / 5));
  const step = (len - 5) / steps;
  let d = `M${x} ${y}`;
  for (let i = 0; i < steps; i++) {
    const m = (i + 0.5) * step, e = (i + 1) * step, side = i % 2 ? -3.5 : 3.5;
    d += ` Q${x + ux * m - uy * side} ${y + uy * m + ux * side} ${x + ux * e} ${y + uy * e}`;
  }
  return `${d} L${x2} ${y2}`;
}

export function DrillBoard({ name, initial }: { name: string; initial?: string | null }) {
  const [all0] = useState(() => parse(initial));
  const [items, setItems] = useState<Item[]>(() => all0.filter((i) => i.t !== "field"));
  const [field, setField] = useState(() => all0.find((i) => i.t === "field")?.s ?? "full");
  const [history, setHistory] = useState<Item[][]>([]);
  const [tool, setTool] = useState("drag");
  const [label, setLabel] = useState("");
  const [count, setCount] = useState(4);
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
  const nextN = (list: Item[], t: string) => Math.max(0, ...list.filter((i) => i.t === t).map((i) => i.n ?? 0)) + 1;

  // Coloca de una vez varios jugadores en fila
  function addMany(t: "player" | "rival") {
    let next = items;
    const x = t === "player" ? 45 : 155;
    for (let i = 0; i < count; i++) {
      const col = Math.floor(i / 8);
      next = [...next, { t, n: nextN(next, t), x: x + (t === "player" ? -col : col) * 15, y: 12 + (i % 8) * 15 }];
    }
    commit(next);
  }

  function down(e: React.PointerEvent) {
    const p = point(e);
    const target = (e.target as Element).closest("[data-i]");
    const idx = target ? Number(target.getAttribute("data-i")) : -1;
    if (tool === "erase") {
      if (idx >= 0) commit(items.filter((_, i) => i !== idx));
      return;
    }
    if (tool === "rotate") {
      if (idx >= 0) commit(items.map((it, i) => (i === idx ? { ...it, r: ((it.r ?? 0) + 45) % 360 } : it)));
      return;
    }
    if (tool === "copy") {
      if (idx >= 0) {
        const it = items[idx];
        commit([...items, { ...shift(it, 8, 8), n: PEOPLE[it.t] ? nextN(items, it.t) : it.n }]);
      }
      return;
    }
    if (tool === "drag") {
      if (idx < 0) return;
      svg.current!.setPointerCapture(e.pointerId);
      setHistory((h) => [...h.slice(-30), items]);
      dragging.current = { i: idx, ...p };
      return;
    }
    if (DRAWN.includes(tool)) {
      svg.current!.setPointerCapture(e.pointerId);
      setDraft({ t: tool, x: p.x, y: p.y, x2: p.x, y2: p.y });
      return;
    }
    if (tool === "text") {
      if (label.trim()) commit([...items, { t: tool, ...p, s: label.trim().slice(0, 30) }]);
      return;
    }
    commit([...items, { t: tool, ...p, n: PEOPLE[tool] ? nextN(items, tool) : undefined }]);
  }

  function move(e: React.PointerEvent) {
    const p = point(e);
    if (draft) setDraft({ ...draft, x2: p.x, y2: p.y });
    const d = dragging.current;
    if (d) {
      setItems((prev) => prev.map((it, i) => (i === d.i ? shift(it, p.x - d.x, p.y - d.y) : it)));
      dragging.current = { i: d.i, ...p };
    }
  }

  function up() {
    if (draft && Math.hypot(draft.x2! - draft.x, draft.y2! - draft.y) > 5) commit([...items, draft]);
    setDraft(null);
    dragging.current = null;
  }

  const shown = draft ? [...items, draft] : items;
  const saved = [...(field !== "full" ? [{ t: "field", x: 0, y: 0, s: field }] : []), ...items];

  return (
    <div>
      <input type="hidden" name={name} value={saved.length ? JSON.stringify(saved) : ""} />
      <div className="no-print" style={{ marginBottom: 6, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
          <select value={tool} onChange={(e) => setTool(e.target.value)} aria-label="Herramienta" style={{ ...btn, background: "#5B1542", color: "#fff", borderColor: "#5B1542", fontSize: "0.85rem", flex: "1 1 160px" }}>
            {GROUPS.map((g) => (
              <optgroup key={g.title} label={g.title} style={{ background: "#fff", color: "#3d0f30" }}>
                {g.tools.map(([k, text]) => <option key={k} value={k} style={{ background: "#fff", color: "#3d0f30" }}>{text}</option>)}
              </optgroup>
            ))}
          </select>
          <button type="button" style={btn} onClick={() => setTool("drag")}>✋ Mover</button>
          <button type="button" style={btn} onClick={() => setTool("erase")}>🧽 Borrar</button>
          <button type="button" style={btn} disabled={!history.length} onClick={() => { setItems(history[history.length - 1]); setHistory(history.slice(0, -1)); }}>↩ Deshacer</button>
        </div>
        {tool === "text" && (
          <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} placeholder="Escribe el texto y toca la cancha" style={{ ...btn, cursor: "text", fontWeight: 400 }} />
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
                    <select value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="Cantidad de jugadores" style={btn}>
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <button type="button" style={btn} onClick={() => addMany("player")}>+ Jugadores</button>
          <button type="button" style={btn} onClick={() => addMany("rival")}>+ Rivales</button>
          <select value={field} onChange={(e) => setField(e.target.value)} aria-label="Tipo de cancha" style={btn}>
            {FIELDS.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
          </select>
          <button type="button" style={btn} disabled={!items.length} onClick={() => commit([])}>🗑 Limpiar</button>
        </div>
      </div>
      <svg ref={svg} viewBox="0 0 200 130" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{ width: "100%", display: "block", touchAction: "none", userSelect: "none", background: "#3a9449", borderRadius: 8, cursor: tool === "drag" ? "grab" : "crosshair" }}>
        <defs>
          {[["w", "#fff"], ["r", "#ffe14d"]].map(([k, c]) => (
            <marker key={k} id={`ar${k}-${name}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill={c} /></marker>
          ))}
        </defs>
        <Lines field={field} />
        {shown.map((it, i) => (
          <g key={i} data-i={i} transform={it.r ? `rotate(${it.r} ${it.x2 != null ? (it.x + it.x2) / 2 : it.x} ${it.y2 != null ? (it.y + it.y2) / 2 : it.y})` : undefined}>
            <Shape it={it} board={name} />
          </g>
        ))}
      </svg>
    </div>
  );
}

function Lines({ field }: { field: string }) {
  if (field === "blank") return null;
  return (
    <g fill="none" stroke="#fff" strokeWidth="0.7" opacity="0.75">
      <rect x="4" y="4" width="192" height="122" />
      {field === "full" && (
        <>
          <line x1="100" y1="4" x2="100" y2="126" />
          <circle cx="100" cy="65" r="17" />
          <rect x="4" y="33" width="30" height="64" />
          <rect x="166" y="33" width="30" height="64" />
        </>
      )}
      {field === "half" && (
        <>
          <path d="M4 40 A25 25 0 0 1 4 90" />
          <rect x="140" y="25" width="56" height="80" />
          <rect x="174" y="45" width="22" height="40" />
          <path d="M140 50 A18 18 0 0 0 140 80" />
        </>
      )}
      {field === "area" && (
        <>
          <rect x="80" y="10" width="116" height="110" />
          <rect x="152" y="38" width="44" height="54" />
          <path d="M80 45 A28 28 0 0 0 80 85" />
          <circle cx="120" cy="65" r="1" fill="#fff" />
        </>
      )}
    </g>
  );
}

function Shape({ it, board }: { it: Item; board: string }) {
  const { x, y, x2 = x, y2 = y } = it;
  if (DRAWN.includes(it.t)) {
    if (it.t === "rect") return <rect x={Math.min(x, x2)} y={Math.min(y, y2)} width={Math.abs(x2 - x)} height={Math.abs(y2 - y)} fill="rgba(255,206,0,0.18)" stroke="#FFCE00" strokeWidth="1" strokeDasharray="3 2" />;
    if (it.t === "circle") return <circle cx={x} cy={y} r={Math.hypot(x2 - x, y2 - y)} fill="rgba(255,206,0,0.18)" stroke="#FFCE00" strokeWidth="1" strokeDasharray="3 2" />;
    const len = Math.hypot(x2 - x, y2 - y) || 1;
    const d =
      it.t === "dribble" && len > 10 ? wave(x, y, x2, y2)
      : it.t === "curve" ? `M${x} ${y} Q${(x + x2) / 2 + (y2 - y) * 0.3} ${(y + y2) / 2 - (x2 - x) * 0.3} ${x2} ${y2}`
      : `M${x} ${y} L${x2} ${y2}`;
    const shot = it.t === "shot";
    return (
      <>
        <path d={d} fill="none" stroke={shot ? "#ffe14d" : "#fff"} strokeWidth={shot ? 2.6 : 1.5} strokeDasharray={it.t === "pass" ? "4 3" : undefined} markerEnd={it.t === "line" ? undefined : `url(#ar${shot ? "r" : "w"}-${board})`} />
        <path d={d} fill="none" stroke="transparent" strokeWidth="8" />
      </>
    );
  }
  const person = PEOPLE[it.t];
  if (person) {
    return (
      <>
        <circle cx={x} cy={y} r="6" fill={person[0]} stroke={it.t === "coach" ? "#fff" : "#3d0f30"} strokeWidth="1" />
        <text x={x} y={y + 2.3} textAnchor="middle" fontSize="6.5" fontWeight="800" fill={person[1]}>{it.t === "coach" ? "F" : it.t === "keeper" ? "A" : it.n}</text>
      </>
    );
  }
  switch (it.t) {
    case "cone":
      return <path d={`M${x} ${y - 5}L${x + 4.5} ${y + 3.5}H${x - 4.5}z`} fill="#ff7a1a" stroke="#7a3300" strokeWidth="0.6" />;
    case "disc":
      return <><ellipse cx={x} cy={y} rx="4" ry="2.6" fill="#ffe14d" stroke="#7a5c00" strokeWidth="0.6" /><ellipse cx={x} cy={y} rx="1.4" ry="0.9" fill="#3a9449" /></>;
    case "pole":
      return <><line x1={x} y1={y - 8} x2={x} y2={y + 3} stroke="#e11d48" strokeWidth="2" /><circle cx={x} cy={y + 3} r="2.2" fill="#111" /></>;
    case "hoop":
      return <circle cx={x} cy={y} r="6" fill="transparent" stroke="#ff4d8d" strokeWidth="1.8" />;
    case "ladder":
      return (
        <g stroke="#ffe14d" strokeWidth="1.1" fill="transparent">
          <rect x={x - 18} y={y - 5} width="36" height="10" />
          {[-12, -6, 0, 6, 12].map((d) => <line key={d} x1={x + d} y1={y - 5} x2={x + d} y2={y + 5} />)}
        </g>
      );
    case "hurdle":
      return <path d={`M${x - 7} ${y + 4}V${y - 3}H${x + 7}V${y + 4}`} fill="transparent" stroke="#ff7a1a" strokeWidth="1.8" />;
    case "ball":
      return <><circle cx={x} cy={y} r="3.2" fill="#fff" stroke="#111" strokeWidth="0.9" /><circle cx={x} cy={y} r="1.1" fill="#111" /></>;
    case "goal":
      return <rect x={x - 3} y={y - 12} width="6" height="24" fill="rgba(255,255,255,0.35)" stroke="#111" strokeWidth="1.2" />;
    case "minigoal":
      return <rect x={x - 2.5} y={y - 6} width="5" height="12" fill="rgba(255,255,255,0.35)" stroke="#111" strokeWidth="1" />;
    case "text":
      return <text x={x} y={y} textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff" stroke="#1e293b" strokeWidth="1.6" paintOrder="stroke">{it.s}</text>;
    default:
      return null;
  }
}

const btn: React.CSSProperties = { background: "#fff", color: "#3d0f30", border: "1px solid #cbd5e1", borderRadius: 8, padding: "0.3rem 0.5rem", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer" };
