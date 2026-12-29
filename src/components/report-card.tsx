import { prisma } from "@/lib/prisma";
import type { Program } from "@/generated/prisma/client";
import { areaRatio, levelName, overallRatio, parseScores, periodLabel, periodRange, previousPeriod, TEMPLATES } from "@/lib/evaluation";

function age(birth: Date) {
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth() - (now.getDate() < birth.getDate() ? 1 : 0);
  return months < 24 ? `${months} meses` : `${Math.floor(months / 12)} años`;
}

// Asistencia del trimestre en las clases del programa (las faltas con excusa no restan)
async function attendanceOf(clientId: string, program: Program, period: string) {
  const list = await prisma.attendance.findMany({
    where: { clientId, classSession: { date: periodRange(period), classGroup: { program } } },
    select: { status: true },
  });
  const present = list.filter((a) => a.status === "PRESENTE").length;
  const counted = present + list.filter((a) => a.status === "AUSENTE").length;
  return { present, counted, excused: list.length - counted, pct: counted ? Math.round((present / counted) * 100) : null };
}

type Take = { period: string; weightKg: number | null; heightCm: number | null };

// Avance por trimestre: una barra por cada toma y cuánto creció frente a la anterior
function Growth({ label, unit, field, quarters, takes }: { label: string; unit: string; field: "weightKg" | "heightCm"; quarters: string[]; takes: Take[] }) {
  const values = quarters.map((q) => takes.find((t) => t.period === q)?.[field] ?? null);
  const max = Math.max(0, ...values.map((v) => v ?? 0));
  const first = values.find((v) => v != null) ?? null;
  const last = [...values].reverse().find((v) => v != null) ?? null;
  const n = (v: number) => (Math.round(v * 10) / 10).toLocaleString("es-CO");
  const sign = (v: number) => (v > 0 ? "+" : "") + n(v);
  return (
    <div className="carne-chart">
      <div className="carne-chart-head">
        <b>{label}</b>
        {values.filter((v) => v != null).length > 1 && <span>{sign(last! - first!)} {unit} en el periodo</span>}
      </div>
      <div className="carne-cols">
        {quarters.map((q, i) => {
          const v = values[i];
          const before = values.slice(0, i).reverse().find((x) => x != null);
          return (
            <div key={q} className="carne-col">
              <span className="carne-diff">{v != null && before != null ? sign(v - before) : "\u00a0"}</span>
              <b>{v != null ? `${n(v)} ${unit}` : "—"}</b>
              <div className="carne-col-track">{v != null && <div style={{ height: `${(v / max) * 100}%` }} />}</div>
              <small>{periodLabel(q).replace(" – 20", " ")}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export async function ReportCard({ evaluationId }: { evaluationId: string }) {
  const ev = await prisma.evaluation.findUnique({
    where: { id: evaluationId },
    include: { client: { include: { photo: true, enrollments: { include: { classGroup: { select: { program: true, category: true } } } } } } },
  });
  if (!ev) return null;
  const t = TEMPLATES[ev.program];
  if (!t) return null;
  const scores = parseScores(ev.scores);
  const prev = await prisma.evaluation.findUnique({ where: { clientId_program_period: { clientId: ev.clientId, program: ev.program, period: previousPeriod(ev.period) } } });
  const total = overallRatio(t, scores);
  const before = prev?.published ? overallRatio(t, parseScores(prev.scores)) : null;
  const diff = total != null && before != null ? Math.round(total * 100) - Math.round(before * 100) : null;
  const category = ev.client.enrollments.find((e) => e.classGroup.program === ev.program)?.classGroup.category;
  const objectives = (ev.objectives ?? "").split("\n").map((o) => o.trim()).filter(Boolean);
  const first = ev.client.fullName.split(/\s+/)[0];
  const attendance = await attendanceOf(ev.clientId, ev.program, ev.period);
  const prevAttendance = await attendanceOf(ev.clientId, ev.program, previousPeriod(ev.period));
  const attDiff = attendance.pct != null && prevAttendance.pct != null ? attendance.pct - prevAttendance.pct : null;
  // Las últimas cuatro tomas trimestrales, hasta la de este carné
  const quarters = [ev.period];
  while (quarters.length < 4) quarters.unshift(previousPeriod(quarters[0]));
  const takes = await prisma.measurement.findMany({ where: { clientId: ev.clientId, period: { in: quarters } } });

  return (
    <article className="carne">
      <header className="carne-header">
        <div className="carne-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpeg" alt="desQbro" />
        </div>
        <div className="carne-brand">
          <strong>{t.name}</strong>
          <span>{t.subtitle}</span>
        </div>
        <div className="carne-title">
          <strong>Carné de Progreso</strong>
          <span>Pequeños pasos, grandes logros</span>
        </div>
        <div className="carne-period">
          <span>Evaluación trimestral</span>
          <strong>{periodLabel(ev.period)}</strong>
        </div>
      </header>

      <div className="carne-top">
        <div className="carne-child">
          {ev.client.photo?.data ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ev.client.photo.data} alt={ev.client.fullName} />
          ) : (
            <div className="carne-nophoto">{first[0]}</div>
          )}
          <strong>{ev.client.fullName}</strong>
          {category && <span>Categoría: {category}</span>}
          <span>Edad: {age(ev.client.birthDate)}</span>
        </div>
        <div className="carne-areas">
          {t.areas.map((a) => {
            const r = areaRatio(t, a, scores);
            const pct = r == null ? 0 : Math.round(r * 100);
            return (
              <section key={a.key} className="carne-area" style={{ borderColor: `${a.color}33`, background: `${a.color}0a` }}>
                <div className="carne-area-head" style={{ background: `${a.color}1f` }}>
                  <span style={{ fontSize: "1.5rem" }}>{a.icon}</span>
                  <div>
                    <strong style={{ color: a.color }}>{a.title}</strong>
                    <small>{a.subtitle}</small>
                  </div>
                </div>
                <div className="carne-ring" style={{ background: `conic-gradient(${a.color} ${pct}%, #d9dce3 0)` }}>
                  <div style={{ color: a.color, fontSize: t.percent ? "1.6rem" : "0.85rem" }}>{r == null ? "—" : t.percent ? `${pct}%` : levelName(t, r)}</div>
                </div>
                <ul>
                  {a.items.map((item, i) => {
                    const v = scores[`${a.key}.${i}`];
                    return (
                      <li key={item}>
                        <span className="carne-check" style={{ background: a.color }}>✓</span>
                        <span>
                          {item}
                          {v ? <small> · {t.levels[v - 1]}</small> : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      <div className="carne-extra">
        <section className="carne-attendance">
          <strong>📅 Asistencia del trimestre</strong>
          {attendance.pct == null ? (
            <p>Sin clases registradas en este trimestre.</p>
          ) : (
            <>
              <div className="carne-big">
                {attendance.pct}%
                {attDiff != null && <span>{attDiff >= 0 ? "↑ +" : "↓ "}{attDiff}%</span>}
              </div>
              <div className="carne-bar"><div style={{ width: `${attendance.pct}%` }} /></div>
              <small>
                Asistió a {attendance.present} de {attendance.counted} clases{attendance.excused ? ` · ${attendance.excused} con excusa` : ""}
              </small>
            </>
          )}
        </section>
        <section className="carne-growth">
          <strong>📏 Crecimiento por trimestre</strong>
          <div className="carne-measures">
            <Growth label="Talla" unit="cm" field="heightCm" quarters={quarters} takes={takes} />
            <Growth label="Peso" unit="kg" field="weightKg" quarters={quarters} takes={takes} />
          </div>
        </section>
      </div>

      <div className="carne-bottom">
        <section className="carne-summary">
          <strong>📈 Resumen general</strong>
          <div className="carne-total">
            {total == null ? "—" : t.percent ? `${Math.round(total * 100)}%` : levelName(t, total)}
            {t.percent && diff != null && <span style={{ color: diff >= 0 ? "#9be15d" : "#ffb4a2" }}>{diff >= 0 ? "↑ +" : "↓ "}{diff}%</span>}
          </div>
          {t.percent && before != null && <small>vs. trimestre anterior ({Math.round(before * 100)}%)</small>}
          <div className="carne-badge">{diff != null && diff > 0 ? "¡Excelente progreso!" : "¡Sigue creciendo!"}</div>
        </section>
        <section className="carne-comment">
          <strong>💬 Comentario del formador</strong>
          <p>{ev.comment || "Sin comentario."}</p>
          <div className="carne-sign">
            <b>¡Seguimos creciendo juntos!</b>
            <span>
              <i>{ev.authorName}</i>
              <small>Formador deportivo</small>
            </span>
          </div>
        </section>
        <section className="carne-goals">
          <strong>🎯 Próximos objetivos</strong>
          {objectives.length ? <ul>{objectives.map((o) => <li key={o}>⭐ <span>{o}</span></li>)}</ul> : <p>Por definir.</p>}
        </section>
      </div>

      <footer className="carne-footer">
        <span>🏆 En desQbro creemos en el talento, pero, sobre todo, en el <em>proceso.</em></span>
        <span><strong>{t.name}</strong>Formando para la vida</span>
      </footer>
    </article>
  );
}

// Carnés publicados de un niño (para la familia)
export async function ProgressCards({ clientId }: { clientId: string }) {
  const list = await prisma.evaluation.findMany({ where: { clientId, published: true }, orderBy: [{ period: "desc" }], select: { id: true, program: true, period: true } });
  if (!list.length) return <p style={{ color: "#64748b" }}>Tu primer Carné de Progreso aparecerá aquí cuando el formador lo publique.</p>;
  const latest = list.filter((e, i) => list.findIndex((x) => x.program === e.program) === i);
  const older = list.filter((e) => !latest.includes(e));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, margin: "12px 0" }}>
      {latest.map((e) => <ReportCard key={e.id} evaluationId={e.id} />)}
      {older.map((e) => (
        <details key={e.id}>
          <summary style={{ cursor: "pointer", color: "#1C6FA8", fontWeight: 600 }}>{TEMPLATES[e.program]?.name} · {periodLabel(e.period)}</summary>
          <ReportCard evaluationId={e.id} />
        </details>
      ))}
    </div>
  );
}
