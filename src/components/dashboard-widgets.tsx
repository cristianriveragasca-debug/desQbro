import type { ReactNode } from "react";

export const BRAND = { plum: "#5B1542", plumDark: "#3d0f30", yellow: "#FFCE00", lime: "#C1F600", teal: "#36859A" };

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export function Card({ title, icon, right, children, style }: { title?: string; icon?: string; right?: ReactNode; children: ReactNode; style?: React.CSSProperties }) {
  return (
    <section style={{ background: "#fff", borderRadius: 16, padding: "1.1rem 1.25rem", boxShadow: "0 1px 3px rgba(15,23,42,0.08)", ...style }}>
      {title && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <h2 style={{ fontSize: "1rem", margin: 0, color: BRAND.plumDark, display: "flex", alignItems: "center", gap: 8 }}>
            {icon && <span aria-hidden>{icon}</span>}
            {title}
          </h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function KpiCard({
  icon,
  color,
  tint,
  value,
  label,
  sub,
  subTone = "neutral",
}: {
  icon: string;
  color: string;
  tint: string;
  value: string;
  label: string;
  sub?: string;
  subTone?: "up" | "down" | "neutral";
}) {
  const toneColor = subTone === "up" ? "#15803d" : subTone === "down" ? "#dc2626" : "#64748b";
  return (
    <div style={{ background: `linear-gradient(135deg, #ffffff 0%, ${tint} 100%)`, borderRadius: 16, padding: "1rem 1.1rem", boxShadow: "0 1px 3px rgba(15,23,42,0.08)", border: `1px solid ${tint}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 52, height: 52, borderRadius: "50%", background: color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", flexShrink: 0 }}>
          {icon}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "1.7rem", fontWeight: 800, color: BRAND.plumDark, lineHeight: 1.1 }}>{value}</div>
          <div style={{ fontSize: "0.85rem", color: "#334155" }}>{label}</div>
        </div>
      </div>
      {sub && <div style={{ fontSize: "0.75rem", color: toneColor, marginTop: 8, fontWeight: 600 }}>{sub}</div>}
    </div>
  );
}

export function GrowthChart({ data }: { data: { month: number; income: number; kids: number | null }[] }) {
  const W = 640;
  const H = 260;
  const pad = { top: 16, right: 40, bottom: 28, left: 44 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;
  const slot = pw / 12;

  const maxIncome = Math.max(1_000_000, ...data.map((d) => d.income));
  const incomeTop = Math.ceil(maxIncome / 1_000_000) * 1_000_000;
  const maxKids = Math.max(10, ...data.map((d) => d.kids ?? 0));
  const kidsTop = Math.ceil(maxKids / 10) * 10;

  const xFor = (m: number) => pad.left + slot * m + slot / 2;
  const yIncome = (v: number) => pad.top + ph - (v / incomeTop) * ph;
  const yKids = (v: number) => pad.top + ph - (v / kidsTop) * ph;

  const points = data.filter((d) => d.kids !== null).map((d) => ({ x: xFor(d.month), y: yKids(d.kids as number), kids: d.kids as number, month: d.month }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Crecimiento del club">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = pad.top + ph - t * ph;
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke="#e2e8f0" />
              <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize={10} fill="#94a3b8">
                {((t * incomeTop) / 1_000_000).toFixed(1).replace(".0", "")}M
              </text>
              <text x={W - pad.right + 6} y={y + 4} fontSize={10} fill="#94a3b8">
                {Math.round(t * kidsTop)}
              </text>
            </g>
          );
        })}
        {data.map((d) => {
          const h = (d.income / incomeTop) * ph;
          return (
            <g key={d.month}>
              <rect x={xFor(d.month) - slot * 0.28} y={pad.top + ph - h} width={slot * 0.56} height={h} rx={4} fill={BRAND.plum} opacity={0.9}>
                <title>{`${MONTHS[d.month]}: $${d.income.toLocaleString("es-CO")}`}</title>
              </rect>
              <text x={xFor(d.month)} y={H - 8} textAnchor="middle" fontSize={11} fill="#475569">
                {MONTHS[d.month]}
              </text>
            </g>
          );
        })}
        {points.length > 1 && <path d={linePath} fill="none" stroke="#65a30d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
        {points.map((p) => (
          <circle key={p.month} cx={p.x} cy={p.y} r={4.5} fill="#C1F600" stroke="#4d7c0f" strokeWidth={2}>
            <title>{`${MONTHS[p.month]}: ${p.kids} niños activos`}</title>
          </circle>
        ))}
      </svg>
      <div style={{ display: "flex", gap: 16, justifyContent: "center", fontSize: "0.78rem", color: "#475569", flexWrap: "wrap" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, background: BRAND.plum, display: "inline-block" }} /> Ingresos (millones COP)
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#C1F600", border: "2px solid #4d7c0f", display: "inline-block", boxSizing: "border-box" }} /> Niños activos (desde sep.)
        </span>
      </div>
    </div>
  );
}

export function ProgramDonut({ items, kids }: { items: { key: string; label: string; color: string; count: number }[]; kids: number }) {
  const total = items.reduce((s, i) => s + i.count, 0);
  const R = 68;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap", justifyContent: "center" }}>
      <svg viewBox="0 0 200 200" style={{ width: 190, height: 190 }} role="img" aria-label="Niños por programa">
        <circle cx={100} cy={100} r={R} fill="none" stroke="#f1f5f9" strokeWidth={30} />
        {total > 0 &&
          items.map((i) => {
            const len = (i.count / total) * C;
            const seg = (
              <circle
                key={i.key}
                cx={100}
                cy={100}
                r={R}
                fill="none"
                stroke={i.color}
                strokeWidth={30}
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 100 100)"
              >
                <title>{`${i.label}: ${i.count}`}</title>
              </circle>
            );
            offset += len;
            return seg;
          })}
        <text x={100} y={98} textAnchor="middle" fontSize={34} fontWeight={800} fill={BRAND.plumDark}>
          {kids}
        </text>
        <text x={100} y={120} textAnchor="middle" fontSize={13} fill="#64748b">
          niños
        </text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 170 }}>
        {items.map((i) => (
          <div key={i.key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.88rem", color: "#334155" }}>
            <span style={{ width: 12, height: 12, borderRadius: "50%", background: i.color, flexShrink: 0 }} />
            <span style={{ flex: 1 }}>{i.label}</span>
            <strong style={{ color: BRAND.plumDark }}>{i.count}</strong>
            <span style={{ color: "#94a3b8", width: 38, textAlign: "right" }}>{total > 0 ? `${Math.round((i.count / total) * 100)}%` : "0%"}</span>
          </div>
        ))}
        <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>Un niño en dos programas cuenta en cada uno.</div>
      </div>
    </div>
  );
}

export function GoalRing({ percent, label }: { percent: number; label: string }) {
  const R = 50;
  const C = 2 * Math.PI * R;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <svg viewBox="0 0 130 130" style={{ width: 120, height: 120, flexShrink: 0 }} role="img" aria-label={`${label} ${Math.round(p)}%`}>
      <circle cx={65} cy={65} r={R} fill="none" stroke="#e2e8f0" strokeWidth={13} />
      <circle
        cx={65}
        cy={65}
        r={R}
        fill="none"
        stroke="#65a30d"
        strokeWidth={13}
        strokeLinecap="round"
        strokeDasharray={`${(p / 100) * C} ${C}`}
        transform="rotate(-90 65 65)"
      />
      <text x={65} y={70} textAnchor="middle" fontSize={26} fontWeight={800} fill={BRAND.plumDark}>
        {Math.round(p)}%
      </text>
    </svg>
  );
}

export function whenLabel(date: Date, now: Date) {
  const tz = "America/Bogota";
  const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: tz });
  const time = date.toLocaleTimeString("es-CO", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (dayKey(date) === dayKey(now)) return `Hoy · ${time}`;
  if (dayKey(date) === dayKey(yesterday)) return `Ayer · ${time}`;
  return `${date.toLocaleDateString("es-CO", { timeZone: tz, day: "numeric", month: "short" })} · ${time}`;
}

export function DashboardHero({ firstName, monthLabel, withPhoto }: { firstName: string; monthLabel: string; withPhoto: boolean }) {
  return (
    <div
      style={{
        background: `linear-gradient(120deg, ${BRAND.plum} 0%, #7D1F83 100%)`,
        borderRadius: 20,
        color: "#fff",
        position: "relative",
        overflow: "hidden",
        minHeight: 170,
      }}
    >
      {withPhoto ? (
        <div aria-hidden={false} style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "min(38%, 340px)" }}>
          {/* La foto se sirve desde una ruta con sesión (no es un archivo público). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/api/hero-foto"
            alt="Niño de Güipas Soccer con el balón"
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 22%", display: "block" }}
          />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #7D1F83 0%, rgba(125,31,131,0) 45%)" }} />
        </div>
      ) : (
        <div aria-hidden style={{ position: "absolute", right: 18, top: 6, fontSize: "4.5rem", opacity: 0.18 }}>⚽🏊</div>
      )}
      <div style={{ position: "relative", padding: "1.4rem 1.6rem", paddingRight: withPhoto ? "min(40%, 360px)" : "1.6rem" }}>
        <h1 style={{ margin: 0, fontSize: "1.8rem" }}>¡Hola, {firstName}!</h1>
        <p style={{ margin: "4px 0 10px", opacity: 0.9 }}>Aquí tienes el resumen de tu club · {monthLabel}</p>
        <span style={{ display: "inline-block", background: BRAND.lime, color: BRAND.plum, fontWeight: 700, borderRadius: 999, padding: "0.25rem 0.85rem", fontSize: "0.8rem" }}>
          desQbro: jugar, aprender y transformar
        </span>
      </div>
    </div>
  );
}
