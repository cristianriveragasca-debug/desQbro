import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type CoachContext = { userId: string; name: string; isCoach: boolean };

// Formador: ve solo sus grupos. Administrador/staff: ve todos (vista previa y supervisión).
export async function getCoachContext(): Promise<CoachContext> {
  const session = await auth();
  const user = session?.user as { id?: string; name?: string | null; role?: string } | undefined;
  if (!session || !user?.id || user.role === "PARENT") redirect("/login");
  return { userId: user.id, name: user.name ?? "Formador", isCoach: user.role === "COACH" };
}

export function groupsWhere(ctx: CoachContext) {
  return ctx.isCoach ? { coachId: ctx.userId } : {};
}

export async function canAccessGroup(ctx: CoachContext, groupId: string) {
  const g = await prisma.classGroup.findUnique({ where: { id: groupId }, select: { coachId: true } });
  if (!g) return false;
  return !ctx.isCoach || g.coachId === ctx.userId;
}

// Fecha de hoy en Colombia (el servidor corre en UTC)
export function bogotaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = parts.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return { y, m, d, iso: parts, dow: date.getUTCDay(), date };
}

export function isoOf(date: Date) {
  return date.toISOString().slice(0, 10);
}

export const PROGRAM_STYLE: Record<string, { label: string; color: string; bg: string; icon: string; fg: string }> = {
  DESQBRO_BEBES: { label: "desQbro Bebés", color: "#7D1F83", bg: "linear-gradient(135deg,#7D1F83,#a855c7)", fg: "#fff", icon: "👶" },
  DESQBRO_AQUA: { label: "desQbro AQUA", color: "#1C6FA8", bg: "linear-gradient(135deg,#1C6FA8,#5BBCE8)", fg: "#fff", icon: "🏊" },
  GUAGUAS_SOCCER: { label: "Güipas Soccer", color: "#d4a800", bg: "linear-gradient(135deg,#FFCE00,#ffe066)", fg: "#3d0f30", icon: "⚽" },
};
