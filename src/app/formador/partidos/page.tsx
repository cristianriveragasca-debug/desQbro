import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { bogotaToday, getCoachContext, groupsWhere } from "@/lib/coach";
import { canPlayMatches } from "@/lib/session-plan";

export default async function MatchesPage() {
  const ctx = await getCoachContext();
  const today = bogotaToday();
  const groups = (await prisma.classGroup.findMany({ where: groupsWhere(ctx), orderBy: { name: "asc" } })).filter((g) => canPlayMatches(g.category));
  const matches = await prisma.match.findMany({
    where: { classGroupId: { in: groups.map((g) => g.id) } },
    orderBy: { date: "desc" },
    include: { classGroup: { select: { name: true, category: true } }, events: { select: { type: true } }, _count: { select: { lineups: true } } },
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h1 style={{ margin: 0, color: "#3d0f30" }}>Partidos</h1>
      </div>
      <p style={{ color: "#64748b" }}>Ficha de partido para las categorías Sub 5 y Sub 7: titulares, suplentes, goles, tarjetas, sustituciones y el problema de juego identificado.</p>

      {groups.length === 0 ? (
        <div style={{ background: "#fef3c7", color: "#92400e", padding: "0.9rem 1rem", borderRadius: 12 }}>
          No hay grupos Sub 5 o Sub 7 {ctx.isCoach ? "asignados a ti" : ""}. En <strong>Programas y clases</strong> edita la clase y escribe la categoría «Sub 5» o «Sub 7».
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {groups.map((g) => (
            <Link key={g.id} href={`/formador/partidos/nuevo?grupo=${g.id}`} style={{ background: "#C1F600", color: "#3d0f30", padding: "0.6rem 1rem", borderRadius: 12, textDecoration: "none", fontWeight: 800, fontSize: "0.9rem" }}>
              + Nuevo partido · {g.name} ({g.category})
            </Link>
          ))}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {matches.map((m) => {
          const gf = m.events.filter((e) => e.type === "GOL_FAVOR").length;
          const gc = m.events.filter((e) => e.type === "GOL_CONTRA").length;
          const played = m.date.getTime() <= today.date.getTime();
          return (
            <Link key={m.id} href={`/formador/partidos/${m.id}`} style={{ background: "#fff", borderRadius: 12, padding: "0.8rem 1rem", textDecoration: "none", boxShadow: "0 1px 3px rgba(0,0,0,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ color: "#1e293b" }}>
                <strong>{m.classGroup.name} vs {m.rival}</strong>
                <span style={{ color: "#64748b", fontSize: "0.85rem" }}> · {m.date.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}{m.competition ? ` · ${m.competition}` : ""} · {m._count.lineups} convocados</span>
              </span>
              <span style={{ fontWeight: 800, color: "#3d0f30", fontSize: "1.1rem" }}>{played || m.events.length ? `${gf} - ${gc}` : "Próximo"}</span>
            </Link>
          );
        })}
        {matches.length === 0 && groups.length > 0 && <p style={{ color: "#94a3b8" }}>Aún no hay partidos registrados.</p>}
      </div>
    </div>
  );
}
