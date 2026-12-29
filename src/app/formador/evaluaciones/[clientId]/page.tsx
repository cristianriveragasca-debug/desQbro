import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { bogotaToday, getCoachContext, groupsWhere } from "@/lib/coach";
import { currentPeriod, isPeriod, parseScores, periodLabel, TEMPLATES } from "@/lib/evaluation";
import { ReportCard } from "@/components/report-card";
import { PrintButton } from "@/components/print-button";
import type { Program } from "@/generated/prisma/client";
import { saveEvaluation } from "../../evaluation-actions";

export default async function EvaluatePage({ params, searchParams }: { params: Promise<{ clientId: string }>; searchParams: Promise<{ programa?: string; periodo?: string; saved?: string }> }) {
  const { clientId } = await params;
  const { programa, periodo, saved } = await searchParams;
  const ctx = await getCoachContext();
  const t = TEMPLATES[programa ?? ""];
  if (!t) redirect("/formador/evaluaciones");
  const period = isPeriod(periodo) ? periodo : currentPeriod(bogotaToday().date);
  const enrolled = await prisma.enrollment.findFirst({
    where: { clientId, classGroup: { ...groupsWhere(ctx), program: t.program as Program } },
    include: { client: { select: { fullName: true } } },
  });
  if (!enrolled) redirect("/formador/evaluaciones");
  const ev = await prisma.evaluation.findUnique({ where: { clientId_program_period: { clientId, program: t.program as Program, period } } });
  const scores = parseScores(ev?.scores);
  const measure = await prisma.measurement.findUnique({ where: { clientId_period: { clientId, period } } });

  return (
    <div>
      <div className="no-print">
        <Link href={`/formador/evaluaciones?periodo=${period}`} style={{ color: "#5B1542", fontSize: "0.85rem", fontWeight: 600 }}>← Evaluaciones</Link>
        <h1 style={{ color: "#3d0f30", marginBottom: 4 }}>{enrolled.client.fullName}</h1>
        <p style={{ color: "#64748b", marginTop: 0 }}>{t.name} · {periodLabel(period)} · {ev?.published ? "Publicado a la familia" : "Sin publicar"}</p>
        {saved && <div style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 10, marginBottom: 10, fontWeight: 600 }}>✓ Evaluación guardada.</div>}

        <form action={saveEvaluation} key={`${period}-${ev?.id}-${measure?.updatedAt.getTime()}`} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input type="hidden" name="clientId" value={clientId} />
          <input type="hidden" name="program" value={t.program} />
          <input type="hidden" name="period" value={period} />
          {t.areas.map((a) => (
            <section key={a.key} style={{ ...box, borderTop: `5px solid ${a.color}` }}>
              <strong style={{ color: a.color }}>{a.icon} {a.title}</strong>
              {a.items.map((item, i) => (
                <label key={item} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: "0.9rem" }}>
                  <span>{item}</span>
                  <select name={`${a.key}.${i}`} defaultValue={scores[`${a.key}.${i}`] ?? ""} style={{ ...inp, width: 170 }}>
                    <option value="">Sin calificar</option>
                    {t.levels.map((l, n) => <option key={l} value={n + 1}>{t.percent ? `${n + 1} · ${l}` : l}</option>)}
                  </select>
                </label>
              ))}
            </section>
          ))}
          <section style={box}>
            <strong style={{ color: "#3d0f30" }}>📏 Peso y talla · toma de {periodLabel(period)}</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
              <label style={lbl}>Peso (kg)<input name="weightKg" type="number" step="0.1" min={2} max={150} defaultValue={measure?.weightKg ?? ""} style={inp} /></label>
              <label style={lbl}>Talla (cm)<input name="heightCm" type="number" step="0.1" min={40} max={220} defaultValue={measure?.heightCm ?? ""} style={inp} /></label>
            </div>
            <small style={{ color: "#64748b" }}>Una sola toma por trimestre: vale para todos los programas del niño.</small>
            <small style={{ color: "#64748b" }}>La asistencia del trimestre se calcula sola con lo que registras en cada clase.</small>
          </section>
          <section style={box}>
            <label style={lbl}>Comentario para la familia
              <textarea name="comment" rows={4} maxLength={600} defaultValue={ev?.comment ?? ""} style={inp} placeholder="Ej: Ha mostrado un gran compromiso y mejora en..." />
            </label>
            <label style={lbl}>Próximos objetivos (uno por línea, máximo 3)
              <textarea name="objectives" rows={3} maxLength={400} defaultValue={ev?.objectives ?? ""} style={inp} />
            </label>
          </section>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" name="publish" value="0" style={{ ...btn, background: "#fff", border: "2px solid #5B1542", color: "#5B1542" }}>Guardar borrador</button>
            <button type="submit" name="publish" value="1" style={{ ...btn, background: "#C1F600", border: "2px solid #C1F600", color: "#3d0f30" }}>✓ Publicar a la familia</button>
          </div>
        </form>
      </div>

      {ev && (
        <div style={{ marginTop: 20 }}>
          <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h2 style={{ margin: 0, color: "#3d0f30", fontSize: "1.05rem" }}>Vista del carné</h2>
            <PrintButton label="🖨 Imprimir carné" />
          </div>
          <ReportCard evaluationId={ev.id} />
        </div>
      )}
    </div>
  );
}

const box: React.CSSProperties = { background: "#fff", borderRadius: 14, padding: "0.9rem 1.1rem", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: 8 };
const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.5rem 0.65rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.88rem", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const btn: React.CSSProperties = { flex: "1 1 200px", borderRadius: 14, padding: "0.9rem", fontSize: "1rem", fontWeight: 800, cursor: "pointer" };
