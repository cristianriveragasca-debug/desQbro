import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BrujulaBottomNav } from "@/components/brujula-bottom-nav";

export default async function BrujulaChildLayout({ children, params }: { children: React.ReactNode; params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) redirect("/brujula/login");

  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { parentAccountId: true } });
  if (!client) notFound();
  if (client.parentAccountId !== userId) redirect("/brujula");

  return (
    <div style={{ paddingBottom: 84 }}>
      {children}
      <BrujulaBottomNav clientId={clientId} />
    </div>
  );
}
