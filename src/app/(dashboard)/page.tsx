import { prisma } from "@/lib/prisma";
import { money, monthWeeks } from "@/lib/weeks";
import { IncomeComparisonChart } from "@/components/income-comparison-chart";
import { MonthlyIncomeTable } from "@/components/monthly-income-table";
import { saveMonthlyIncomeOverrides } from "./actions";
import { auth } from "@/lib/auth";
import { ENROLLMENT_GOAL, getDashboardData } from "@/lib/dashboard";
import { BRAND, Card, GoalRing, GrowthChart, KpiCard, ProgramDonut, whenLabel } from "@/components/dashboard-widgets";
import Link from "next/link";

function shortMoney(n: number) {
  return n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1).replace(".0", "")}M` : money(n);
}

const MONTH_LABELS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export default async function HomePage() {
  const today = new Date();
  const currentYear = today.getFullYear();

  const PROGRAMS = [
    { key: "DESQBRO_BEBES", label: "desQbro Bebés" },
    { key: "DESQBRO_AQUA", label: "desQbro AQUA" },
    { key: "GUAGUAS_SOCCER", label: "Güipas Soccer" },
  ] as const;
  const PLAN_TYPES = [
    { key: "MENSUAL", label: "Mensual" },
    { key: "TRIMESTRAL", label: "Trimestral" },
    { key: "SEMESTRAL", label: "Semestral" },
  ] as const;

  const weeks = monthWeeks(today.getFullYear(), today.getMonth());
  const monthStart = weeks[0].start;

  const session = await auth();
  const [dash, planByProgramCounts, recentPayments] = await Promise.all([
    getDashboardData(),
    Promise.all(
      PROGRAMS.flatMap((p) =>
        PLAN_TYPES.map(async (pt) => ({
          program: p.key,
          planType: pt.key,
          count: await prisma.programSubscription.count({
            where: { program: p.key, planType: pt.key, status: { not: "INACTIVO" } },
          }),
        }))
      )
    ),
    prisma.payment.findMany({
      where: { status: "PAGADO", paidAt: { gte: monthStart } },
      select: { amount: true, paidAt: true, subscription: { select: { program: true } } },
    }),
  ]);
  const monthInProgress = today.getDate() < new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const firstName = (session?.user?.name ?? "").trim().split(/\s+/)[0] || "equipo";

  const [yearPayments, overrides] = await Promise.all([
    prisma.payment.findMany({
      where: { status: "PAGADO", paidAt: { gte: new Date(currentYear, 0, 1), lt: new Date(currentYear + 1, 0, 1) } },
      select: { amount: true, paidAt: true, subscription: { select: { program: true } } },
    }),
    prisma.monthlyIncomeOverride.findMany({ where: { year: currentYear } }),
  ]);

  const computedMonthly = (program: string, monthIdx: number) =>
    yearPayments
      .filter((p) => p.paidAt && p.paidAt.getMonth() === monthIdx && p.subscription.program === program)
      .reduce((sum, p) => sum + Number(p.amount), 0);

  const overrideMonthly = (program: string, monthIdx: number) =>
    overrides.find((o) => o.program === program && o.month === monthIdx + 1)?.amount;

  const mergedMonthly = (program: string, monthIdx: number) => {
    const override = overrideMonthly(program, monthIdx);
    return override !== undefined ? Number(override) : computedMonthly(program, monthIdx);
  };

  const chartData = MONTH_LABELS.map((_, monthIdx) => ({
    DESQBRO_BEBES: mergedMonthly("DESQBRO_BEBES", monthIdx),
    DESQBRO_AQUA: mergedMonthly("DESQBRO_AQUA", monthIdx),
    GUAGUAS_SOCCER: mergedMonthly("GUAGUAS_SOCCER", monthIdx),
  }));

  const weeklyIncome = (weekStart: Date, weekEndInclusive: Date, program?: string) => {
    const weekEndExclusive = new Date(weekEndInclusive);
    weekEndExclusive.setDate(weekEndExclusive.getDate() + 1);
    return recentPayments
      .filter((p) => p.paidAt && p.paidAt >= weekStart && p.paidAt < weekEndExclusive && (!program || p.subscription.program === program))
      .reduce((sum, p) => sum + Number(p.amount), 0);
  };

  const planCount = (program: string, planType: string) =>
    planByProgramCounts.find((c) => c.program === program && c.planType === planType)?.count ?? 0;

  return (
    <div>
      <div
        style={{
          background: `linear-gradient(120deg, ${BRAND.plum} 0%, #7D1F83 100%)`,
          borderRadius: 20,
          padding: "1.4rem 1.6rem",
          color: "#fff",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div aria-hidden style={{ position: "absolute", right: 18, top: 6, fontSize: "4.5rem", opacity: 0.18 }}>⚽🏊</div>
        <h1 style={{ margin: 0, fontSize: "1.8rem" }}>¡Hola, {firstName}!</h1>
        <p style={{ margin: "4px 0 10px", opacity: 0.9 }}>
          Aquí tienes el resumen de tu club · {today.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}
        </p>
        <span style={{ display: "inline-block", background: BRAND.lime, color: BRAND.plum, fontWeight: 700, borderRadius: 999, padding: "0.25rem 0.85rem", fontSize: "0.8rem" }}>
          desQbro: jugar, aprender y transformar
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginTop: 16 }}>
        <KpiCard
          icon="👥"
          color="#1C6FA8"
          tint="#dbeafe"
          value={String(dash.activeKids)}
          label="Niños activos"
          sub={dash.kidsDelta === null ? "Historial desde sep. 2026" : `${dash.kidsDelta >= 0 ? "↑ +" : "↓ "}${dash.kidsDelta} vs inicio de mes`}
          subTone={dash.kidsDelta === null ? "neutral" : dash.kidsDelta >= 0 ? "up" : "down"}
        />
        <KpiCard
          icon="💵"
          color="#15803d"
          tint="#dcfce7"
          value={shortMoney(dash.incomeNow)}
          label="Ingresos del mes"
          sub={
            dash.incomeDeltaPct === null
              ? "Sin mes anterior para comparar"
              : `${dash.incomeDeltaPct >= 0 ? "↑ +" : "↓ "}${dash.incomeDeltaPct.toFixed(0)}% vs mes anterior${monthInProgress ? " completo (mes en curso)" : ""}`
          }
          subTone={dash.incomeDeltaPct === null || monthInProgress ? "neutral" : dash.incomeDeltaPct >= 0 ? "up" : "down"}
        />
        <KpiCard
          icon="🔄"
          color="#7D1F83"
          tint="#f3e8ff"
          value={`${dash.vigentesPct}%`}
          label="Planes vigentes"
          sub={`${dash.vigentes} al día · ${dash.vencidos} vencidos`}
          subTone={dash.vencidos > 0 ? "down" : "up"}
        />
        <KpiCard
          icon="⏳"
          color="#d97706"
          tint="#fef3c7"
          value={String(dash.porVencer)}
          label="Vencen en 15 días"
          sub="Anticipa las renovaciones"
        />
      </div>

      <div className="two-col-stack" style={{ gridTemplateColumns: "1.5fr 1fr", marginTop: 16 }}>
        <Card title="Crecimiento del club" icon="📊">
          <GrowthChart data={dash.growth} />
        </Card>
        <Card title="Por programa" icon="🧩">
          <ProgramDonut items={dash.byProgram} kids={dash.activeKids} />
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginTop: 16, alignItems: "start" }}>
        <Card title="Indicadores clave" icon="⭐">
          {[
            { icon: "🏅", value: String(dash.nuevasInscripciones), label: "Nuevas inscripciones del mes" },
            { icon: "🔄", value: String(dash.renovaciones), label: "Renovaciones del mes" },
            { icon: "💳", value: shortMoney(dash.carteraTotal), label: `Cartera por cobrar (${dash.carteraCount} pagos)` },
            { icon: "📝", value: String(dash.reservasNuevas), label: "Reservas por atender" },
            { icon: "🌞", value: String(dash.vacacionalPendientes), label: "Vacacional pendientes de pago" },
          ].map((row) => (
            <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "0.5rem 0", borderTop: "1px solid #f1f5f9" }}>
              <span aria-hidden style={{ fontSize: "1.3rem", width: 28, textAlign: "center" }}>{row.icon}</span>
              <strong style={{ fontSize: "1.15rem", color: BRAND.plumDark, minWidth: 56 }}>{row.value}</strong>
              <span style={{ fontSize: "0.82rem", color: "#475569" }}>{row.label}</span>
            </div>
          ))}
        </Card>

        <Card
          title="Actividad reciente"
          icon="⚡"
          right={<Link href="/reportes" style={{ fontSize: "0.78rem", color: BRAND.plum, fontWeight: 700, textDecoration: "none" }}>Ver reportes →</Link>}
        >
          {dash.activity.length === 0 && <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: 0 }}>Aún no hay actividad.</p>}
          {dash.activity.map((a) => (
            <div key={a.id} style={{ display: "flex", gap: 10, padding: "0.5rem 0", borderTop: "1px solid #f1f5f9" }}>
              <span
                aria-hidden
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.9rem",
                  background: a.kind === "pago" ? "#dcfce7" : a.kind === "baja" ? "#fee2e2" : a.kind === "alta" ? "#dbeafe" : "#fef3c7",
                }}
              >
                {a.kind === "pago" ? "💵" : a.kind === "baja" ? "👋" : a.kind === "alta" ? "🎉" : a.kind === "vacacional" ? "🌞" : "📝"}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: "0.85rem", fontWeight: 600, color: BRAND.plumDark }}>{a.title}</div>
                <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{a.detail}</div>
                <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>{whenLabel(a.at, today)}</div>
              </div>
            </div>
          ))}
        </Card>

        <Card title="Metas del club" icon="🎯">
          {(() => {
            const goalTotal = ENROLLMENT_GOAL * dash.byProgram.length;
            const reached = dash.byProgram.reduce((s, p) => s + Math.min(p.count, ENROLLMENT_GOAL), 0);
            const pct = (reached / goalTotal) * 100;
            const recaudoOk = dash.realisticGoal > 0 && dash.incomeNow >= dash.realisticGoal;
            return (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                  <GoalRing percent={pct} label="Avance de matrícula" />
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.82rem", color: "#334155", flex: 1, minWidth: 160 }}>
                    {dash.byProgram.map((p) => (
                      <div key={p.key} style={{ display: "flex", gap: 8 }}>
                        <span aria-hidden>{p.count >= ENROLLMENT_GOAL ? "✅" : "⬜"}</span>
                        <span>
                          {p.label}: <strong>{p.count}</strong> de {ENROLLMENT_GOAL}
                        </span>
                      </div>
                    ))}
                    <div style={{ display: "flex", gap: 8 }}>
                      <span aria-hidden>{recaudoOk ? "✅" : "⬜"}</span>
                      {dash.realisticGoal > 0 ? (
                        <span>
                          Recaudo: <strong>{shortMoney(dash.incomeNow)}</strong> de {shortMoney(dash.realisticGoal)}
                        </span>
                      ) : (
                        <Link href="/reportes" style={{ color: BRAND.plum, textDecoration: "none" }}>
                          Define la meta de recaudo del mes
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 12, background: "#f7fee7", border: "1px solid #d9f99d", borderRadius: 12, padding: "0.6rem 0.8rem", fontSize: "0.8rem", color: "#3f6212" }}>
                  <strong>🏆 ¡Vamos por más!</strong> {pct >= 100 ? "Cumplimos la meta de matrícula." : `Avance de matrícula: ${Math.round(pct)}% de la meta.`}
                </div>
              </>
            );
          })()}
        </Card>
      </div>

      <div
        style={{
          background: BRAND.plum,
          color: "#fff",
          borderRadius: 16,
          padding: "0.9rem 1.3rem",
          marginTop: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontStyle: "italic", fontWeight: 600 }}>desQbro: una plataforma que impulsa el desarrollo integral de la niñez</div>
        <div style={{ display: "flex", gap: 18, fontSize: "0.75rem", textAlign: "center" }}>
          {[["⚽", "Fútbol"], ["🏊", "Natación"], ["🌱", "Desarrollo"], ["👨‍👩‍👧", "Comunidad"]].map(([icon, label]) => (
            <div key={label}>
              <div style={{ fontSize: "1.3rem" }}>{icon}</div>
              {label}
            </div>
          ))}
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginTop: 36, marginBottom: 0, color: BRAND.plumDark }}>Detalle de planes e ingresos</h2>
      <h2 style={{ fontSize: "1.05rem", marginTop: 28, marginBottom: 12, color: "#3d0f30" }}>Niños por programa y tipo de plan</h2>
      <div className="table-scroll" style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Programa</th>
              {PLAN_TYPES.map((pt) => (
                <th key={pt.key} style={{ ...th, textAlign: "center" }}>
                  {pt.label}
                </th>
              ))}
              <th style={{ ...th, textAlign: "center" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {PROGRAMS.map((p) => {
              const rowTotal = PLAN_TYPES.reduce((sum, pt) => sum + planCount(p.key, pt.key), 0);
              return (
                <tr key={p.key} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={{ ...td, fontWeight: 600, color: "#3d0f30" }}>{p.label}</td>
                  {PLAN_TYPES.map((pt) => (
                    <td key={pt.key} style={{ ...td, textAlign: "center" }}>
                      {planCount(p.key, pt.key)}
                    </td>
                  ))}
                  <td style={{ ...td, textAlign: "center", fontWeight: 700 }}>{rowTotal}</td>
                </tr>
              );
            })}
            <tr style={{ borderTop: "2px solid #cbd5e1", background: "#f8fafc" }}>
              <td style={{ ...td, fontWeight: 700, color: "#3d0f30" }}>Total</td>
              {PLAN_TYPES.map((pt) => (
                <td key={pt.key} style={{ ...td, textAlign: "center", fontWeight: 700 }}>
                  {PROGRAMS.reduce((sum, p) => sum + planCount(p.key, pt.key), 0)}
                </td>
              ))}
              <td style={{ ...td, textAlign: "center", fontWeight: 700 }}>
                {PROGRAMS.reduce((sum, p) => sum + PLAN_TYPES.reduce((s, pt) => s + planCount(p.key, pt.key), 0), 0)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.05rem", marginTop: 28, marginBottom: 12, color: "#3d0f30" }}>
        Ingresos por semana y programa · {today.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}
      </h2>
      <div className="table-scroll" style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Semana</th>
              {PROGRAMS.map((p) => (
                <th key={p.key} style={{ ...th, textAlign: "right" }}>
                  {p.label}
                </th>
              ))}
              <th style={{ ...th, textAlign: "right" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map(({ start, end }, i) => {
              const rowTotal = weeklyIncome(start, end);
              return (
                <tr key={start.toISOString()} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>
                    Semana {i + 1} · {start.toLocaleDateString("es-CO", { day: "numeric", month: "short" })} - {end.toLocaleDateString("es-CO", { day: "numeric", month: "short" })}
                  </td>
                  {PROGRAMS.map((p) => (
                    <td key={p.key} style={{ ...td, textAlign: "right" }}>
                      {money(weeklyIncome(start, end, p.key))}
                    </td>
                  ))}
                  <td style={{ ...td, textAlign: "right", fontWeight: 700 }}>{money(rowTotal)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.05rem", marginTop: 28, marginBottom: 12, color: "#3d0f30" }}>
        Comparativo de ingresos por programa · {currentYear}
      </h2>
      <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)", padding: "1.25rem" }}>
        <IncomeComparisonChart data={chartData} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20, flexWrap: "wrap", gap: 8 }}>
        <h3 style={{ fontSize: "0.95rem", margin: 0, color: "#3d0f30" }}>Resumen mensual por programa</h3>
        <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: 0 }}>
          Los meses con pagos registrados en el sistema se calculan automáticamente; puedes corregir cualquier valor y guardar.
        </p>
      </div>
      <MonthlyIncomeTable
        programs={PROGRAMS.map((p) => ({ key: p.key, label: p.label }))}
        year={currentYear}
        initialValues={Object.fromEntries(
          PROGRAMS.map((p) => [p.key, MONTH_LABELS.map((_, monthIdx) => mergedMonthly(p.key, monthIdx))])
        )}
        action={saveMonthlyIncomeOverrides}
      />
    </div>
  );
}

const th: React.CSSProperties = { padding: "0.75rem 1rem", fontWeight: 600, color: "#334155" };
const td: React.CSSProperties = { padding: "0.75rem 1rem", color: "#3d0f30" };
