/** eleven_flash_v2_5: ~0.5 credits per character */
export const CREDITS_PER_CHAR = 0.5;
export const SOUND_EFFECT_CREDITS = 200;
export const MAX_EPISODE_CHARS = 2500;
export const MAX_NOTES_CHARS = 8000;
export const MAX_URL_LENGTH = 2048;
export const TARGET_MIN_CHARS = 1400;
export const TARGET_MAX_CHARS = 1900;

export function estimateTtsCredits(characterCount: number): number {
  return Math.ceil(characterCount * CREDITS_PER_CHAR);
}

export function estimateTotalCredits(
  characterCount: number,
  includeIntro: boolean,
): number {
  return (
    estimateTtsCredits(characterCount) +
    (includeIntro ? SOUND_EFFECT_CREDITS : 0)
  );
}

export function countScriptChars(
  turns: Array<{ text: string }>,
): number {
  return turns.reduce((sum, t) => sum + t.text.length, 0);
}

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}
