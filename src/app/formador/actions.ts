"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAccessGroup, getCoachContext } from "@/lib/coach";

function status(v: FormDataEntryValue | null): "PRESENTE" | "AUSENTE" | "JUSTIFICADO" {
  return v === "AUSENTE" || v === "JUSTIFICADO" ? v : "PRESENTE";
}
const text = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;

export async function saveCoachSession(formData: FormData) {
  const ctx = await getCoachContext();
  const groupId = String(formData.get("classGroupId") ?? "");
  const dateStr = String(formData.get("date") ?? "");
  if (!groupId || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
  if (!(await canAccessGroup(ctx, groupId))) redirect("/formador");

  // Mismo formato que la asistencia del panel de administración (medianoche local del servidor)
  const date = new Date(`${dateStr}T00:00:00`);
  const data = { objective: text(formData.get("objective")), taught: text(formData.get("taught")), notes: text(formData.get("notes")) };
  const session = await prisma.classSession.upsert({
    where: { classGroupId_date: { classGroupId: groupId, date } },
    update: data,
    create: { classGroupId: groupId, date, ...data },
  });

  const enrollments = await prisma.enrollment.findMany({ where: { classGroupId: groupId }, select: { clientId: true } });
  await Promise.all(
    enrollments.map((e) => {
      const values = {
        status: status(formData.get(`status_${e.clientId}`)),
        learned: text(formData.get(`learned_${e.clientId}`)),
        toStrengthen: text(formData.get(`strengthen_${e.clientId}`)),
      };
      return prisma.attendance.upsert({
        where: { clientId_classSessionId: { clientId: e.clientId, classSessionId: session.id } },
        update: values,
        create: { clientId: e.clientId, classSessionId: session.id, ...values },
      });
    })
  );

  revalidatePath("/formador");
  revalidatePath("/asistencia");
  redirect(`/formador/sesion/${groupId}?fecha=${dateStr}&saved=1`);
}
