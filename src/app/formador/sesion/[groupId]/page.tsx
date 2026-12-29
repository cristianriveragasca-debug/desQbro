import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, canAccessGroup, getCoachContext, PROGRAM_STYLE } from "@/lib/coach";
import { saveCoachSession } from "../../actions";
import { planningOf } from "@/lib/planning";

export default async function CoachSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ fecha?: string; saved?: string }>;
}) {
  const { groupId } = await params;
  const { fecha, saved } = await searchParams;
  const ctx = await getCoachContext();
  if (!(await canAccessGroup(ctx, groupId))) redirect("/formador");

  const dateStr = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : bogotaToday().iso;
  const group = await prisma.classGroup.findUnique({
    where: { id: groupId },
    include: { enrollments: { include: { client: { select: { id: true, fullName: true } } } } },
  });
  if (!group) notFound();

  const session = await prisma.classSession.findUnique({
    where: { classGroupId_date: { classGroupId: groupId, date: new Date(`${dateStr}T00:00:00`) } },
    include: { attendances: true },
  });
  const plan = await prisma.sessionPlan.findUnique({ where: { classGroupId_date: { classGroupId: groupId, date: new Date(`${dateStr}T00:00:00`) } } });
  const byClient = new Map(session?.attendances.map((a) => [a.clientId, a]) ?? []);
  const kids = [...group.enrollments].sort((a, b) => a.client.fullName.localeCompare(b.client.fullName));
  const st = PROGRAM_STYLE[group.program];

  return (
    <div>
      <Link href="/formador/asistencia" style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Volver</Link>
      <div style={{ background: st.bg, color: st.fg, borderRadius: 16, padding: "1rem 1.2rem", marginTop: 8 }}>
        <div style={{ fontSize: "1.2rem", fontWeight: 800 }}>{st.icon} {group.name}</div>
        <div style={{ fontSize: "0.85rem", opacity: 0.95 }}>
          {DAY_LABELS[new Date(dateStr + "T00:00:00Z").getUTCDay()]} {new Date(dateStr + "T00:00:00Z").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} · {group.startTime}–{group.endTime}
        </div>
      </div>
      {saved && <div style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginTop: 12, fontWeight: 600 }}>✓ Sesión guardada.</div>}

      <form action={saveCoachSession} style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
        <input type="hidden" name="classGroupId" value={groupId} />
        <input type="hidden" name="date" value={dateStr} />

        <section style={{ ...box, background: "#faf7fb" }}>
          <h2 style={h2}>Lo que planificaste</h2>
          {plan ? (
            <div style={{ fontSize: "0.88rem", color: "#334155", display: "flex", flexDirection: "column", gap: 4 }}>
              {plan.objective && <div><strong>Objetivo:</strong> {plan.objective}</div>}
              {plan.contentTypes.length > 0 && <div><strong>Contenidos:</strong> {plan.contentTypes.map((c) => planningOf(group.program).contents.find(([, type]) => type === c)?.[2] ?? c).join(" · ")}</div>}
              {plan.warmup && <div><strong>{planningOf(group.program).sections[0].title}{plan.warmupMin ? ` (${plan.warmupMin}')` : ""}:</strong> {plan.warmup}</div>}
              {plan.main && <div><strong>Parte central{plan.mainMin ? ` (${plan.mainMin}')` : ""}:</strong> {plan.main}</div>}
              {plan.cooldown && <div><strong>{planningOf(group.program).sections[2].title}{plan.cooldownMin ? ` (${plan.cooldownMin}')` : ""}:</strong> {plan.cooldown}</div>}
              <div style={{ color: "#64748b" }}>Registra abajo lo que realmente pasó y qué cambió respecto al plan.</div>
            </div>
          ) : (
            <div style={{ fontSize: "0.88rem", color: "#92400e" }}>
              Esta clase no estaba planificada. <Link href={`/formador/planificacion/${groupId}?fecha=${dateStr}`} style={{ color: "#5B1542", fontWeight: 700 }}>Planificarla →</Link>
            </div>
          )}
        </section>

        <section style={box}>
          <h2 style={h2}>1. ¿Qué enseñaste hoy?</h2>
          <label style={lbl}>Objetivo de la sesión
            <input name="objective" defaultValue={session?.objective ?? ""} placeholder="Ej: Mejorar el control del balón en espacios reducidos" style={inp} />
          </label>
          <label style={lbl}>Contenido y ejercicios
            <textarea name="taught" rows={3} defaultValue={session?.taught ?? ""} placeholder="Ej: Calentamiento dinámico, conducción con ambos pies, juego aplicado, vuelta a la calma" style={inp} />
          </label>
          <label style={lbl}>Observaciones generales (opcional)
            <textarea name="notes" rows={2} defaultValue={session?.notes ?? ""} style={inp} />
          </label>
        </section>

        <section style={box}>
          <h2 style={h2}>2. Asistencia y aprendizaje de cada niño</h2>
          {kids.length === 0 && <p style={{ color: "#94a3b8" }}>No hay niños inscritos en este grupo.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {kids.map((k) => {
              const a = byClient.get(k.clientId);
              const current = a?.status ?? "PRESENTE";
              return (
                <div key={k.clientId} style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: "0.7rem 0.9rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    <strong style={{ color: "#1e293b" }}>{k.client.fullName}</strong>
                    <div style={{ display: "flex", gap: 10, fontSize: "0.85rem" }}>
                      {(["PRESENTE", "AUSENTE", "JUSTIFICADO"] as const).map((s) => (
                        <label key={s} style={{ display: "flex", gap: 4, alignItems: "center" }}>
                          <input type="radio" name={`status_${k.clientId}`} value={s} defaultChecked={current === s} />
                          {s === "PRESENTE" ? "Presente" : s === "AUSENTE" ? "Ausente" : "Justificado"}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8, marginTop: 8 }}>
                    <input name={`learned_${k.clientId}`} defaultValue={a?.learned ?? ""} placeholder="Qué aprendió hoy" style={inp} />
                    <input name={`strengthen_${k.clientId}`} defaultValue={a?.toStrengthen ?? ""} placeholder="Qué necesita fortalecer" style={inp} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <button type="submit" style={{ background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 14, padding: "1rem", fontSize: "1.05rem", fontWeight: 800, cursor: "pointer" }}>
          ✓ Guardar sesión
        </button>
      </form>
    </div>
  );
}

const box: React.CSSProperties = { background: "#fff", borderRadius: 16, padding: "1.1rem 1.25rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: 10 };
const h2: React.CSSProperties = { margin: 0, fontSize: "1rem", color: "#3d0f30" };
const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.55rem 0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
