/**
 * How Atreus sounds, rather than how Atreus is spelled.
 *
 * Speech engines read "Atreus" their own way, and they do not agree with each
 * other. Every line that leaves the app for a voice — generated or the device's
 * own — passes through here first, so the name is heard the same way everywhere.
 * The written name is never changed: this is applied to the text sent to the
 * voice, never to the text on screen.
 */
export function spokenForm(text) {
  if (!text) return "";
  return String(text).replace(/\bAtreus\b/gi, "Ah tray us");
}