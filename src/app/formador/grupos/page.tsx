import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { computeAge, formatAge } from "@/lib/dates";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, getCoachContext, groupsWhere, PROGRAM_STYLE } from "@/lib/coach";

export default async function CoachGroups() {
  const ctx = await getCoachContext();
  const today = bogotaToday();
  const groups = await prisma.classGroup.findMany({
    where: groupsWhere(ctx),
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    include: { enrollments: { include: { client: { select: { id: true, fullName: true, birthDate: true } } } } },
  });

  return (
    <div>
      <h1 style={{ marginTop: 0, color: "#3d0f30" }}>Mis grupos</h1>
      {groups.length === 0 && <p style={{ color: "#94a3b8" }}>{ctx.isCoach ? "Aún no tienes grupos asignados." : "No hay clases creadas."}</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {groups.map((g) => {
          const st = PROGRAM_STYLE[g.program];
          const kids = [...g.enrollments].sort((a, b) => a.client.fullName.localeCompare(b.client.fullName));
          const ages = kids.map((k) => computeAge(k.client.birthDate).years);
          return (
            <div key={g.id} style={{ background: "#fff", borderRadius: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.08)", overflow: "hidden" }}>
              <div style={{ background: st.bg, color: st.fg, padding: "0.9rem 1.2rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800 }}>{st.icon} {g.name}{g.category ? ` · ${g.category}` : ""}</div>
                  <div style={{ fontSize: "0.82rem", opacity: 0.95 }}>
                    {st.label} · {DAY_LABELS[g.dayOfWeek]} {g.startTime}–{g.endTime} · {kids.length} niños{ages.length ? ` · ${Math.min(...ages)}–${Math.max(...ages)} años` : ""}
                  </div>
                </div>
                <Link href={`/formador/sesion/${g.id}?fecha=${today.iso}`} style={{ background: "#fff", color: "#3d0f30", padding: "0.5rem 0.9rem", borderRadius: 10, fontWeight: 700, textDecoration: "none", fontSize: "0.85rem" }}>
                  Registrar sesión →
                </Link>
              </div>
              <div style={{ padding: "0.8rem 1.2rem" }}>
                {kids.length === 0 ? (
                  <span style={{ color: "#94a3b8", fontSize: "0.9rem" }}>Sin niños inscritos.</span>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 6 }}>
                    {kids.map((k) => (
                      <div key={k.id} style={{ fontSize: "0.88rem", color: "#1e293b", display: "flex", justifyContent: "space-between", gap: 8, borderBottom: "1px solid #f1f5f9", padding: "4px 0" }}>
                        <span>{k.client.fullName}</span>
                        <span style={{ color: "#64748b", whiteSpace: "nowrap" }}>{formatAge(computeAge(k.client.birthDate)).replace(", ", " ")}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
