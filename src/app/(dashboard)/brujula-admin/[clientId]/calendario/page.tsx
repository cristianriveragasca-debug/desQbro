import Link from "next/link";
import { BrujulaChildView } from "@/components/brujula-child-view";

export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  return (
    <div>
      <Link href={`/brujula-admin/${clientId}`} style={{ color: "#1C6FA8", fontSize: "0.9rem", fontWeight: 600 }}>
        ← Inicio
      </Link>
      <h1 style={{ margin: "8px 0 0", color: "#3d0f30" }}>Calendario</h1>
      <BrujulaChildView clientId={clientId} only="calendario" />
    </div>
  );
}
