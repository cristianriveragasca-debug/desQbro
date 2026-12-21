"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || role === "COACH" || role === "PARENT") redirect("/login");
}

export async function createCoach(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !email || password.length < 6) redirect("/formadores?error=datos");
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) redirect("/formadores?error=correo");
  await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 10), role: "COACH" } });
  revalidatePath("/formadores");
  redirect("/formadores?ok=1");
}

export async function resetCoachPassword(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!id || password.length < 6) redirect("/formadores?error=datos");
  await prisma.user.updateMany({ where: { id, role: "COACH" }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  redirect("/formadores?ok=1");
}

export async function deleteCoach(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.user.deleteMany({ where: { id, role: "COACH" } });
  revalidatePath("/formadores");
  redirect("/formadores");
}
