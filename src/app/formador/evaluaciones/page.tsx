import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { bogotaToday, getCoachContext, groupsWhere, PROGRAM_STYLE } from "@/lib/coach";
import { currentPeriod, isPeriod, periodLabel, previousPeriod } from "@/lib/evaluation";

export default async function EvaluationsPage({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const { periodo } = await searchParams;
  const ctx = await getCoachContext();
  const now = currentPeriod(bogotaToday().date);
  const period = isPeriod(periodo) ? periodo : now;
  const periods = [now, previousPeriod(now), previousPeriod(previousPeriod(now))];

  const groups = await prisma.classGroup.findMany({
    where: groupsWhere(ctx),
    include: { enrollments: { include: { client: { select: { id: true, fullName: true } } } } },
  });
  // Un niño aparece una sola vez por programa, aunque tenga varias clases
  const byProgram = new Map<string, Map<string, string>>();
  for (const g of groups) {
    for (const e of g.enrollments) {
      if (!byProgram.has(g.program)) byProgram.set(g.program, new Map());
      byProgram.get(g.program)!.set(e.client.id, e.client.fullName);
    }
  }
  const evals = await prisma.evaluation.findMany({ where: { period }, select: { clientId: true, program: true, published: true } });

  return (
    <div>
      <h1 style={{ marginTop: 0, color: "#3d0f30" }}>Evaluaciones · Carné de Progreso</h1>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
        {periods.map((p) => (
          <Link key={p} href={`/formador/evaluaciones?periodo=${p}`} style={{ padding: "0.4rem 0.8rem", borderRadius: 10, textDecoration: "none", fontWeight: 700, fontSize: "0.85rem", background: p === period ? "#5B1542" : "#fff", color: p === period ? "#fff" : "#5B1542" }}>
            {periodLabel(p)}
          </Link>
        ))}
      </div>
      {byProgram.size === 0 && <p style={{ color: "#94a3b8" }}>No hay niños inscritos en tus clases.</p>}
      {[...byProgram].map(([program, kids]) => {
        const done = [...kids.keys()].filter((id) => evals.some((e) => e.clientId === id && e.program === program && e.published)).length;
        return (
          <section key={program} style={{ background: "#fff", borderRadius: 16, padding: "1rem 1.2rem", marginBottom: 14, boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.05rem", color: "#3d0f30" }}>
              {PROGRAM_STYLE[program].icon} {PROGRAM_STYLE[program].label} · {done} de {kids.size} publicados
            </h2>
            {[...kids].sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) => {
              const ev = evals.find((e) => e.clientId === id && e.program === program);
              return (
                <Link key={id} href={`/formador/evaluaciones/${id}?programa=${program}&periodo=${period}`} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "0.55rem 0", borderTop: "1px solid #f1f5f9", textDecoration: "none", color: "#1e293b", fontSize: "0.92rem" }}>
                  <span>{name}</span>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: 999, background: ev?.published ? "#dcfce7" : ev ? "#e0f2fe" : "#fef3c7", color: ev?.published ? "#166534" : ev ? "#075985" : "#92400e" }}>
                    {ev?.published ? "Publicado" : ev ? "Borrador" : "Pendiente"}
                  </span>
                </Link>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
