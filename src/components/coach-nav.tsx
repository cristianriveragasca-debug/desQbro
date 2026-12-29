"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";

const ITEMS: { href: string; label: string; icon: string; enabled: boolean }[] = [
  { href: "/formador", label: "Inicio", icon: "🏠", enabled: true },
  { href: "/formador/grupos", label: "Mis Grupos", icon: "👥", enabled: true },
  { href: "/formador/asistencia", label: "Asistencia y sesión", icon: "✅", enabled: true },
  { href: "/formador/planificacion", label: "Planificación", icon: "📅", enabled: true },
  { href: "/formador/partidos", label: "Partidos", icon: "⚽", enabled: true },
  { href: "/formador/evaluaciones", label: "Evaluaciones", icon: "📊", enabled: true },
  { href: "#", label: "Reportes", icon: "📄", enabled: false },
  { href: "#", label: "Comunidad", icon: "🤝", enabled: false },
];

export function CoachNav({ name, role, isAdmin = false }: { name: string; role: string; isAdmin?: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/formador" ? path === href : path.startsWith(href));
  return (
    <aside className="coach-side">
      <div className="coach-brand">
        <div style={{ background: "#fff", borderRadius: 12, padding: "0.5rem 0.7rem", display: "inline-block" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpeg" alt="desQbro" style={{ height: 38, width: "auto", display: "block" }} />
        </div>
        <div style={{ fontSize: "0.72rem", opacity: 0.9, marginTop: 6 }}>Jugar, aprender y transformar</div>
      </div>
      <nav className="coach-links">
        {ITEMS.map((i) =>
          i.enabled ? (
            <Link key={i.label} href={i.href} className={active(i.href) ? "coach-link active" : "coach-link"}>
              <span>{i.icon}</span>
              {i.label}
            </Link>
          ) : (
            <span key={i.label} className="coach-link disabled">
              <span>{i.icon}</span>
              {i.label}
              <small>Pronto</small>
            </span>
          )
        )}
      </nav>
      {isAdmin && (
        <Link href="/" className="coach-link" style={{ background: "rgba(255,255,255,0.15)" }}>
          <span>←</span>
          Volver al panel CEO
        </Link>
      )}
      <div className="coach-user">
        <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{name}</div>
        <div style={{ fontSize: "0.75rem", opacity: 0.8, marginBottom: 8 }}>{role}</div>
        <SignOutButton />
      </div>
    </aside>
  );
}
