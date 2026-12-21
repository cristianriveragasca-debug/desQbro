import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DAY_LABELS } from "@/lib/schedule";
import { bogotaToday, getCoachContext, groupsWhere, isoOf, PROGRAM_STYLE } from "@/lib/coach";
import { Card, KpiCard } from "@/components/dashboard-widgets";

const WEEK = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export default async function CoachHome() {
  const ctx = await getCoachContext();
  const today = bogotaToday();

  const groups = await prisma.classGroup.findMany({
    where: groupsWhere(ctx),
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    include: { enrollments: { include: { client: { select: { id: true, birthDate: true } } } } },
  });
  const childIds = new Set(groups.flatMap((g) => g.enrollments.map((e) => e.clientId)));

  // Sesiones de hoy y de las últimas 2 semanas
  const since = new Date(today.date.getTime() - 14 * 86400000);
  const sessions = await prisma.classSession.findMany({
    where: { classGroupId: { in: groups.map((g) => g.id) }, date: { gte: since } },
    include: { attendances: { select: { status: true } } },
  });
  const sessionKey = (gid: string, iso: string) => sessions.find((s) => s.classGroupId === gid && isoOf(s.date) === iso);

  const todayGroups = groups.filter((g) => g.dayOfWeek === today.dow);
  let presentToday = 0;
  let totalToday = 0;
  for (const g of todayGroups) {
    const s = sessionKey(g.id, today.iso);
    if (s) {
      totalToday += s.attendances.length;
      presentToday += s.attendances.filter((a) => a.status === "PRESENTE").length;
    }
  }

  // Sesiones por registrar: clases de los últimos 14 días sin "qué se enseñó"
  const pending: { group: (typeof groups)[number]; iso: string }[] = [];
  for (let back = 0; back < 14; back++) {
    const d = new Date(today.date.getTime() - back * 86400000);
    const iso = isoOf(d);
    for (const g of groups) {
      if (g.dayOfWeek !== d.getUTCDay()) continue;
      const s = sessionKey(g.id, iso);
      if (!s || !s.taught) pending.push({ group: g, iso });
    }
  }

  // Semana actual (lunes a domingo)
  const mondayOffset = (today.dow + 6) % 7;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.date.getTime() + (i - mondayOffset) * 86400000);
    return { label: WEEK[i], day: d.getUTCDate(), dow: d.getUTCDay(), isToday: isoOf(d) === today.iso, count: groups.filter((g) => g.dayOfWeek === d.getUTCDay()).length };
  });

  return (
    <div>
      <div style={{ background: "linear-gradient(120deg,#3d0f30,#5B1542 55%,#7D1F83)", borderRadius: 20, color: "#fff", padding: "1.4rem 1.6rem" }}>
        <h1 style={{ margin: 0 }}>Panel de Formadores</h1>
        <p style={{ margin: "4px 0 0", opacity: 0.9 }}>Enseña, acompaña y potencia el talento · ¡Hola, {ctx.name.split(" ")[0]}!</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 16, marginTop: 16 }}>
        <Link href="/formador/grupos" style={{ textDecoration: "none" }}>
          <KpiCard icon="👥" color="#5B1542" tint="#f3e8f1" value={String(groups.length)} label="Mis grupos" sub="Ver detalles →" />
        </Link>
        <Link href="/formador/grupos" style={{ textDecoration: "none" }}>
          <KpiCard icon="🧒" color="#36859A" tint="#e0f2f4" value={String(childIds.size)} label="Niños a mi cargo" sub="Ver lista →" />
        </Link>
        <KpiCard
          icon="✔️"
          color="#7D1F83"
          tint="#f3e8ff"
          value={totalToday > 0 ? `${Math.round((presentToday / totalToday) * 100)}%` : "—"}
          label="Asistencia hoy"
          sub={totalToday > 0 ? `${presentToday} / ${totalToday} niños` : todayGroups.length ? "Aún sin registrar" : "Hoy no hay clases"}
        />
        <Link href="/formador/asistencia" style={{ textDecoration: "none" }}>
          <KpiCard icon="📝" color="#d4a800" tint="#fef3c7" value={String(pending.length)} label="Sesiones por registrar" sub={pending.length ? "Qué enseñaste y qué aprendió cada niño →" : "Todo al día"} subTone={pending.length ? "down" : "up"} />
        </Link>
      </div>

      <div className="coach-grid2" style={{ marginTop: 16 }}>
        <Card title="Mi calendario" icon="📅">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, textAlign: "center" }}>
            {week.map((w) => (
              <div key={w.label}>
                <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{w.label}</div>
                <div style={{ margin: "4px auto", width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, background: w.isToday ? "#5B1542" : "transparent", color: w.isToday ? "#fff" : "#1e293b" }}>{w.day}</div>
                <div style={{ height: 8 }}>{w.count > 0 && <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#36859A" }} />}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            {todayGroups.length === 0 ? (
              <div style={{ background: "#f1f5f9", borderRadius: 12, padding: "0.8rem", color: "#64748b", fontSize: "0.9rem" }}>Hoy ({DAY_LABELS[today.dow]}) no tienes clases.</div>
            ) : (
              todayGroups.map((g) => (
                <Link key={g.id} href={`/formador/sesion/${g.id}?fecha=${today.iso}`} style={{ background: "#fff3b0", borderRadius: 12, padding: "0.8rem", textDecoration: "none", color: "#3d0f30", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>
                    <strong>Hoy · {g.startTime}</strong> — {g.name}
                  </span>
                  <span>→</span>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card title="Mis grupos" icon="👥" right={<Link href="/formador/grupos" style={{ fontSize: "0.8rem", color: "#5B1542", fontWeight: 600 }}>Ver todos →</Link>}>
          {groups.length === 0 ? (
            <p style={{ color: "#94a3b8", margin: 0 }}>{ctx.isCoach ? "Aún no tienes grupos asignados. Pídele a la dirección que te asigne tus clases." : "No hay clases creadas."}</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
              {groups.slice(0, 6).map((g) => {
                const st = PROGRAM_STYLE[g.program];
                return (
                  <Link key={g.id} href={`/formador/sesion/${g.id}?fecha=${today.iso}`} style={{ textDecoration: "none", borderRadius: 14, overflow: "hidden", background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,0.1)", display: "block" }}>
                    <div style={{ background: st.bg, color: st.fg, padding: "1rem", fontSize: "2rem" }}>{st.icon}</div>
                    <div style={{ padding: "0.7rem 0.8rem" }}>
                      <div style={{ fontWeight: 700, color: "#1e293b" }}>{g.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "#64748b" }}>{st.label}</div>
                      <div style={{ fontSize: "0.78rem", color: "#334155", marginTop: 6 }}>👥 {g.enrollments.length} niños</div>
                      <div style={{ fontSize: "0.78rem", color: "#334155" }}>🕒 {DAY_LABELS[g.dayOfWeek]} {g.startTime}–{g.endTime}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="coach-grid2" style={{ marginTop: 16 }}>
        <Card title="Registro rápido" icon="✅">
          <Link href="/formador/asistencia" style={{ display: "block", background: "#C1F600", color: "#3d0f30", textAlign: "center", padding: "1rem", borderRadius: 14, fontWeight: 800, textDecoration: "none", fontSize: "1.05rem" }}>
            ✓ Marcar asistencia y registrar la sesión
          </Link>
          <p style={{ fontSize: "0.8rem", color: "#64748b", margin: "10px 0 0" }}>
            No basta con marcar asistencia: registra también qué enseñaste, qué aprendió cada niño y qué necesita fortalecer.
          </p>
        </Card>
        <Card title="Sesiones pendientes de registrar" icon="📝">
          {pending.length === 0 ? (
            <p style={{ color: "#16a34a", margin: 0, fontWeight: 600 }}>¡Todo al día! 🎉</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {pending.slice(0, 5).map((p) => (
                <Link key={p.group.id + p.iso} href={`/formador/sesion/${p.group.id}?fecha=${p.iso}`} style={{ display: "flex", justifyContent: "space-between", background: "#fef3c7", borderRadius: 10, padding: "0.6rem 0.8rem", textDecoration: "none", color: "#92400e", fontSize: "0.88rem" }}>
                  <span>{p.group.name}</span>
                  <span>{new Date(p.iso + "T00:00:00Z").toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })} →</span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

