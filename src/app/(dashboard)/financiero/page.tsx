import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { markAsPaid } from "./actions";
import { CASH_DISTRIBUTION, PLAN_LABEL, PLAN_MONTHS, getPlanPrice } from "@/lib/pricing";
import { EXPENSE_CATEGORY_LABEL } from "@/lib/expenses";
import { getEffectiveStatus } from "@/lib/status";
import { BRAND, Card, KpiCard } from "@/components/dashboard-widgets";
import { FinanceChart, MoneyDonut, shortMoney } from "@/components/finance-widgets";
import { DASH_PROGRAMS } from "@/lib/dashboard";

const PROGRAM_LABEL: Record<string, string> = {
  DESQBRO_BEBES: "desQbro Bebés",
  DESQBRO_AQUA: "desQbro AQUA",
  GUAGUAS_SOCCER: "Güipas Soccer",
};

const STATUS_ROW_LABEL: Record<string, string> = {
  ACTIVO: "Activo",
  VENCIDO: "Vencido",
  INACTIVO: "Inactivo",
};
const STATUS_ROW_COLOR: Record<string, { bg: string; fg: string }> = {
  ACTIVO: { bg: "#dcfce7", fg: "#166534" },
  VENCIDO: { bg: "#fee2e2", fg: "#dc2626" },
  INACTIVO: { bg: "#f1f5f9", fg: "#64748b" },
};

function monthsElapsed(from: Date, to: Date): number {
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (to.getDate() < from.getDate()) months -= 1;
  return Math.max(months, 0);
}

function money(n: number) {
  return n.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
}

