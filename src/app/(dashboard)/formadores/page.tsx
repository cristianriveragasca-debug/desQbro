import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createCoach, deleteCoach, resetCoachPassword } from "./actions";

export default async function FormadoresPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { error, ok } = await searchParams;
  const coaches = await prisma.user.findMany({
    where: { role: "COACH" },
    orderBy: { name: "asc" },
    include: { coachGroups: { select: { id: true, name: true } } },
  });

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Formadores</h1>
      <p style={{ color: "#64748b" }}>
        Crea el usuario de cada formador. Luego asigna sus grupos en{" "}
        <Link href="/clases" style={{ color: "#5c1a4a", fontWeight: 600 }}>Programas y clases</Link> (campo «Formador a cargo»). El formador entra por desqbro.online/login y solo ve sus grupos.
      </p>
      {ok && <div style={{ background: "#dcfce7", color: "#166534", padding: "0.6rem 0.9rem", borderRadius: 8, marginBottom: 12 }}>Listo, guardado.</div>}
      {error && (
        <div style={{ background: "#fee2e2", color: "#dc2626", padding: "0.6rem 0.9rem", borderRadius: 8, marginBottom: 12 }}>
          {error === "correo" ? "Ya existe un usuario con ese correo." : "Revisa los datos: nombre, correo y una contraseña de mínimo 6 caracteres."}
        </div>
      )}

      <form action={createCoach} style={{ background: "#fff", padding: "1.25rem", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, alignItems: "end" }}>
        <label style={lbl}>Nombre<input name="name" required style={inp} /></label>
        <label style={lbl}>Correo<input name="email" type="email" required style={inp} /></label>
        <label style={lbl}>Contraseña inicial<input name="password" type="text" minLength={6} required style={inp} /></label>
        <button type="submit" style={{ background: "#ffc814", color: "#3d0f30", border: "none", padding: "0.65rem 1rem", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>Crear formador</button>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
        {coaches.length === 0 && <p style={{ color: "#94a3b8" }}>Aún no hay formadores.</p>}
        {coaches.map((c) => (
          <div key={c.id} style={{ background: "#fff", padding: "1rem 1.25rem", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <strong style={{ color: "#3d0f30" }}>{c.name}</strong>
                <div style={{ fontSize: "0.85rem", color: "#64748b" }}>{c.email}</div>
                <div style={{ fontSize: "0.8rem", color: "#5c1a4a", marginTop: 4 }}>
                  {c.coachGroups.length ? "Grupos: " + c.coachGroups.map((g) => g.name).join(" · ") : "Sin grupos asignados"}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
                <form action={resetCoachPassword} style={{ display: "flex", gap: 6 }}>
                  <input type="hidden" name="id" value={c.id} />
                  <input name="password" placeholder="Nueva contraseña" minLength={6} required style={{ ...inp, width: 150 }} />
                  <button type="submit" style={{ ...btn, background: "#e2e8f0", color: "#334155" }}>Cambiar</button>
                </form>
                <form action={deleteCoach}>
                  <input type="hidden" name="id" value={c.id} />
                  <button type="submit" style={{ ...btn, background: "#fee2e2", color: "#dc2626" }}>Eliminar</button>
                </form>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#334155" };
const inp: React.CSSProperties = { padding: "0.55rem 0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.9rem", boxSizing: "border-box", width: "100%" };
const btn: React.CSSProperties = { border: "none", padding: "0.5rem 0.8rem", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: "0.85rem" };
