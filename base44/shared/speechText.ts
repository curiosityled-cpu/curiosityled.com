/**
 * How a name is read aloud.
 *
 * A speech model reads "Atreus" as "AT-ree-us". Spelled the way it should sound
 * — Atrayus — it says "ah-TRAY-us", which is the name. Only the text handed to
 * the voice is changed; every label on screen keeps its own spelling.
 */
export function speakable(text: string): string {
  return String(text || '').replace(/\bAtreus\b/gi, 'Atrayus');
}