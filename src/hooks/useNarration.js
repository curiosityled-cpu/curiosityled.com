import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speaks the walkthrough's narration with the device's own voice.
 *
 * The voice is the browser's, so what a visitor hears depends on what their OS
 * ships. We ask for the closest thing to a human male read:
 *
 *   1. a male English voice with a neural/natural model (Edge and Chrome ship
 *      "Microsoft Guy/Ryan Online (Natural)", macOS ships Alex and Daniel)
 *   2. any male English voice
 *   3. the most natural English voice available
 *   4. any English voice, then anything at all
 *
 * Fluidity comes from cadence rather than a bigger model: the narration is split
 * at sentence ends and spoken in short phrases with a breath between them, at a
 * slightly slower rate and lower pitch than the default monotone read. Without
 * that, a paragraph is delivered as one flat run-on.
 */

const MALE = /(male|daniel|alex|fred|aaron|arthur|guy|david|mark|ryan|christopher|eric|andrew|brian|james|george|oliver|thomas|liam|noah|rishi|gordon)/i;
const FEMALE_LEAN = /(female|samantha|ava|aria|jenny|allison|serena|karen|zira|susan|fiona|moira|tessa|victoria|michelle|sonia|libby|natasha)/i;
const NATURAL = /(natural|neural|enhanced|premium|siri|online)/i;

const PAUSE_BETWEEN_SENTENCES = 180;

export default function useNarration() {
  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef(null);
  const onEndRef = useRef(null);
  const timerRef = useRef(null);
  const runRef = useRef(0);

  useEffect(() => {
    if (!supported) return undefined;

    const pick = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;

      const english = voices.filter((v) => /^en/i.test(v.lang || ""));
      const males = english.filter(
        (v) => MALE.test(v.name || "") && !FEMALE_LEAN.test(v.name || "")
      );

      voiceRef.current =
        males.find((v) => NATURAL.test(v.name || "")) ||
        males.find((v) => /^en[-_]us/i.test(v.lang || "")) ||
        males[0] ||
        english.find((v) => NATURAL.test(v.name || "")) ||
        english.find((v) => /^en[-_]us/i.test(v.lang || "")) ||
        english[0] ||
        voices[0] ||
        null;
    };

    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      if (timerRef.current) clearTimeout(timerRef.current);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    runRef.current += 1;
    onEndRef.current = null;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, onEnd) => {
      if (!supported || !text || !voiceOn) {
        if (onEnd) onEnd();
        return;
      }

      stop();
      runRef.current += 1;
      const run = runRef.current;

      const chunks =
        String(text)
          .match(/[^.!?…]+[.!?…]*/g)
          ?.map((part) => part.trim())
          .filter(Boolean) || [String(text)];

      onEndRef.current = onEnd || null;
      setSpeaking(true);

      let index = 0;

      const finish = () => {
        if (run !== runRef.current) return;
        setSpeaking(false);
        const done = onEndRef.current;
        onEndRef.current = null;
        if (done) done();
      };

      const speakNext = () => {
        if (run !== runRef.current) return;
        if (index >= chunks.length) {
          finish();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        index += 1;
        if (voiceRef.current) utterance.voice = voiceRef.current;
        utterance.rate = 0.96;
        utterance.pitch = 0.92;
        utterance.volume = 1;

        utterance.onend = () => {
          if (run !== runRef.current) return;
          timerRef.current = setTimeout(speakNext, PAUSE_BETWEEN_SENTENCES);
        };
        utterance.onerror = () => {
          if (run !== runRef.current) return;
          finish();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    },
    [supported, voiceOn, stop]
  );

  return { supported, voiceOn, setVoiceOn, speaking, speak, stop };
}