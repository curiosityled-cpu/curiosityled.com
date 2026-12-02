import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speaks the walkthrough's narration with the device's own voice.
 *
 * Browsers ship a small set of system voices; we prefer the most natural
 * English one installed (macOS Samantha, Microsoft Aria/Jenny, Google US
 * English) and fall back to any English voice. If the browser has no speech
 * synthesis at all, the walkthrough keeps working on text alone.
 */

const NATURAL = /(natural|samantha|ava|aria|jenny|allison|serena|karen|google us english|enhanced)/i;

export default function useNarration() {
  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef(null);
  const onEndRef = useRef(null);

  useEffect(() => {
    if (!supported) return undefined;

    const pick = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const english = voices.filter((v) => /^en/i.test(v.lang || ""));
      voiceRef.current =
        english.find((v) => NATURAL.test(v.name)) ||
        english.find((v) => (v.lang || "").toLowerCase() === "en-us") ||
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
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    onEndRef.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, onEnd) => {
      if (!supported || !text) {
        if (onEnd) onEnd();
        return;
      }
      if (!voiceOn) {
        if (onEnd) onEnd();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (voiceRef.current) utterance.voice = voiceRef.current;
      utterance.rate = 0.98;
      utterance.pitch = 1.02;
      utterance.volume = 1;

      onEndRef.current = onEnd || null;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => {
        setSpeaking(false);
        const done = onEndRef.current;
        onEndRef.current = null;
        if (done) done();
      };
      utterance.onerror = () => {
        setSpeaking(false);
        onEndRef.current = null;
      };

      window.speechSynthesis.speak(utterance);
    },
    [supported, voiceOn]
  );

  return { supported, voiceOn, setVoiceOn, speaking, speak, stop };
}