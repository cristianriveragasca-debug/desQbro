import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { bogotaToday, canAccessGroup, getCoachContext } from "@/lib/coach";
import { canPlayMatches, defaultFormat, MATCH_FORMATS } from "@/lib/session-plan";
import { createMatch } from "../../match-actions";

export default async function NewMatchPage({ searchParams }: { searchParams: Promise<{ grupo?: string; error?: string }> }) {
  const { grupo, error } = await searchParams;
  const ctx = await getCoachContext();
  if (!grupo || !(await canAccessGroup(ctx, grupo))) redirect("/formador/partidos");
  const group = await prisma.classGroup.findUnique({ where: { id: grupo } });
  if (!group || !canPlayMatches(group.category)) redirect("/formador/partidos");

  return (
    <div>
      <Link href="/formador/partidos" style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Partidos</Link>
      <h1 style={{ color: "#3d0f30" }}>Nuevo partido · {group.name} ({group.category})</h1>
      {error && <div style={{ background: "#fee2e2", color: "#dc2626", padding: "0.6rem 0.9rem", borderRadius: 10, marginBottom: 10 }}>Escribe el rival y la fecha.</div>}
      <form action={createMatch} style={{ background: "#fff", borderRadius: 16, padding: "1.25rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, maxWidth: 760 }}>
        <input type="hidden" name="classGroupId" value={group.id} />
        <label style={lbl}>Competencia / festival<input name="competition" style={inp} placeholder="Ej: Festival Güipas" /></label>
        <label style={lbl}>Rival *<input name="rival" required style={inp} placeholder="Ej: Escuela Delta" /></label>
        <label style={lbl}>Fecha *<input name="date" type="date" required defaultValue={bogotaToday().iso} style={inp} /></label>
        <label style={lbl}>Hora<input name="time" type="time" style={inp} /></label>
        <label style={lbl}>Lugar<input name="place" style={inp} /></label>
        <label style={lbl}>Formato de juego
          <select name="format" defaultValue={defaultFormat(group.category)} style={inp}>
            {MATCH_FORMATS.map((f) => <option key={f} value={f}>Fútbol {f} ({f} titulares)</option>)}
          </select>
        </label>
        <button type="submit" style={{ gridColumn: "1 / -1", background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 12, padding: "0.9rem", fontWeight: 800, cursor: "pointer", fontSize: "1rem" }}>Crear y armar la planilla →</button>
      </form>
    </div>
  );
}

const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.55rem 0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
