"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BrujulaBottomNav({ clientId, base: baseProp, inline = false }: { clientId: string; base?: string; inline?: boolean }) {
  const path = usePathname();
  const base = baseProp ?? `/brujula/${clientId}`;
  const items = [
    { href: base, label: "Inicio", icon: "🏠", active: path === base },
    { href: `${base}/calendario`, label: "Calendario", icon: "📅", active: path.startsWith(`${base}/calendario`) },
    { href: `${base}/progreso`, label: "Progreso", icon: "📊", active: path.startsWith(`${base}/progreso`) },
    { href: `${base}/pagos`, label: "Pagos", icon: "💳", active: path.startsWith(`${base}/pagos`) },
    { href: inline ? base : "/brujula/cuenta", label: "Perfil", icon: "👤", active: false },
  ];
  return (
    <nav
      style={{
        position: inline ? "static" : "fixed", left: 0, right: 0, bottom: 0, zIndex: 40, ...(inline ? { marginTop: 20, borderRadius: 16, border: "1px solid #e2e8f0" } : {}), background: "#fff",
        borderTop: "1px solid #e2e8f0", boxShadow: "0 -4px 16px rgba(0,0,0,0.06)",
        display: "flex", justifyContent: "space-around", padding: "0.4rem 0.25rem calc(0.4rem + env(safe-area-inset-bottom))",
      }}
    >
      {items.map((i) => (
        <Link
          key={i.label}
          href={i.href}
          style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 2, textDecoration: "none",
            fontSize: "0.7rem", fontWeight: i.active ? 700 : 500, color: i.active ? "#1C6FA8" : "#64748b", minWidth: 58,
          }}
        >
          <span style={{ fontSize: "1.2rem", background: i.active ? "#dbeafe" : "transparent", borderRadius: 999, padding: "0.1rem 0.9rem" }}>{i.icon}</span>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
