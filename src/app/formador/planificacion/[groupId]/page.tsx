import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { bogotaToday, canAccessGroup, getCoachContext } from "@/lib/coach";
import { CONTENT_TYPES } from "@/lib/session-plan";
import { DrillBoard } from "@/components/drill-board";
import { PrintButton } from "@/components/print-button";
import { saveSessionPlan } from "../../actions";

export default async function PlanSessionPage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ fecha?: string; saved?: string }> }) {
  const { groupId } = await params;
  const { fecha, saved } = await searchParams;
  const ctx = await getCoachContext();
  if (!(await canAccessGroup(ctx, groupId))) redirect("/formador");
  const dateStr = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : bogotaToday().iso;
  const date = new Date(`${dateStr}T00:00:00`);
  const group = await prisma.classGroup.findUnique({ where: { id: groupId }, include: { _count: { select: { enrollments: true } } } });
  if (!group) notFound();
  const plan = await prisma.sessionPlan.findUnique({ where: { classGroupId_date: { classGroupId: groupId, date } } });
  const previous = await prisma.sessionPlan.count({
    where: { classGroupId: groupId, date: { lt: date }, OR: [{ objective: { not: null } }, { main: { not: null } }] },
  });
  const weekly: Record<string, string | null | undefined> = { FISICO_MOTRIZ: plan?.fisico, TECNICA: plan?.tecnica, TACTICA: plan?.tactica, TEORICA: plan?.teorica };
  const total = (plan?.warmupMin ?? 0) + (plan?.mainMin ?? 0) + (plan?.cooldownMin ?? 0);

  const sections = [
    { key: "warmup", title: "CALENTAMIENTO", ph: "Ej: Charla breve, circuito de relevos, movilidad", v: plan?.warmup, m: plan?.warmupMin, g: plan?.warmupGraphic },
    { key: "main", title: "PARTE CENTRAL", ph: "Ej: 1. Conducción hasta el platillo · 2. Juego 1 vs 1 · 3. Fútbol reducido 3 vs 3", v: plan?.main, m: plan?.mainMin, g: plan?.mainGraphic },
    { key: "cooldown", title: "VUELTA A LA CALMA", ph: "Ej: Estiramiento, charla de cierre", v: plan?.cooldown, m: plan?.cooldownMin, g: plan?.cooldownGraphic },
  ];

  return (
    <div>
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <Link href={`/formador/planificacion?cat=${encodeURIComponent(group.category?.trim() || group.name)}`} style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Plan semanal</Link>
        <PrintButton label="🖨 Imprimir ficha" />
      </div>
      {saved && <div className="no-print" style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginBottom: 10, fontWeight: 600 }}>✓ Ficha guardada.</div>}

      <form action={saveSessionPlan} key={`${groupId}-${dateStr}`}>
        <input type="hidden" name="classGroupId" value={groupId} />
        <input type="hidden" name="date" value={dateStr} />
        <div className="sheet">
          <div className="sheet-row">
            <div className="sheet-cell" style={{ width: 150, justifyContent: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpeg" alt="desQbro" style={{ height: 46, width: "auto" }} />
            </div>
            <div className="sheet-cell" style={{ flex: 1, flexDirection: "column", justifyContent: "center", textAlign: "center", gap: 2 }}>
              <span style={{ fontSize: "0.8rem" }}>FÚTBOL FORMATIVO</span>
              <span style={{ fontSize: "1.05rem" }}>FICHA DE SESIÓN DE ENTRENAMIENTO</span>
            </div>
            <div className="sheet-cell" style={{ justifyContent: "center", minWidth: 110 }}>SESIÓN No. {previous + 1}</div>
          </div>
          <div className="sheet-row">
            <div className="sheet-cell" style={{ flex: 1 }}>CATEGORÍA: {group.category ?? group.name}</div>
            <div className="sheet-cell" style={{ flex: 1 }}>HORA: {group.startTime}</div>
            <div className="sheet-cell" style={{ flex: 1 }}>No. DEPORTISTAS: <input name="athletes" type="number" min={0} max={60} defaultValue={plan?.athletes ?? group._count.enrollments} aria-label="Número de deportistas" style={{ width: 70, padding: 4, font: "inherit", textAlign: "center" }} /></div>
          </div>
          <div className="sheet-row">
            <div className="sheet-cell" style={{ flex: 1 }}>FECHA: {date.toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })}</div>
            <div className="sheet-cell" style={{ flex: 2, flexWrap: "wrap" }}>
              CONTENIDOS:
              {Object.entries(CONTENT_TYPES).map(([k, label]) => (
                <label key={k} style={{ display: "flex", gap: 4, alignItems: "center", fontWeight: 500 }}>
                  <input type="checkbox" name="contentTypes" value={k} defaultChecked={plan?.contentTypes.includes(k) || !!weekly[k]} style={{ width: "auto" }} /> {label}
                </label>
              ))}
            </div>
          </div>
          {Object.values(weekly).some(Boolean) && (
            <div className="sheet-row">
              <div className="sheet-cell" style={{ flex: 1, flexWrap: "wrap", fontWeight: 500 }}>
                <strong>Del plan semanal:</strong>
                {Object.entries(weekly).filter(([, v]) => v).map(([k, v]) => <span key={k}>{CONTENT_TYPES[k]}: {v}.</span>)}
              </div>
            </div>
          )}
          <div className="sheet-title">OBJETIVO</div>
          <div className="sheet-row">
            <textarea className="sheet-text" name="objective" rows={2} defaultValue={plan?.objective ?? ""} placeholder="Ej: Desarrollar la coordinación con énfasis en la conducción con empeine" />
          </div>
          {sections.map((s) => (
            <div key={s.key}>
              <div className="sheet-title">{s.title}</div>
              <div className="drill-grid">
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div className="drill-head">TAREAS DEL ENTRENAMIENTO</div>
                  <textarea className="sheet-text" name={s.key} rows={8} defaultValue={s.v ?? ""} placeholder={s.ph} style={{ flex: 1 }} />
                </div>
                <div>
                  <div className="drill-head">GRÁFICA</div>
                  <div style={{ padding: 6 }}><DrillBoard name={`${s.key}Graphic`} initial={s.g} /></div>
                </div>
                <div>
                  <div className="drill-head">TIEMPO</div>
                  <div style={{ padding: 8, display: "flex", gap: 4, alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                    <input name={`${s.key}Min`} type="number" min={0} max={180} defaultValue={s.m ?? ""} aria-label={`Minutos de ${s.title}`} style={{ width: 60, padding: 4, font: "inherit", textAlign: "center" }} /> min
                  </div>
                </div>
              </div>
            </div>
          ))}
          <div className="sheet-title">OBSERVACIONES{total > 0 ? ` · Duración total ${total} min` : ""}</div>
          <div className="sheet-row">
            <textarea className="sheet-text" name="observations" rows={3} defaultValue={plan?.observations ?? ""} />
          </div>
        </div>
        <button type="submit" className="no-print" style={{ marginTop: 14, width: "100%", background: "#C1F600", color: "#3d0f30", border: "none", borderRadius: 14, padding: "1rem", fontSize: "1.05rem", fontWeight: 800, cursor: "pointer" }}>
          ✓ Guardar ficha de sesión
        </button>
      </form>
    </div>
  );
}
