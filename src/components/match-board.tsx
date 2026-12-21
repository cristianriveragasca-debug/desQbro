"use client";

import { useRef, useState } from "react";

type Role = "" | "TITULAR" | "SUPLENTE";
type Player = { id: string; name: string; role: Role; shirt: string; x: number | null; y: number | null };

// Posiciones por defecto según el formato (el arco propio está abajo; el arquero va primero)
const FORMATIONS: Record<number, [number, number][]> = {
  5: [[50, 88], [28, 62], [72, 62], [30, 26], [70, 26]],
  7: [[50, 88], [30, 70], [70, 70], [20, 46], [50, 46], [80, 46], [50, 18]],
  9: [[50, 88], [20, 72], [50, 72], [80, 72], [20, 48], [50, 48], [80, 48], [32, 22], [68, 22]],
  11: [[50, 88], [18, 70], [39, 72], [61, 72], [82, 70], [30, 50], [50, 46], [70, 50], [25, 24], [50, 18], [75, 24]],
};

function assignSlots(players: Player[], format: number): Player[] {
  const SLOTS = FORMATIONS[format] ?? FORMATIONS[7];
  const used = players.filter((p) => p.role === "TITULAR" && p.x != null).map((p) => `${p.x},${p.y}`);
  const free = SLOTS.filter((s) => !used.includes(`${s[0]},${s[1]}`));
  return players.map((p) => {
    if (p.role === "TITULAR" && p.x == null) {
      const s = free.shift();
      return s ? { ...p, x: s[0], y: s[1] } : { ...p, x: 50, y: 50 };
    }
    return p;
  });
}

export function MatchBoard({ initial, format }: { initial: Player[]; format: number }) {
  const [players, setPlayers] = useState<Player[]>(() => assignSlots(initial, format));
  const [drag, setDrag] = useState<string | null>(null);
  const pitch = useRef<HTMLDivElement>(null);

  const update = (id: string, patch: Partial<Player>) =>
    setPlayers((prev) => assignSlots(prev.map((p) => (p.id === id ? { ...p, ...patch, ...(patch.role && patch.role !== "TITULAR" ? { x: null, y: null } : {}) } : p)), format));

  function move(e: React.PointerEvent) {
    if (!drag || !pitch.current) return;
    const r = pitch.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100));
    setPlayers((prev) => prev.map((p) => (p.id === drag ? { ...p, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 } : p)));
  }

  const titulares = players.filter((p) => p.role === "TITULAR");
  const suplentes = players.filter((p) => p.role === "SUPLENTE");

  return (
    <div>
      {players.map((p) => (
        <span key={p.id}>
          <input type="hidden" name={`role_${p.id}`} value={p.role} />
          <input type="hidden" name={`shirt_${p.id}`} value={p.shirt} />
          <input type="hidden" name={`posx_${p.id}`} value={p.x ?? ""} />
          <input type="hidden" name={`posy_${p.id}`} value={p.y ?? ""} />
        </span>
      ))}

      <div className="match-layout">
        <div>
          <div
            ref={pitch}
            onPointerMove={move}
            onPointerUp={() => setDrag(null)}
            onPointerLeave={() => setDrag(null)}
            style={{ position: "relative", width: "100%", aspectRatio: "2 / 3", touchAction: "none", userSelect: "none", borderRadius: 10, overflow: "hidden", border: "3px solid #3d0f30" }}
          >
            <Pitch />
            {titulares.map((p) => (
              <div
                key={p.id}
                onPointerDown={(e) => {
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  setDrag(p.id);
                }}
                style={{ position: "absolute", left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%, -50%)", cursor: "grab", textAlign: "center", width: 74, zIndex: drag === p.id ? 5 : 2 }}
              >
                <div style={{ width: 34, height: 34, borderRadius: "50%", margin: "0 auto", background: "#FFCE00", color: "#3d0f30", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #3d0f30", boxShadow: "0 2px 4px rgba(0,0,0,.35)" }}>
                  {p.shirt || "?"}
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "#fff", textShadow: "0 1px 2px #000", lineHeight: 1.1, marginTop: 2 }}>{p.name.split(" ")[0]}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: 6 }}>Arrastra a cada titular a su posición. Tu arco está abajo.</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "0.95rem", color: "#3d0f30" }}>Convocatoria</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {players.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 6, borderBottom: "1px solid #f1f5f9", paddingBottom: 6 }}>
                <span style={{ flex: 1, fontSize: "0.88rem", color: "#1e293b" }}>{p.name}</span>
                <input value={p.shirt} onChange={(e) => update(p.id, { shirt: e.target.value.replace(/\D/g, "").slice(0, 2) })} placeholder="No." title="Número de camiseta" inputMode="numeric" style={{ ...inp, width: 52 }} />
                <select value={p.role} onChange={(e) => update(p.id, { role: e.target.value as Role })} style={{ ...inp, width: 118 }}>
                  <option value="">No convocado</option>
                  <option value="TITULAR" disabled={p.role !== "TITULAR" && titulares.length >= format}>Titular{p.role !== "TITULAR" && titulares.length >= format ? " (completo)" : ""}</option>
                  <option value="SUPLENTE">Suplente</option>
                </select>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, background: "#faf7fb", borderRadius: 10, padding: "0.6rem 0.8rem", fontSize: "0.85rem" }}>
            <strong>Suplentes ({suplentes.length}):</strong>{" "}
            {suplentes.length ? suplentes.map((s) => `${s.shirt || "?"} ${s.name.split(" ")[0]}`).join(" · ") : "—"}
            <br />
            <strong>Titulares:</strong> {titulares.length} / {format} (fútbol {format})
          </div>
        </div>
      </div>
    </div>
  );
}

function Pitch() {
  return (
    <svg viewBox="0 0 100 150" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} aria-hidden>
      <defs>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f9d4f" />
          <stop offset="1" stopColor="#2f8541" />
        </linearGradient>
      </defs>
      <rect width="100" height="150" fill="url(#grass)" />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} x="0" y={i * 25} width="100" height="12.5" fill="#fff" opacity="0.06" />
      ))}
      <g fill="none" stroke="#fff" strokeWidth="0.8" opacity="0.95">
        <rect x="3" y="3" width="94" height="144" />
        <line x1="3" y1="75" x2="97" y2="75" />
        <circle cx="50" cy="75" r="11" />
        <rect x="22" y="3" width="56" height="22" />
        <rect x="36" y="3" width="28" height="9" />
        <path d="M 40 25 A 11 11 0 0 0 60 25" />
        <rect x="22" y="125" width="56" height="22" />
        <rect x="36" y="138" width="28" height="9" />
        <path d="M 40 125 A 11 11 0 0 1 60 125" />
      </g>
      <rect x="42" y="0.5" width="16" height="2.5" fill="#111" />
      <rect x="42" y="147" width="16" height="2.5" fill="#111" />
    </svg>
  );
}

const inp: React.CSSProperties = { padding: "0.4rem 0.5rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.85rem", fontFamily: "inherit", boxSizing: "border-box" };
