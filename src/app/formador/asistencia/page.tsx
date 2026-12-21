import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, getCoachContext, groupsWhere, isoOf, PROGRAM_STYLE } from "@/lib/coach";

export default async function CoachAttendanceList() {
  const ctx = await getCoachContext();
  const today = bogotaToday();
  const groups = await prisma.classGroup.findMany({ where: groupsWhere(ctx), orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] });
  const sessions = await prisma.classSession.findMany({
    where: { classGroupId: { in: groups.map((g) => g.id) }, date: { gte: new Date(today.date.getTime() - 28 * 86400000) } },
  });

  // Clases de las últimas 4 semanas (de hoy hacia atrás)
  const rows: { g: (typeof groups)[number]; iso: string; done: boolean; started: boolean }[] = [];
  for (let back = 0; back < 28; back++) {
    const d = new Date(today.date.getTime() - back * 86400000);
    const iso = isoOf(d);
    for (const g of groups) {
      if (g.dayOfWeek !== d.getUTCDay()) continue;
      const s = sessions.find((x) => x.classGroupId === g.id && isoOf(x.date) === iso);
      rows.push({ g, iso, done: !!s?.taught, started: !!s });
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0, color: "#3d0f30" }}>Asistencia y registro de sesión</h1>
      <p style={{ color: "#64748b" }}>Elige la clase. Además de la asistencia, registra qué enseñaste, qué aprendió cada niño y qué necesita fortalecer.</p>
      {rows.length === 0 && <p style={{ color: "#94a3b8" }}>No hay clases en las últimas 4 semanas.</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rows.map((r) => {
          const st = PROGRAM_STYLE[r.g.program];
          return (
            <Link key={r.g.id + r.iso} href={`/formador/sesion/${r.g.id}?fecha=${r.iso}`} style={{ background: "#fff", borderRadius: 12, padding: "0.8rem 1rem", textDecoration: "none", boxShadow: "0 1px 3px rgba(0,0,0,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", borderLeft: `5px solid ${st.color}` }}>
              <span style={{ color: "#1e293b" }}>
                <strong>{r.g.name}</strong>
                <span style={{ color: "#64748b", fontSize: "0.85rem" }}> · {DAY_LABELS[r.g.dayOfWeek]} {new Date(r.iso + "T00:00:00Z").toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "UTC" })} · {r.g.startTime}</span>
              </span>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: 999, background: r.done ? "#dcfce7" : r.started ? "#fef3c7" : "#fee2e2", color: r.done ? "#166534" : r.started ? "#92400e" : "#dc2626" }}>
                {r.done ? "Registrada" : r.started ? "Falta qué enseñaste" : "Sin registrar"}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
