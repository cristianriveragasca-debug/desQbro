import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, getCoachContext, groupsWhere, isoOf } from "@/lib/coach";
import { PrintButton } from "@/components/print-button";
import { saveWeekPlan } from "../actions";

const ROWS = [
  ["fisico", "Físico-Motriz"],
  ["tecnica", "Técnica"],
  ["tactica", "Táctica"],
  ["teorica", "Teórica"],
] as const;

export default async function PlanningWeek({ searchParams }: { searchParams: Promise<{ semana?: string; grupo?: string; saved?: string }> }) {
  const { semana, grupo, saved } = await searchParams;
  const ctx = await getCoachContext();
  const today = bogotaToday();
  const offset = Math.max(-8, Math.min(8, parseInt(semana ?? "0", 10) || 0));
  const monday = new Date(today.date.getTime() - ((today.dow + 6) % 7) * 86400000 + offset * 7 * 86400000);
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * 86400000));

  const groups = await prisma.classGroup.findMany({ where: groupsWhere(ctx), orderBy: [{ name: "asc" }, { dayOfWeek: "asc" }] });
  const group = groups.find((g) => g.id === grupo) ?? groups.find((g) => g.dayOfWeek === today.dow) ?? groups[0];
  const plans = group
    ? await prisma.sessionPlan.findMany({ where: { classGroupId: group.id, date: { gte: days[0], lte: new Date(days[6].getTime() + 86399000) } } })
    : [];
  const planOf = (iso: string) => plans.find((p) => isoOf(p.date) === iso);
  const href = (o: number, g = group?.id) => `/formador/planificacion?semana=${o}${g ? `&grupo=${g}` : ""}`;
  const fmt = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, color: "#3d0f30" }}>Plan semanal</h1>
        {group && <PrintButton label="🖨 Imprimir plan" />}
      </div>
      {!group ? (
        <p style={{ color: "#94a3b8" }}>No tienes grupos asignados.</p>
      ) : (
        <>
          <div className="no-print" style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "12px 0" }}>
            {groups.map((g) => (
              <Link key={g.id} href={href(offset, g.id)} style={{ ...navBtn, ...(g.id === group.id ? { background: "#5B1542", color: "#fff" } : {}) }}>
                {g.name} · {DAY_LABELS[g.dayOfWeek].slice(0, 3)} {g.startTime}
              </Link>
            ))}
          </div>
          <div className="no-print" style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
            <Link href={href(offset - 1)} style={navBtn}>← Anterior</Link>
            <strong style={{ color: "#3d0f30" }}>{fmt(days[0])} – {fmt(days[6])}</strong>
            <Link href={href(offset + 1)} style={navBtn}>Siguiente →</Link>
            {offset !== 0 && <Link href={href(0)} style={{ ...navBtn, background: "#C1F600" }}>Esta semana</Link>}
          </div>
          {saved && <div className="no-print" style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginBottom: 10, fontWeight: 600 }}>✓ Plan semanal guardado.</div>}

          <form action={saveWeekPlan} key={`${group.id}-${offset}`}>
            <input type="hidden" name="classGroupId" value={group.id} />
            <input type="hidden" name="semana" value={offset} />
            {days.map((d) => <input key={isoOf(d)} type="hidden" name="day" value={isoOf(d)} />)}
            <div style={{ overflowX: "auto" }}>
              <table className="week-table">
                <caption>
                  PLAN SEMANAL · {group.name}{group.category ? ` · ${group.category}` : ""} · {fmt(days[0])} – {fmt(days[6])}
                </caption>
                <thead>
                  <tr>
                    <th>Contenido</th>
                    {days.map((d) => (
                      <th key={isoOf(d)} style={d.getUTCDay() === group.dayOfWeek ? { background: "#C1F600" } : undefined}>
                        {DAY_LABELS[d.getUTCDay()]} {d.getUTCDate()}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([key, label]) => (
                    <tr key={key}>
                      <th>{label}</th>
                      {days.map((d) => {
                        const iso = isoOf(d);
                        return (
                          <td key={iso}>
                            <textarea name={`${key}_${iso}`} rows={4} defaultValue={planOf(iso)?.[key] ?? ""} aria-label={`${label} ${DAY_LABELS[d.getUTCDay()]}`} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr className="no-print">
                    <th>Ficha de sesión</th>
                    {days.map((d) => {
                      const iso = isoOf(d);
                      const done = planOf(iso)?.main || planOf(iso)?.objective;
                      return (
                        <td key={iso} style={{ textAlign: "center", padding: 6 }}>
                          <Link href={`/formador/planificacion/${group.id}?fecha=${iso}`} style={{ color: "#5B1542", fontWeight: 700, fontSize: "0.75rem" }}>
                            {done ? "✓ Ver ficha" : "+ Crear"}
                          </Link>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
            <button type="submit" className="no-print" style={{ marginTop: 12, width: "100%", background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 14, padding: "0.9rem", fontSize: "1rem", fontWeight: 800, cursor: "pointer" }}>
              ✓ Guardar plan semanal
            </button>
            <div className="no-print" style={{ fontSize: "0.75rem", color: "#64748b", marginTop: 6 }}>Guarda antes de abrir una ficha. En el celular, desliza la tabla hacia los lados.</div>
          </form>
        </>
      )}
    </div>
  );
}

const navBtn: React.CSSProperties = { background: "#fff", padding: "0.4rem 0.8rem", borderRadius: 10, textDecoration: "none", color: "#5B1542", fontWeight: 600, fontSize: "0.82rem", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" };
