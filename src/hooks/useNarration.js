import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * Speaks the walkthrough's narration.
 *
 * The voice is generated, not borrowed from the visitor's laptop, so the demo
 * sounds the same on every machine and reads like a person explaining something
 * rather than an announcer. The device's own voice is the fallback, and if
 * neither can play the walkthrough still works on text alone.
 *
 * A line is generated once and cached for the session: replaying a step or
 * re-walking the storyline costs nothing after the first pass. Nothing is
 * generated before the visitor's first interaction, because the browser would
 * refuse to play it anyway.
 */

// The voice is chosen server-side in the `aiMedia` function, so the browser can
// never ask for one that does not exist. It is Honey — warm and soft.
const CACHE_KEY = "cl-demo-narration-v3";
const NATURAL = /(natural|samantha|ava|aria|jenny|allison|serena|karen|google us english|enhanced)/i;

const memo = new Map();
let unlocked = false;

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) Object.entries(JSON.parse(raw)).forEach(([key, url]) => memo.set(key, url));
  } catch {
    /* storage unavailable — the map still caches this session */
  }
}

function writeCache(text, url) {
  memo.set(text, url);
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[text] = url;
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
}

export default function useNarration() {
  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef(null);
  const utterRef = useRef(null);
  const voiceRef = useRef(null);
  const tokenRef = useRef(0);
  const textRef = useRef("");
  const voiceOnRef = useRef(true);
  voiceOnRef.current = voiceOn;

  const deviceSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

  useEffect(() => {
    readCache();
    if (typeof window === "undefined") return undefined;
    const unlock = () => {
      unlocked = true;
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // The device voice is only the fallback; pick the most natural one installed.
  useEffect(() => {
    if (!deviceSupported) return undefined;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const english = voices.filter((v) => /^en/i.test(v.lang || ""));
      // American first: a British or Australian system voice is not the accent
      // this walkthrough is read in.
      const american = english.filter((v) => /^en[-_]us$/i.test(v.lang || ""));
      voiceRef.current =
        american.find((v) => NATURAL.test(v.name)) ||
        american[0] ||
        english.find((v) => NATURAL.test(v.name)) ||
        english[0] ||
        voices[0] ||
        null;
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      window.speechSynthesis.cancel();
    };
  }, [deviceSupported]);

  useEffect(
    () => () => {
      tokenRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
        audioRef.current.load();
      }
      if (deviceSupported) window.speechSynthesis.cancel();
    },
    [deviceSupported]
  );

  /**
   * Silence the line that is playing, completely.
   *
   * One audio element is reused for the whole session and its source is
   * released on stop, so a line that was still buffering when the visitor moved
   * on can never start sounding after the next one has begun.
   */
  const stop = useCallback(() => {
    tokenRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    utterRef.current = null;
    textRef.current = "";
    if (deviceSupported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [deviceSupported]);

  const speakDevice = useCallback(
    (text, token) => {
      if (!deviceSupported) return;
      window.speechSynthesis.cancel();
      // The device voice must say the product name the same way the generated
      // voice does, so it is handed the phonetic spelling rather than the word.
      const utterance = new SpeechSynthesisUtterance(
        text.replace(/\bAtreus('s|’s)?\b/g, (_m, possessive) => (possessive ? "Ah-tray-us’s" : "Ah-tray-us"))
      );
      if (voiceRef.current) utterance.voice = voiceRef.current;
      utterance.rate = 0.97;
      utterance.pitch = 1;
      // A queued line the visitor has already moved past must never sound, so
      // it is cancelled the moment it tries to start.
      utterance.onstart = () => {
        if (token !== tokenRef.current) {
          window.speechSynthesis.cancel();
          return;
        }
        setSpeaking(true);
      };
      utterance.onend = () => {
        if (token === tokenRef.current) setSpeaking(false);
      };
      utterance.onerror = () => {
        if (token === tokenRef.current) setSpeaking(false);
      };
      utterRef.current = utterance;
      // cancel() leaves its queue behind when speak() follows in the same tick,
      // which is how an abandoned line comes back mid-way through the next one.
      // Speaking on the next tick, after cancelling again, is what clears it.
      window.setTimeout(() => {
        if (token !== tokenRef.current) return;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      }, 80);
    },
    [deviceSupported]
  );

  const play = useCallback((url, token, text) => {
    if (token !== tokenRef.current || text !== textRef.current) return;
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    // Start from a released element, so a line that was still buffering can
    // never resume under the new one.
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    // Generated audio and the device voice must never sound together.
    if (deviceSupported) window.speechSynthesis.cancel();
    // A line that arrives after the visitor has moved on is dropped, never
    // played over the current one.
    audio.onplay = () => {
      if (token !== tokenRef.current || text !== textRef.current) {
        audio.pause();
        return;
      }
      setSpeaking(true);
    };
    audio.onended = () => {
      if (token === tokenRef.current) setSpeaking(false);
    };
    audio.onerror = () => {
      if (token === tokenRef.current) setSpeaking(false);
    };
    audio.src = url;
    audio.play().catch(() => {
      if (token === tokenRef.current) setSpeaking(false);
    });
  }, [deviceSupported]);

  const speak = useCallback(
    async (text) => {
      if (!text || !voiceOnRef.current) return;
      stop();
      const token = tokenRef.current;
      textRef.current = text;

      const cached = memo.get(text);
      if (cached) {
        play(cached, token, text);
        return;
      }

      if (!unlocked) return;

      setSpeaking(true);
      try {
        // Generated audio comes from the backend, which owns the voice and the
        // budget. Anonymous visitors fall back to the device voice below.
        const { data: result } = await base44.functions.invoke('aiMedia', {
          task: 'narration',
          input: { text },
        });
        if (token !== tokenRef.current) return;
        if (!result?.url) throw new Error("no audio returned");
        writeCache(text, result.url);
        play(result.url, token, text);
      } catch {
        if (token !== tokenRef.current) return;
        speakDevice(text, token);
      }
    },
    [play, speakDevice, stop]
  );

  return { supported: true, voiceOn, setVoiceOn, speaking, speak, stop };
}