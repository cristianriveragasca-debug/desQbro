// Plantillas de plan semanal y ficha de sesión según el programa (fútbol o natación)
type Contents = [key: "fisico" | "tecnica" | "tactica" | "teorica", type: string, label: string][];
type Section = { key: "warmup" | "main" | "cooldown"; title: string; ph: string };
export type Planning = { sport: "soccer" | "pool"; discipline: string; sheetTitle: string; tasks: string; athletes: string; objective: string; contents: Contents; sections: Section[] };

const contents = (a: string, b: string, c: string, d: string): Contents => [
  ["fisico", "FISICO_MOTRIZ", a],
  ["tecnica", "TECNICA", b],
  ["tactica", "TACTICA", c],
  ["teorica", "TEORICA", d],
];

export const PLANNING: Record<string, Planning> = {
  GUAGUAS_SOCCER: {
    sport: "soccer", discipline: "Fútbol Formativo", sheetTitle: "FICHA DE SESIÓN DE ENTRENAMIENTO", tasks: "TAREAS DEL ENTRENAMIENTO", athletes: "No. DEPORTISTAS",
    objective: "Ej: Desarrollar la coordinación con énfasis en la conducción con empeine",
    contents: contents("Físico (motriz)", "Técnica", "Táctica", "Teórica"),
    sections: [
      { key: "warmup", title: "CALENTAMIENTO", ph: "Ej: Charla breve, circuito de relevos, movilidad" },
      { key: "main", title: "PARTE CENTRAL", ph: "Ej: 1. Conducción hasta el platillo · 2. Juego 1 vs 1 · 3. Fútbol reducido 3 vs 3" },
      { key: "cooldown", title: "VUELTA A LA CALMA", ph: "Ej: Estiramiento, charla de cierre" },
    ],
  },
  DESQBRO_AQUA: {
    sport: "pool", discipline: "Natación Formativa", sheetTitle: "FICHA DE SESIÓN DE NATACIÓN", tasks: "TAREAS EN EL AGUA", athletes: "No. NADADORES",
    objective: "Ej: Mejorar la patada de crol con respiración lateral",
    contents: contents("Físico (motriz)", "Técnica de nado", "Seguridad acuática", "Valores / teórica"),
    sections: [
      { key: "warmup", title: "ACTIVACIÓN Y ENTRADA AL AGUA", ph: "Ej: Movilidad en seco, entrada segura, burbujas, juego de desplazamiento" },
      { key: "main", title: "PARTE CENTRAL", ph: "Ej: 1. Patada con tabla · 2. Flotación y deslizamiento · 3. Brazada con respiración" },
      { key: "cooldown", title: "VUELTA A LA CALMA", ph: "Ej: Flotación dorsal, juego libre, salida segura y cierre" },
    ],
  },
  DESQBRO_BEBES: {
    sport: "pool", discipline: "Estimulación Acuática", sheetTitle: "FICHA DE SESIÓN DE ESTIMULACIÓN", tasks: "ACTIVIDADES CON EL ACOMPAÑANTE", athletes: "No. BEBÉS",
    objective: "Ej: Ganar confianza en la flotación dorsal asistida",
    contents: contents("Desarrollo motor", "Habilidades acuáticas", "Adaptación al agua", "Vínculo y canciones"),
    sections: [
      { key: "warmup", title: "BIENVENIDA Y ADAPTACIÓN", ph: "Ej: Canción de saludo, entrada en brazos, agua en hombros y nuca" },
      { key: "main", title: "PARTE CENTRAL", ph: "Ej: Flotación asistida, desplazamientos, juego con aros y juguetes" },
      { key: "cooldown", title: "RELAJACIÓN Y DESPEDIDA", ph: "Ej: Masaje en el agua, canción de despedida" },
    ],
  },
};

export const planningOf = (program: string) => PLANNING[program] ?? PLANNING.GUAGUAS_SOCCER;

// Un plan semanal por programa y categoría
export const planKey = (g: { program: string; category: string | null; name: string }) => `${g.program}:${g.category?.trim() || g.name}`;
