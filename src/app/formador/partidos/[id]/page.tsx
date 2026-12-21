import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canAccessGroup, getCoachContext } from "@/lib/coach";
import { EVENT_LABEL } from "@/lib/session-plan";
import { addMatchEvent, deleteMatch, deleteMatchEvent, saveMatch } from "../../match-actions";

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
  const nameOf = (cid: string | null) => kids.find((k) => k.id === cid)?.fullName ?? "—";
  const lineupOf = (cid: string) => match.lineups.find((l) => l.clientId === cid);
  const gf = match.events.filter((e) => e.type === "GOL_FAVOR").length;
  const gc = match.events.filter((e) => e.type === "GOL_CONTRA").length;
  const titulares = match.lineups.filter((l) => l.role === "TITULAR").length;
  const suplentes = match.lineups.filter((l) => l.role === "SUPLENTE").length;
  const dateIso = match.date.toISOString().slice(0, 10);

  return (
    <div>
      <Link href="/formador/partidos" style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Partidos</Link>
      <div style={{ background: "linear-gradient(120deg,#3d0f30,#5B1542 60%,#7D1F83)", color: "#fff", borderRadius: 18, padding: "1.1rem 1.4rem", marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontSize: "0.8rem", opacity: 0.85 }}>PLANILLA DE SEGUIMIENTO · {match.classGroup.name}{match.classGroup.category ? ` · ${match.classGroup.category}` : ""}</div>
          <div style={{ fontSize: "1.4rem", fontWeight: 800 }}>{match.classGroup.name} vs {match.rival}</div>
          <div style={{ fontSize: "0.85rem", opacity: 0.9 }}>{titulares} titulares · {suplentes} suplentes</div>
        </div>
        <div style={{ fontSize: "2.4rem", fontWeight: 900, color: "#C1F600" }}>{gf} - {gc}</div>
      </div>
      {saved && <div style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginTop: 12, fontWeight: 600 }}>✓ Planilla guardada.</div>}

      <form action={saveMatch} style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
        <input type="hidden" name="matchId" value={match.id} />
        <section style={box}>
          <h2 style={h2}>Datos del partido</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
            <label style={lbl}>Competencia<input name="competition" defaultValue={match.competition ?? ""} style={inp} /></label>
            <label style={lbl}>Rival<input name="rival" defaultValue={match.rival} required style={inp} /></label>
            <label style={lbl}>Fecha<input name="date" type="date" defaultValue={dateIso} style={inp} /></label>
            <label style={lbl}>Hora<input name="time" type="time" defaultValue={match.time ?? ""} style={inp} /></label>
            <label style={lbl}>Lugar<input name="place" defaultValue={match.place ?? ""} style={inp} /></label>
          </div>
        </section>

        <section style={box}>
          <h2 style={h2}>Titulares y suplentes</h2>
          {kids.length === 0 && <p style={{ color: "#94a3b8", margin: 0 }}>Este grupo no tiene niños inscritos.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {kids.map((k) => {
              const l = lineupOf(k.id);
              return (
                <div key={k.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", borderBottom: "1px solid #f1f5f9", paddingBottom: 6 }}>
                  <span style={{ color: "#1e293b", fontSize: "0.92rem" }}>{k.fullName}</span>
                  <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input name={`shirt_${k.id}`} type="number" min={0} max={99} defaultValue={l?.shirtNumber ?? ""} placeholder="No." title="Número de camiseta" style={{ ...inp, width: 64 }} />
                    <select name={`role_${k.id}`} defaultValue={l?.role ?? ""} style={{ ...inp, width: 140 }}>
                      <option value="">No convocado</option>
                      <option value="TITULAR">Titular</option>
                      <option value="SUPLENTE">Suplente</option>
                    </select>
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section style={box}>
          <h2 style={h2}>Problema de juego identificado</h2>
          <textarea name="problem" rows={3} defaultValue={match.problem ?? ""} placeholder="¿Qué se vio en el partido que debemos trabajar en los entrenamientos? Ej: les cuesta ocupar espacios al recibir el balón." style={inp} />
        </section>

        <button type="submit" style={{ background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 14, padding: "1rem", fontSize: "1.05rem", fontWeight: 800, cursor: "pointer" }}>
          ✓ Guardar planilla
        </button>
      </form>

      <section id="eventos" style={{ ...box, marginTop: 14 }}>
        <h2 style={h2}>Goles, tarjetas y sustituciones</h2>
        <form action={addMatchEvent} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, alignItems: "end" }}>
          <input type="hidden" name="matchId" value={match.id} />
          <label style={lbl}>Tipo
            <select name="type" style={inp}>
              {Object.entries(EVENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label style={lbl}>Minuto<input name="minute" type="number" min={0} max={120} style={inp} /></label>
          <label style={lbl}>Jugador (o entra)
            <select name="clientId" style={inp}>
              <option value="">— No aplica / rival —</option>
              {kids.map((k) => <option key={k.id} value={k.id}>{k.fullName}</option>)}
            </select>
          </label>
          <label style={lbl}>Sale (solo sustitución)
            <select name="outClientId" style={inp}>
              <option value="">—</option>
              {kids.map((k) => <option key={k.id} value={k.id}>{k.fullName}</option>)}
            </select>
          </label>
          <button type="submit" style={{ background: "#5B1542", color: "#fff", border: "none", borderRadius: 10, padding: "0.65rem", fontWeight: 700, cursor: "pointer" }}>Agregar</button>
        </form>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
          {match.events.length === 0 && <span style={{ color: "#94a3b8", fontSize: "0.9rem" }}>Aún no hay eventos.</span>}
          {match.events.map((e) => (
            <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#faf7fb", borderRadius: 10, padding: "0.5rem 0.8rem", fontSize: "0.9rem", gap: 8 }}>
              <span>
                <strong>{e.minute != null ? `${e.minute}'` : "—"}</strong> {EVENT_LABEL[e.type]}
                {e.clientId && <> · {e.type === "SUSTITUCION" ? "entra " : ""}{nameOf(e.clientId)}</>}
                {e.outClientId && <> · sale {nameOf(e.outClientId)}</>}
              </span>
              <form action={deleteMatchEvent}>
                <input type="hidden" name="matchId" value={match.id} />
                <input type="hidden" name="eventId" value={e.id} />
                <button type="submit" style={{ background: "transparent", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "1rem" }} title="Quitar">✕</button>
              </form>
            </div>
          ))}
        </div>
      </section>

      <form action={deleteMatch} style={{ marginTop: 20 }}>
        <input type="hidden" name="matchId" value={match.id} />
        <button type="submit" style={{ background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: 10, padding: "0.5rem 0.9rem", fontWeight: 600, cursor: "pointer", fontSize: "0.85rem" }}>Eliminar este partido</button>
      </form>
    </div>
  );
}

const box: React.CSSProperties = { background: "#fff", borderRadius: 16, padding: "1.1rem 1.25rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: 10 };
const h2: React.CSSProperties = { margin: 0, fontSize: "1rem", color: "#3d0f30" };
const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.55rem 0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
