/**
 * How a name is read aloud.
 *
 * The device voice reads "Atreus" as "AT-ree-us". Spelled the way it should
 * sound — Atrayus — it says "ah-TRAY-us". Only the text handed to the voice is
 * changed; every label on screen keeps its own spelling.
 *
 * The same substitution runs server-side (base44/shared/speechText.ts) for the
 * generated voice, so both paths say the name the same way.
 */
export function toSpoken(text) {
  return String(text || "").replace(/\bAtreus\b/gi, "Atrayus");
}