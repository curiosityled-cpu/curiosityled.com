/**
 * The voices Atreus can speak in.
 *
 * Each one is a stored, generated voice rather than a browser voice, so Atreus
 * sounds the same on a laptop in a meeting room and on a phone in a car park.
 * The keys must match the allowlist in the `aiMedia` function.
 */
export const ATREUS_VOICES = [
  { key: "storm", label: "Storm", description: "Male, formal and authoritative — the default." },
  { key: "river", label: "River", description: "Male, calm and unhurried." },
  { key: "honey", label: "Honey", description: "Female, warm and soft." },
  { key: "sunny", label: "Sunny", description: "Female, bright and upbeat — good for encouragement." },
  { key: "spark", label: "Spark", description: "Energetic and quick — for short nudges." },
];

// Atreus speaks as a male voice unless the person chooses otherwise.
export const DEFAULT_VOICE = "storm";

const STORAGE_KEY = "cl-atreus-voice";

export function readVoicePreference() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { voice: DEFAULT_VOICE, speakReplies: false };
    const parsed = JSON.parse(raw);
    return {
      voice: ATREUS_VOICES.some((v) => v.key === parsed.voice) ? parsed.voice : DEFAULT_VOICE,
      speakReplies: parsed.speakReplies === true,
    };
  } catch (_) {
    return { voice: DEFAULT_VOICE, speakReplies: false };
  }
}

export function writeVoicePreference(preference) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
  } catch (_) {
    /* storage unavailable — the preference lasts the session only */
  }
}

/**
 * Turns a markdown reply into something worth hearing.
 *
 * Headings, emphasis, links and code fences are punctuation for the eye; read
 * aloud they become noise. Links keep their words, code is dropped, and the
 * result is capped so a long answer does not become a long wait.
 */
export function toSpeakableText(markdown, limit = 900) {
  if (!markdown) return "";
  let text = String(markdown)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/[*_~]{1,3}/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\s+/g, " ")
    // Spoken, not spelled: the voice flattens "Atreus" unless it is written the
    // way it sounds. Only the audio is affected; the reply on screen is unchanged.
    .replace(/\bAtreus('s|’s)?\b/g, (_m, possessive) => (possessive ? "Ah-tray-us’s" : "Ah-tray-us"))
    .trim();
  if (text.length > limit) {
    const cut = text.slice(0, limit);
    const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    text = lastStop > 200 ? cut.slice(0, lastStop + 1) : `${cut}…`;
  }
  return text;
}