"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCoachContext, groupsWhere } from "@/lib/coach";
import { isPeriod, TEMPLATES } from "@/lib/evaluation";
import type { Program } from "@/generated/prisma/client";

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim().slice(0, 1500) || null;

const measure = (v: FormDataEntryValue | null, min: number, max: number) => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 10) / 10 : null;
};

export async function saveEvaluation(formData: FormData) {
  const ctx = await getCoachContext();
  const clientId = String(formData.get("clientId") ?? "");
  const program = String(formData.get("program") ?? "");
  const period = String(formData.get("period") ?? "");
  const t = TEMPLATES[program];
  if (!t || !isPeriod(period)) redirect("/formador/evaluaciones");
  const enrolled = await prisma.enrollment.findFirst({ where: { clientId, classGroup: { ...groupsWhere(ctx), program: program as Program } } });
  if (!enrolled) redirect("/formador/evaluaciones");

  const scores: Record<string, number> = {};
  for (const a of t.areas) {
    a.items.forEach((_, i) => {
      const n = Number(formData.get(`${a.key}.${i}`));
      if (Number.isInteger(n) && n >= 1 && n <= t.levels.length) scores[`${a.key}.${i}`] = n;
    });
  }
  const data = {
    scores: JSON.stringify(scores),
    weightKg: measure(formData.get("weightKg"), 2, 150),
    heightCm: measure(formData.get("heightCm"), 40, 220),
    comment: text(formData.get("comment")),
    objectives: text(formData.get("objectives")),
    authorName: ctx.name,
    published: formData.get("publish") === "1" && Object.keys(scores).length > 0,
  };
  await prisma.evaluation.upsert({
    where: { clientId_program_period: { clientId, program: program as Program, period } },
    update: data,
    create: { clientId, program: program as Program, period, ...data },
  });
  revalidatePath("/formador/evaluaciones");
  redirect(`/formador/evaluaciones/${clientId}?programa=${program}&periodo=${period}&saved=1`);
}
