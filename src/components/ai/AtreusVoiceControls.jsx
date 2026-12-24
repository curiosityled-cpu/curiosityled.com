import React, { useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, AudioLines, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ATREUS_VOICES } from "@/lib/atreusVoices";

/**
 * The voice controls beside Atreus's composer.
 *
 * Two independent switches and one choice: speak to Atreus, have Atreus speak
 * back, and which voice it uses. Each one is off until the person turns it on,
 * because a chat that starts talking without being asked is startling, and a
 * microphone that opens by itself is worse.
 */
export default function AtreusVoiceControls({ voiceState, disabled }) {
  const [open, setOpen] = useState(false);
  const {
    voice,
    setVoice,
    speakReplies,
    setSpeakReplies,
    listening,
    speaking,
    recognitionSupported,
    startListening,
    stopListening,
    stopSpeaking,
  } = voiceState;

  const active = ATREUS_VOICES.find((v) => v.key === voice) || ATREUS_VOICES[0];

  return (
    <div className="flex items-center gap-1 self-end">
      {recognitionSupported && (
        <Button
          type="button"
          variant={listening ? "default" : "ghost"}
          size="icon"
          disabled={disabled}
          onClick={() => (listening ? stopListening() : startListening())}
          title={listening ? "Stop listening" : "Speak to Atreus"}
          style={listening ? { backgroundColor: "#0202ff" } : undefined}
          className="relative"
        >
          {listening ? (
            <>
              <MicOff className="h-4 w-4 text-white" />
              <span className="absolute inset-0 animate-ping rounded-md bg-[#0202ff]/20" />
            </>
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        onClick={() => (speaking ? stopSpeaking() : setSpeakReplies(!speakReplies))}
        title={speakReplies ? "Stop reading replies aloud" : "Read replies aloud"}
      >
        {speaking ? (
          <Loader2 className="h-4 w-4 animate-spin text-[#0202ff]" />
        ) : speakReplies ? (
          <Volume2 className="h-4 w-4 text-[#0202ff]" />
        ) : (
          <VolumeX className="h-4 w-4" />
        )}
      </Button>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost" size="icon" title={`Voice: ${active.label}`}>
            <AudioLines className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 p-2">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Atreus's voice
          </p>
          <div className="space-y-0.5">
            {ATREUS_VOICES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => {
                  setVoice(option.key);
                  setSpeakReplies(true);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-muted/60"
              >
                <span className="mt-0.5 w-4">
                  {option.key === voice && <Check className="h-4 w-4 text-[#0202ff]" />}
                </span>
                <span>
                  <span className="block text-sm font-medium text-foreground">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.description}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 border-t px-2 pt-2 text-[11px] leading-relaxed text-muted-foreground">
            Replies are read aloud by a generated voice. If it is unavailable, your device reads them instead.
          </p>
        </PopoverContent>
      </Popover>
    </div>
  );
}