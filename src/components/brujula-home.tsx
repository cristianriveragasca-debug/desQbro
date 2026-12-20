import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { computeAge } from "@/lib/dates";
import { getEffectiveStatus } from "@/lib/status";
import { DAY_LABELS, PROGRAM_LABEL } from "@/lib/schedule";
import { ClientAvatar } from "@/components/client-avatar";
import { programPhotoKey } from "@/lib/program-photo";
import { PhotoUploader } from "@/components/photo-uploader";
import { uploadClientPhoto } from "@/app/brujula/(app)/actions";

const BLUE = "#1C6FA8";

function nextClass(enrollments: { classGroup: { name: string; dayOfWeek: number; startTime: string } }[], now: Date) {
  let best: { name: string; date: Date; time: string } | null = null;
  for (const e of enrollments) {
    const g = e.classGroup;
    const [h, m] = g.startTime.split(":").map(Number);
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h || 0, m || 0);
    d.setDate(d.getDate() + ((g.dayOfWeek - now.getDay() + 7) % 7));
    if (d.getTime() < now.getTime()) d.setDate(d.getDate() + 7);
    if (!best || d < best.date) best = { name: g.name, date: d, time: g.startTime };
  }
  return best;
}

function shortDate(d: Date) {
  return d.toLocaleDateString("es-CO", { day: "numeric", month: "short" }).replace(".", "");
}

