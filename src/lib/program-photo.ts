import { readFile } from "fs/promises";
import path from "path";

const FILES: Record<string, string> = { bebes: "prog-bebes.jpg", aqua: "prog-aqua.jpg", soccer: "prog-soccer.jpg" };

// Fotos reales de niños: viven en private-assets/ (fuera de Git y de public/) y solo se sirven con sesión.
export async function programPhotoResponse(program: string) {
  const file = FILES[program];
  if (!file) return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), "private-assets", file));
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}

export function programPhotoKey(program: string): "bebes" | "aqua" | "soccer" {
  return program === "DESQBRO_AQUA" ? "aqua" : program === "GUAGUAS_SOCCER" ? "soccer" : "bebes";
}
