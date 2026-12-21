"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAccessGroup, getCoachContext } from "@/lib/coach";
import { canPlayMatches, defaultFormat, MATCH_FORMATS } from "@/lib/session-plan";

const fmt = (v: FormDataEntryValue | null, fallback: number) => { const n = parseInt(String(v ?? ""), 10); return MATCH_FORMATS.includes(n) ? n : fallback; };

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;
const int = (v: FormDataEntryValue | null) => {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const isoDate = (v: FormDataEntryValue | null) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : null);

async function loadMatch(matchId: string) {
  const ctx = await getCoachContext();
  const match = await prisma.match.findUnique({ where: { id: matchId }, include: { classGroup: { select: { id: true, coachId: true } } } });
  if (!match || !(await canAccessGroup(ctx, match.classGroupId))) redirect("/formador/partidos");
  return match;
}

export async function createMatch(formData: FormData) {
  const ctx = await getCoachContext();
  const groupId = String(formData.get("classGroupId") ?? "");
  const rival = text(formData.get("rival"));
  const dateStr = isoDate(formData.get("date"));
  if (!groupId || !rival || !dateStr) redirect(`/formador/partidos/nuevo?grupo=${groupId}&error=1`);
  if (!(await canAccessGroup(ctx, groupId))) redirect("/formador/partidos");
  const group = await prisma.classGroup.findUnique({ where: { id: groupId }, select: { category: true } });
  if (!canPlayMatches(group?.category)) redirect("/formador/partidos");

  const match = await prisma.match.create({
    data: {
      classGroupId: groupId,
      rival,
      competition: text(formData.get("competition")),
      date: new Date(`${dateStr}T00:00:00`),
      time: text(formData.get("time")),
      place: text(formData.get("place")),
      format: fmt(formData.get("format"), defaultFormat(group?.category)),
    },
  });
  revalidatePath("/formador/partidos");
  redirect(`/formador/partidos/${match.id}`);
}

export async function saveMatch(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const match = await loadMatch(matchId);
  const rival = text(formData.get("rival")) ?? match.rival;
  const format = fmt(formData.get("format"), match.format);
  let titularesCount = 0;
  const dateStr = isoDate(formData.get("date"));
  await prisma.match.update({
    where: { id: matchId },
    data: {
      rival,
      competition: text(formData.get("competition")),
      date: dateStr ? new Date(`${dateStr}T00:00:00`) : match.date,
      time: text(formData.get("time")),
      place: text(formData.get("place")),
      problem: text(formData.get("problem")),
      format,
    },
  });

  const enrollments = await prisma.enrollment.findMany({ where: { classGroupId: match.classGroupId }, select: { clientId: true } });
  for (const e of enrollments) {
    const role = String(formData.get(`role_${e.clientId}`) ?? "");
    if (role === "TITULAR" || role === "SUPLENTE") {
      // No pueden ser más titulares que el formato (fútbol 5, 7, 9 u 11); el resto pasa a suplente
      const finalRole = role === "TITULAR" && ++titularesCount > format ? "SUPLENTE" : role;
      const shirtNumber = int(formData.get(`shirt_${e.clientId}`));
      const fl = (v: FormDataEntryValue | null) => { const n = parseFloat(String(v ?? "")); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null; };
      const posX = finalRole === "TITULAR" ? fl(formData.get(`posx_${e.clientId}`)) : null;
      const posY = finalRole === "TITULAR" ? fl(formData.get(`posy_${e.clientId}`)) : null;
      await prisma.matchLineup.upsert({
        where: { matchId_clientId: { matchId, clientId: e.clientId } },
        update: { role: finalRole, shirtNumber, posX, posY },
        create: { matchId, clientId: e.clientId, role: finalRole, shirtNumber, posX, posY },
      });
    } else {
      await prisma.matchLineup.deleteMany({ where: { matchId, clientId: e.clientId } });
    }
  }
  revalidatePath("/formador/partidos");
  redirect(`/formador/partidos/${matchId}?saved=1`);
}

export async function addMatchEvent(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  await loadMatch(matchId);
  const type = String(formData.get("type") ?? "");
  if (!["GOL_FAVOR", "GOL_CONTRA", "AMARILLA", "ROJA", "SUSTITUCION"].includes(type)) redirect(`/formador/partidos/${matchId}`);
  await prisma.matchEvent.create({
    data: {
      matchId,
      type: type as "GOL_FAVOR",
      minute: int(formData.get("minute")),
      clientId: text(formData.get("clientId")),
      outClientId: type === "SUSTITUCION" ? text(formData.get("outClientId")) : null,
    },
  });
  revalidatePath(`/formador/partidos/${matchId}`);
  redirect(`/formador/partidos/${matchId}#eventos`);
}

export async function deleteMatchEvent(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  await loadMatch(matchId);
  await prisma.matchEvent.deleteMany({ where: { id: String(formData.get("eventId") ?? ""), matchId } });
  revalidatePath(`/formador/partidos/${matchId}`);
  redirect(`/formador/partidos/${matchId}#eventos`);
}

export async function deleteMatch(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  await loadMatch(matchId);
  await prisma.match.delete({ where: { id: matchId } });
  revalidatePath("/formador/partidos");
  redirect("/formador/partidos");
}