export async function BrujulaHome({ clientId, basePath, photoBase = "/brujula/foto", editablePhoto = true }: { clientId: string; basePath: string; photoBase?: string; editablePhoto?: boolean }) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      photo: true,
      parentAccount: { select: { clients: { select: { id: true } } } },
      subscriptions: { include: { payments: true } },
      enrollments: { include: { classGroup: true } },
    },
  });
  if (!client) notFound();

  const programs = client.subscriptions.map((s) => s.program);
  const [event] = await prisma.specialEvent.findMany({
    where: { date: { gte: startOfToday }, OR: [{ program: null }, { program: { in: programs } }] },
    orderBy: { date: "asc" },
    take: 1,
  });

  const training = nextClass(client.enrollments, now);
  const age = computeAge(client.birthDate);
  const firstName = client.fullName.split(/\s+/)[0];
  const mainSub = client.subscriptions.find((s) => getEffectiveStatus(s.status, s.dueDate, now) === "ACTIVO") ?? client.subscriptions[0];
  const heroPhoto = mainSub ? `${photoBase}/${programPhotoKey(mainSub.program)}` : `${photoBase}/natacion`;
  const programNames = [...new Set(programs.map((p) => PROGRAM_LABEL[p]))].join(" · ");

  // Avisos: por ahora, alertas reales de pagos/planes
  const avisos: string[] = [];
  for (const s of client.subscriptions) {
    const st = getEffectiveStatus(s.status, s.dueDate, now);
    if (st === "VENCIDO") avisos.push(`El plan de ${PROGRAM_LABEL[s.program]} venció el ${s.dueDate.toLocaleDateString("es-CO")}`);
    else if (st === "ACTIVO" && s.dueDate.getTime() - now.getTime() < 7 * 86400000) {
      avisos.push(`El plan de ${PROGRAM_LABEL[s.program]} vence el ${s.dueDate.toLocaleDateString("es-CO")}`);
    }
  }

  const tiles: { icon: string; label: string; href?: string }[] = [
    { icon: "📅", label: "Calendario", href: "calendario" },
    { icon: "📊", label: "Mi evolución", href: "progreso" },
    { icon: "▶️", label: "Aprendo en casa" },
    { icon: "👨‍👩‍👧", label: "Comunidad de familias" },
    { icon: "💳", label: "Mis pagos", href: "pagos" },
    { icon: "👕", label: "Uniformes y productos" },
    { icon: "📖", label: "Escuela de padres" },
    { icon: "🏆", label: "Mis logros", href: "progreso" },
  ];

  return (
    <div className="bru-wrap">
      {editablePhoto && client.parentAccount && client.parentAccount.clients.length > 1 && (
        <Link href="/brujula" style={{ color: BLUE, fontSize: "0.85rem", fontWeight: 600 }}>
          ← Ver otros hijos
        </Link>
      )}

      <div className="bru-hero" style={{ marginTop: 8, borderRadius: 24, background: "#FFCE00", color: "#5B1542", position: "relative", overflow: "hidden", boxShadow: "0 10px 30px rgba(91,21,66,0.18)" }}>
        <div className="bru-hero-row">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {editablePhoto ? <PhotoUploader clientId={client.id} name={client.fullName} photo={client.photo?.data} action={uploadClientPhoto} /> : <ClientAvatar name={client.fullName} photo={client.photo?.data} size={72} />}
              <div>
                <div style={{ fontSize: "0.9rem", fontWeight: 600 }}>¡Hola, familia!</div>
                <div className="bru-name" style={{ fontSize: "1.9rem", fontWeight: 800, lineHeight: 1.1 }}>{firstName}</div>
              </div>
            </div>
            <div style={{ marginTop: 8, background: "#5B1542", color: "#FFCE00", borderRadius: 999, padding: "0.2rem 0.75rem", fontSize: "0.78rem", fontWeight: 700, display: "inline-block" }}>
              {age.years} años · {programNames || "Sin programa"}
            </div>
            <div className="bru-slogan" style={{ marginTop: 14, fontWeight: 900, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: "0.01em" }}>
              Jugar
              <br />
              Aprender
              <br />
              <span style={{ color: "#fff" }}>Transformar</span>
            </div>
          </div>
          {heroPhoto && (
            <svg className="bru-q" viewBox="0 0 300 300" aria-hidden style={{ flexShrink: 0 }}>
              <defs>
                <clipPath id="bru-clip">
                  <circle cx="150" cy="150" r="104" />
                </clipPath>
              </defs>
              <rect x="62" y="14" width="228" height="228" rx="74" fill="#5B1542" />
              <image href={heroPhoto} x="46" y="46" width="208" height="208" preserveAspectRatio="xMidYMin slice" clipPath="url(#bru-clip)" />
              <circle cx="150" cy="150" r="104" fill="none" stroke="#fff" strokeWidth="15" />
              <path d="M196 236 Q 214 272 272 262" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
            </svg>
          )}
        </div>
      </div>

      <div className="bru-cards" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 14 }}>
        <Link href={`${basePath}/calendario`} style={{ ...infoCard, background: "#e0f2fe" }}>
          <div style={infoTitle}>📅 Próximo entrenamiento</div>
          {training ? (
            <div style={infoBody}>
              {DAY_LABELS[training.date.getDay()].slice(0, 3)}, {shortDate(training.date)}
              <br />
              {training.time}
            </div>
          ) : (
            <div style={infoBody}>Aún sin clase asignada</div>
          )}
        </Link>
        <Link href={`${basePath}/calendario`} style={{ ...infoCard, background: "#fef3c7" }}>
          <div style={infoTitle}>🏆 Próximo evento</div>
          {event ? (
            <div style={infoBody}>
              {event.title}
              <br />
              {shortDate(event.date)}
            </div>
          ) : (
            <div style={infoBody}>Sin eventos por ahora</div>
          )}
        </Link>
        <Link href={`${basePath}/pagos`} style={{ ...infoCard, background: avisos.length ? "#fee2e2" : "#dcfce7" }}>
          <div style={infoTitle}>📣 Avisos {avisos.length > 0 && <span style={{ color: "#dc2626" }}>●</span>}</div>
          <div style={infoBody}>{avisos.length ? avisos[0] : "Todo al día"}</div>
        </Link>
      </div>

      <div className="bru-tiles">
        {tiles.map((t) => {
          const inner = (
            <>
              <span style={{ fontSize: "1.7rem" }}>{t.icon}</span>
              <span style={{ fontSize: "0.72rem", fontWeight: 600, color: "#1e293b", lineHeight: 1.2 }}>{t.label}</span>
              {!t.href && <span style={{ fontSize: "0.6rem", color: "#94a3b8" }}>Próximamente</span>}
            </>
          );
          return t.href ? (
            <Link key={t.label} href={`${basePath}/${t.href}`} style={tile}>
              {inner}
            </Link>
          ) : (
            <div key={t.label} style={{ ...tile, opacity: 0.55 }}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const infoCard: React.CSSProperties = { borderRadius: 16, padding: "0.7rem 0.6rem", textDecoration: "none", minHeight: 96 };
const infoTitle: React.CSSProperties = { fontSize: "0.72rem", fontWeight: 700, color: "#1e293b", marginBottom: 6 };
const infoBody: React.CSSProperties = { fontSize: "0.78rem", color: "#334155" };
const tile: React.CSSProperties = {
  background: "#fff", borderRadius: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.08)", padding: "0.8rem 0.3rem",
  display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 6, textDecoration: "none", minHeight: 96, justifyContent: "center",
};