export default async function FinancieroPage({
  searchParams,
}: {
  searchParams: Promise<{ programa?: string; periodo?: string }>;
}) {
  const { programa, periodo } = await searchParams;
  const selectedProgram = programa && programa in PROGRAM_LABEL ? programa : Object.keys(PROGRAM_LABEL)[0];
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const payments = await prisma.payment.findMany({
    include: { subscription: { include: { client: { select: { fullName: true } } } } },
    orderBy: { dueDate: "asc" },
  });

  let recaudadoMes = 0;
  let recaudadoTotal = 0;
  let pendiente = 0;
  let vencido = 0;
  const byProgram: Record<string, number> = {};
  const mesByProgram: Record<string, number> = {};

  for (const p of payments) {
    const amount = Number(p.amount);
    const program = p.subscription.program;
    if (p.status === "PAGADO") {
      recaudadoTotal += amount;
      byProgram[program] = (byProgram[program] ?? 0) + amount;
      if (p.paidAt && p.paidAt >= startOfMonth) {
        recaudadoMes += amount;
        mesByProgram[program] = (mesByProgram[program] ?? 0) + amount;
      }
    } else if (p.status === "PENDIENTE") {
      if (p.dueDate < today) vencido += amount;
      else pendiente += amount;
    }
  }

  const pendingPayments = payments.filter((p) => p.status === "PENDIENTE");
  const recentPaid = payments.filter((p) => p.status === "PAGADO").slice(-15).reverse();

  const expensesMes = await prisma.expense.aggregate({
    _sum: { amount: true },
    where: { date: { gte: startOfMonth } },
  });
  const egresosMes = Number(expensesMes._sum.amount ?? 0);
  const utilidadNeta = recaudadoMes - egresosMes;

  const expensesMesList = await prisma.expense.findMany({ where: { date: { gte: startOfMonth } } });
  const egresosPorCategoria: Record<string, number> = {};
  for (const e of expensesMesList) {
    egresosPorCategoria[e.category] = (egresosPorCategoria[e.category] ?? 0) + Number(e.amount);
  }
  const egresosPorCategoriaOrdenados = Object.entries(egresosPorCategoria).sort((a, b) => b[1] - a[1]);
  const maxEgresoCategoria = Math.max(...egresosPorCategoriaOrdenados.map(([, v]) => v), 1);


  // ── Centro de control financiero ─────────────────────────────────────────
  const period = periodo === "mes" || periodo === "anio" ? periodo : "12m";
  const PERIOD_LABEL: Record<string, string> = { "12m": "Últimos 12 meses", mes: "Este mes", anio: "Este año" };
  const periodStart =
    period === "mes"
      ? new Date(today.getFullYear(), today.getMonth(), 1)
      : period === "anio"
        ? new Date(today.getFullYear(), 0, 1)
        : new Date(today.getFullYear(), today.getMonth() - 11, 1);
  const spanMs = today.getTime() - periodStart.getTime();
  const prevStart = new Date(periodStart.getTime() - spanMs);

  const expenseHistory = await prisma.expense.findMany({ where: { date: { gte: new Date(today.getFullYear() - 2, 0, 1) } }, orderBy: { date: "desc" } });
  const allExpenseAgg = await prisma.expense.aggregate({ _sum: { amount: true }, _min: { date: true } });

  const paidList = payments.filter((p) => p.status === "PAGADO" && p.paidAt);
  const sumPaid = (from: Date, to: Date) => paidList.filter((p) => p.paidAt! >= from && p.paidAt! < to).reduce((a, p) => a + Number(p.amount), 0);
  const sumExp = (from: Date, to: Date) => expenseHistory.filter((e) => e.date >= from && e.date < to).reduce((a, e) => a + Number(e.amount), 0);
  const endNow = new Date(today.getTime() + 1);
  const ingresosP = sumPaid(periodStart, endNow);
  const ingresosPrev = sumPaid(prevStart, periodStart);
  const gastosP = sumExp(periodStart, endNow);
  const gastosPrev = sumExp(prevStart, periodStart);
  const utilidadP = ingresosP - gastosP;
  const utilidadPrev = ingresosPrev - gastosPrev;
  const pct = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);
  const tone = (d: number | null, goodWhenUp: boolean): "up" | "down" | "neutral" => (d === null || d === 0 ? "neutral" : (d > 0) === goodWhenUp ? "up" : "down");
  const deltaText = (d: number | null) => (d === null ? "Sin periodo anterior para comparar" : `${d > 0 ? "↑ +" : d < 0 ? "↓ " : ""}${d}% vs periodo anterior`);
  const dIng = pct(ingresosP, ingresosPrev);
  const dGas = pct(gastosP, gastosPrev);
  const dUti = utilidadPrev > 0 ? pct(utilidadP, utilidadPrev) : null;

  const monthSeries = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1);
    const end = new Date(today.getFullYear(), today.getMonth() - 10 + i, 1);
    return { month: start.getMonth(), income: sumPaid(start, end), expense: sumExp(start, end) };
  });

  const incomeByProgramP: Record<string, number> = {};
  for (const pay of paidList) {
    if (pay.paidAt! >= periodStart && pay.paidAt! < endNow) {
      incomeByProgramP[pay.subscription.program] = (incomeByProgramP[pay.subscription.program] ?? 0) + Number(pay.amount);
    }
  }
  const donutItems = DASH_PROGRAMS.map((d) => ({ key: d.key, label: d.label, color: d.color, value: incomeByProgramP[d.key] ?? 0 }));

  type Tx = { date: Date; concept: string; program: string; kind: "Ingreso" | "Gasto"; amount: number; paid: boolean };
  const txs: Tx[] = [
    ...paidList.slice(-12).map((p) => ({ date: p.paidAt!, concept: p.concept, program: PROGRAM_LABEL[p.subscription.program], kind: "Ingreso" as const, amount: Number(p.amount), paid: true })),
    ...expenseHistory.slice(0, 12).map((e) => ({ date: e.date, concept: e.concept, program: EXPENSE_CATEGORY_LABEL[e.category] ?? e.category, kind: "Gasto" as const, amount: Number(e.amount), paid: false })),
  ]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 8);

  const carteraTotal = pendiente + vencido;
  const nextDue = pendingPayments.filter((p) => p.dueDate >= today).slice(0, 4);
  const activeSubs = await prisma.programSubscription.findMany({ where: { status: { not: "INACTIVO" } }, select: { status: true, dueDate: true } });
  const alDiaPct = activeSubs.length ? Math.round((activeSubs.filter((s) => getEffectiveStatus(s.status, s.dueDate, today) === "ACTIVO").length / activeSubs.length) * 100) : 0;

  // Dinero disponible real: caja acumulada menos el dinero recibido por servicios que aún debemos prestar.
  const cajaAcumulada = recaudadoTotal - Number(allExpenseAgg._sum.amount ?? 0);


  // Caja anticipada: dinero ya recibido de planes trimestrales/semestrales
  // que corresponde a meses futuros aún no "consumidos".
  const advanceSubscriptions = await prisma.programSubscription.findMany({
    where: { planType: { in: ["TRIMESTRAL", "SEMESTRAL"] }, status: { not: "INACTIVO" } },
    include: { client: { select: { fullName: true } }, payments: { where: { status: "PAGADO" } } },
  });

  const advanceRows = advanceSubscriptions
    .map((sub) => {
      const totalPaid = sub.payments.reduce((sum, p) => sum + Number(p.amount), 0);
      const months = PLAN_MONTHS[sub.planType] ?? 1;
      const planTotal = sub.customAmount ? Number(sub.customAmount) : getPlanPrice(sub.program, sub.planType);
      const monthlyEquivalent = planTotal / months;
      const elapsed = Math.min(monthsElapsed(sub.paymentDate, today), months);
      const recognized = Math.min(monthlyEquivalent * elapsed, totalPaid);
      const advance = Math.max(totalPaid - recognized, 0);
      return {
        id: sub.id,
        fullName: sub.client.fullName,
        planType: sub.planType,
        totalPaid,
        monthlyEquivalent,
        advance,
      };
    })
    .filter((r) => r.totalPaid > 0);

  const totalAdvance = advanceRows.reduce((sum, r) => sum + r.advance, 0);
  const totalMonthlyEquivalent = advanceRows.reduce((sum, r) => sum + r.monthlyEquivalent, 0);

  // Estado de pago por programa: quién ha pagado y quién no, filtrable por programa.
  const programSubscriptions = await prisma.programSubscription.findMany({
    where: { program: selectedProgram as never },
    include: {
      client: { select: { id: true, fullName: true, phone: true } },
      payments: { orderBy: { dueDate: "desc" } },
    },
    orderBy: { client: { fullName: "asc" } },
  });

  const programRows = programSubscriptions.map((sub) => {
    const lastPaid = sub.payments.find((p) => p.status === "PAGADO") ?? null;
    const hasPending = sub.payments.some((p) => p.status === "PENDIENTE");
    const effectiveStatus = getEffectiveStatus(sub.status, sub.dueDate, today);
    return {
      subscriptionId: sub.id,
      clientId: sub.client.id,
      fullName: sub.client.fullName,
      phone: sub.client.phone,
      planType: sub.planType,
      dueDate: sub.dueDate,
      effectiveStatus,
      hasPending,
      lastPaidAmount: lastPaid ? Number(lastPaid.amount) : null,
      lastPaidAt: lastPaid?.paidAt ?? null,
    };
  });

  const paidUpToDate = programRows.filter((r) => r.effectiveStatus === "ACTIVO" && !r.hasPending);
  const withPending = programRows.filter((r) => r.hasPending);
  const overdue = programRows.filter((r) => r.effectiveStatus === "VENCIDO");

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "#1C6FA8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem" }}>💼</div>
          <div>
            <h1 style={{ margin: 0, color: BRAND.plumDark }}>Finanzas</h1>
            <p style={{ color: "#64748b", margin: "2px 0 0" }}>Controla el flujo financiero de tu club</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, background: "#fff", padding: 4, borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          {Object.entries(PERIOD_LABEL).map(([k, label]) => (
            <Link key={k} href={`/financiero?periodo=${k}`} style={{ padding: "0.4rem 0.8rem", borderRadius: 9, fontSize: "0.85rem", fontWeight: 600, textDecoration: "none", background: period === k ? "#1C6FA8" : "transparent", color: period === k ? "#fff" : "#334155" }}>
              {label}
            </Link>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 16, marginTop: 20 }}>
        <KpiCard icon="$" color="#16a34a" tint="#dcfce7" value={money(ingresosP)} label="Ingresos del periodo" sub={deltaText(dIng)} subTone={tone(dIng, true)} />
        <KpiCard icon="💳" color="#1C6FA8" tint="#dbeafe" value={money(gastosP)} label="Gastos del periodo" sub={deltaText(dGas)} subTone={tone(dGas, false)} />
        <KpiCard icon="⚖️" color="#7D1F83" tint="#f3e8ff" value={money(utilidadP)} label="Utilidad neta" sub={deltaText(dUti)} subTone={tone(dUti, true)} />
        <KpiCard icon="🤝" color="#f59e0b" tint="#fef3c7" value={money(carteraTotal)} label="Cartera pendiente" sub={vencido > 0 ? `${money(vencido)} ya vencido` : "Sin cartera vencida"} subTone={vencido > 0 ? "down" : "up"} />
      </div>

      <div style={{ marginTop: 16, borderRadius: 18, padding: "1.1rem 1.4rem", background: "linear-gradient(120deg, #3d0f30 0%, #5B1542 60%, #7D1F83 100%)", color: "#fff", display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: "0.85rem", opacity: 0.85 }}>💰 Dinero disponible real</div>
          <div style={{ fontSize: "2rem", fontWeight: 800, color: BRAND.lime }}>{money(cajaAcumulada - totalAdvance)}</div>
          <div style={{ fontSize: "0.78rem", opacity: 0.8, maxWidth: 520 }}>
            Lo que realmente puedes usar: todo lo cobrado ({money(recaudadoTotal)}) menos los egresos registrados ({money(Number(allExpenseAgg._sum.amount ?? 0))}) y menos el recaudo anticipado ({money(totalAdvance)}) que corresponde a meses que aún debes prestar.
          </div>
        </div>
        <div style={{ fontSize: "0.78rem", opacity: 0.8, textAlign: "right" }}>
          {allExpenseAgg._min.date ? `Egresos registrados desde el ${allExpenseAgg._min.date.toLocaleDateString("es-CO")}` : "Aún no hay egresos registrados"}
          <br />
          Caja acumulada: {money(cajaAcumulada)}
        </div>
      </div>

      <div className="two-col-stack" style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 16, marginTop: 16 }}>
        <Card title="Resumen financiero" icon="📈">
          <FinanceChart data={monthSeries} />
        </Card>
        <Card title="Ingresos por programa" icon="🍩" right={<span style={{ fontSize: "0.75rem", color: "#64748b" }}>{PERIOD_LABEL[period]}</span>}>
          <MoneyDonut items={donutItems} total={ingresosP} />
        </Card>
      </div>

      <div className="two-col-stack" style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 16, marginTop: 16 }}>
        <Card title="Detalle de transacciones" icon="🧾" right={<Link href="/financiero/egresos" style={{ fontSize: "0.8rem", color: "#1C6FA8", fontWeight: 600 }}>Ver egresos →</Link>}>
          <div className="table-scroll">
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ textAlign: "left", color: "#64748b" }}>
                  <th style={th}>Fecha</th>
                  <th style={th}>Concepto</th>
                  <th style={th}>Programa / categoría</th>
                  <th style={th}>Tipo</th>
                  <th style={th}>Valor</th>
                </tr>
              </thead>
              <tbody>
                {txs.length === 0 && (
                  <tr><td colSpan={5} style={{ ...td, textAlign: "center", color: "#94a3b8" }}>Sin movimientos todavía.</td></tr>
                )}
                {txs.map((t, i) => (
                  <tr key={i} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={td}>{t.date.toLocaleDateString("es-CO")}</td>
                    <td style={td}>{t.concept}</td>
                    <td style={td}>{t.program}</td>
                    <td style={{ ...td, color: t.kind === "Ingreso" ? "#16a34a" : "#dc2626", fontWeight: 700 }}>{t.kind}</td>
                    <td style={td}>{money(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Estado de cartera" icon="🤝">
          <div style={{ fontSize: "1.9rem", fontWeight: 800, color: BRAND.plumDark }}>{shortMoney(carteraTotal)}</div>
          <div style={{ color: "#64748b", fontSize: "0.85rem" }}>Pendiente por cobrar</div>
          <div style={{ background: "#e2e8f0", borderRadius: 999, height: 10, overflow: "hidden", margin: "12px 0 6px" }}>
            <div style={{ width: `${alDiaPct}%`, background: "#22a050", height: "100%" }} />
          </div>
          <div style={{ fontSize: "0.82rem", color: "#166534", fontWeight: 600 }}>✓ {alDiaPct}% de los planes al día</div>
          <div style={{ marginTop: 12, fontSize: "0.8rem", fontWeight: 700, color: "#334155" }}>Vencimientos próximos</div>
          {nextDue.length === 0 ? (
            <div style={{ fontSize: "0.82rem", color: "#94a3b8", marginTop: 4 }}>No hay cuotas por vencer.</div>
          ) : (
            nextDue.map((p) => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginTop: 6 }}>
                <span style={{ fontWeight: 700 }}>{shortMoney(Number(p.amount))}</span>
                <span style={{ color: "#64748b" }}>{p.dueDate.toLocaleDateString("es-CO", { day: "numeric", month: "short" })} · {p.subscription.client.fullName.split(" ")[0]}</span>
              </div>
            ))
          )}
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginTop: 16 }}>
        <Link href="/clientes" style={{ ...actionBtn, background: "#1C6FA8" }}>💳 Registrar pago<small>Desde la ficha del niño</small></Link>
        <Link href="/financiero/egresos" style={{ ...actionBtn, background: "#16a34a" }}>🧾 Registrar gasto<small>Nómina, escenarios, materiales…</small></Link>
        <Link href="/reportes" style={{ ...actionBtn, background: "#7D1F83" }}>📊 Reportes financieros<small>Cierre de mes y Excel</small></Link>
        <Link href="#cartera" style={{ ...actionBtn, background: "#f59e0b", color: "#3d0f30" }}>⏰ Cobrar cartera<small>Ver quién debe</small></Link>
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 36, color: BRAND.plumDark }}>Detalle por programa y caja</h2>

      <h2 id="cartera" style={{ fontSize: "1.1rem", marginTop: 32 }}>Estado de pago por programa</h2>
      <form method="get" style={{ display: "flex", gap: 12, alignItems: "flex-end", marginTop: 12, flexWrap: "wrap" }}>
        <div>
          <label style={{ display: "block", fontSize: "0.85rem", marginBottom: 6, color: "#334155" }}>Programa</label>
          <select
            name="programa"
            defaultValue={selectedProgram}
            style={{ padding: "0.5rem 0.75rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", height: 40, boxSizing: "border-box" }}
          >
            {Object.entries(PROGRAM_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          style={{ background: "#5c1a4a", color: "#fff", border: "none", padding: "0.6rem 1.25rem", borderRadius: 8, fontWeight: 700, cursor: "pointer", height: 40 }}
        >
          Ver
        </button>
      </form>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 16, marginTop: 12 }}>
        <div style={{ background: "#fff", borderRadius: 12, padding: "1rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Al día</div>
          <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#166534" }}>{paidUpToDate.length}</div>
        </div>
        <div style={{ background: "#fff", borderRadius: 12, padding: "1rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Con cuotas pendientes</div>
          <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#92400e" }}>{withPending.length}</div>
        </div>
        <div style={{ background: "#fff", borderRadius: 12, padding: "1rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Vencidos</div>
          <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#dc2626" }}>{overdue.length}</div>
        </div>
      </div>

      <div className="table-scroll" style={{ marginTop: 12, background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Cliente</th>
              <th style={th}>Teléfono</th>
              <th style={th}>Plan</th>
              <th style={th}>Último pago</th>
              <th style={th}>Vence</th>
              <th style={th}>Estado</th>
              <th style={th}>Cuotas pendientes</th>
            </tr>
          </thead>
          <tbody>
            {programRows.length === 0 && (
              <tr>
                <td colSpan={7} style={{ ...td, textAlign: "center", color: "#94a3b8" }}>
                  Nadie inscrito en {PROGRAM_LABEL[selectedProgram]} todavía.
                </td>
              </tr>
            )}
            {programRows.map((r) => {
              const color = STATUS_ROW_COLOR[r.effectiveStatus];
              return (
                <tr key={r.subscriptionId} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={td}>
                    <Link href={`/clientes/${r.clientId}`} style={{ color: "#5c1a4a", fontWeight: 600 }}>
                      {r.fullName}
                    </Link>
                  </td>
                  <td style={td}>{r.phone}</td>
                  <td style={td}>{PLAN_LABEL[r.planType]}</td>
                  <td style={td}>
                    {r.lastPaidAmount ? `${money(r.lastPaidAmount)} · ${r.lastPaidAt?.toLocaleDateString("es-CO")}` : "—"}
                  </td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{r.dueDate.toLocaleDateString("es-CO")}</td>
                  <td style={td}>
                    <span
                      style={{
                        background: color.bg,
                        color: color.fg,
                        padding: "0.2rem 0.6rem",
                        borderRadius: 999,
                        fontSize: "0.75rem",
                        fontWeight: 600,
                      }}
                    >
                      {STATUS_ROW_LABEL[r.effectiveStatus]}
                    </span>
                  </td>
                  <td style={td}>{r.hasPending ? "Sí" : "No"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 32 }}>Distribución de caja por programa (mes actual)</h2>
      <div className="table-scroll" style={{ marginTop: 12, background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Programa</th>
              <th style={th}>Recaudado mes</th>
              {CASH_DISTRIBUTION.map((d) => (
                <th key={d.key} style={th}>
                  {d.label} ({Math.round(d.pct * 100)}%)
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(PROGRAM_LABEL).map(([key, label]) => {
              const monto = mesByProgram[key] ?? 0;
              return (
                <tr key={key} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={td}>{label}</td>
                  <td style={{ ...td, fontWeight: 600 }}>{money(monto)}</td>
                  {CASH_DISTRIBUTION.map((d) => (
                    <td key={d.key} style={td}>
                      {money(monto * d.pct)}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr style={{ borderTop: "2px solid #cbd5e1", fontWeight: 700 }}>
              <td style={td}>Total</td>
              <td style={td}>{money(recaudadoMes)}</td>
              {CASH_DISTRIBUTION.map((d) => (
                <td key={d.key} style={td}>
                  {money(recaudadoMes * d.pct)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 32 }}>Caja anticipada (planes trimestrales / semestrales)</h2>
      <p style={{ color: "#64748b", fontSize: "0.85rem", marginTop: 4 }}>
        Dinero ya recibido de planes por adelantado que aún corresponde a meses futuros — se descuenta cada mes como si el
        padre pagara mensualmente. Equivalente mensual actual: <strong>{money(totalMonthlyEquivalent)}</strong>.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginTop: 12 }}>
        <div style={{ background: "#fff", borderRadius: 12, padding: "1.25rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Caja anticipada total (sin consumir)</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#0369a1" }}>{money(totalAdvance)}</div>
        </div>
      </div>
      <div className="table-scroll" style={{ marginTop: 12, background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Cliente</th>
              <th style={th}>Plan</th>
              <th style={th}>Pagado</th>
              <th style={th}>Equiv. mensual</th>
              <th style={th}>Anticipado disponible</th>
            </tr>
          </thead>
          <tbody>
            {advanceRows.length === 0 && (
              <tr>
                <td colSpan={5} style={{ ...td, textAlign: "center", color: "#94a3b8" }}>
                  No hay planes trimestrales o semestrales con pagos registrados.
                </td>
              </tr>
            )}
            {advanceRows.map((r) => (
              <tr key={r.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={td}>{r.fullName}</td>
                <td style={td}>{PLAN_LABEL[r.planType]}</td>
                <td style={td}>{money(r.totalPaid)}</td>
                <td style={td}>{money(r.monthlyEquivalent)}</td>
                <td style={{ ...td, color: "#0369a1", fontWeight: 600 }}>{money(r.advance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 32 }}>Egresos por categoría (mes actual)</h2>
      <div style={{ marginTop: 12, background: "#fff", borderRadius: 12, padding: "1.25rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        {egresosPorCategoriaOrdenados.length === 0 ? (
          <p style={{ color: "#94a3b8", margin: 0, fontSize: "0.85rem" }}>No hay egresos registrados este mes.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {egresosPorCategoriaOrdenados.map(([category, amount]) => (
              <div key={category}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 4 }}>
                  <span style={{ color: "#334155" }}>{EXPENSE_CATEGORY_LABEL[category] ?? category}</span>
                  <span style={{ fontWeight: 600, color: "#dc2626" }}>{money(amount)}</span>
                </div>
                <div style={{ background: "#f1f5f9", borderRadius: 999, height: 8, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(amount / maxEgresoCategoria) * 100}%`,
                      background: "#dc2626",
                      height: "100%",
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 32 }}>Ingresos por programa (histórico)</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginTop: 12 }}>
        {Object.entries(PROGRAM_LABEL).map(([key, label]) => (
          <div key={key} style={{ background: "#fff", borderRadius: 12, padding: "1.25rem", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
            <div style={{ fontSize: "0.85rem", color: "#64748b" }}>{label}</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#3d0f30" }}>{money(byProgram[key] ?? 0)}</div>
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 32 }}>Cuotas pendientes y vencidas</h2>
      <div className="table-scroll" style={{ marginTop: 12, background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Cliente</th>
              <th style={th}>Concepto</th>
              <th style={th}>Valor</th>
              <th style={th}>Vence</th>
              <th style={th}>Estado</th>
              <th style={th}></th>
            </tr>
          </thead>
          <tbody>
            {pendingPayments.length === 0 && (
              <tr>
                <td colSpan={6} style={{ ...td, textAlign: "center", color: "#94a3b8" }}>
                  No hay cuotas pendientes.
                </td>
              </tr>
            )}
            {pendingPayments.map((p) => {
              const overdue = p.dueDate < today;
              return (
                <tr key={p.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={td}>{p.subscription.client.fullName}</td>
                  <td style={td}>{p.concept}</td>
                  <td style={td}>{money(Number(p.amount))}</td>
                  <td style={{ ...td, whiteSpace: "nowrap", color: overdue ? "#dc2626" : "#3d0f30", fontWeight: overdue ? 700 : 400 }}>
                    {p.dueDate.toLocaleDateString("es-CO")}
                  </td>
                  <td style={td}>
                    <span
                      style={{
                        background: overdue ? "#fee2e2" : "#fef3c7",
                        color: overdue ? "#dc2626" : "#92400e",
                        padding: "0.15rem 0.5rem",
                        borderRadius: 999,
                        fontSize: "0.75rem",
                        fontWeight: 600,
                      }}
                    >
                      {overdue ? "Vencido" : "Pendiente"}
                    </span>
                  </td>
                  <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                    <form action={markAsPaid}>
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        type="submit"
                        style={{
                          background: "#ffc814",
                          color: "#3d0f30",
                          border: "none",
                          padding: "0.35rem 0.7rem",
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        Marcar pagado
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.1rem", marginTop: 32 }}>Últimos pagos recibidos</h2>
      <div className="table-scroll" style={{ marginTop: 12, background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
              <th style={th}>Cliente</th>
              <th style={th}>Concepto</th>
              <th style={th}>Valor</th>
              <th style={th}>Fecha de pago</th>
            </tr>
          </thead>
          <tbody>
            {recentPaid.length === 0 && (
              <tr>
                <td colSpan={4} style={{ ...td, textAlign: "center", color: "#94a3b8" }}>
                  Aún no hay pagos registrados.
                </td>
              </tr>
            )}
            {recentPaid.map((p) => (
              <tr key={p.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={td}>{p.subscription.client.fullName}</td>
                <td style={td}>{p.concept}</td>
                <td style={td}>{money(Number(p.amount))}</td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>{p.paidAt?.toLocaleDateString("es-CO")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { padding: "0.75rem 1rem", fontWeight: 600, color: "#334155" };
const td: React.CSSProperties = { padding: "0.75rem 1rem", color: "#3d0f30" };

const actionBtn: React.CSSProperties = { color: "#fff", borderRadius: 14, padding: "0.9rem 1.1rem", textDecoration: "none", fontWeight: 700, display: "flex", flexDirection: "column", gap: 2 };
