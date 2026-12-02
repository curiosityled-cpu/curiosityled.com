import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import DemoShell from "@/components/explore/demo/DemoShell";
import NarrationBubble from "@/components/explore/demo/NarrationBubble";
import DemoOutcome from "@/components/explore/demo/DemoOutcome";
import useDemoRun from "@/components/explore/demo/useDemoRun";
import { SCREENS } from "@/components/explore/demo/screens";
import useNarration from "@/hooks/useNarration";

/**
 * Mode 1 — watch it run. Screens advance on their own behind the narration.
 */
export default function ObserveMode({ outcome, mode, onExit, onAnother, onMode }) {
  const total = outcome.steps.length;
  const { index, next, reset, atEnd } = useDemoRun(total);
  const narration = useNarration();
  const [auto, setAuto] = useState(true);
  const autoRef = useRef(true);

  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  const step = outcome.steps[Math.min(index, total - 1)];
  const screen = step ? SCREENS[step.screen] : null;

  useEffect(() => {
    if (atEnd || !step) return undefined;
    let timer = null;

    if (narration.voiceOn && narration.supported) {
      narration.speak(step.narration, () => {
        if (!autoRef.current) return;
        timer = setTimeout(() => next(), 900);
      });
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, atEnd]);

  const restart = () => {
    narration.stop();
    reset();
  };

  if (atEnd || !screen) {
    return (
      <DemoOutcome
        outcome={outcome}
        mode={mode}
        onRestart={restart}
        onAnother={onAnother}
        onMode={onMode}
      />
    );
  }

  const Screen = screen.component;
  const needsManual = !auto || !narration.voiceOn || !narration.supported;

  return (
    <DemoShell
      nav={screen.nav}
      outcome={outcome}
      mode={mode}
      stepIndex={index}
      total={total}
      onRestart={restart}
      onExit={onExit}
    >
      <Screen step={step} activeAction={null} />

      <NarrationBubble
        text={step.narration}
        caption={`Watching · ${index + 1} of ${total}`}
        speaking={narration.speaking}
        voiceOn={narration.voiceOn}
        supported={narration.supported}
        onReplay={() => narration.speak(step.narration)}
        onToggleVoice={() => {
          if (narration.voiceOn) narration.stop();
          narration.setVoiceOn(!narration.voiceOn);
        }}
        action={needsManual}
        actionLabel={index === total - 1 ? "Finish" : "Next"}
        onAction={() => {
          narration.stop();
          next();
        }}
      >
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              narration.stop();
              setAuto((a) => !a);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {auto ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {auto ? "Pause" : "Auto-play"}
          </button>
          <span className="text-[10.5px] text-muted-foreground">
            {auto ? "Advances when the voice finishes" : "Step through at your own pace"}
          </span>
        </div>
      </NarrationBubble>
    </DemoShell>
  );
}