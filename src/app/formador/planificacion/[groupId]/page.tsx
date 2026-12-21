import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, canAccessGroup, getCoachContext, PROGRAM_STYLE } from "@/lib/coach";
import { CONTENT_TYPES } from "@/lib/session-plan";
import { saveSessionPlan } from "../../actions";

export default async function PlanSessionPage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ fecha?: string; saved?: string }> }) {
  const { groupId } = await params;
  const { fecha, saved } = await searchParams;
  const ctx = await getCoachContext();
  if (!(await canAccessGroup(ctx, groupId))) redirect("/formador");
  const dateStr = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : bogotaToday().iso;
  const group = await prisma.classGroup.findUnique({ where: { id: groupId }, include: { _count: { select: { enrollments: true } } } });
  if (!group) notFound();
  const plan = await prisma.sessionPlan.findUnique({ where: { classGroupId_date: { classGroupId: groupId, date: new Date(`${dateStr}T00:00:00`) } } });
  const st = PROGRAM_STYLE[group.program];
  const total = (plan?.warmupMin ?? 0) + (plan?.mainMin ?? 0) + (plan?.cooldownMin ?? 0);

  return (
    <div>
      <Link href="/formador/planificacion" style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Planificación</Link>
      <div style={{ background: st.bg, color: st.fg, borderRadius: 16, padding: "1rem 1.2rem", marginTop: 8 }}>
        <div style={{ fontSize: "1.2rem", fontWeight: 800 }}>{st.icon} Ficha de sesión · {group.name}{group.category ? ` · ${group.category}` : ""}</div>
        <div style={{ fontSize: "0.85rem" }}>
          {DAY_LABELS[new Date(dateStr + "T00:00:00Z").getUTCDay()]} {new Date(dateStr + "T00:00:00Z").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} · {group.startTime}–{group.endTime} · {group._count.enrollments} deportistas
        </div>
      </div>
      {saved && <div style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginTop: 12, fontWeight: 600 }}>✓ Planificación guardada.</div>}

      <form action={saveSessionPlan} style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
        <input type="hidden" name="classGroupId" value={groupId} />
        <input type="hidden" name="date" value={dateStr} />
        <section style={box}>
          <label style={lbl}>Objetivo
            <textarea name="objective" rows={2} defaultValue={plan?.objective ?? ""} placeholder="Ej: Desarrollar la coordinación con énfasis en la conducción con empeine" style={inp} />
          </label>
          <div style={lbl}>Contenidos de la sesión
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              {Object.entries(CONTENT_TYPES).map(([k, label]) => (
                <label key={k} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: "0.9rem" }}>
                  <input type="checkbox" name="contentTypes" value={k} defaultChecked={plan?.contentTypes.includes(k)} /> {label}
                </label>
              ))}
            </div>
          </div>
        </section>
        {[
          { key: "warmup", min: "warmupMin", title: "Calentamiento", ph: "Ej: Charla breve, circuito de relevos, movilidad", v: plan?.warmup, m: plan?.warmupMin },
          { key: "main", min: "mainMin", title: "Parte central", ph: "Ej: Conducción hasta el platillo, juego 1 vs 1, fútbol reducido 3 vs 3", v: plan?.main, m: plan?.mainMin },
          { key: "cooldown", min: "cooldownMin", title: "Vuelta a la calma", ph: "Ej: Estiramiento, charla de cierre", v: plan?.cooldown, m: plan?.cooldownMin },
        ].map((s) => (
          <section key={s.key} style={box}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <h2 style={h2}>{s.title}</h2>
              <label style={{ fontSize: "0.85rem", color: "#334155", display: "flex", gap: 6, alignItems: "center" }}>
                Tiempo <input name={s.min} type="number" min={0} max={180} defaultValue={s.m ?? ""} style={{ ...inp, width: 70 }} /> min
              </label>
            </div>
            <textarea name={s.key} rows={3} defaultValue={s.v ?? ""} placeholder={s.ph} style={inp} />
          </section>
        ))}
        <section style={box}>
          <label style={lbl}>Observaciones (opcional)
            <textarea name="observations" rows={2} defaultValue={plan?.observations ?? ""} style={inp} />
          </label>
          {total > 0 && <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Duración planificada: <strong>{total} min</strong></div>}
        </section>
        <button type="submit" style={{ background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 14, padding: "1rem", fontSize: "1.05rem", fontWeight: 800, cursor: "pointer" }}>
          ✓ Guardar planificación
        </button>
      </form>
    </div>
  );
}

const box: React.CSSProperties = { background: "#fff", borderRadius: 16, padding: "1.1rem 1.25rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: 10 };
const h2: React.CSSProperties = { margin: 0, fontSize: "1rem", color: "#3d0f30" };
const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.55rem 0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
