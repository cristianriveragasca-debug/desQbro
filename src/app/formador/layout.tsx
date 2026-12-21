import { getCoachContext } from "@/lib/coach";
import { CoachNav } from "@/components/coach-nav";

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCoachContext();
  return (
    <div className="coach-shell">
      <CoachNav name={ctx.name} role={ctx.isCoach ? "Formador desQbro" : "Vista de administrador"} isAdmin={!ctx.isCoach} />
      <main className="coach-main">{children}</main>
    </div>
  );
}
