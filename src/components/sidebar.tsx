"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";

type NavItem = { href: string; label: string; icon: string; enabled: boolean };
type NavGroup = { title?: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { href: "/", label: "Dashboard", icon: "🏠", enabled: true },
      { href: "/clases", label: "Programas y clases", icon: "🏆", enabled: true },
      { href: "/asistencia", label: "Asistencia", icon: "✅", enabled: true },
      { href: "/clientes", label: "Niños y Familias", icon: "👨‍👩‍👧", enabled: true },
      { href: "/brujula-admin", label: "Evaluaciones · La Brújula", icon: "📈", enabled: true },
      { href: "/financiero", label: "Finanzas", icon: "💰", enabled: true },
      { href: "/reportes", label: "Reportes", icon: "📊", enabled: true },
    ],
  },
  {
    title: "Comunidad",
    items: [
      { href: "/eventos", label: "Eventos especiales", icon: "🎉", enabled: true },
      { href: "/reservas", label: "Clase de experiencia", icon: "📝", enabled: true },
      { href: "/formadores", label: "Formadores (usuarios)", icon: "👩‍🏫", enabled: true },
      { href: "/formador", label: "Panel de Formadores", icon: "🧑‍🏫", enabled: true },
      { href: "/movimiente-admin", label: "Vacacional desQbro", icon: "🌞", enabled: true },
    ],
  },
  {
    title: "Próximamente",
    items: [
      
      { href: "/marketing", label: "Marketing WhatsApp", icon: "💬", enabled: false },
    ],
  },
];

const PLUM = "#5B1542";
const LIME = "#C1F600";
const YELLOW = "#FFCE00";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const initial = (userName.trim()[0] ?? "D").toUpperCase();

  return (
    <>
      <div className="app-topbar">
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          style={{ background: "none", border: "none", color: "#fff", fontSize: "1.5rem", cursor: "pointer", lineHeight: 1, padding: 4 }}
        >
          ☰
        </button>
        <div style={{ background: "#fff", borderRadius: 8, padding: "0.3rem 0.5rem" }}>
          <Image src="/logo.jpeg" alt="desQbro" width={100} height={42} style={{ height: 28, width: "auto", display: "block" }} priority />
        </div>
        <div style={{ width: 28 }} />
      </div>

      <div className={`drawer-overlay ${open ? "open" : ""}`} onClick={() => setOpen(false)} />

      <aside
        className={`app-sidebar ${open ? "open" : ""}`}
        style={{
          background: `linear-gradient(180deg, ${PLUM} 0%, #3d0f30 100%)`,
          color: "#fff",
          padding: "1.25rem 0.9rem",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ background: "#fff", borderRadius: 12, padding: "0.6rem 0.75rem" }}>
          <Image src="/logo.jpeg" alt="desQbro" width={200} height={84} style={{ width: "100%", height: "auto", display: "block" }} priority />
        </div>
        <div style={{ textAlign: "center", fontSize: "0.72rem", color: "rgba(255,255,255,0.75)", margin: "8px 0 18px", letterSpacing: 0.3 }}>
          Jugar, aprender y transformar
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
          {NAV_GROUPS.map((group, gi) => (
            <div key={gi} style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: group.title ? 14 : 0 }}>
              {group.title && (
                <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: 1, color: "rgba(255,255,255,0.5)", padding: "0 0.75rem 4px" }}>
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const active = item.enabled && isActive(pathname, item.href);
                const base: React.CSSProperties = {
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "0.55rem 0.75rem",
                  borderRadius: 10,
                  fontSize: "0.88rem",
                  textDecoration: "none",
                };
                return item.enabled ? (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    style={{
                      ...base,
                      background: active ? LIME : "transparent",
                      color: active ? PLUM : "rgba(255,255,255,0.88)",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    <span aria-hidden style={{ width: 20, textAlign: "center" }}>{item.icon}</span>
                    {item.label}
                  </Link>
                ) : (
                  <span key={item.href} title="Próximamente" style={{ ...base, color: "rgba(255,255,255,0.4)", cursor: "default" }}>
                    <span aria-hidden style={{ width: 20, textAlign: "center", opacity: 0.6 }}>{item.icon}</span>
                    {item.label}
                  </span>
                );
              })}
            </div>
          ))}
        </nav>

        <div style={{ fontStyle: "italic", color: YELLOW, fontSize: "0.95rem", textAlign: "center", margin: "18px 6px 14px", lineHeight: 1.3 }}>
          Jugar también es construir un mejor futuro
        </div>

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.15)", paddingTop: "0.9rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div
              aria-hidden
              style={{ width: 38, height: 38, borderRadius: "50%", background: YELLOW, color: PLUM, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
            >
              {initial}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{userName}</div>
              <div style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.6)" }}>desQbro</div>
            </div>
          </div>
          <SignOutButton />
        </div>
      </aside>
    </>
  );
}
