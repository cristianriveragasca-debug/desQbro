// Plantillas del Carné de Progreso por programa
export type Area = { key: string; title: string; subtitle: string; icon: string; color: string; items: string[] };
export type Template = { program: string; name: string; subtitle: string; levels: string[]; percent: boolean; areas: Area[] };

const C = { blue: "#1565c0", green: "#2e8b22", purple: "#6a1b9a", orange: "#ef7d00" };
const STARS = ["Inicia", "En proceso", "Avanza", "Logrado", "Destacado"];

const VALUES: Area = { key: "valores", title: "Comportamiento / Valores", subtitle: "Actitud dentro y fuera del entrenamiento", icon: "🤝", color: C.orange, items: ["Respeto", "Disciplina", "Trabajo en equipo"] };

export const TEMPLATES: Record<string, Template> = {
  GUAGUAS_SOCCER: {
    program: "GUAGUAS_SOCCER", name: "Güipas Soccer", subtitle: "Escuela de Fútbol Infantil", levels: STARS, percent: true,
    areas: [
      { key: "tecnica", title: "Técnica", subtitle: "Habilidades con el balón", icon: "⚽", color: C.blue, items: ["Control y conducción", "Pase y recepción", "Remate"] },
      { key: "tactica", title: "Táctica", subtitle: "Comprensión del juego", icon: "🏆", color: C.green, items: ["Toma de decisiones", "Juego en equipo", "Posicionamiento"] },
      { key: "fisica", title: "Condición Física", subtitle: "Rendimiento y energía", icon: "🏋️", color: C.purple, items: ["Resistencia", "Velocidad", "Coordinación"] },
      { ...VALUES, subtitle: "Actitud dentro y fuera de la cancha" },
    ],
  },
  DESQBRO_AQUA: {
    program: "DESQBRO_AQUA", name: "desQbro AQUA", subtitle: "Escuela de Natación Infantil", levels: STARS, percent: true,
    areas: [
      { key: "tecnica", title: "Técnica de nado", subtitle: "Habilidades en el agua", icon: "🏊", color: C.blue, items: ["Flotación", "Patada", "Brazada y respiración"] },
      { key: "seguridad", title: "Seguridad acuática", subtitle: "Confianza y autocuidado", icon: "🛟", color: C.green, items: ["Inmersión", "Entrada y salida segura", "Autonomía en el agua"] },
      { key: "fisica", title: "Condición Física", subtitle: "Rendimiento y energía", icon: "💪", color: C.purple, items: ["Resistencia", "Velocidad", "Coordinación"] },
      { ...VALUES, subtitle: "Actitud dentro y fuera de la piscina" },
    ],
  },
  DESQBRO_BEBES: {
    program: "DESQBRO_BEBES", name: "desQbro Bebés", subtitle: "Estimulación Acuática", levels: ["Explorando", "Con ayuda", "Lo logra"], percent: false,
    areas: [
      { key: "adaptacion", title: "Adaptación al agua", subtitle: "Confianza y disfrute", icon: "💧", color: C.blue, items: ["Confianza en el agua", "Disfruta la sesión", "Acepta agua en el rostro"] },
      { key: "acuaticas", title: "Habilidades acuáticas", subtitle: "Primeros movimientos", icon: "🐠", color: C.green, items: ["Flotación asistida", "Inmersión", "Desplazamiento"] },
      { key: "motor", title: "Desarrollo motor", subtitle: "Cuerpo y movimiento", icon: "🧸", color: C.purple, items: ["Coordinación", "Equilibrio", "Agarre"] },
      { key: "vinculo", title: "Vínculo y social", subtitle: "Con su acompañante y su grupo", icon: "💛", color: C.orange, items: ["Vínculo con el acompañante", "Responde a canciones y consignas", "Interactúa con otros"] },
    ],
  },
};

export type Scores = Record<string, number>; // "area.indice" -> nivel

export function parseScores(json: string | null | undefined): Scores {
  try {
    const o = JSON.parse(json || "{}");
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
}

// Promedio del área como fracción 0-1 (null si no tiene calificaciones)
export function areaRatio(t: Template, area: Area, s: Scores) {
  const v = area.items.map((_, i) => s[`${area.key}.${i}`]).filter((n): n is number => n >= 1 && n <= t.levels.length);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length / t.levels.length : null;
}

export function overallRatio(t: Template, s: Scores) {
  const v = t.areas.map((a) => areaRatio(t, a, s)).filter((n): n is number => n != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export const levelName = (t: Template, ratio: number) => t.levels[Math.max(0, Math.round(ratio * t.levels.length) - 1)];

export function currentPeriod(date: Date) {
  return `${date.getUTCFullYear()}-Q${Math.floor(date.getUTCMonth() / 3) + 1}`;
}

export function previousPeriod(p: string) {
  const [y, q] = p.split("-Q").map(Number);
  return q === 1 ? `${y - 1}-Q4` : `${y}-Q${q - 1}`;
}

export const periodLabel = (p: string) => p.replace(/(\d+)-(Q\d)/, "$2 – $1");
export const isPeriod = (p: string | undefined): p is string => !!p && /^\d{4}-Q[1-4]$/.test(p);

// Primer día del trimestre y primer día del siguiente
export function periodRange(p: string) {
  const [y, q] = p.split("-Q").map(Number);
  return { gte: new Date(Date.UTC(y, (q - 1) * 3, 1)), lt: new Date(Date.UTC(y, q * 3, 1)) };
}
