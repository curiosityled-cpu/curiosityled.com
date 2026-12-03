import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * Speaks the walkthrough's narration.
 *
 * The voice is generated in American English by the `demoNarration` function,
 * not borrowed from the visitor's laptop, so the demo sounds the same on every
 * machine and reads like a person explaining something rather than an
 * announcer. The device's own US voice is the fallback, and if neither can play
 * the walkthrough still works on text alone.
 *
 * A line is generated once and its file kept for the session: replaying a step
 * or re-walking the storyline costs nothing after the first pass. Nothing is
 * generated before the visitor's first interaction, because the browser would
 * refuse to play it anyway.
 */

const CACHE_KEY = "cl-demo-narration-v2";
const NATURAL = /(natural|samantha|ava|aria|jenny|allison|serena|karen|google us english|enhanced)/i;

/** text → { uri, url }. The playable url is only ever held in memory. */
const memo = new Map();
let unlocked = false;

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return;
    Object.entries(JSON.parse(raw)).forEach(([key, uri]) => {
      if (!memo.has(key)) memo.set(key, { uri, url: null });
    });
  } catch {
    /* storage unavailable — the map still caches this session */
  }
}

function writeCache(text, entry) {
  memo.set(text, entry);
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[text] = entry.uri;
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
}

export default function useNarration() {
  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef(null);
  const voiceRef = useRef(null);
  const tokenRef = useRef(0);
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

  // The device voice is only the fallback; pick the most natural American one.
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
      if (audioRef.current) audioRef.current.pause();
      if (deviceSupported) window.speechSynthesis.cancel();
    },
    [deviceSupported]
  );

  const stop = useCallback(() => {
    tokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (deviceSupported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [deviceSupported]);

  const speakDevice = useCallback(
    (text) => {
      if (!deviceSupported) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (voiceRef.current) utterance.voice = voiceRef.current;
      utterance.rate = 0.97;
      utterance.pitch = 1;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [deviceSupported]
  );

  const play = useCallback((url, token) => {
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onplay = () => setSpeaking(true);
    audio.onended = () => {
      if (token === tokenRef.current) setSpeaking(false);
    };
    audio.onerror = () => {
      if (token === tokenRef.current) setSpeaking(false);
    };
    audio.play().catch(() => {
      if (token === tokenRef.current) setSpeaking(false);
    });
  }, []);

  const signAndPlay = useCallback(
    async (uri, token) => {
      try {
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
          file_uri: uri,
          expires_in: 600,
        });
        if (token !== tokenRef.current) return true;
        if (!signed_url) throw new Error("no url");
        play(signed_url, token);
        return true;
      } catch {
        return false;
      }
    },
    [play]
  );

  const speak = useCallback(
    async (text) => {
      if (!text || !voiceOnRef.current) return;
      stop();
      const token = tokenRef.current;

      const cached = memo.get(text);
      if (cached?.url) {
        play(cached.url, token);
        return;
      }
      if (cached?.uri) {
        const played = await signAndPlay(cached.uri, token);
        if (!played && token === tokenRef.current) speakDevice(text);
        return;
      }

      if (!unlocked) return;

      setSpeaking(true);
      try {
        const response = await base44.functions.invoke("demoNarration", { text });
        if (token !== tokenRef.current) return;
        const uri = response?.data?.file_uri;
        const url = response?.data?.signed_url;
        if (!uri) throw new Error("no audio returned");
        writeCache(text, { uri, url: url || null });

        if (url) {
          play(url, token);
          return;
        }
        const played = await signAndPlay(uri, token);
        if (!played && token === tokenRef.current) speakDevice(text);
      } catch {
        if (token !== tokenRef.current) return;
        speakDevice(text);
      }
    },
    [play, signAndPlay, speakDevice, stop]
  );

  return { supported: true, voiceOn, setVoiceOn, speaking, speak, stop };
}