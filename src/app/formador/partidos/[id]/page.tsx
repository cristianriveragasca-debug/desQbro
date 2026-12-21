import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canAccessGroup, getCoachContext } from "@/lib/coach";
import { EVENT_LABEL, MATCH_FORMATS } from "@/lib/session-plan";
import { MatchBoard } from "@/components/match-board";
import { PrintButton } from "@/components/print-button";
import { addMatchEvent, deleteMatch, deleteMatchEvent, saveMatch } from "../../match-actions";

type Ev = { id: string; minute: number | null; clientId: string | null; outClientId: string | null };

export default async function MatchPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const ctx = await getCoachContext();
  const match = await prisma.match.findUnique({
    where: { id },
    include: {
      classGroup: { include: { enrollments: { include: { client: { select: { id: true, fullName: true } } } } } },
      lineups: true,
      events: { orderBy: [{ minute: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!match) notFound();
  if (!(await canAccessGroup(ctx, match.classGroupId))) redirect("/formador/partidos");

  const kids = match.classGroup.enrollments.map((e) => e.client).sort((a, b) => a.fullName.localeCompare(b.fullName));
  const lineupOf = (cid: string | null) => match.lineups.find((l) => l.clientId === cid);
  const shirtOf = (cid: string | null) => (cid ? lineupOf(cid)?.shirtNumber ?? null : null);
  const surname = (cid: string | null) => {
    const n = kids.find((k) => k.id === cid)?.fullName ?? "";
    const parts = n.split(/\s+/);
    return parts.length > 2 ? parts.slice(-2).join(" ") : parts.slice(-1)[0] ?? "";
  };
  const ofType = (t: string): Ev[] => match.events.filter((e) => e.type === t);
  const gf = ofType("GOL_FAVOR").length;
  const gc = ofType("GOL_CONTRA").length;
  const dateIso = match.date.toISOString().slice(0, 10);
  const pad = <T,>(arr: T[], n: number) => [...arr, ...Array(Math.max(n - arr.length, 0)).fill(null)] as (T | null)[];

  const initial = kids.map((k) => {
    const l = lineupOf(k.id);
    return { id: k.id, name: k.fullName, role: (l?.role ?? "") as "" | "TITULAR" | "SUPLENTE", shirt: l?.shirtNumber != null ? String(l.shirtNumber) : "", x: l?.posX ?? null, y: l?.posY ?? null };
  });

  const DelBtn = ({ eid }: { eid: string }) => (
    <form action={deleteMatchEvent} className="no-print" style={{ display: "inline" }}>
      <input type="hidden" name="matchId" value={match.id} />
      <input type="hidden" name="eventId" value={eid} />
      <button type="submit" title="Quitar" style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", padding: 0 }}>✕</button>
    </form>
  );

  const simple = (title: string, type: string, rows: number) => (
    <table className="stat-table">
      <caption>{title}</caption>
      <thead>
        <tr><th>No.</th><th>No. C</th><th>T</th><th className="no-print" /></tr>
      </thead>
      <tbody>
        {pad(ofType(type), rows).map((e, i) => (
          <tr key={i}>
            <td>{i + 1}</td>
            <td title={e ? surname(e.clientId) : ""}>{e ? (shirtOf(e.clientId) ?? (e.clientId ? "?" : "—")) : ""}{e && e.clientId ? ` ${surname(e.clientId).split(" ")[0]}` : ""}</td>
            <td>{e?.minute ?? ""}</td>
            <td className="no-print">{e ? <DelBtn eid={e.id} /> : ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div>
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <Link href="/formador/partidos" style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Partidos</Link>
        <PrintButton />
      </div>
      {saved && <div className="no-print" style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginBottom: 10, fontWeight: 600 }}>✓ Planilla guardada.</div>}

      <form id="matchform" action={saveMatch}>
        <input type="hidden" name="matchId" value={match.id} />

        <div className="sheet">
          <div className="sheet-row">
            <div className="sheet-cell" style={{ width: 150, justifyContent: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpeg" alt="desQbro" style={{ height: 46, width: "auto" }} />
            </div>
            <div className="sheet-cell" style={{ flex: 1, justifyContent: "center", fontSize: "1.1rem", textAlign: "center" }}>
              PLANILLA DE SEGUIMIENTO PARTIDO
            </div>
            <div className="sheet-cell" style={{ background: "#5B1542", color: "#C1F600", fontSize: "1.6rem", fontWeight: 900, minWidth: 90, justifyContent: "center" }}>
              {gf} - {gc}
            </div>
          </div>
          <div className="sheet-row">
            <div className="sheet-cell" style={{ flex: 1 }}>COMPETENCIA: <input name="competition" defaultValue={match.competition ?? ""} /></div>
          </div>
          <div className="sheet-row">
            <div className="sheet-cell" style={{ flex: 1 }}>
              PARTIDO: {match.classGroup.name}{match.classGroup.category ? ` (${match.classGroup.category})` : ""} <span style={{ border: "2px solid #1e293b", borderRadius: 999, padding: "0 8px" }}>VS</span>
              <input name="rival" defaultValue={match.rival} required />
            </div>
          </div>
          <div className="sheet-row">
            <div className="sheet-cell" style={{ flex: 1 }}>FECHA: <input name="date" type="date" defaultValue={dateIso} /></div>
            <div className="sheet-cell" style={{ flex: 1 }}>HORA: <input name="time" type="time" defaultValue={match.time ?? ""} /></div>
            <div className="sheet-cell" style={{ flex: 1.3 }}>LUGAR: <input name="place" defaultValue={match.place ?? ""} /></div>
            <div className="sheet-cell" style={{ flex: 1 }}>FORMATO:
              <select name="format" defaultValue={match.format} style={{ font: "inherit", border: "1px solid #94a3b8", borderRadius: 6, padding: "2px 4px" }}>
                {MATCH_FORMATS.map((f) => <option key={f} value={f}>Fútbol {f}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 14, background: "#fff", border: "2px solid #1e293b", padding: "0.9rem" }}>
          {kids.length === 0 ? <p style={{ color: "#94a3b8", margin: 0 }}>Este grupo no tiene niños inscritos.</p> : <MatchBoard initial={initial} format={match.format} />}
        </div>
      </form>

      <div className="stat-tables" style={{ marginTop: 14 }}>
        <table className="stat-table">
          <caption>Sustituciones</caption>
          <thead><tr><th>No. C</th><th>Apellido</th><th>T</th><th>Sale</th><th className="no-print" /></tr></thead>
          <tbody>
            {pad(ofType("SUSTITUCION"), 10).map((e, i) => (
              <tr key={i}>
                <td>{e ? (shirtOf(e.clientId) ?? "?") : ""}</td>
                <td>{e ? surname(e.clientId) : ""}</td>
                <td>{e?.minute ?? ""}</td>
                <td>{e ? (shirtOf(e.outClientId) ?? (e.outClientId ? "?" : "")) : ""}</td>
                <td className="no-print">{e ? <DelBtn eid={e.id} /> : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {simple("Goles a favor", "GOL_FAVOR", 10)}
        {simple("Goles en contra", "GOL_CONTRA", 10)}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {simple("T Amarilla", "AMARILLA", 4)}
          {simple("T Roja", "ROJA", 3)}
        </div>
      </div>

      <div className="no-print" style={{ marginTop: 12, background: "#fff", borderRadius: 14, padding: "1rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
        <strong style={{ color: "#3d0f30", fontSize: "0.95rem" }}>Registrar gol, tarjeta o sustitución</strong>
        <form action={addMatchEvent} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, alignItems: "end", marginTop: 8 }}>
          <input type="hidden" name="matchId" value={match.id} />
          <label style={lbl}>Tipo
            <select name="type" style={inp}>{Object.entries(EVENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label style={lbl}>Minuto<input name="minute" type="number" min={0} max={120} style={inp} /></label>
          <label style={lbl}>Jugador (o el que entra)
            <select name="clientId" style={inp}>
              <option value="">— Rival / no aplica —</option>
              {kids.map((k) => <option key={k.id} value={k.id}>{shirtOf(k.id) != null ? `${shirtOf(k.id)} · ` : ""}{k.fullName}</option>)}
            </select>
          </label>
          <label style={lbl}>Sale (solo sustitución)
            <select name="outClientId" style={inp}>
              <option value="">—</option>
              {kids.map((k) => <option key={k.id} value={k.id}>{shirtOf(k.id) != null ? `${shirtOf(k.id)} · ` : ""}{k.fullName}</option>)}
            </select>
          </label>
          <button type="submit" style={{ background: "#5B1542", color: "#fff", border: "none", borderRadius: 10, padding: "0.65rem", fontWeight: 700, cursor: "pointer" }}>Agregar</button>
        </form>
        <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: 6 }}>Primero guarda la planilla para que los números de camiseta aparezcan en las tablas.</div>
      </div>

      <div className="sheet" style={{ marginTop: 14 }}>
        <div className="sheet-row"><div className="sheet-cell" style={{ flex: 1, justifyContent: "center", fontWeight: 800 }}>PROBLEMA DE JUEGO IDENTIFICADO</div></div>
        <div className="sheet-row">
          <textarea form="matchform" name="problem" rows={6} defaultValue={match.problem ?? ""} placeholder="¿Qué se vio en el partido que debemos trabajar en los entrenamientos? Ej: les cuesta ocupar espacios al recibir el balón." style={{ width: "100%", border: "none", outline: "none", padding: "0.7rem", fontFamily: "inherit", fontSize: "0.92rem", resize: "vertical" }} />
        </div>
      </div>

      <button form="matchform" type="submit" className="no-print" style={{ marginTop: 14, width: "100%", background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 14, padding: "1rem", fontSize: "1.05rem", fontWeight: 800, cursor: "pointer" }}>
        ✓ Guardar planilla
      </button>

      <form action={deleteMatch} className="no-print" style={{ marginTop: 20 }}>
        <input type="hidden" name="matchId" value={match.id} />
        <button type="submit" style={{ background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: 10, padding: "0.5rem 0.9rem", fontWeight: 600, cursor: "pointer", fontSize: "0.85rem" }}>Eliminar este partido</button>
      </form>
    </div>
  );
}

const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.55rem 0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
