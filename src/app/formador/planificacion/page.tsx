import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, getCoachContext, groupsWhere, isoOf, PROGRAM_STYLE } from "@/lib/coach";
import { planKey, planningOf } from "@/lib/planning";
import { PrintButton } from "@/components/print-button";
import { saveWeekPlan } from "../actions";

export default async function PlanningWeek({ searchParams }: { searchParams: Promise<{ semana?: string; cat?: string; saved?: string }> }) {
  const { semana, cat, saved } = await searchParams;
  const ctx = await getCoachContext();
  const today = bogotaToday();
  const offset = Math.max(-8, Math.min(8, parseInt(semana ?? "0", 10) || 0));
  const monday = new Date(today.date.getTime() - ((today.dow + 6) % 7) * 86400000 + offset * 7 * 86400000);
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * 86400000));

  // Un plan semanal por categoría: reúne las clases de todos los días de esa categoría
  const all = await prisma.classGroup.findMany({ where: groupsWhere(ctx), include: { coach: { select: { name: true } } }, orderBy: [{ startTime: "asc" }] });
  const keys = [...new Set(all.map(planKey))].sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  const key = cat && keys.includes(cat) ? cat : keys[0];
  const groups = all.filter((g) => planKey(g) === key);
  const ids = groups.map((g) => g.id);
  const cfg = planningOf(groups[0]?.program ?? "");
  const labelOf = (k: string) => `${PROGRAM_STYLE[k.split(":")[0]]?.icon ?? ""} ${k.slice(k.indexOf(":") + 1)}`;
  const name = key ? key.slice(key.indexOf(":") + 1) : "";

  const plans = await prisma.sessionPlan.findMany({ where: { classGroupId: { in: ids }, date: { gte: days[0], lte: new Date(days[6].getTime() + 86399000) } } });
  const note = key ? await prisma.weekNote.findUnique({ where: { key_monday: { key, monday: days[0] } } }) : null;
  const earlier = await prisma.sessionPlan.findMany({ where: { classGroupId: { in: ids }, date: { lt: days[0] } }, select: { date: true } });
  const weekNumber = new Set(earlier.map((p) => Math.floor((p.date.getTime() - 4 * 86400000) / (7 * 86400000)))).size + 1;

  const classDays = new Set(groups.map((g) => g.dayOfWeek));
  const rows = days
    // Lunes, miércoles, viernes, sábado y domingo como en la plantilla, más los días con clase
    .filter((d) => [1, 3, 5, 6, 0].includes(d.getUTCDay()) || classDays.has(d.getUTCDay()))
    .map((d) => {
      const iso = isoOf(d);
      const dayGroup = groups.find((g) => g.dayOfWeek === d.getUTCDay());
      const ofDay = plans.filter((p) => isoOf(p.date) === iso);
      const plan = ofDay.find((p) => p.classGroupId === dayGroup?.id) ?? ofDay[0];
      return { d, iso, plan, groupId: plan?.classGroupId ?? dayGroup?.id ?? ids[0], hasClass: !!dayGroup };
    });

  const href = (o: number, c = key) => `/formador/planificacion?semana=${o}${c ? `&cat=${encodeURIComponent(c)}` : ""}`;
  const fmt = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "long", timeZone: "UTC" });
  const range = `${fmt(days[0])} al ${fmt(days[6])}`;
  const coaches = [...new Set(groups.map((g) => g.coach?.name).filter(Boolean))].join(", ");

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, color: "#3d0f30" }}>Plan semanal</h1>
        {key && <PrintButton label="🖨 Imprimir plan" />}
      </div>
      {!key ? (
        <p style={{ color: "#94a3b8" }}>No tienes grupos asignados.</p>
      ) : (
        <>
          <div className="no-print" style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "12px 0" }}>
            {keys.map((k) => (
              <Link key={k} href={href(offset, k)} style={{ ...navBtn, ...(k === key ? { background: "#5B1542", color: "#fff" } : {}) }}>{labelOf(k)}</Link>
            ))}
          </div>
          <div className="no-print" style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
            <Link href={href(offset - 1)} style={navBtn}>← Anterior</Link>
            <strong style={{ color: "#3d0f30" }}>{range}</strong>
            <Link href={href(offset + 1)} style={navBtn}>Siguiente →</Link>
            {offset !== 0 && <Link href={href(0)} style={{ ...navBtn, background: "#C1F600" }}>Esta semana</Link>}
          </div>
          {saved && <div className="no-print" style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginBottom: 10, fontWeight: 600 }}>✓ Plan semanal guardado.</div>}

          <form action={saveWeekPlan} key={`${key}-${offset}`}>
            <input type="hidden" name="cat" value={key} />
            <input type="hidden" name="monday" value={isoOf(days[0])} />
            <input type="hidden" name="semana" value={offset} />
            {rows.map((r) => (
              <span key={r.iso}>
                <input type="hidden" name="day" value={r.iso} />
                <input type="hidden" name={`group_${r.iso}`} value={r.groupId} />
              </span>
            ))}
            <div style={{ overflowX: "auto" }}>
              <div className="week-sheet">
                <div className="sheet">
                  <div className="sheet-row">
                    <div className="sheet-cell" style={{ width: 150, justifyContent: "center" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/logo.jpeg" alt="desQbro" style={{ height: 46, width: "auto" }} />
                    </div>
                    <div className="week-head">
                      <span>desQbro</span>
                      <span style={{ fontSize: "0.8rem" }}>{cfg.discipline}</span>
                      <span style={{ fontSize: "1.1rem" }}>PLAN SEMANAL</span>
                    </div>
                  </div>
                </div>
                <table className="week-table">
                  <colgroup>
                    <col style={{ width: "11%" }} />
                    <col style={{ width: "21%" }} />
                    <col span={4} style={{ width: "17%" }} />
                  </colgroup>
                  <tbody>
                    <tr className="week-info">
                      <td colSpan={3}>CATEGORÍA: {name}</td>
                      <td colSpan={3}>FECHA: {range}</td>
                    </tr>
                    <tr className="week-info">
                      <td colSpan={3}>SEMANA: {weekNumber}</td>
                      <td colSpan={3}>FORMADOR: {coaches || "Sin asignar"}</td>
                    </tr>
                    <tr>
                      <th rowSpan={2}>DÍAS</th>
                      <th rowSpan={2}>OBJETIVO</th>
                      <th colSpan={4}>CONTENIDOS</th>
                    </tr>
                    <tr>
                      {cfg.contents.map(([k, , label]) => <th key={k}>{label.toUpperCase()}</th>)}
                    </tr>
                    {rows.map((r) => (
                      <tr key={r.iso}>
                        <th style={r.hasClass ? { background: "#C1F600" } : undefined}>
                          {DAY_LABELS[r.d.getUTCDay()].toUpperCase()} {r.d.getUTCDate()}
                          <Link className="no-print" href={`/formador/planificacion/${r.groupId}?fecha=${r.iso}`} style={{ display: "block", marginTop: 6, color: "#5B1542", fontSize: "0.7rem" }}>
                            {r.plan?.main ? "✓ Ver ficha" : "+ Ficha"}
                          </Link>
                        </th>
                        {[["objective", "Objetivo"] as const, ...cfg.contents.map(([k, , label]) => [k, label] as const)].map(([k, label]) => (
                          <td key={k}>
                            <textarea name={`${k}_${r.iso}`} rows={3} defaultValue={r.plan?.[k] ?? ""} aria-label={`${label} ${DAY_LABELS[r.d.getUTCDay()]}`} />
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <th>OBSERVACIONES</th>
                      <td colSpan={5}>
                        <textarea name="observations" rows={3} defaultValue={note?.observations ?? ""} aria-label="Observaciones de la semana" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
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
