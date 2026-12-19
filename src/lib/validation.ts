import {
  MAX_EPISODE_CHARS,
  MAX_NOTES_CHARS,
  MAX_URL_LENGTH,
  countScriptChars,
} from "./credits";
import type { DialogueTurn, Language, Style } from "./types";

const LANGUAGES = new Set<Language>(["es", "en"]);
const STYLES = new Set<Style>(["tech", "divulgativo", "ejecutivo"]);

export function parseLanguage(value: unknown): Language {
  if (typeof value === "string" && LANGUAGES.has(value as Language)) {
    return value as Language;
  }
  return "es";
}

export function parseStyle(value: unknown): Style {
  if (typeof value === "string" && STYLES.has(value as Style)) {
    return value as Style;
  }
  return "tech";
}

export function parseBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  return fallback;
}

export function validateUrlInput(url: unknown): string {
  if (typeof url !== "string") throw new Error("URL requerida.");
  const trimmed = url.trim();
  if (!trimmed) throw new Error("URL requerida.");
  if (trimmed.length > MAX_URL_LENGTH) {
    throw new Error("URL demasiado larga.");
  }
  return trimmed;
}

export function validateNotesInput(notes: unknown): string {
  if (typeof notes !== "string") throw new Error("Notas requeridas.");
  const trimmed = notes.trim();
  if (trimmed.length < 20) throw new Error("Las notas son demasiado cortas.");
  if (trimmed.length > MAX_NOTES_CHARS) {
    throw new Error("Las notas superan el límite permitido.");
  }
  return trimmed;
}

export function validateTurns(turns: unknown): DialogueTurn[] {
  if (!Array.isArray(turns)) throw new Error("Guion inválido.");
  if (turns.length < 4 || turns.length > 16) {
    throw new Error("El guion debe tener entre 4 y 16 turnos.");
  }
  const cleaned: DialogueTurn[] = [];
  for (const turn of turns) {
    if (!turn || typeof turn !== "object") {
      throw new Error("Turno de diálogo inválido.");
    }
    const host = (turn as { host?: string }).host;
    const text = (turn as { text?: string }).text;
    if (host !== "A" && host !== "B") {
      throw new Error("Cada turno necesita un host A o B.");
    }
    if (typeof text !== "string") throw new Error("Texto de turno inválido.");
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 500) {
      throw new Error("Cada línea debe tener entre 1 y 500 caracteres.");
    }
    cleaned.push({ host, text: trimmed });
  }
  const chars = countScriptChars(cleaned);
  if (chars > MAX_EPISODE_CHARS) {
    throw new Error(
      `El episodio supera el máximo de ${MAX_EPISODE_CHARS} caracteres.`,
    );
  }
  if (chars < 200) {
    throw new Error("El guion es demasiado corto para sintetizar.");
  }
  return cleaned;
}
