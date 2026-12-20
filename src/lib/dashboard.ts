import { prisma } from "@/lib/prisma";

export const DASH_PROGRAMS = [
  { key: "DESQBRO_BEBES", label: "desQbro Bebés", color: "#7D1F83" },
  { key: "DESQBRO_AQUA", label: "desQbro AQUA", color: "#1C6FA8" },
  { key: "GUAGUAS_SOCCER", label: "Güipas Soccer", color: "#FFCE00" },
] as const;

export const ENROLLMENT_GOAL = 30;

type HistoryEvent = { clientId: string; program: string; eventType: string; date: Date };

// Niños (no programas) con al menos un programa activo, según el historial de altas/bajas.
export function activeClientsAsOf(events: HistoryEvent[], asOfExclusive: Date): number {
  const net = new Map<string, number>();
  for (const e of events) {
    if (e.date >= asOfExclusive) continue;
    const key = `${e.clientId}|${e.program}`;
    net.set(key, (net.get(key) ?? 0) + (e.eventType === "ALTA" ? 1 : -1));
  }
  const clients = new Set<string>();
  for (const [key, v] of net) if (v > 0) clients.add(key.split("|")[0]);
  return clients.size;
}

export type ActivityItem = { id: string; kind: "pago" | "alta" | "baja" | "reserva" | "vacacional"; title: string; detail: string; at: Date };

export async function getDashboardData() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthStart = new Date(year, month, 1);
  const nextMonthStart = new Date(year, month + 1, 1);
  const in15Days = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

  const [
    activeKids,
    vigentes,
    vencidos,
    porVencer,
    subsByProgram,
    history,
    yearPayments,
    overrides,
    renovaciones,
    cartera,
    reservasNuevas,
    vacacionalPendientes,
    goal,
    recentPayments,
    recentReservas,
    recentVacacional,
    recentHistory,
  ] = await Promise.all([
    prisma.client.count({ where: { subscriptions: { some: { status: { not: "INACTIVO" } } } } }),
    prisma.programSubscription.count({ where: { status: { not: "INACTIVO" }, dueDate: { gte: now } } }),
    prisma.programSubscription.count({ where: { status: { not: "INACTIVO" }, dueDate: { lt: now } } }),
    prisma.programSubscription.count({ where: { status: { not: "INACTIVO" }, dueDate: { gte: now, lte: in15Days } } }),
    prisma.programSubscription.groupBy({ by: ["program"], where: { status: { not: "INACTIVO" } }, _count: { _all: true } }),
    prisma.programHistoryEvent.findMany({ orderBy: { date: "asc" } }),
    prisma.payment.findMany({
      where: { status: "PAGADO", paidAt: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) } },
      select: { amount: true, paidAt: true, subscription: { select: { program: true } } },
    }),
    prisma.monthlyIncomeOverride.findMany({ where: { year } }),
    prisma.programSubscription.count({ where: { paymentDate: { gte: monthStart, lt: nextMonthStart }, createdAt: { lt: monthStart } } }),
    prisma.payment.aggregate({ where: { status: "PENDIENTE", dueDate: { lte: now } }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.trialRequest.count({ where: { status: "NUEVO" } }),
    prisma.movimienteRegistration.count({ where: { status: "PENDIENTE_PAGO" } }),
    prisma.monthlyGoal.findUnique({ where: { year_month: { year, month: month + 1 } } }),
    prisma.payment.findMany({
      where: { status: "PAGADO" },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { subscription: { include: { client: { select: { fullName: true } } } } },
    }),
    prisma.trialRequest.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.movimienteRegistration.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.programHistoryEvent.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  // Ingresos por mes: valor manual guardado si existe, si no lo calculado con los pagos reales.
  const monthlyIncome = Array.from({ length: 12 }, (_, m) =>
    DASH_PROGRAMS.reduce((sum, p) => {
      const override = overrides.find((o) => o.program === p.key && o.month === m + 1);
      if (override) return sum + Number(override.amount);
      return (
        sum +
        yearPayments
          .filter((pay) => pay.paidAt && pay.paidAt.getMonth() === m && pay.subscription.program === p.key)
          .reduce((s, pay) => s + Number(pay.amount), 0)
      );
    }, 0)
  );
  const incomeNow = monthlyIncome[month];
  const incomePrev = month > 0 ? monthlyIncome[month - 1] : 0;
  const incomeDeltaPct = incomePrev > 0 ? ((incomeNow - incomePrev) / incomePrev) * 100 : null;

  // Niños activos al cierre de cada mes (solo desde que existe historial).
  const firstEvent = history[0]?.date;
  const growth = monthlyIncome.map((income, m) => {
    const monthEnd = new Date(year, m + 1, 1);
    const reachable = monthStart >= new Date(year, m, 1);
    const kids = firstEvent && reachable && monthEnd > firstEvent ? activeClientsAsOf(history, m === month ? new Date(now.getTime() + 1) : monthEnd) : null;
    return { month: m, income, kids };
  });

  const kidsEventsNow = activeClientsAsOf(history, new Date(now.getTime() + 1));
  const kidsEventsPrev = activeClientsAsOf(history, monthStart);
  const kidsDelta = kidsEventsPrev > 0 ? kidsEventsNow - kidsEventsPrev : null;

  const byProgram = DASH_PROGRAMS.map((p) => ({
    ...p,
    count: subsByProgram.find((s) => s.program === p.key)?._count._all ?? 0,
  }));

  const nuevasInscripciones = history.filter((e) => e.eventType === "ALTA" && e.date >= monthStart && e.date < nextMonthStart).length;

  const activity: ActivityItem[] = [
    ...recentPayments.map((p) => ({
      id: `pay-${p.id}`,
      kind: "pago" as const,
      title: `Pago recibido – ${p.subscription.client.fullName}`,
      detail: `${p.concept} · $${Number(p.amount).toLocaleString("es-CO")}`,
      at: p.createdAt,
    })),
    ...recentReservas.map((r) => ({
      id: `res-${r.id}`,
      kind: "reserva" as const,
      title: `Nueva reserva – ${r.babyName}`,
      detail: "Clase de experiencia",
      at: r.createdAt,
    })),
    ...recentVacacional.map((v) => ({
      id: `vac-${v.id}`,
      kind: "vacacional" as const,
      title: `Inscripción Vacacional – ${v.childName}`,
      detail: v.status === "PAGADO" ? "Pago confirmado" : "Pendiente de pago",
      at: v.createdAt,
    })),
    ...recentHistory.map((h) => ({
      id: `hist-${h.id}`,
      kind: h.eventType === "ALTA" ? ("alta" as const) : ("baja" as const),
      title: `${h.eventType === "ALTA" ? "Nueva matrícula" : "Baja de programa"} – ${h.clientName}`,
      detail: DASH_PROGRAMS.find((p) => p.key === h.program)?.label ?? h.program,
      at: h.createdAt,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 6);

  return {
    now,
    year,
    month,
    activeKids,
    kidsDelta,
    incomeNow,
    incomeDeltaPct,
    vigentes,
    vencidos,
    porVencer,
    vigentesPct: vigentes + vencidos > 0 ? Math.round((vigentes / (vigentes + vencidos)) * 100) : 0,
    byProgram,
    growth,
    nuevasInscripciones,
    renovaciones,
    carteraTotal: Number(cartera._sum.amount ?? 0),
    carteraCount: cartera._count._all,
    reservasNuevas,
    vacacionalPendientes,
    realisticGoal: goal ? Number(goal.realistic) : 0,
    activity,
  };
}
