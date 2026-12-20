import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BrujulaBottomNav } from "@/components/brujula-bottom-nav";

export default async function BrujulaAdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) notFound();
  return (
    <div>
      <Link href="/brujula-admin" style={{ color: "#5c1a4a", fontSize: "0.85rem" }}>
        ← Volver a La Brújula
      </Link>
      <div style={{ background: "#fef3c7", color: "#92400e", padding: "0.6rem 0.9rem", borderRadius: 8, fontSize: "0.85rem", margin: "12px 0", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <span>Vista previa: así ve este padre de familia La Brújula.</span>
        <Link href={`/brujula-admin/${clientId}/ficha`} style={{ color: "#92400e", fontWeight: 700 }}>
          Ver ficha completa (admin) →
        </Link>
      </div>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        {children}
        <BrujulaBottomNav clientId={clientId} base={`/brujula-admin/${clientId}`} inline />
      </div>
    </div>
  );
}
