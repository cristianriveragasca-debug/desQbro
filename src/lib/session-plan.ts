export const CONTENT_TYPES: Record<string, string> = {
  FISICO_MOTRIZ: "Físico-motriz",
  TECNICA: "Técnica",
  TACTICA: "Táctica",
  TEORICA: "Teórica / valores",
};

// Categorías que juegan partidos (ficha de partido habilitada)
export const MATCH_CATEGORIES = ["Sub 5", "Sub 7"];
export const canPlayMatches = (category: string | null | undefined) => !!category && MATCH_CATEGORIES.includes(category.trim());

export const EVENT_LABEL: Record<string, string> = {
  GOL_FAVOR: "⚽ Gol a favor",
  GOL_CONTRA: "🥅 Gol en contra",
  AMARILLA: "🟨 Tarjeta amarilla",
  ROJA: "🟥 Tarjeta roja",
  SUSTITUCION: "🔄 Sustitución",
};

// Formato de juego: fútbol 5, 7, 9 u 11 (jugadores titulares, incluido el arquero)
export const MATCH_FORMATS = [5, 7, 9, 11];
export function defaultFormat(category: string | null | undefined) {
  const n = parseInt(String(category ?? "").replace(/\D/g, ""), 10);
  return MATCH_FORMATS.includes(n) ? n : 7;
}
