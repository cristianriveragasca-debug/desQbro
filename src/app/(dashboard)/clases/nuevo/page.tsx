import { prisma } from "@/lib/prisma";
import { ClassForm } from "@/components/class-form";
import { createClassGroup } from "../actions";

export default async function NuevaClasePage() {
  const coaches = await prisma.user.findMany({ where: { role: "COACH" }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  return (
    <div>
      <h1>Nueva clase</h1>
      <ClassForm action={createClassGroup} submitLabel="Crear clase" coaches={coaches} />
    </div>
  );
}
