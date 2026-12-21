const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export function shortMoney(n: number) {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1).replace(".0", "")}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
  return `${sign}$${abs}`;
}

export function FinanceChart({ data }: { data: { month: number; income: number; expense: number }[] }) {
  const W = 640;
  const H = 250;
  const pad = { top: 14, right: 16, bottom: 28, left: 48 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;
  const slot = pw / data.length;
  const barW = Math.min(14, slot / 3);
  const max = Math.max(1_000_000, ...data.map((d) => Math.max(d.income, d.expense, d.income - d.expense)));
  const y = (v: number) => pad.top + ph - (Math.max(v, 0) / max) * ph;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const line = data.map((d, i) => `${pad.left + slot * i + slot / 2},${y(d.income - d.expense)}`).join(" ");

  return (
    <div>
      <div style={{ display: "flex", gap: 16, justifyContent: "center", fontSize: "0.8rem", color: "#334155", marginBottom: 4, flexWrap: "wrap" }}>
        <span><i style={dot("#1C6FA8")} /> Ingresos</span>
        <span><i style={dot("#22a050")} /> Gastos</span>
        <span><i style={dot("#3d0f30")} /> Utilidad</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="Resumen financiero de los últimos 12 meses">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(max * t)} y2={y(max * t)} stroke="#e2e8f0" />
            <text x={pad.left - 6} y={y(max * t) + 4} textAnchor="end" fontSize={10} fill="#64748b">
              {shortMoney(max * t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.left + slot * i + slot / 2;
          return (
            <g key={i}>
              <rect x={cx - barW - 1} y={y(d.income)} width={barW} height={Math.max(pad.top + ph - y(d.income), 0)} rx={2} fill="#1C6FA8" />
              <rect x={cx + 1} y={y(d.expense)} width={barW} height={Math.max(pad.top + ph - y(d.expense), 0)} rx={2} fill="#22a050" />
              <text x={cx} y={H - 10} textAnchor="middle" fontSize={10} fill="#64748b">
                {MONTHS[d.month]}
              </text>
            </g>
          );
        })}
        <polyline points={line} fill="none" stroke="#3d0f30" strokeWidth={2} />
        {data.map((d, i) => (
          <circle key={i} cx={pad.left + slot * i + slot / 2} cy={y(d.income - d.expense)} r={3} fill="#3d0f30" />
        ))}
      </svg>
    </div>
  );
}

function dot(color: string): React.CSSProperties {
  return { display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: color, marginRight: 6 };
}

export function MoneyDonut({ items, total }: { items: { key: string; label: string; color: string; value: number }[]; total: number }) {
  const R = 68;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const sum = items.reduce((s, i) => s + i.value, 0);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap", justifyContent: "center" }}>
      <svg viewBox="0 0 200 200" style={{ width: 190, height: 190 }} role="img" aria-label="Ingresos por programa">
        <circle cx={100} cy={100} r={R} fill="none" stroke="#f1f5f9" strokeWidth={30} />
        {sum > 0 &&
          items.map((i) => {
            const len = (i.value / sum) * C;
            const el = (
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
              />
            );
            offset += len;
            return el;
          })}
        <text x={100} y={98} textAnchor="middle" fontSize={20} fontWeight={800} fill="#3d0f30">
          {shortMoney(total)}
        </text>
        <text x={100} y={118} textAnchor="middle" fontSize={11} fill="#64748b">
          Total
        </text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.9rem" }}>
        {items.map((i) => (
          <div key={i.key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <i style={dot(i.color)} />
            <span style={{ color: "#334155" }}>{i.label}</span>
            <strong style={{ marginLeft: "auto", paddingLeft: 12, color: "#3d0f30" }}>{sum > 0 ? Math.round((i.value / sum) * 100) : 0}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
