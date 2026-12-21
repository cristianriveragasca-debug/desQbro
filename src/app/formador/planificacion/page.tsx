import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, getCoachContext, groupsWhere, isoOf, PROGRAM_STYLE } from "@/lib/coach";

export default async function PlanningWeek({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const { semana } = await searchParams;
  const ctx = await getCoachContext();
  const today = bogotaToday();
  const offset = Math.max(-8, Math.min(8, parseInt(semana ?? "0", 10) || 0));
  const monday = new Date(today.date.getTime() - ((today.dow + 6) % 7) * 86400000 + offset * 7 * 86400000);
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * 86400000));

  const groups = await prisma.classGroup.findMany({ where: groupsWhere(ctx), orderBy: { startTime: "asc" } });
  const plans = await prisma.sessionPlan.findMany({
    where: { classGroupId: { in: groups.map((g) => g.id) }, date: { gte: days[0], lte: new Date(days[6].getTime() + 86399000) } },
  });
  const planOf = (gid: string, iso: string) => plans.find((p) => p.classGroupId === gid && isoOf(p.date) === iso);

  return (
    <div>
      <h1 style={{ marginTop: 0, color: "#3d0f30" }}>Planificación semanal</h1>
      <p style={{ color: "#64748b" }}>Planifica cada clase antes de darla: objetivo, calentamiento, parte central y vuelta a la calma, con su tiempo.</p>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
        <Link href={`/formador/planificacion?semana=${offset - 1}`} style={navBtn}>← Anterior</Link>
        <strong style={{ color: "#3d0f30" }}>
          {days[0].toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "UTC" })} – {days[6].toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
        </strong>
        <Link href={`/formador/planificacion?semana=${offset + 1}`} style={navBtn}>Siguiente →</Link>
        {offset !== 0 && <Link href="/formador/planificacion" style={{ ...navBtn, background: "#C1F600" }}>Esta semana</Link>}
      </div>

      {groups.length === 0 && <p style={{ color: "#94a3b8" }}>No tienes grupos asignados.</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {days.map((d) => {
          const iso = isoOf(d);
          const dayGroups = groups.filter((g) => g.dayOfWeek === d.getUTCDay());
          return (
            <div key={iso} style={{ background: "#fff", borderRadius: 14, padding: "0.8rem 1rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)", border: iso === today.iso ? "2px solid #5B1542" : "none" }}>
              <div style={{ fontWeight: 700, color: "#3d0f30" }}>
                {DAY_LABELS[d.getUTCDay()]} {d.getUTCDate()} {iso === today.iso && <span style={{ color: "#5B1542", fontSize: "0.75rem" }}>· HOY</span>}
              </div>
              {dayGroups.length === 0 ? (
                <div style={{ fontSize: "0.82rem", color: "#94a3b8" }}>Sin clases</div>
              ) : (
                dayGroups.map((g) => {
                  const plan = planOf(g.id, iso);
                  const st = PROGRAM_STYLE[g.program];
                  return (
                    <Link key={g.id} href={`/formador/planificacion/${g.id}?fecha=${iso}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 6, padding: "0.55rem 0.8rem", borderRadius: 10, background: "#faf7fb", textDecoration: "none", borderLeft: `5px solid ${st.color}`, flexWrap: "wrap" }}>
                      <span style={{ color: "#1e293b", fontSize: "0.9rem" }}>
                        <strong>{g.startTime}</strong> {g.name}{g.category ? ` · ${g.category}` : ""}
                        {plan?.objective && <span style={{ color: "#64748b" }}> — {plan.objective}</span>}
                      </span>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: 999, background: plan ? "#dcfce7" : "#fef3c7", color: plan ? "#166534" : "#92400e" }}>
                        {plan ? "Planificada" : "Por planificar"}
                      </span>
                    </Link>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const navBtn: React.CSSProperties = { background: "#fff", padding: "0.4rem 0.8rem", borderRadius: 10, textDecoration: "none", color: "#5B1542", fontWeight: 600, fontSize: "0.85rem", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" };
